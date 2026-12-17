import { expect, it } from "vitest";
import JSZip from "jszip";
import { assess, associate, validate, type Evidence } from "./evidence";
import {
  languages,
  reportLocale,
  groupReport,
  selectedSignatories,
} from "./report";
import { archive, kml, digest } from "./export";
import { candidates, differenceHash } from "./review";
const a: Evidence = {
  project: "<A&B>",
  stage: "1",
  asset: "موقع",
  id: "a",
  createdAt: "2026-01-01T00:00:00Z",
  day: "2026-01-01",
  sessionId: "s",
  location: { latitude: 0, longitude: 30, accuracy: 1 },
  kind: "photo",
  mime: "image/jpeg",
  blob: new Blob(["abc"]),
};
const b: Evidence = {
  ...a,
  id: "b",
  sessionId: "s2",
  createdAt: "2026-02-01T00:00:00Z",
  location: { latitude: 0, longitude: 30.00001, accuracy: 1 },
  kind: "video",
  mime: "video/mp4",
  blob: new Blob(["xyz"]),
};
const pairs = [{ id: "p", before: "a" }],
  labels = {
    language: "en",
    before: "Before",
    after: "After",
    pending: "Pending After",
  } as const;
it.each(languages)("resolves fixed and app language %s", (language) => {
  expect(reportLocale("en", { mode: "fixed", language })).toEqual({
    language,
    dir: ["ar", "ur"].includes(language) ? "rtl" : "ltr",
  });
  expect(reportLocale(language, { mode: "app" }).language).toBe(language);
});
it("preserves pending snapshot and separate observations", () => {
  expect(assess(a, b).distance).toBeCloseTo(1.112);
  const done = associate([a, b], pairs, "p", "b", "confirm");
  expect(done[0].after).toBe("b");
  expect(pairs[0]).not.toHaveProperty("after");
  expect(() => associate([a, b], done, "p", "b", "reviewed")).toThrow();
  expect(assess(a, b, 1).review).toBe(true);
});
it.each([
  null,
  { latitude: 0, longitude: 31, accuracy: 1 },
  { latitude: 0, longitude: 30, accuracy: 20 },
])("requires review for %j", (location) => {
  const records = [a, { ...b, location }];
  expect(() => associate(records, pairs, "p", "b", "confirm")).toThrow(
    "Review",
  );
  expect(associate(records, pairs, "p", "b", "reviewed")[0].after).toBe("b");
});
it("rejects inconsistent associations", () => {
  expect(() => assess(a, { ...b, project: "other" })).toThrow();
  expect(() => assess(a, b, NaN)).toThrow();
  expect(() => validate([a], pairs.concat(pairs))).toThrow();
});
it("limits validation to requested rules and advisories", () => {
  expect(validate([a], [])).toEqual([]);
  expect(
    validate([a, { ...b, location: null }], pairs, {
      maxAccuracy: 0.5,
      suspectImages: new Set(["a"]),
      required: [{ id: "x", kind: "inspection", done: false }],
    }).map((x) => x.kind),
  ).toEqual([
    "accuracy",
    "image-advisory",
    "location",
    "pending-after",
    "inspection",
  ]);
});
it("orders a copy and omits blank signatories", () => {
  const rows = [b, a];
  expect(groupReport(rows, "asset").get(a.asset)).toEqual([a, b]);
  expect(rows[0]).toBe(b);
  expect(
    selectedSignatories([
      { name: " ", selected: true, role: "approved", signatureArea: true },
    ]),
  ).toEqual([]);
});
it("distinguishes visual candidates and paired exact repeats", async () => {
  expect(
    differenceHash(Uint8Array.from({ length: 72 }, (_, i) => 72 - i)),
  ).toBe(2n ** 64n - 1n);
  const hits = [];
  for await (const hit of candidates(
    [a, { ...a, id: "c" }, { ...a, id: "d", blob: b.blob }],
    [{ ...pairs[0], after: "c" }],
    1,
    async (blob) => (blob === a.blob ? 0n : 1n),
  ))
    hits.push(hit);
  expect(hits.map((h) => h.type)).toEqual(["identical", "similar", "similar"]);
  expect(hits[0].paired).toBe(true);
});
it("escapes text and never creates missing geometry", () => {
  const doc = kml([a, { ...b, location: null }], pairs, labels);
  expect(doc).toContain("&lt;A&amp;B&gt;");
  expect(doc).toContain("Pending After");
  expect(doc.match(/<coordinates>/g)).toHaveLength(1);
  expect(doc).toContain("30,0</coordinates>");
});
it.each(["zip", "kmz"] as const)("round trips %s", async (format) => {
  const z = await JSZip.loadAsync(
    await archive(
      [a, b, { ...a, id: "c" }],
      [{ ...pairs[0], after: "b" }],
      labels,
      format,
      100000,
    ),
  );
  const doc = await z.file("doc.kml")!.async("string");
  const media = Object.keys(z.files).filter((x) => x.startsWith("media/"));
  expect(media).toHaveLength(2);
  for (const path of media) expect(doc).toContain(path);
  if (format === "zip") {
    const data = JSON.parse(await z.file("Manifest.json")!.async("string"));
    expect(data.records[0].sha256).toBe(
      await digest(await a.blob.arrayBuffer()),
    );
    expect(data.pairs[0].after).toBe("b");
  }
});
it("refuses over-budget input", async () => {
  await expect(archive([a], pairs, labels, "zip", 1)).rejects.toThrow("budget");
});

import { approvedText, confirm, edit, transcript } from "./voice";
it("requires confirmation after correction and binds text to one observation", () => {
  const failed = transcript(a, "ar", null);
  expect(() => confirm(failed)).toThrow();
  const corrected = edit(failed, "مضخة A-03 / 12.50");
  expect(() => approvedText(corrected, a)).toThrow();
  const done = confirm(corrected);
  expect(approvedText(done, a)).toBe("مضخة A-03 / 12.50");
  expect(() => approvedText(done, b)).toThrow();
  expect(() => approvedText(edit(done, "new"), a)).toThrow();
});

import { savePreference, loadPreference, observationLabels } from "./report";
it("round trips independent preferences and offline labels without changing app settings", () => {
  const store = new Map<string, string>();
  const storage = {
    setItem: (k: string, v: string) => store.set(k, v),
    getItem: (k: string) => store.get(k) ?? null,
  };
  for (const language of languages) {
    savePreference(storage, { mode: "fixed", language });
    const effective = reportLocale("en", loadPreference(storage));
    expect(effective.language).toBe(language);
    expect(new Set(Object.values(observationLabels(language))).size).toBe(4);
  }
  savePreference(storage, { mode: "app" });
  expect(reportLocale("ar", loadPreference(storage)).language).toBe("ar");
});
