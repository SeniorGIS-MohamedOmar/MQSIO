import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import {
  saveCaptureRecord,
  allRecords,
  saveRecord,
  removeRecord,
} from "../storage";
import { sessionData } from "./session";
import { deviceLanguage, t } from "./i18n";
import { languages } from "./report";
import { stampLines } from "../media/stamp";
import catalog from "./translations.txt?raw";
import type { RecordItem } from "../domain";
const photo: RecordItem = {
  id: "start",
  project: "X",
  asset: "",
  stage: "1",
  kind: "photo",
  day: "2026-12-15",
  createdAt: "2026-12-15T00:00:00Z",
  mime: "image/jpeg",
  blob: new Blob(["original"]),
  location: null,
  plus: { session: "s1", phase: "before", label: "قبل" },
};
const video: RecordItem = {
  ...photo,
  id: "end",
  kind: "video",
  mime: "video/webm",
  day: "2026-12-16",
  createdAt: "2026-12-16T00:00:00Z",
  blob: new Blob(["recording"]),
  plus: { session: "s2", phase: "after", label: "بعد", beforeId: "start" },
};
it("keeps a single after under competing saves and preserves both media and the legacy row", async () => {
  const legacy = { ...photo, id: "old", plus: undefined };
  await saveRecord(legacy);
  await saveCaptureRecord(photo);
  expect(sessionData(await allRecords(), "en").pairs[0].after).toBeUndefined();
  const linked = await Promise.all([
    saveCaptureRecord(video),
    saveCaptureRecord({ ...video, id: "other" }),
  ]);
  expect(linked.filter(Boolean)).toHaveLength(1);
  const rows = await allRecords();
  expect(rows).toHaveLength(4);
  expect(rows.find((r) => r.id === "old")?.plus).toBeUndefined();
  expect(await rows.find((r) => r.id === "start")!.blob.text()).toBe(
    "original",
  );
  expect(sessionData(rows, "en").pairs[0].after).toBeTruthy();
  expect(rows.filter((r) => r.plus?.beforeId)).toHaveLength(1);
  await removeRecord(sessionData(rows, "en").pairs[0].after!);
  expect(sessionData(await allRecords(), "en").pairs[0].after).toBeUndefined();
});
it("retains unlinked media when a selected before has disappeared", async () => {
  expect(
    await saveCaptureRecord({
      ...video,
      id: "later",
      plus: { ...video.plus!, beforeId: "deleted" },
    }),
  ).toBe(false);
  expect(
    (await allRecords()).find((r) => r.id === "later")!.plus?.beforeId,
  ).toBeUndefined();
});
it("includes the localized phase in both stamp templates", () => {
  expect(stampLines({ ...photo, area: "", country: "", city: "" })).toContain(
    "قبل",
  );
  expect(stampLines({ ...video, area: "", country: "", city: "" })).toContain(
    "بعد",
  );
});
it("covers all 15 languages with complete rows and supported device fallback", () => {
  for (const line of catalog.trim().split("\n")) {
    const fields = line.split("|");
    expect(fields.length, fields[0]).toBe(15);
    for (const l of languages) expect(t(l, fields[0]).trim()).not.toBe("");
  }
  for (const l of languages) expect(deviceLanguage(l)).toBe(l);
  expect(deviceLanguage("zh-CN")).toBe("zh-Hans");
  expect(deviceLanguage("nl-NL")).toBe("en");
});

import JSZip from "jszip";
import { generateInspectionDocument } from "../inspection/generate";
it.each(["xlsx", "docx"] as const)(
  "allows video references only in an advanced %s report",
  async (format) => {
    const base = {
      images: [],
      rows: [],
      scopeLabel: "day",
      settings: { preparedBy: "", jobTitle: "" },
      branding: {},
    };
    await expect(generateInspectionDocument(format, base)).rejects.toThrow();
    const zip = await JSZip.loadAsync(
      await generateInspectionDocument(format, {
        ...base,
        appendix: ["Video-17 · Pending After"],
        signatures: ["Reviewed By · Test"],
      }),
    );
    const text = await zip
      .file(format === "xlsx" ? "xl/sharedStrings.xml" : "word/document.xml")!
      .async("string");
    expect(text).toContain("Video-17");
    expect(text).toContain("Reviewed By");
    if (format === "xlsx")
      expect(await zip.file("xl/workbook.xml")!.async("string")).toContain(
        "$H8",
      );
  },
);
