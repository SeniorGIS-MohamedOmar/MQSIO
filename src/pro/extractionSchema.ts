// PRO-006 schema contract only. No model, media decoding, storage or network calls.
export const fieldTypes = ["text", "number", "date", "time", "boolean", "coordinates", "category", "imageReference", "videoReference", "evidenceReference"] as const;
export type FieldType = (typeof fieldTypes)[number];
export type Column = Readonly<{
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  unit?: string;
  description?: string;
  instruction?: string;
  categories?: readonly string[];
}>;
export type ExtractionSchema = Readonly<{
  id: string;
  name: string;
  rowMeaning: string;
  columns: readonly Column[];
}>;
export type SchemaIssue = Readonly<{ path: string; message: string }>;
const validId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(value) &&
  !["constructor","prototype","__proto__"].includes(value);
const nonblank = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
export function validateSchema(schema: ExtractionSchema): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  const add = (path: string, message: string) => issues.push({path,message});
  if (!validId(schema.id)) add("id","Invalid schema identity");
  if (!nonblank(schema.name)) add("name","Name required");
  if (!nonblank(schema.rowMeaning)) add("rowMeaning","Define what each row represents");
  if (!Array.isArray(schema.columns) || schema.columns.length === 0) {
    add("columns","At least one column required");
    return issues;
  }
  const ids = new Set<string>();
  schema.columns.forEach((column: Column, i: number) => {
    const p = "columns." + i;
    if (!column || typeof column !== "object") {
      add(p,"Invalid column");
      return;
    }
    if (!validId(column.id)) add(p+".id","Invalid column identity");
    else if (ids.has(column.id)) add(p+".id","Duplicate column identity");
    ids.add(column.id);
    if (!nonblank(column.label)) add(p+".label","Label required");
    if (!fieldTypes.includes(column.type)) add(p+".type","Unsupported field type");
    if (typeof column.required !== "boolean") add(p+".required","Expected boolean");
    for (const key of ["unit","description","instruction"] as const) {
      if (column[key] !== undefined && typeof column[key] !== "string") add(p+"."+key,"Expected text");
    }
    if (column.type === "category") {
      if (!Array.isArray(column.categories) || !column.categories.length ||
          !column.categories.every(nonblank) ||
          new Set(column.categories.map((x: string) => x.trim())).size !== column.categories.length)
        add(p+".categories","Expected distinct nonempty categories");
    } else if (column.categories !== undefined) add(p+".categories","Categories only apply to category fields");
  });
  return issues;
}
export function assertValidSchema(schema: ExtractionSchema): void {
  const issues = validateSchema(schema);
  if (issues.length) throw Error(issues.map(x => x.path + ": " + x.message).join("; "));
}
