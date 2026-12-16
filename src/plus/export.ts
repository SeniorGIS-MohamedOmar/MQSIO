import JSZip from "jszip";
import { indexEvidence, located, type Evidence, type Pair } from "./evidence";
import type { Language } from "./report";
export const digest = async (bytes: ArrayBuffer) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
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
      observation: status,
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
// In-memory adapter only. The integrating caller must supply a tested byte budget.
export async function archive(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  labels: Labels,
  format: "kmz" | "zip",
  budget: number,
) {
  indexEvidence(items, pairs);
  if (
    !Number.isSafeInteger(budget) ||
    budget <= 0 ||
    items.reduce((n, r) => n + r.blob.size, 0) > budget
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
  if (format === "zip")
    await add(
      "Manifest.json",
      encode(
        JSON.stringify({
          records,
          pairs,
          language: labels.language,
          files: [{ path: "doc.kml", sha256: kmlHash }],
        }),
      ),
    );
  const bytes = await z.generateAsync({ type: "arraybuffer" });
  if (bytes.byteLength > budget) throw Error("Export budget exceeded");
  const check = await JSZip.loadAsync(bytes);
  for (const [path, hash] of hashes) {
    const file = check.file(path);
    if (!file || (await digest(await file.async("arraybuffer"))) !== hash)
      throw Error("Integrity check failed");
  }
  return bytes;
}
