import { comparisonStatus, sessionData } from "../plus/session";
import { activityLabel, t } from "../plus/i18n";
import { observationLabels, type Language } from "../plus/report";
import { loadLogo, type LogoChoices } from "./logos";
import { reportTitle, type Task } from "../standard";
import {
  inspectionRows,
  InspectionReportError,
  type InspectionFormat,
  type InspectionScope,
  type InspectionSettings,
} from "./data";
import { prepareInspectionImages } from "./images";
import type { InspectionDocument } from "./generate";
import type { RecordItem } from "../domain";
function writeDocument(
  format: InspectionFormat,
  data: InspectionDocument,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Report export cancelled.", "AbortError"));
      return;
    }
    const worker = new Worker(new URL("./report.worker.ts", import.meta.url), {
      type: "module",
    });
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      worker.terminate();
    };
    const abort = () => {
      finish();
      reject(new DOMException("Report export cancelled.", "AbortError"));
    };
    const timer = setTimeout(() => {
      finish();
      reject(
        new InspectionReportError(
          "Report generation took too long. Please select a smaller date range or fewer photographs.",
        ),
      );
    }, 180000);
    signal?.addEventListener("abort", abort, { once: true });
    worker.onmessage = (
      event: MessageEvent<{ bytes?: Uint8Array; error?: string }>,
    ) => {
      finish();
      if (event.data.bytes) resolve(event.data.bytes);
      else
        reject(
          new InspectionReportError(
            event.data.error || "Report generation failed.",
          ),
        );
    };
    worker.onerror = () => {
      finish();
      reject(
        new InspectionReportError(
          "The report could not be generated on this device. Try a report for one day. Your records are unchanged.",
        ),
      );
    };
    worker.onmessageerror = () => {
      finish();
      reject(
        new InspectionReportError(
          "The report data could not be transferred. Please retry with fewer photographs.",
        ),
      );
    };
    try {
      worker.postMessage({ format, data }, [
        ...data.images.map((image) => image.bytes.buffer as ArrayBuffer),
        ...[
          data.branding.gulf,
          data.branding.neom,
          data.branding.consultant,
        ].flatMap((logo) => (logo ? [logo.bytes.buffer as ArrayBuffer] : [])),
      ]);
    } catch (error) {
      finish();
      reject(error);
    }
  });
}
export async function exportInspectionReport(
  records: readonly RecordItem[],
  scope: InspectionScope,
  format: InspectionFormat,
  settings: InspectionSettings,
  options: {
    language?: Language;
    advanced?: boolean;
    summary?: string;
    signatures?: string[];
    notes?: Record<string, string>;
    logos?: LogoChoices;
    task?: Task;
    ar?: boolean;
    signal?: AbortSignal;
    onProgress?: (message: string) => void;
  } = {},
) {
  const { rows, warnings } =
    options.advanced && !records.some((r) => r.kind === "photo")
      ? { rows: [], warnings: [] }
      : inspectionRows(records, scope);
  options.onProgress?.(
    options.ar ? "جارٍ تحميل الشعارات…" : "Loading approved report logos…",
  );
  const logos = options.logos ?? { gulf: "", neom: "", consultant: "" };
  const [gulf, neom, consultant] = await Promise.all([
    loadLogo(logos.gulf, options.signal),
    loadLogo(logos.neom, options.signal),
    loadLogo(logos.consultant, options.signal),
  ]);
  const images = await prepareInspectionImages(rows, {
    signal: options.signal,
    onProgress: (done, total) =>
      options.onProgress?.(
        options.ar
          ? `جارٍ إعداد الصورة ${done} من ${total}…`
          : `Preparing photograph ${done} of ${total}…`,
      ),
  });
  options.onProgress?.(
    options.ar
      ? `جارٍ إنشاء التقرير (${rows.length} صورة)…`
      : `Writing ${format === "xlsx" ? "Excel" : "Word"} report (${rows.length} photographs)…`,
  );
  const lang = options.language ?? (options.ar ? "ar" : "en");
  const byId = new Map(records.map((r) => [r.id, r]));
  const completed = new Set(records.map((r) => r.plus?.beforeId));
  const labels = observationLabels(lang);
  const appendix: string[] = [];
  if (options.advanced) {
    const { items, pairs } = sessionData(records, lang);
    for (const r of items) {
      const pair = pairs.find((p) => p.before === r.id || p.after === r.id);
      const label = r.plus?.phase ? labels[r.plus.phase] : "";
      const status = pair
        ? pair.after
          ? comparisonStatus(pair, lang)
          : labels.pending
        : r.plus?.phase
          ? t(lang, "Review required")
          : "";
      appendix.push(
        [
          pair?.id,
          label,
          status,
          r.asset,
          r.project,
          r.stage,
          r.activity,
          r.id,
          r.createdAt,
          r.mime,
          r.location
            ? "WGS84 " +
              r.location.latitude +
              ", " +
              r.location.longitude +
              " ± " +
              r.location.accuracy +
              " m"
            : "WGS84 —",
          options.notes?.[r.id],
        ]
          .filter(Boolean)
          .join(" · "),
      );
    }
  }
  const bytes = await writeDocument(
    format,
    {
      language: lang,
      summary: options.summary,
      appendix,
      signatures: options.signatures,
      rows: rows.map(({ photo, ...metadata }) => {
        const r = byId.get(metadata.recordId)!;
        const phase = r.plus?.phase;
        const status =
          phase === "before" && !completed.has(r.id)
            ? labels.before + " · " + labels.pending
            : phase
              ? labels[phase]
              : "";
        return {
          ...metadata,
          detail: [
            status,
            phase ? r.asset : "",
            options.advanced ? "" : options.notes?.[r.id],
          ]
            .filter(Boolean)
            .join(" · "),
        };
      }),
      images,
      branding: { gulf, neom, consultant },
      task: options.task,
      ar: options.ar,
      settings,
      scopeLabel:
        scope.kind === "all" ? t(lang, "All available records") : scope.day,
    },
    options.signal,
  );
  if (options.signal?.aborted)
    throw new DOMException("Report export cancelled.", "AbortError");
  const blob = new Blob([bytes.slice().buffer], {
    type:
      format === "xlsx"
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  return {
    blob,
    filename: `${(lang === "ar" || lang === "en" ? reportTitle(options.task, options.ar) : activityLabel(lang, options.task)).replace(/[^\p{L}\p{N}_-]+/gu, "-")}-${scope.kind === "all" ? "all-records" : scope.day}.${format}`,
    count: rows.length,
    warnings,
    missingLogo: Boolean(
      (logos.gulf && !gulf) ||
      (logos.neom && !neom) ||
      (logos.consultant && !consultant),
    ),
  };
}
