import {
  assertValidSchema,
  type Column,
  type ExtractionSchema,
} from "./extractionSchema";
import type { Row } from "./review";

type Edit<T> =
  | { action: "add"; item: T }
  | { action: "replace"; item: T }
  | { action: "remove"; id: string }
  | { action: "move"; id: string; index: number };

function edit<T extends { id: string }>(
  original: readonly T[],
  operation: Edit<T>,
) {
  const items = [...original];
  const id = "item" in operation ? operation.item.id : operation.id;
  if (!id.trim() || new Set(items.map((v) => v.id)).size !== items.length)
    throw Error("Invalid identities");
  const index = items.findIndex((v) => v.id === id);
  if (operation.action === "add") {
    if (index !== -1) throw Error("Duplicate identity");
    items.push(structuredClone(operation.item));
  } else {
    if (index === -1) throw Error("Unknown identity");
    if (operation.action === "replace")
      items[index] = structuredClone(operation.item);
    else if (operation.action === "remove") items.splice(index, 1);
    else {
      if (
        !Number.isInteger(operation.index) ||
        operation.index < 0 ||
        operation.index >= items.length
      )
        throw Error("Invalid position");
      const [item] = items.splice(index, 1);
      items.splice(operation.index, 0, item);
    }
  }
  return items;
}
// Schema drafts may be incomplete until preview. Keep edits separate from any approved snapshot.
export function editColumns(
  schema: ExtractionSchema,
  operation: Edit<Column>,
): ExtractionSchema {
  return { ...schema, columns: edit(schema.columns, operation) };
}
export function preview(schema: ExtractionSchema) {
  assertValidSchema(schema);
  return {
    name: schema.name,
    rowMeaning: schema.rowMeaning,
    columns: structuredClone(schema.columns),
    rows: [],
  };
}
// Corrections to existing cells go through decide() so replacing a whole row cannot erase review history.
export function editRows(
  rows: readonly Row[],
  operation: Exclude<Edit<Row>, { action: "replace" }>,
) {
  return edit(rows, operation);
}
