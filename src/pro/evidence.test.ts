import { it, expect } from "vitest";
import { resolveScan, history, type Observation } from "./evidence";
const entry = { projectId: "p", code: "QR-1", assetId: "A" };
it("returns a candidate only within the selected authorized project", () => {
  expect(resolveScan("p", "QR-1", [entry])).toEqual({
    status: "review",
    projectId: "p",
    assetId: "A",
  });
  expect(resolveScan("q", "QR-1", [entry]).status).toBe("unknown");
});
it.each([
  "",
  "https://example.org",
  "javascript:alert(1)",
  "QR-1\n",
  "x".repeat(129),
])("rejects non-token input %j", (code) =>
  expect(resolveScan("p", code, [entry]).status).toBe("invalid"),
);
it("distinguishes offline, duplicate and missing registry data", () => {
  expect(resolveScan("p", "QR-1", null).status).toBe("unavailable");
  expect(resolveScan("p", "QR-1", [entry, entry]).status).toBe("ambiguous");
  expect(resolveScan("p", "QR-1", [{ ...entry, assetId: "" }]).status).toBe(
    "missing",
  );
});
const row: Observation = {
  projectId: "p",
  sessionId: "s",
  evidenceId: "e",
  fileId: "f",
  mediaPath: "media/a.jpg",
  kind: "photo",
  assetId: "A",
  caseId: "C",
  locationId: "L",
  capturedAt: "2026-01-01T10:00:00Z",
  wgs84: null,
};
it.each(["assetId", "caseId", "locationId"] as const)(
  "orders across sessions by instant and preserves references for %s",
  (key) => {
    const earlier = {
      ...row,
      sessionId: "s2",
      evidenceId: "e2",
      fileId: "f2",
      capturedAt: "2026-01-01T11:00:00+03:00",
    };
    const source = Object.freeze([
      row,
      earlier,
      { ...row, projectId: "other" },
    ]);
    const result = history(source, "p", key, row[key]!);
    expect(result).toEqual([earlier, row]);
    expect(result[0]).toBe(earlier);
    expect(source[0]).toBe(row);
  },
);
it("does not assume a timezone", () =>
  expect(() =>
    history([{ ...row, capturedAt: "2026-01-01" }], "p", "assetId", "A"),
  ).toThrow());
