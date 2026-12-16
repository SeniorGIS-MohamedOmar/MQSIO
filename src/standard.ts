import { languages } from "./plus/report";
import { deviceLanguage } from "./plus/i18n";
export const tasks = {
  Inspection: "تفتيش",
  Documentation: "توثيق",
  Monitoring: "مراقبة",
  Assessment: "تقييم",
  Survey: "مسح",
  Maintenance: "صيانة",
  Other: "أخرى — مهمة مخصصة",
};
export type Task = { name: keyof typeof tasks; custom: string };
export const taskKey = "mqsio-field-task";
export function readTask(): Task {
  try {
    const saved = JSON.parse(localStorage.getItem(taskKey) || "null");
    if (
      saved &&
      typeof saved.name === "string" &&
      Object.hasOwn(tasks, saved.name) &&
      typeof saved.custom === "string"
    )
      return { name: saved.name, custom: saved.custom.slice(0, 60) };
  } catch {
    /* Storage is optional. */
  }
  return { name: "Inspection", custom: "" };
}
export function taskLabel(task: Task, ar: boolean) {
  if (task.name === "Other") return task.custom.trim();
  return ar ? tasks[task.name] : task.name;
}
export function reportTitle(task?: Task, ar = false) {
  if (!task || task.name === "Inspection")
    return ar ? "التفتيش الدوري على السياج" : "Periodic Fence Inspection";
  const label = taskLabel(task, ar);
  return ar ? "تقرير " + label : label + " Report";
}
export const languageKey = "mqsio-language";
export function savedLanguage() {
  try {
    const value = localStorage.getItem(languageKey);
    return languages.find((l) => l === value) ?? null;
  } catch {
    /* Confirm for this session. */
  }
  return null;
}
export function initialLanguage() {
  return savedLanguage() ?? deviceLanguage(navigator.language);
}
