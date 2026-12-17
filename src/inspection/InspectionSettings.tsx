import type { Language } from "../plus/report";
import { t } from "../plus/i18n";
import { useState } from "react";
import { INSPECTION_SETTINGS_KEY, readInspectionSettings } from "./data";
export default function InspectionSettings({
  ar,
  language,
}: {
  ar: boolean;
  language: Language;
}) {
  const [settings, setSettings] = useState(readInspectionSettings);
  const [error, setError] = useState("");
  function updateSettings(next: typeof settings) {
    setSettings(next);
    try {
      localStorage.setItem(INSPECTION_SETTINGS_KEY, JSON.stringify(next));
      setError("");
    } catch {
      setError(
        language === "en" || ar
          ? ar
            ? "تعذر حفظ إعدادات التقرير. الإعدادات السابقة محفوظة."
            : "Report settings could not be saved. Existing saved settings have not been cleared."
          : t(language, "Task selection could not be saved."),
      );
    }
  }

  return (
    <section className="card">
      <div className="section-heading">
        <h2>{t(language, "Inspection report settings")}</h2>
      </div>
      <p className="subtext">
        {language === "en" || ar
          ? ar
            ? "بيانات مُعد التقرير."
            : "Preparer details for inspection reports."
          : t(language, "Prepared By")}
      </p>
      {(
        [
          ["preparedBy", t(language, "Prepared By")],
          ["jobTitle", t(language, "Job Title")],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          {label}
          <input
            dir="auto"
            maxLength={120}
            value={settings[key]}
            onChange={(e) =>
              updateSettings({ ...settings, [key]: e.target.value })
            }
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
