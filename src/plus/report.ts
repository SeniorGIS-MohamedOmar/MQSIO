import type { Evidence } from "./evidence";
export const languages = [
  "ar",
  "en",
  "fr",
  "es",
  "de",
  "it",
  "pt",
  "ru",
  "zh-Hans",
  "ja",
  "tr",
  "hi",
  "ur",
  "id",
  "sw",
] as const;
export type Language = (typeof languages)[number];
export type Preference =
  { mode: "app" } | { mode: "fixed"; language: Language };
export function reportLocale(app: Language, pref: Preference) {
  const language = pref.mode === "fixed" ? pref.language : app;
  return {
    language,
    dir: language === "ar" || language === "ur" ? "rtl" : "ltr",
  };
}
export function groupReport(
  items: readonly Evidence[],
  by: "project" | "asset" | "activity" | "kind" | "location",
) {
  const groups = new Map<string, Evidence[]>();
  for (const r of [...items].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )) {
    const key =
      by === "location"
        ? r.location
          ? [r.location.latitude, r.location.longitude].join(",")
          : ""
        : (r[by] ?? "");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  return groups;
}
export interface Signatory {
  role:
    | "prepared"
    | "reviewed"
    | "engineer"
    | "consultant"
    | "manager"
    | "approved";
  name: string;
  selected: boolean;
  signatureArea: boolean;
}
export function selectedSignatories(rows: readonly Signatory[]) {
  return rows
    .filter((r) => r.selected && r.name.trim())
    .map(({ role, name, signatureArea }) => ({ role, name, signatureArea }));
}
