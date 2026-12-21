import { it, expect } from "vitest";
import { templates, templateFile, readTemplate } from "./templates";
import { decide, reviewedExport, type Cell } from "./review";
import type { FieldType, ExtractionSchema } from "./extractionSchema";
const at = "2026-12-16T12:00:00Z";
const source = {
  fileId: "v",
  evidenceId: "e",
  kind: "video",
  seconds: 0,
  frame: 0,
} as const;
const start: Cell = {
  original: {
    columnId: "c",
    value: null,
    origin: "unreadable",
    uncertain: true,
    sources: [source, { fileId: "i", kind: "photo", evidenceId: "p" }],
  },
  history: [],
};
const corrected = (value: Cell["original"]["value"]) =>
  decide(start, "reviewer", at, { action: "correct", value });
const schema = (type: FieldType): ExtractionSchema => ({
  id: "test",
  name: "تجربة",
  rowMeaning: "One unit",
  columns: [
    {
      id: "c",
      label: "Field",
      required: true,
      type,
      ...(type === "category" ? { categories: ["a"] } : {}),
    },
  ],
});
const run = (type: FieldType, cell: Cell) =>
  reviewedExport(schema(type), [{ id: "1", cells: [cell] }], "owner", at);
it("round trips all eight templates without sharing edits", () => {
  const library = templates();
  expect(library).toHaveLength(8);
  for (const t of library) expect(readTemplate(templateFile(t))).toEqual(t);
  expect(templates()[0].columns).not.toBe(library[0].columns);
  expect(() => readTemplate('{"version":2}')).toThrow();
  expect(() => readTemplate('{"version":1,"schema":{"columns":[]}}')).toThrow();
});
it.each([
  ["number", 0, "0"],
  ["boolean", false, "false"],
  ["text", "نص", " "],
  ["date", "2024-02-29", "2025-02-29"],
  ["time", "23:59:59", "24:00"],
  ["category", "a", "b"],
  ["imageReference", "i", "v"],
  ["videoReference", "v", "i"],
  ["evidenceReference", "e", "not-known"],
  ["coordinates", [180, -90], [0, 91]],
] as const)("checks %s with typed reviewed values", (type, value, bad) => {
  expect(
    JSON.parse(run(type, corrected(value)).audit).records[0].values[0],
  ).toEqual(value);
  expect(() => run(type, corrected(bad))).toThrow();
});
it("blocks pending, rejected required, and untraceable values", () => {
  expect(() => run("text", start)).toThrow();
  expect(() =>
    run("text", decide(corrected("x"), "r", at, { action: "reject" })),
  ).toThrow();
  for (const sources of [
    [],
    [{ ...source, seconds: -1 }],
    [{ ...source, kind: "photo" as const }],
  ]) {
    expect(() =>
      run("text", {
        ...corrected("ok"),
        original: { ...start.original, sources },
      }),
    ).toThrow();
  }
});
it("retains corrections and safe CSV without changing original evidence", () => {
  const first = corrected(" =1+2");
  const cell = decide(first, "r", at, { action: "confirm" });
  const { csv, audit } = run("text", cell);
  expect(csv).toContain("' =1+2");
  const record = JSON.parse(audit).records[0];
  expect(record.values).toEqual([" =1+2"]);
  expect(record.cells[0]).toEqual(cell);
  expect(start.history).toEqual([]);
  expect(first.history).toHaveLength(1);
  expect(() =>
    decide(first, "r", "2025-01-01T00:00:00Z", { action: "reject" }),
  ).toThrow();
});
it("preserves manual row order and rejects duplicate rows", () => {
  const row = { id: "b", cells: [corrected("item")] };
  const exportRows = (id: string) =>
    reviewedExport(schema("text"), [row, { ...row, id }], "owner", at);
  expect(exportRows("a").csv.split("\r\n")[1]).toBe('"b","item"');
  expect(() => exportRows("b")).toThrow();
});
