import JSZip from "jszip";
import { languages } from "./report";
import { indexEvidence, located } from "./evidence";

export const digest = async (bytes: ArrayBuffer) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");

export function checkInventory(
  zip: JSZip,
  expected: ReadonlyMap<string, string>,
) {
  const entries = Object.values(zip.files);
  if (
    entries.length !== expected.size ||
    entries.some(
      (f) => f.dir || !expected.has(f.name) || f.unsafeOriginalName !== f.name,
    )
  )
    throw Error("Unexpected or missing archive entry");
}
export async function verifyEntries(
  zip: JSZip,
  expected: ReadonlyMap<string, string>,
) {
  checkInventory(zip, expected);
  for (const [path, hash] of expected) {
    const bytes = await zip.file(path)!.async("arraybuffer");
    if (!bytes.byteLength || (await digest(bytes)) !== hash)
      throw Error("Integrity check failed: " + path);
  }
}

// For application-generated packages. Keep the trusted digest outside the ZIP.
// This detects corruption, and does not assert signer identity.
export async function verifyPackage(
  bytes: ArrayBuffer,
  manifestHash: string,
  budget: number,
) {
  if (!Number.isSafeInteger(budget) || budget < bytes.byteLength)
    throw Error("Export budget exceeded");
  const zip = await JSZip.loadAsync(bytes);
  const file = zip.file("Manifest.json");
  if (!file) throw Error("Missing manifest");
  const raw = await file.async("arraybuffer");
  if ((await digest(raw)) !== manifestHash)
    throw Error("Manifest integrity check failed");
  const m = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  if (
    !Array.isArray(m.records) ||
    !Array.isArray(m.pairs) ||
    !Array.isArray(m.files) ||
    !languages.includes(m.language)
  )
    throw Error("Invalid manifest");
  const { records } = indexEvidence(m.records, m.pairs);
  const expected = new Map<string, string>();
  const add = (path: string, hash: string) => {
    if (
      typeof hash !== "string" ||
      !/^[a-f0-9]{64}$/.test(hash) ||
      (expected.has(path) && expected.get(path) !== hash)
    )
      throw Error("Invalid file hash");
    expected.set(path, hash);
  };
  for (const r of m.records) {
    if (
      typeof r.path !== "string" ||
      !/^media\/[a-f0-9]{64}\.(jpg|png|webp|mp4|webm|mov|bin)$/.test(r.path) ||
      r.path.slice(6, 70) !== r.sha256 ||
      !["photo", "video"].includes(r.kind) ||
      typeof r.sessionId !== "string" ||
      !r.sessionId.trim() ||
      typeof r.project !== "string" ||
      typeof r.asset !== "string" ||
      (r.location !== null &&
        (!located(r.location) ||
          !Number.isFinite(r.location.accuracy) ||
          r.location.accuracy < 0))
    )
      throw Error("Invalid evidence metadata");
    add(r.path, r.sha256);
  }
  for (const f of m.files) {
    if (expected.has(f.path) || typeof f.path !== "string")
      throw Error("Duplicate file");
    if (
      f.path === "doc.kml" ||
      /^reports\/report\.(xlsx|docx|pdf|csv|kmz)$/.test(f.path)
    ) {
      if (
        !Array.isArray(f.evidenceIds) ||
        new Set(f.evidenceIds).size !== f.evidenceIds.length ||
        f.evidenceIds.some((id: string) => !records.has(id)) ||
        (f.path === "doc.kml" && f.evidenceIds.length !== records.size)
      )
        throw Error("Invalid report links");
    } else if (
      !/^labeled\/[a-f0-9]{64}\.(jpg|png|webp|mp4|webm|mov)$/.test(f.path) ||
      f.path.slice(8, 72) !== f.sha256 ||
      !Array.isArray(f.evidenceIds) ||
      !f.evidenceIds.length ||
      f.evidenceIds.some((id: string) => !records.has(id))
    )
      throw Error("Invalid derivative");
    add(f.path, f.sha256);
  }
  if (!expected.has("doc.kml")) throw Error("Missing KML reference");
  expected.set("Manifest.json", manifestHash);
  await verifyEntries(zip, expected);
}
