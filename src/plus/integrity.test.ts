import JSZip from "jszip";
import { expect, it } from "vitest";
import { archive, digest } from "./export";
import { verifyPackage } from "./integrity";
import { observationLabels } from "./report";
import type { Evidence } from "./evidence";
const a: Evidence = {
  id: "1",
  createdAt: "2026-12-16T00:00:00Z",
  day: "2026-12-16",
  project: "الموقع",
  asset: "X",
  sessionId: "s1",
  stage: "2",
  blob: new Blob(["original"]),
  mime: "image/jpeg",
  kind: "photo",
  location: null,
};
const items = [a, { ...a, id: "2", sessionId: "s2" }];
const budget = 50000;
const build = () =>
  archive(
    items,
    [{ id: "pair", before: "1", after: "2" }],
    observationLabels("ar"),
    "zip",
    budget,
    [
      { format: "csv", blob: new Blob(["id\n1\n2"]), evidenceIds: ["1", "2"] },
      ...items.map((r) => ({
        format: "labeled" as const,
        blob: new Blob(["derivative"], { type: "image/jpeg" }),
        evidenceIds: [r.id],
      })),
    ],
  );
async function fixture() {
  const bytes = await build();
  const z = await JSZip.loadAsync(bytes);
  const raw = await z.file("Manifest.json")!.async("arraybuffer");
  const hash = await digest(raw);
  const m = JSON.parse(new TextDecoder().decode(raw));
  return { bytes, z, hash, m };
}
it("checks report, derivative, pair and original references after reopening", async () => {
  const { bytes, z, hash, m } = await fixture();
  await verifyPackage(bytes, hash, budget);
  expect(Object.keys(z.files)).toHaveLength(5);
  expect(m.records[0].path).toBe(m.records[1].path);
  expect(m.files[2].evidenceIds).toEqual(["1", "2"]);
  expect(await z.file(m.records[0].path)!.async("string")).toBe("original");
  expect(await z.file("reports/report.csv")!.async("string")).toBe("id\n1\n2");
});
it.each([
  "manifest",
  "original",
  "report",
  "derivative",
  "kml",
  "extra",
  "changed manifest",
  "changed bytes",
  "truncation",
])("rejects loss or tampering: %s", async (mode) => {
  const { z, hash, m } = await fixture();
  switch (mode) {
    case "manifest":
      z.remove("Manifest.json");
      break;
    case "original":
      z.remove(m.records[0].path);
      break;
    case "report":
      z.remove("reports/report.csv");
      break;
    case "derivative":
      z.remove(m.files[2].path);
      break;
    case "kml":
      z.remove("doc.kml");
      break;
    case "extra":
      z.file("other.csv", "extra");
      break;
    case "changed manifest":
      m.records[0].asset = "new";
      z.file("Manifest.json", JSON.stringify(m));
      break;
    case "changed bytes":
      z.file(m.records[0].path, "modified", { createFolders: false });
      break;
  }
  const result = await z.generateAsync({ type: "arraybuffer" });
  await expect(
    verifyPackage(
      mode === "truncation" ? result.slice(0, 50) : result,
      hash,
      budget,
    ),
  ).rejects.toThrow();
  expect(await a.blob.text()).toEqual("original");
});
it.each([
  "pair",
  "report",
  "path",
  "hash",
  "location",
  "language",
  "duplicate",
])("rejects inconsistent %s even with matching manifest hash", async (mode) => {
  const { z, m } = await fixture();
  switch (mode) {
    case "pair":
      m.pairs[0].after = "3";
      break;
    case "report":
      m.files[1].evidenceIds = ["missing"];
      break;
    case "path":
      m.records[0].path = "../original.jpg";
      break;
    case "hash":
      m.files[0].sha256 = "0".repeat(64);
      break;
    case "location":
      m.records[0].location = { latitude: 95, longitude: 0, accuracy: 2 };
      break;
    case "language":
      m.language = "xx";
      break;
    case "duplicate":
      m.files.push(m.files[0]);
      break;
  }
  const raw = Uint8Array.from(
    new TextEncoder().encode(JSON.stringify(m)),
  ).buffer;
  z.file("Manifest.json", raw);
  await expect(
    verifyPackage(
      await z.generateAsync({ type: "arraybuffer" }),
      await digest(raw),
      budget,
    ),
  ).rejects.toThrow();
});
it("uses a packaged relative photo preview inside Earth descriptions", async () => {
  const { z, m } = await fixture();
  const doc = await z.file("doc.kml")!.async("string");
  expect(doc).toContain('src="' + m.records[0].path + '"');
  expect(doc).not.toContain("<img");
});
