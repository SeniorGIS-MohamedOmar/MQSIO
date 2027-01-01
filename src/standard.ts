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
export type Language = "ar" | "en";
export const languageKey = "mqsio-language";
export function savedLanguage(): Language | null {
  try {
    const value = localStorage.getItem(languageKey);
    if (value === "ar" || value === "en") return value;
  } catch {
    /* Confirm for this session. */
  }
  return null;
}
export function initialLanguage(): Language {
  return (
    savedLanguage() ?? (/^ar(-|$)/i.test(navigator.language) ? "ar" : "en")
  );
}

/** Dates and times follow the app language. The device language could be a different one. */
export function calendarDate(date: Date, ar: boolean) {
  return date.toLocaleDateString(
    ar ? "ar-EG-u-ca-gregory-nu-latn" : "en-GB-u-ca-gregory-nu-latn",
    { day: "numeric", month: ar ? "long" : "short", year: "numeric" },
  );
}
export function clock(date: Date, ar: boolean) {
  return date.toLocaleTimeString(ar ? "ar-EG-u-nu-latn" : "en-US-u-nu-latn", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
