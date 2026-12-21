import { expect, it } from "vitest";
import { editColumns, editRows, preview } from "./builder";
import type { ExtractionSchema, Column } from "./extractionSchema";
const draft: ExtractionSchema = {
  name: "Equipment",
  id: "equipment",
  rowMeaning: "One item",
  columns: [],
};
const column: Column = {
  id: "model",
  label: "Model",
  required: true,
  type: "text",
};
it("edits a draft and previews definitions without project data", () => {
  expect(() => preview(draft)).toThrow();
  const a = editColumns(draft, { action: "add", item: column });
  const b = editColumns(a, {
    action: "add",
    item: { ...column, id: "serial" },
  });
  const c = editColumns(b, {
    action: "replace",
    item: { ...column, id: "serial", label: "Serial number" },
  });
  const d = editColumns(c, { action: "move", id: "serial", index: 0 });
  expect(preview(d).columns.map((v) => v.label)).toEqual([
    "Serial number",
    "Model",
  ]);
  expect(preview(d).rows).toEqual([]);
  expect(editColumns(d, { action: "remove", id: "serial" })).toEqual(a);
  expect(draft.columns).toEqual([]);
});
it("edits a working list without deleting original records", () => {
  const a = { id: "a", cells: [] };
  const b = { id: "b", cells: [] };
  const original = Object.freeze([a]);
  const rows = editRows(original, { action: "add", item: b });
  const moved = editRows(rows, { action: "move", id: "b", index: 0 });
  expect(moved).toEqual([b, a]);
  expect(editRows(moved, { action: "remove", id: "a" })).toEqual([b]);
  expect(original[0]).toBe(a);
  expect(() => editRows(rows, { action: "add", item: b })).toThrow();
  expect(() => editRows(rows, { action: "move", id: "a", index: 5 })).toThrow();
  expect(() => editRows(rows, { action: "remove", id: "unknown" })).toThrow();
});
