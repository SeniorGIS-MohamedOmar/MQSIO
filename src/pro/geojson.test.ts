import { it, expect } from "vitest";
import { geoJSON } from "./geojson";
import type { Observation } from "./evidence";
const fix = { longitude: 46.6753, latitude: 24.7136, accuracyMeters: 0 };
const row: Observation = {
  projectId: "p",
  evidenceId: "001",
  sessionId: "s",
  fileId: "f",
  assetId: "A",
  capturedAt: "2026-01-01T11:00:00+03:00",
  kind: "photo",
  mediaPath: "media/صورة.jpg",
  description: "سور",
  pair: { id: "P", role: "before" },
  reviewedAttributes: { count: 0 },
  wgs84: fix,
};
it("preserves observations and limits output to the defined fields", async () => {
  const source = Object.freeze({ ...row, privateNotes: "excluded" });
  const file = geoJSON.write("p", [
    source,
    { ...row, evidenceId: "002", wgs84: null },
  ]);
  expect(file.type).toBe("application/geo+json");
  const result = JSON.parse(await file.text());
  expect(result.type).toBe("FeatureCollection");
  expect(result).not.toHaveProperty("crs");
  const [first, last] = result.features;
  expect(first.geometry).toEqual({
    type: "Point",
    coordinates: [46.6753, 24.7136],
  });
  expect(first.properties).toMatchObject({
    accuracyMeters: 0,
    description: "سور",
    pairId: "P",
    pairRole: "before",
    mediaPath: row.mediaPath,
    reviewedAttributes: { count: 0 },
    capturedAt: row.capturedAt,
  });
  expect(first.properties).not.toHaveProperty("privateNotes");
  expect(last.geometry).toBeNull();
  expect(last.properties.accuracyMeters).toBeNull();
});
it.each([
  { latitude: 91 },
  { longitude: -181 },
  { latitude: NaN },
  { accuracyMeters: -1 },
  { longitude: Infinity },
])("rejects invalid fixes %j", (change) =>
  expect(() =>
    geoJSON.write("p", [{ ...row, wgs84: { ...fix, ...change } }]),
  ).toThrow(),
);
it.each(["../a", "/a", "a/../b", "https://example.org", "%2e%2e/a", "a\\b"])(
  "rejects unsafe paths %s",
  (mediaPath) =>
    expect(() => geoJSON.write("p", [{ ...row, mediaPath }])).toThrow(),
);
it("rejects duplicate IDs, cross-project rows and lossy numeric fields", () => {
  expect(() => geoJSON.write("p", [row, row])).toThrow();
  expect(() => geoJSON.write("other", [row])).toThrow();
  expect(() =>
    geoJSON.write("p", [{ ...row, reviewedAttributes: { count: NaN } }]),
  ).toThrow();
});
