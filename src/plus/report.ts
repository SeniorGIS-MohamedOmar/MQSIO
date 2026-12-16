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

const status: Record<Language, [string, string, string]> = {
  ar: ["قبل", "بعد", "بانتظار توثيق ما بعد"],
  en: ["Before", "After", "Pending After"],
  fr: ["Avant", "Après", "En attente du relevé après"],
  es: ["Antes", "Después", "Pendiente de registro posterior"],
  de: ["Vorher", "Nachher", "Nachher-Aufnahme ausstehend"],
  it: ["Prima", "Dopo", "In attesa della documentazione successiva"],
  pt: ["Antes", "Depois", "Registro posterior pendente"],
  ru: ["До", "После", "Ожидается фиксация после"],
  "zh-Hans": ["之前", "之后", "待补充后续记录"],
  ja: ["前", "後", "事後記録待ち"],
  tr: ["Önce", "Sonra", "Sonraki kayıt bekleniyor"],
  hi: ["पहले", "बाद में", "बाद का रिकॉर्ड लंबित"],
  ur: ["پہلے", "بعد میں", "بعد کا ریکارڈ زیر التوا ہے"],
  id: ["Sebelum", "Sesudah", "Menunggu dokumentasi sesudah"],
  sw: ["Kabla", "Baada", "Inasubiri rekodi ya baada"],
};
export function observationLabels(language: Language) {
  const [before, after, pending] = status[language];
  return { language, before, after, pending };
}
const key = "mqsio-plus-report-language";
export function savePreference(
  storage: Pick<Storage, "setItem">,
  pref: Preference,
) {
  storage.setItem(key, pref.mode === "fixed" ? pref.language : "app");
}
export function loadPreference(storage: Pick<Storage, "getItem">): Preference {
  const saved = storage.getItem(key);
  const language = languages.find((l) => l === saved);
  return language ? { mode: "fixed", language } : { mode: "app" };
}
