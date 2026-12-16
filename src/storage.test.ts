import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { allRecords, saveRecord, removeRecord } from "./storage";
import type { RecordItem } from "./domain";
it("retains metadata and media through IndexedDB and deletes explicitly", async () => {
  const item: RecordItem = {
    id: "storage-check",
    createdAt: new Date().toISOString(),
    day: "2026-11-05",
    kind: "photo",
    mime: "image/jpeg",
    blob: new Blob(["photo-bytes"], { type: "image/jpeg" }),
    project: "Site",
    stage: "Survey",
    asset: "A1",
    location: { latitude: 24.7136, longitude: 46.6753, accuracy: 4 },
  };
  await saveRecord(item);
  const found = (await allRecords()).find((r) => r.id === item.id)!;
  expect(found.project).toBe("Site");
  expect(found.location).toEqual(item.location);
  expect(await found.blob.text()).toBe("photo-bytes");
  await removeRecord(item.id);
  expect((await allRecords()).find((r) => r.id === item.id)).toBeUndefined();
});

it("audits location corrections atomically without reclassifying unchanged or legacy fixes", async () => {
  const record: RecordItem = {
    id: "audit-id",
    day: "2026-12-16",
    createdAt: "2026-12-16T10:00:00Z",
    asset: "1",
    stage: "stage",
    project: "site",
    kind: "photo",
    mime: "image/jpeg",
    blob: new Blob(["preserve"]),
    location: { latitude: 1, longitude: 2, accuracy: 4 },
    gpsEvidence: {
      source: "browser-geolocation",
      fixedAt: "2026-12-16T09:59:59Z",
      manuallyEdited: false,
    },
  };
  await saveRecord(record);
  await saveRecord({ ...record, project: "new" });
  const get = async () => (await allRecords()).find((r) => r.id === record.id)!;
  expect((await get()).locationEdits).toBeUndefined();
  const second = { latitude: 4, longitude: 2, accuracy: 7 };
  await saveRecord({ ...record, location: second });
  await saveRecord({ ...record, location: null });
  const saved = await get();
  expect(saved.gpsEvidence).toEqual({ source: "manual", manuallyEdited: true });
  expect(saved.locationEdits).toMatchObject([
    {
      kind: "location-edited",
      before: record.location,
      after: second,
      previousFixAt: record.gpsEvidence?.fixedAt,
    },
    { before: second, after: null, previousSource: "manual" },
  ]);
  expect(await saved.blob.text()).toBe("preserve");
  await removeRecord(record.id);
});

it("keeps the original task and unknown GPS provenance across legacy updates", async () => {
  const legacy: RecordItem = {
    id: "legacy-edit",
    day: "2026-12-16",
    createdAt: "2026-12-16T09:00:00Z",
    asset: "",
    project: "",
    stage: "",
    kind: "photo",
    mime: "image/jpeg",
    blob: new Blob(["original"]),
    location: { latitude: 5, longitude: 2, accuracy: 3 },
  };
  await saveRecord(legacy);
  await saveRecord({ ...legacy, task: { name: "Maintenance", custom: "" } });
  const find = async () =>
    (await allRecords()).find((r) => r.id === legacy.id)!;
  expect((await find()).task).toBeUndefined();
  expect((await find()).gpsEvidence).toBeUndefined();
  await saveRecord({
    ...legacy,
    location: { ...legacy.location!, accuracy: 7 },
  });
  const edit = (await find()).locationEdits![0];
  expect(edit.previousSource).toBeUndefined();
  expect(edit.before?.accuracy).toBe(3);
  expect(edit.after?.accuracy).toBe(7);
  await removeRecord(legacy.id);
});
