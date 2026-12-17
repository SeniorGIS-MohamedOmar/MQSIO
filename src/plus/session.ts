import type { RecordItem } from "../domain";
import { assess, type Evidence, type Pair } from "./evidence";
import { t, activityLabel } from "./i18n";
import type { Language } from "./report";
export type CaptureInfo = {
  session: string;
  phase?: "before" | "after";
  beforeId?: string;
  tolerance?: number;
  reviewed?: boolean;
  label?: string;
};
export function evidence(r: RecordItem, language: Language): Evidence {
  return {
    ...r,
    sessionId: r.plus?.session ?? "legacy:" + r.id,
    activity: activityLabel(language, r.task),
  };
}
export function sessionData(
  records: readonly RecordItem[],
  language: Language,
) {
  const items = records.map((r) => evidence(r, language));
  const byId = new Map(items.map((r) => [r.id, r]));
  const after = new Map(
    items.filter((r) => r.plus?.beforeId).map((r) => [r.plus!.beforeId!, r.id]),
  );
  const pairs: Pair[] = items
    .filter((r) => r.plus?.phase === "before")
    .map((r) => {
      const id = after.get(r.id),
        end = id ? byId.get(id) : undefined;
      const pair = { id: "pair-" + r.id, before: r.id, after: id };
      if (!end) return pair;
      const tolerance = end.plus?.tolerance ?? 5;
      const match = assess(r, end, tolerance);
      return {
        ...pair,
        distance: match.distance,
        tolerance,
        review: match.review || end.plus?.reviewed,
      };
    });
  return { items, pairs };
}
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(
      localStorage.getItem("mqsio-plus-" + key) ?? "null",
    );
    if (typeof value !== typeof fallback || value === null) return fallback;
    if (key === "signatures") {
      const roles = [
        "prepared",
        "reviewed",
        "engineer",
        "consultant",
        "manager",
        "approved",
      ];
      if (
        !Array.isArray(value) ||
        value.length !== roles.length ||
        value.some(
          (s, i) =>
            s?.role !== roles[i] ||
            typeof s.name !== "string" ||
            typeof s.selected !== "boolean" ||
            typeof s.signatureArea !== "boolean",
        )
      )
        return fallback;
    }
    return value as T;
  } catch {
    return fallback;
  }
}
export function storeLocal(key: string, value: unknown) {
  localStorage.setItem("mqsio-plus-" + key, JSON.stringify(value));
}

export function comparisonStatus(pair: Pair, language: Language) {
  if (!pair.after) return "";
  return [
    t(language, "Linked"),
    t(language, "Distance") +
      " " +
      (pair.distance == null
        ? t(language, "Unavailable")
        : pair.distance.toFixed(2) + " m"),
    pair.tolerance ? t(language, "Tolerance (m)") + " " + pair.tolerance : "",
    pair.review ? "⚠ " + t(language, "Review required") : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
