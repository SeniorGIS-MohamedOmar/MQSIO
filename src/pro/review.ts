import {
  assertValidSchema,
  type Column,
  type ExtractionSchema,
} from "./extractionSchema";
type Source = Readonly<{
  fileId: string;
  evidenceId: string;
  kind: "photo" | "video";
  seconds?: number;
  frame?: number;
}>;
type Value = string | boolean | number | readonly [number, number] | null;
type Origin =
  | "observed"
  | "ocr"
  | "metadata"
  | "inferred"
  | "missing"
  | "unreadable"
  | "manual";
export type Candidate = Readonly<{
  columnId: string;
  value: Value;
  origin: Origin;
  sources: readonly Source[];
  uncertain: boolean;
  method?: string;
  version?: string;
  processedAt?: string;
}>;
type Decision = Readonly<{
  actor: string;
  at: string;
  action: "confirm" | "correct" | "reject";
  value: Value;
}>;
export type Cell = Readonly<{
  original: Candidate;
  history: readonly Decision[];
}>;
export type Row = Readonly<{ id: string; cells: readonly Cell[] }>;

function valid(c: Column, v: Value, sources: readonly Source[]) {
  if (v === null) return !c.required;
  switch (c.type) {
    case "boolean":
      return typeof v === "boolean";
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "coordinates":
      return (
        Array.isArray(v) &&
        v.length === 2 &&
        Number.isFinite(v[0]) &&
        Number.isFinite(v[1]) &&
        Math.abs(v[0]) <= 180 &&
        Math.abs(v[1]) <= 90
      );
    case "category":
      return typeof v === "string" && c.categories?.includes(v);
    case "date":
      return (
        typeof v === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v
      );
    case "time":
      return (
        typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v)
      );
    case "text":
      return typeof v === "string" && v.trim().length > 0;
    case "imageReference":
      return sources.some((s) => s.kind === "photo" && s.fileId === v);
    case "videoReference":
      return sources.some((s) => s.kind === "video" && s.fileId === v);
    case "evidenceReference":
      return sources.some((s) => s.evidenceId === v);
  }
}
function checkSource(original: Candidate) {
  if (!original.sources.length) throw Error("Missing evidence provenance");
  for (const s of original.sources) {
    if (
      !s.fileId.trim() ||
      !s.evidenceId.trim() ||
      !["photo", "video"].includes(s.kind)
    )
      throw Error("Invalid source");
    if (
      s.seconds !== undefined &&
      (s.kind !== "video" || !Number.isFinite(s.seconds) || s.seconds < 0)
    )
      throw Error("Invalid video time");
    if (
      s.frame !== undefined &&
      (s.kind !== "video" || !Number.isSafeInteger(s.frame) || s.frame < 0)
    )
      throw Error("Invalid frame");
  }
  if (
    ["missing", "unreadable"].includes(original.origin) &&
    original.value !== null
  )
    throw Error("Unavailable value must be null");
}
function checkActor(actor: string, at: string, previous?: string) {
  if (
    !actor.trim() ||
    !Number.isFinite(Date.parse(at)) ||
    !/(Z|[+-]\d\d:\d\d)$/.test(at) ||
    (previous && Date.parse(previous) > Date.parse(at))
  )
    throw Error("Invalid review attribution");
}
export function decide(
  cell: Cell,
  actor: string,
  at: string,
  decision:
    { action: "correct"; value: Value } | { action: "confirm" | "reject" },
): Cell {
  checkSource(cell.original);
  const last = cell.history.at(-1);
  checkActor(actor, at, last?.at);
  const value =
    decision.action === "correct"
      ? decision.value
      : decision.action === "reject"
        ? null
        : last
          ? last.value
          : cell.original.value;
  return structuredClone({
    original: cell.original,
    history: [...cell.history, { actor, at, action: decision.action, value }],
  });
}
// Emit a detached, source-linked snapshot only after explicit review of every field.
export function approveDataset(
  schema: ExtractionSchema,
  rows: readonly Row[],
  actor: string,
  at: string,
) {
  assertValidSchema(schema);
  if (!rows.length) throw Error("Empty dataset");
  checkActor(actor, at);
  const ids = new Set<string>();
  const records = rows.map((row) => {
    if (!row.id.trim() || ids.has(row.id))
      throw Error("Duplicate or missing row ID");
    ids.add(row.id);
    const cells = new Map(
      row.cells.map((cell) => [cell.original.columnId, cell]),
    );
    if (cells.size !== schema.columns.length || row.cells.length !== cells.size)
      throw Error("Schema mismatch");
    const values = schema.columns.map((column) => {
      const cell = cells.get(column.id);
      if (!cell?.history.length) throw Error("Pending human review");
      checkSource(cell.original);
      let value = cell.original.value;
      let previous: string | undefined;
      for (const step of cell.history) {
        checkActor(step.actor, step.at, previous);
        if (step.action === "confirm") {
          if (JSON.stringify(step.value) !== JSON.stringify(value))
            throw Error("Changed without correction");
        } else if (step.action === "reject") {
          if (step.value !== null) throw Error("Rejected value must be null");
        } else if (step.action !== "correct") throw Error("Invalid decision");
        previous = step.at;
        value = step.value;
      }
      checkActor(actor, at, previous);
      if (!valid(column, value, cell.original.sources))
        throw Error("Invalid reviewed value for " + column.id);
      return value;
    });
    return { id: row.id, values, cells: row.cells };
  });
  return structuredClone({
    schema,
    records,
    approvedBy: actor,
    approvedAt: at,
  });
}
// CSV is a tabular derivative. Keep the full snapshot alongside it for provenance.
export function reviewedExport(...args: Parameters<typeof approveDataset>) {
  const snapshot = approveDataset(...args);
  const quote = (v: Value) => {
    const raw =
      v === null ? "" : Array.isArray(v) ? JSON.stringify(v) : String(v);
    const safe =
      typeof v === "string" && /^[\s\uFEFF]*[=+@-]/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const lines = [
    ["Row ID", ...snapshot.schema.columns.map((c) => c.label)],
    ...snapshot.records.map((r) => [r.id, ...r.values]),
  ];
  return {
    csv: lines.map((line) => line.map(quote).join(",")).join("\r\n"),
    audit: JSON.stringify(snapshot),
  };
}
