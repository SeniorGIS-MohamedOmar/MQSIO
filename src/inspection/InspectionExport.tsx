import { useEffect, useRef, useState } from "react";
import type { RecordItem } from "../domain";
import { readInspectionSettings, type InspectionFormat } from "./data";
import type { LogoChoices } from "./logos";
import { reportTitle, taskLabel, type Task } from "../standard";
interface Props {
  task: Task;
  ar: boolean;
  records: RecordItem[];
  day: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onDownload: (blob: Blob, name: string) => void;
}
export default function InspectionExport({
  task,
  ar,
  records,
  day,
  busy,
  onBusyChange,
  onDownload,
}: Props) {
  const [selected, setSelected] = useState({
    company: false,
    owner: false,
    consultant: false,
  });
  const [logos, setLogos] = useState<LogoChoices>({});
  const files = useRef<Record<string, HTMLInputElement | null>>({});
  const valid = !!taskLabel(task, ar);
  const action = ar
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
  useEffect(() => {
    // Results shown earlier are in the previous language.
    setProgress("");
    setError("");
  }, [ar]);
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
    let toolLoaded = false;
    setProgress(
      ar
        ? "جارٍ إعداد التقرير…"
        : task.name === "Inspection"
          ? "Preparing inspection report…"
          : "Preparing report…",
    );
    try {
      // After an update the open page can refer to report files that no longer exist.
      const { exportInspectionReport } = await import("./export").catch(
        (cause) => {
          throw new Error(
            ar
              ? "تعذر تحميل أداة التقارير. اتصل بالإنترنت وأعد فتح MQSIO ثم حاول مجددًا. لم تتغير السجلات."
              : "The report tool could not load. Connect to the Internet, reopen MQSIO and try again. Your records are unchanged.",
            { cause },
          );
        },
      );
      toolLoaded = true;
      const result = await exportInspectionReport(
        records,
        scope === "all" ? { kind: "all" } : { kind: "day", day },
        format,
        readInspectionSettings(),
        {
          logos: {
            company: selected.company ? logos.company : undefined,
            consultant: selected.consultant ? logos.consultant : undefined,
            owner: selected.owner ? logos.owner : undefined,
          },
          task,
          ar,
          signal: abort.signal,
          onProgress: setProgress,
        },
      );
      onDownload(result.blob, result.filename);
      setProgress(
        (result.missingLogo
          ? ar
            ? "تم تخطي شعار غير متاح. "
            : "Unavailable logo skipped. "
          : "") +
          (ar
            ? `تم تصدير ${result.count} صورة. ${result.warnings.length ? `عدد الصور دون إحداثيات UTM: ${result.warnings.length}` : ""}`
            : `${result.count} photographs exported.${result.warnings.length ? ` ${result.warnings.length} photographs have no UTM fix; coordinate cells are blank.` : ""}`),
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        setProgress(ar ? "أُلغي تصدير التقرير." : "Report export cancelled.");
      else {
        setProgress("");
        setError(
          ar && toolLoaded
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
        {reportTitle(task, ar)} ·{" "}
        {ar ? "الصور المختومة فقط" : "stamped photographs only"}
      </p>
      <div className="report-options">
        <label>
          {ar ? "صيغة التقرير" : "Report format"}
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
          {ar ? "سجلات التقرير" : "Report records"}
          <select
            value={scope}
            disabled={busy}
            onChange={(e) => setScope(e.target.value as "day" | "all")}
          >
            <option value="day">
              {ar ? "اليوم المحدد" : "Selected day"} ({day})
            </option>
            <option value="all">
              {ar ? "كل السجلات المتاحة" : "All available records"}
            </option>
          </select>
        </label>
      </div>
      <p className="note">
        {count}{" "}
        {ar
          ? "صورة · يمكن تعديل بيانات المُعد في إعدادات التقرير."
          : "photographs · Prepared By and Job Title are editable in report settings."}
      </p>
      <details className="logo-options">
        <summary>
          {ar ? "شعارات التقرير (اختيارية)" : "Report logos (optional)"}
        </summary>
        {(["company", "consultant", "owner"] as const).map((key) => {
          const label = {
            company: ar ? "الشركة" : "Company",
            consultant: ar ? "الاستشاري" : "Consultant",
            owner: ar ? "المالك" : "Owner",
          }[key];
          return (
            <div key={key}>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={selected[key]}
                  onChange={(e) => {
                    // An empty slot opens its file picker instead of exporting without a logo.
                    if (e.target.checked && !logos[key])
                      files.current[key]?.click();
                    else setSelected({ ...selected, [key]: e.target.checked });
                  }}
                />
                {label}
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => files.current[key]?.click()}
              >
                {ar ? "اختيار ملف" : "Choose file"}
              </button>
              {/* Hidden: browsers label this control in the device language. */}
              <input
                type="file"
                hidden
                ref={(input) => {
                  files.current[key] = input;
                }}
                aria-label={label + (ar ? " — رفع شعار" : " logo file")}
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
              {logos[key] && <small>{logos[key].name}</small>}
            </div>
          );
        })}
        <small>
          {ar
            ? "اختر ملفًا محليًا لكل شعار. تُحفظ الاختيارات حتى مغادرة السجلات."
            : "Choose local files. Selections last until you leave Records."}{" "}
          {ar ? "حتى 10 ميجابايت، PNG أو JPEG." : "PNG / JPEG · 10 MB"}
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
          {ar ? "إلغاء التصدير" : "Cancel report export"}
        </button>
      )}
      <p className="report-progress" aria-live="polite">
        {progress}
      </p>
      {error && (
        <p className="report-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
