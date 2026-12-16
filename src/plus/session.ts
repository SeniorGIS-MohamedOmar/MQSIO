import type { RecordItem } from "../domain";
import type { Evidence, Pair } from "./evidence";
import { activityLabel } from "./i18n";
import type { Language } from "./report";
export type CaptureInfo = {
  session: string;
  phase?: "before" | "after";
  beforeId?: string;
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
  const after = new Map(
    items.filter((r) => r.plus?.beforeId).map((r) => [r.plus!.beforeId!, r.id]),
  );
  const pairs: Pair[] = items
    .filter((r) => r.plus?.phase === "before")
    .map((r) => ({ id: "pair-" + r.id, before: r.id, after: after.get(r.id) }));
  return { items, pairs };
}
export function readLocal<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("mqsio-plus-" + key) ?? "null") ??
      fallback
    );
  } catch {
    return fallback;
  }
}
export function storeLocal(key: string, value: unknown) {
  localStorage.setItem("mqsio-plus-" + key, JSON.stringify(value));
}
