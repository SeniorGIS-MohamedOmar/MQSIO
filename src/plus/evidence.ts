import type { Location, RecordItem } from "../domain";

export type Evidence = Readonly<
  RecordItem & { sessionId: string; activity?: string }
>;
export type Pair = Readonly<{
  id: string;
  before: string;
  after?: string;
  distance?: number | null;
  tolerance?: number;
  review?: boolean;
}>;
export function indexEvidence(
  items: readonly Evidence[],
  pairs: readonly Pair[],
) {
  const records = new Map<string, Evidence>(),
    links = new Map<string, Pair>(),
    ids = new Set<string>();
  for (const r of items) {
    if (
      !r.id.trim() ||
      records.has(r.id) ||
      !Number.isFinite(Date.parse(r.createdAt))
    )
      throw Error("Invalid evidence");
    records.set(r.id, r);
  }
  for (const p of pairs) {
    if (!p.id.trim() || ids.has(p.id)) throw Error("Invalid pair");
    ids.add(p.id);
    const start = records.get(p.before),
      end = p.after === undefined ? undefined : records.get(p.after);
    if (start && end && Date.parse(end.createdAt) < Date.parse(start.createdAt))
      throw Error("After precedes Before");

    for (const id of p.after === undefined ? [p.before] : [p.before, p.after]) {
      const r = records.get(id);
      if (!r || links.has(id) || r.project !== records.get(p.before)?.project)
        throw Error("Invalid association");
      links.set(id, p);
    }
  }
  return { records, links };
}
export function located(p: Location | null): p is Location {
  return (
    !!p &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
  );
}
export function assess(before: Evidence, after: Evidence, tolerance = 5) {
  if (!Number.isFinite(tolerance) || tolerance <= 0)
    throw Error("Invalid tolerance");
  if (
    before.project !== after.project ||
    before.id === after.id ||
    Date.parse(after.createdAt) < Date.parse(before.createdAt)
  )
    throw Error("Incompatible observations");
  const a = before.location,
    b = after.location;
  if (!located(a) || !located(b)) return { distance: null, review: true };
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  const distance = 12742017.6 * Math.asin(Math.sqrt(Math.min(1, h)));
  const uncertain =
    [a, b].some((p) => !Number.isFinite(p.accuracy) || p.accuracy < 0) ||
    distance + a.accuracy + b.accuracy > tolerance;
  return {
    distance,
    review: uncertain || !before.asset.trim() || before.asset !== after.asset,
  };
}
// The caller supplies a fresh snapshot and commits the result atomically in Standard.
export function associate(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  pairId: string,
  after: string,
  decision: "confirm" | "reviewed",
  tolerance = 5,
) {
  const { records, links } = indexEvidence(items, pairs);
  const p = pairs.find((x) => x.id === pairId),
    r = records.get(after);
  if (!p || p.after !== undefined || !r || links.has(after))
    throw Error("Unavailable evidence");
  const match = assess(records.get(p.before)!, r, tolerance);
  const ambiguous = pairs.some((other) => {
    if (other.id === pairId || other.after !== undefined) return false;
    const candidate = records.get(other.before)!;
    if (
      candidate.project !== r.project ||
      Date.parse(candidate.createdAt) > Date.parse(r.createdAt)
    )
      return false;
    const { distance } = assess(candidate, r, tolerance);
    return distance !== null && distance <= tolerance;
  });
  if (
    decision !== "reviewed" &&
    (decision !== "confirm" || match.review || ambiguous)
  )
    throw Error("Review required");
  return pairs.map((x) => (x === p ? { ...p, after } : x));
}

export interface Checklist {
  maxAccuracy?: number;
  required?: readonly {
    id: string;
    kind: "observation" | "document" | "inspection";
    done: boolean;
  }[];
  suspectImages?: ReadonlySet<string>;
}
export function validate(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  rules: Checklist = {},
) {
  indexEvidence(items, pairs);
  const issues: { id: string; kind: string }[] = [];
  for (const r of items) {
    const p = r.location;
    if (!located(p)) issues.push({ id: r.id, kind: "location" });
    else if (
      !Number.isFinite(p.accuracy) ||
      p.accuracy < 0 ||
      (rules.maxAccuracy !== undefined && p.accuracy > rules.maxAccuracy)
    )
      issues.push({ id: r.id, kind: "accuracy" });
    if (r.kind === "photo" && (!r.blob.size || rules.suspectImages?.has(r.id)))
      issues.push({ id: r.id, kind: "image-advisory" });
  }
  for (const p of pairs)
    if (!p.after) issues.push({ id: p.id, kind: "pending-after" });
  for (const x of rules.required ?? [])
    if (!x.done) issues.push({ id: x.id, kind: x.kind });
  return issues;
}
