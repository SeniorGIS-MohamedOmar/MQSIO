import { expect, it } from "vitest";
import { gpxPackage } from "./gpx";
const row = {
  projectId: "P",
  sessionId: "S",
  evidenceId: "A&1",
  fileId: "f",
  mediaPath: "media/أ ب.jpg",
  capturedAt: "2026-12-16T12:00:00+03:00",
  kind: "photo" as const,
  wgs84: { latitude: 24.7, longitude: -1.2e-7, accuracyMeters: 2 },
  description: "<tag>",
};
it("escapes names, converts time, writes decimal coordinates and keeps the companion", async () => {
  const result = gpxPackage("P", [
    row,
    { ...row, evidenceId: "b", wgs84: null },
  ]);
  const text = await result.gpx.text();
  expect(text).toContain('lat="24.7" lon="-0.00000012"');
  expect(text).toContain("09:00:00.000Z");
  expect(text).toContain("A&amp;1");
  expect(text).toContain("&lt;tag&gt;");
  expect(text).toContain("media/%D8%A3%20%D8%A8.jpg");
  expect(result.missing).toEqual(["b"]);
  expect(JSON.parse(await result.companion.text()).features).toHaveLength(2);
});
it("rejects unsafe paths, XML control characters, missing geometry and invalid times", () => {
  for (const change of [
    { mediaPath: "../x" },
    { description: "a\x01" },
    { wgs84: null },
    { wgs84: { ...row.wgs84, longitude: 180 } },
    { capturedAt: "2026-02-30T01:01:00Z" },
  ])
    expect(() => gpxPackage("P", [{ ...row, ...change }])).toThrow();
});
