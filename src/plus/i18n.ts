import { languages, type Language } from "./report";
import { taskLabel, roleLabel, type TaskKey } from "./reportLabels";
import type { Task } from "../standard";
import rows from "./translations.txt?raw";
export const names: Record<Language, string> = {
  ar: "العربية",
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  ru: "Русский",
  "zh-Hans": "简体中文",
  ja: "日本語",
  tr: "Türkçe",
  hi: "हिन्दी",
  ur: "اردو",
  id: "Bahasa Indonesia",
  sw: "Kiswahili",
};
const catalog = new Map(
  rows
    .trim()
    .split("\n")
    .map((line) => {
      const [en, ar, ...rest] = line.trim().split("|");
      return [en, [ar, en, ...rest]];
    }),
);
export function t(l: Language, key: string) {
  if (key === "Prepared By" || key === "Consultant")
    return roleLabel(l, key === "Consultant" ? "consultant" : "prepared");
  return catalog.get(key)?.[languages.indexOf(l)] ?? key;
}
export function activityLabel(l: Language, task?: Task) {
  return taskLabel(
    l,
    (task?.name ?? "Inspection").toLowerCase() as TaskKey,
    task?.custom,
  );
}
export function deviceLanguage(locale: string): Language {
  const tag = locale.toLowerCase().replaceAll("_", "-");
  if (/^zh($|-hans|-cn|-sg)/.test(tag)) return "zh-Hans";
  return languages.find((l) => l === tag.split("-")[0]) ?? "en";
}
