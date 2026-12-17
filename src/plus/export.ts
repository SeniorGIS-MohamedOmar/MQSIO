import JSZip from "jszip";
import { indexEvidence, located, type Evidence, type Pair } from "./evidence";
import type { Language } from "./report";
import { digest, verifyEntries, verifyPackage } from "./integrity";
export { digest } from "./integrity";
const xml = (s: string) =>
  s
    .replace(
      /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,
      "",
    )
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export interface Labels {
  language: Language;
  before: string;
  after: string;
  pending: string;
}
export function kml(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  labels: Labels,
  paths?: ReadonlyMap<string, string>,
) {
  const { links } = indexEvidence(items, pairs);
  const marks = items.map((r) => {
    const p = links.get(r.id),
      loc = r.location;
    const status = p
      ? p.after === r.id
        ? labels.after
        : p.after
          ? labels.before
          : labels.before + " — " + labels.pending
      : "";
    const fields = {
      id: r.id,
      project: r.project,
      session: r.sessionId,
      stage: r.stage,
      asset: r.asset,
      pair: p?.id,
      distance_m: p?.distance ?? undefined,
      tolerance_m: p?.tolerance,
      review: p?.review,
      observation: status,
      activity: r.activity,
      media: paths?.get(r.id),
      accuracy: loc?.accuracy,
    };
    const data = Object.entries(fields)
      .filter(([, v]) => v !== undefined)
      .map(
        ([k, v]) =>
          '<Data name="' + k + '"><value>' + xml(String(v)) + "</value></Data>",
      )
      .join("");
    const point = located(loc)
      ? "<Point><coordinates>" +
        loc.longitude +
        "," +
        loc.latitude +
        "</coordinates></Point>"
      : "";
    const media = paths?.get(r.id);
    const preview =
      media && /^media\/[0-9a-f]{64}\.(jpg|png|webp)$/.test(media)
        ? xml('<br/><img width="320" src="' + media + '"/>')
        : "";
    // Descriptions are interpreted as HTML by Earth after XML decoding.
    return (
      "<Placemark><name>" +
      xml([r.asset, status].filter(Boolean).join(" ")) +
      "</name><description>" +
      xml(
        xml(
          [r.project, r.area, r.city, r.country, r.id]
            .filter(Boolean)
            .join(" · "),
        ),
      ) +
      preview +
      "</description><TimeStamp><when>" +
      new Date(r.createdAt).toISOString() +
      "</when></TimeStamp><ExtendedData>" +
      data +
      "</ExtendedData>" +
      point +
      "</Placemark>"
    );
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>' +
    marks.join("") +
    "</Document></kml>"
  );
}
const extensions = new Map(
  Object.entries({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
  }),
);
export type Attachment = Readonly<{
  blob: Blob;
  evidenceIds: readonly string[];
  format: "xlsx" | "pdf" | "docx" | "csv" | "kmz" | "labeled";
}>;
// In-memory adapter only. The integrating caller must supply a tested byte budget.
export async function archive(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  labels: Labels,
  format: "kmz" | "zip",
  budget: number,
  attachments: readonly Attachment[] = [],
  csv?: (paths: ReadonlyMap<string, string>) => Blob,
) {
  indexEvidence(items, pairs);
  if (format !== "zip" && (attachments.length || csv))
    throw Error("ZIP required");
  if (
    !Number.isSafeInteger(budget) ||
    budget <= 0 ||
    [...items, ...attachments].reduce((n, r) => n + r.blob.size, 0) > budget
  )
    throw Error("Export budget exceeded");
  const z = new JSZip(),
    paths = new Map<string, string>(),
    hashes = new Map<string, string>();
  async function add(path: string, bytes: ArrayBuffer) {
    const hash = await digest(bytes);
    z.file(path, bytes, { createFolders: false });
    hashes.set(path, hash);
    return hash;
  }
  const records = [];
  for (const { blob, ...r } of items) {
    if (!blob.size) throw Error("Missing media");
    const bytes = await blob.arrayBuffer(),
      hash = await digest(bytes);
    const path =
      "media/" + hash + "." + (extensions.get(r.mime.split(";")[0]) ?? "bin");
    if (!hashes.has(path)) {
      z.file(path, bytes, { createFolders: false });
      hashes.set(path, hash);
    }
    paths.set(r.id, path);
    records.push({ ...r, path, sha256: hash });
  }
  const encode = (s: string) =>
    Uint8Array.from(new TextEncoder().encode(s)).buffer;
  const doc = kml(items, pairs, labels, paths);
  const kmlHash = await add("doc.kml", encode(doc));
  const files = [
    { path: "doc.kml", sha256: kmlHash, evidenceIds: items.map((r) => r.id) },
  ];
  const reports: Attachment[] = [...attachments];
  if (csv)
    reports.push({
      format: "csv",
      blob: csv(paths),
      evidenceIds: items.map((r) => r.id),
    });
  for (const f of reports) {
    if (!f.blob.size) throw Error("Empty attachment");
    const data = await f.blob.arrayBuffer(),
      sha256 = await digest(data);
    const labeled = f.format === "labeled";
    if (labeled && !extensions.has(f.blob.type.split(";")[0]))
      throw Error("Unsupported derivative type");
    const path = labeled
      ? "labeled/" + sha256 + "." + extensions.get(f.blob.type.split(";")[0])
      : "reports/report." + f.format;
    const existing = files.find((entry) => entry.path === path);
    if (existing) {
      if (!labeled) throw Error("Duplicate report format");
      existing.evidenceIds = [
        ...new Set([...existing.evidenceIds, ...f.evidenceIds]),
      ];
      continue;
    }
    await add(path, data);
    files.push({ path, sha256, evidenceIds: [...f.evidenceIds] });
  }
  if (format === "zip")
    await add(
      "Manifest.json",
      encode(
        JSON.stringify({
          records,
          pairs,
          language: labels.language,
          files,
        }),
      ),
    );
  const bytes = await z.generateAsync({ type: "arraybuffer" });
  if (bytes.byteLength > budget) throw Error("Export budget exceeded");
  if (format === "zip")
    await verifyPackage(bytes, hashes.get("Manifest.json")!, budget);
  else await verifyEntries(await JSZip.loadAsync(bytes), hashes);
  return bytes;
}
