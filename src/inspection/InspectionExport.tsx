import { readLocal } from "../plus/session";
import { selectedSignatories, type Signatory } from "../plus/report";
import { roleLabel } from "../plus/reportLabels";
import { Workbench } from "../plus/Workbench";
import type { Language } from "../plus/report";
import { t, activityLabel } from "../plus/i18n";
import { useEffect, useRef, useState } from "react";
import type { RecordItem } from "../domain";
import { readInspectionSettings, type InspectionFormat } from "./data";
import { defaults, type LogoChoices } from "./logos";
import { reportTitle, taskLabel, type Task } from "../standard";
interface Props {
  session: string;
  onCloseSession: () => void;
  language: Language;
  reportLanguage: Language;
  task: Task;
  ar: boolean;
  records: RecordItem[];
  day: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onDownload: (blob: Blob, name: string) => void;
}
export default function InspectionExport({
  session,
  onCloseSession,
  language,
  reportLanguage,
  task,
  ar,
  records,
  day,
  busy,
  onBusyChange,
  onDownload,
}: Props) {
  const [selected, setSelected] = useState({
    gulf: false,
    neom: false,
    consultant: false,
  });
  const [logos, setLogos] = useState<LogoChoices>(defaults);
  const valid = !!taskLabel(task, ar);
  const action =
    language !== "ar" && language !== "en"
      ? t(language, "Export Report")
      : ar
        ? "تصدير التقرير"
        : task.name === "Inspection"
          ? "Export Inspection Report"
          : "Export Report";
  const [format, setFormat] = useState<InspectionFormat>("xlsx");
  const [scope, setScope] = useState<"day" | "all">("day");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => control.current?.abort(), []);
  const count = records.filter(
    (r) => r.kind === "photo" && (scope === "all" || r.day === day),
  ).length;
  async function exportReport() {
    if (control.current) return;
    const abort = new AbortController();
    control.current = abort;
    setRunning(true);
    onBusyChange(true);
    setError("");
    setProgress(
      ar
        ? "جارٍ إعداد التقرير…"
        : task.name === "Inspection"
          ? "Preparing inspection report…"
          : "Preparing report…",
    );
    try {
      const { exportInspectionReport } = await import("./export");
      const result = await exportInspectionReport(
        records,
        scope === "all" ? { kind: "all" } : { kind: "day", day },
        format,
        readInspectionSettings(),
        {
          logos: {
            gulf: selected.gulf ? logos.gulf : "",
            consultant: selected.consultant ? logos.consultant : "",
            neom: selected.neom ? logos.neom : "",
          },
          task,
          notes: Object.fromEntries(
            records.map((r) => [r.id, readLocal("note-" + r.id, "")]),
          ),
          signatures: selectedSignatories(
            readLocal<Signatory[]>("signatures", []),
          ).map(
            (s) =>
              roleLabel(reportLanguage, s.role) +
              " · " +
              s.name +
              (s.signatureArea ? "  __________" : ""),
          ),
          ar: reportLanguage === "ar" || reportLanguage === "ur",
          language: reportLanguage,
          signal: abort.signal,
          onProgress: setProgress,
        },
      );
      onDownload(result.blob, result.filename);
      setProgress(
        (result.missingLogo
          ? language === "en" || ar
            ? ar
              ? "تم تخطي شعار غير متاح. "
              : "Unavailable logo skipped. "
            : t(language, "Unavailable")
          : "") +
          (ar
            ? `تم تصدير ${result.count} صورة. ${result.warnings.length ? `عدد الصور دون إحداثيات UTM: ${result.warnings.length}` : ""}`
            : `${result.count} photographs exported.${result.warnings.length ? ` ${result.warnings.length} photographs have no UTM fix; coordinate cells are blank.` : ""}`),
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        setProgress(
          language === "en" || ar
            ? ar
              ? "أُلغي تصدير التقرير."
              : "Report export cancelled."
            : t(language, "Cancel"),
        );
      else {
        setProgress("");
        setError(
          ar
            ? "تعذر تصدير التقرير. تحقق من الصور وحاول تصدير يوم واحد. لم تتغير السجلات."
            : error instanceof Error
              ? error.message
              : "Report export failed. Try a report for one day.",
        );
      }
    } finally {
      control.current = null;
      setRunning(false);
      onBusyChange(false);
    }
  }
  return (
    <section className="inspection-export" aria-label={action}>
      <h3>{action}</h3>
      <p className="subtext">
        {reportLanguage === "en" || reportLanguage === "ar"
          ? reportTitle(task, reportLanguage === "ar")
          : activityLabel(reportLanguage, task)}{" "}
        ·{" "}
        {language === "en" || ar
          ? ar
            ? "الصور المختومة فقط"
            : "stamped photographs only"
          : t(language, "Photo")}
      </p>
      <div className="report-options">
        <label>
          {t(language, "Report format")}
          <select
            value={format}
            disabled={busy}
            onChange={(e) => setFormat(e.target.value as InspectionFormat)}
          >
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="docx">Word (.docx)</option>
          </select>
        </label>
        <label>
          {t(language, "Report records")}
          <select
            value={scope}
            disabled={busy}
            onChange={(e) => setScope(e.target.value as "day" | "all")}
          >
            <option value="day">
              {t(language, "Selected day")} ({day})
            </option>
            <option value="all">{t(language, "All available records")}</option>
          </select>
        </label>
      </div>
      <p className="note">
        {count}{" "}
        {language === "en" || ar
          ? ar
            ? "صورة · يمكن تعديل بيانات المُعد في إعدادات التقرير."
            : "photographs · Prepared By and Job Title are editable in report settings."
          : t(language, "Photo")}
      </p>
      <details className="logo-options">
        <summary>{t(language, "Report logos (optional)")}</summary>
        {(["gulf", "consultant", "neom"] as const).map((key) => {
          const label = {
            gulf: t(language, "Company"),
            consultant: t(language, "Consultant"),
            neom: t(language, "Owner"),
          }[key];
          return (
            <div key={key}>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={selected[key]}
                  onChange={(e) =>
                    setSelected({ ...selected, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
              <input
                type="file"
                aria-label={
                  label +
                  (language === "en" || ar
                    ? ar
                      ? " — رفع شعار"
                      : " logo file"
                    : t(language, "Logo files"))
                }
                disabled={busy}
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setLogos({ ...logos, [key]: file });
                    setSelected({ ...selected, [key]: true });
                  }
                  e.target.value = "";
                }}
              />
              {typeof logos[key] !== "string" && (
                <small>{logos[key].name}</small>
              )}
            </div>
          );
        })}
        <small>
          {language === "en" || ar
            ? ar
              ? "اختر ملفًا محليًا لكل شعار. تُحفظ الاختيارات حتى مغادرة السجلات."
              : "Choose local files. Selections last until you leave Records."
            : t(language, "Logo files")}{" "}
          PNG / JPEG · 10 MB
        </small>
      </details>
      <button
        className="primary export"
        onClick={exportReport}
        disabled={busy || !count || !valid}
      >
        {action}
      </button>
      {running && (
        <button
          className="report-cancel"
          onClick={() => control.current?.abort()}
        >
          {language === "en" || ar
            ? ar
              ? "إلغاء التصدير"
              : "Cancel report export"
            : t(language, "Cancel")}
        </button>
      )}
      <p className="report-progress" aria-live="polite">
        {language === "en" || ar
          ? progress
          : running
            ? t(language, "Waiting") + "…"
            : progress
              ? t(language, "Export") + " · " + count
              : ""}
      </p>
      {error && (
        <p className="report-error" role="alert">
          {language === "en" || ar
            ? error
            : t(language, "Error") + " · " + t(language, "Export Report")}
        </p>
      )}
      <Workbench
        session={session}
        onCloseSession={onCloseSession}
        language={language}
        reportLanguage={reportLanguage}
        records={records}
        day={day}
        scope={scope}
        task={task}
        busy={busy || !valid}
        onBusyChange={onBusyChange}
        onDownload={onDownload}
        logos={{
          gulf: selected.gulf ? logos.gulf : "",
          neom: selected.neom ? logos.neom : "",
          consultant: selected.consultant ? logos.consultant : "",
        }}
      />
    </section>
  );
}
