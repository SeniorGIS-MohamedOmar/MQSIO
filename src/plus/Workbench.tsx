import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { recordsCSV, type RecordItem } from "../domain";
import type { Task } from "../standard";
import { loadLogo, type LogoChoices } from "../inspection/logos";
import { readInspectionSettings } from "../inspection/data";
import { ComparisonReport, type ComparisonInput } from "./ComparisonReport";
import {
  observationLabels,
  selectedSignatories,
  type Language,
  type Signatory,
} from "./report";
import { roleLabel, type TaskKey } from "./reportLabels";
import { t } from "./i18n";
import { readLocal, sessionData, storeLocal } from "./session";
import { validate } from "./evidence";
import { candidates } from "./review";
import { archive, kml, type Attachment } from "./export";

type Props = {
  session: string;
  onCloseSession: () => void;
  language: Language;
  reportLanguage: Language;
  records: RecordItem[];
  day: string;
  scope: "day" | "all";
  logos: LogoChoices;
  task: Task;
  busy: boolean;
  onBusyChange: (value: boolean) => void;
  onDownload: (blob: Blob, name: string) => void;
};
type Group = "project" | "location" | "asset" | "activity" | "kind";
const groups: Record<Group, string> = {
  project: "Project name",
  location: "Location",
  asset: "Asset ID",
  activity: "Field task",
  kind: "Photo",
};
const roles: Signatory["role"][] = [
  "prepared",
  "reviewed",
  "engineer",
  "consultant",
  "manager",
  "approved",
];
const formatOptions = ["csv", "xlsx", "docx", "pdf", "kmz"] as const;
type FileKind = (typeof formatOptions)[number];
export function Workbench({
  session,
  onCloseSession,
  language,
  reportLanguage: lang,
  day,
  records,
  scope,
  logos,
  task,
  busy,
  onBusyChange,
  onDownload,
}: Props) {
  const tr = (key: string) => t(language, key);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<ComparisonInput>();
  const [related, setRelated] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string[]>([]);
  const [sessionOnly, setSessionOnly] = useState(false);
  const [group, setGroup] = useState<Group>("project");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    setFilter("");
    setFeedback([]);
    setSummary("");
  }, [day, scope, lang]);
  useEffect(() => {
    setFeedback([]);
  }, [filter, group, records]);
  const [accuracy, setAccuracy] = useState("");
  const [required, setRequired] = useState(false);
  const [checklist, setChecklist] = useState("");
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => setDone([]), [filter, group, day, scope, records]);
  const checks = [
    ...new Set(
      checklist
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  const [summary, setSummary] = useState("");
  const [formats, setFormats] = useState<FileKind[]>(["csv"]);
  const [people, setPeople] = useState<Signatory[]>(() =>
    readLocal(
      "signatures",
      roles.map((role) => ({
        role,
        name: role === "prepared" ? readInspectionSettings().preparedBy : "",
        selected: false,
        signatureArea: true,
      })),
    ),
  );
  const urls = useRef<string[]>([]);
  function release() {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  }
  useEffect(() => release, []);
  function url(blob: Blob) {
    const u = URL.createObjectURL(blob);
    urls.current.push(u);
    return u;
  }
  const labels = observationLabels(lang);
  const ui = observationLabels(language);
  const all = sessionData(records, lang);
  const scoped = all.items.filter((r) =>
    sessionOnly ? r.sessionId === session : scope === "all" || r.day === day,
  );
  const key = (r: (typeof scoped)[number]) =>
    group === "location"
      ? r.location
        ? [r.location.latitude, r.location.longitude].join(", ")
        : "—"
      : r[group] || "—";
  const ids = new Set(
    scoped.filter((r) => !filter || key(r) === filter).map((r) => r.id),
  );
  const pairs = all.pairs.filter(
    (p) => ids.has(p.before) || (!!p.after && ids.has(p.after)),
  );
  for (const p of pairs) {
    ids.add(p.before);
    if (p.after) ids.add(p.after);
  }
  const items = all.items
    .filter((r) => ids.has(r.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const notes = () =>
    new Map(items.map((r) => [r.id, readLocal("note-" + r.id, "")]));
  const signatures = selectedSignatories(people).map(
    (s) =>
      roleLabel(lang, s.role) +
      " · " +
      s.name +
      (s.signatureArea ? "  __________" : ""),
  );
  const extra = () => ({
    language: lang,
    advanced: true,
    ar: lang === "ar" || lang === "ur",
    task,
    logos,
    summary,
    signatures,
    notes: Object.fromEntries(notes()),
  });
  function change(i: number, patch: Partial<Signatory>) {
    const next = people.map((s, j) => (i === j ? { ...s, ...patch } : s));
    setPeople(next);
    try {
      storeLocal("signatures", next);
    } catch {
      setFeedback([tr("Unavailable")]);
    }
  }
  async function prepare(): Promise<ComparisonInput> {
    release();
    const images = new Map(
      items.filter((r) => r.kind === "photo").map((r) => [r.id, url(r.blob)]),
    );
    const marks = [];
    for (const [alt, source] of Object.entries(logos)) {
      const logo = await loadLogo(source);
      if (logo)
        marks.push({
          src: url(
            new Blob([Uint8Array.from(logo.bytes)], { type: "image/png" }),
          ),
          alt,
        });
    }
    return {
      language,
      preference: { mode: "fixed", language: lang },
      task: task.name.toLowerCase() as TaskKey,
      custom: task.custom,
      signatories: people,
      items,
      pairs,
      images,
      logos: marks,
      reviewedNotes: notes(),
      reviewedSummary: summary,
      group,
    };
  }
  async function pdf(budget: number) {
    try {
      return await (
        await import("./pdf")
      ).comparisonPDF(await prepare(), budget);
    } finally {
      release();
    }
  }
  async function execute(action: string) {
    if (busy) return;
    setRelated([]);
    onBusyChange(true);
    setFeedback(["…"]);
    try {
      const memo = notes();
      const name = (id: string) => {
        const r = items.find((i) => i.id === id);
        return r ? [r.asset, r.createdAt, r.id.slice(0, 8)].join(" · ") : id;
      };
      let result: string[] = [];
      if (action === "validate" || action === "close") {
        const suspectImages = new Set<string>();
        for (const r of items)
          if (r.kind === "photo" && typeof createImageBitmap === "function") {
            try {
              const image = await createImageBitmap(r.blob);
              image.close();
            } catch {
              suspectImages.add(r.id);
            }
          }
        const reasons: Record<string, string> = {
          inspection: tr("Review required"),
          location: tr("Location"),
          accuracy: tr("Accuracy ±"),
          "pending-after": ui.pending,
          "image-advisory": tr("Photo"),
          observation: tr("Observation"),
        };
        const issues = validate(items, pairs, {
          suspectImages,
          maxAccuracy: +accuracy > 0 ? +accuracy : undefined,
          required: [
            ...checks.map((id) => ({
              id,
              kind: "inspection" as const,
              done: done.includes(id),
            })),
            ...(required
              ? items.map((r) => ({
                  id: r.id,
                  kind: "observation" as const,
                  done: !!memo.get(r.id)?.trim(),
                }))
              : []),
          ],
        });
        result = issues.map(
          (x) =>
            reasons[x.kind] +
            " · " +
            name(pairs.find((p) => p.id === x.id)?.before ?? x.id),
        );
        for (const r of items)
          if (r.plus?.phase === "after" && !pairs.some((p) => p.after === r.id))
            result.push(tr("Review required") + " · " + name(r.id));
        if (
          action === "close" &&
          confirm(
            [
              tr("Close session"),
              session,
              ...result.slice(0, 10),
              result.length > 10 ? "… " + result.length : "",
            ].join("\n"),
          )
        ) {
          onCloseSession();
          setSessionOnly(false);
          setSummary("");
          setDone([]);
          setChecklist("");
        }
      } else if (action === "duplicates") {
        const ids = new Set<string>();
        for await (const hit of candidates(items, pairs, 5)) {
          hit.ids.forEach((id) => ids.add(id));
          result.push(
            [
              tr(hit.type === "identical" ? "Identical" : "Similar"),
              hit.paired
                ? ui.before + " / " + ui.after
                : hit.sameAsset
                  ? tr("Asset ID")
                  : "",
              hit.ids.map(name).join(" ↔ "),
            ]
              .filter(Boolean)
              .join(" · "),
          );
        }
        setRelated([...ids]);
      } else if (action === "preview") {
        setPreview(await prepare());
      } else {
        const csv = (paths?: ReadonlyMap<string, string>) =>
          new Blob(
            [
              recordsCSV(items, {
                paths,
                extra: (r) => {
                  const pair = pairs.find(
                    (p) => p.before === r.id || p.after === r.id,
                  );
                  const observation =
                    r.plus?.phase === "before" && !pair?.after
                      ? labels.pending
                      : r.plus?.phase
                        ? labels[r.plus.phase]
                        : "";
                  const item = items.find((i) => i.id === r.id)!;
                  return [
                    item.sessionId,
                    pair?.id ?? "",
                    observation,
                    item.activity ?? "",
                    memo.get(r.id) ?? "",
                  ];
                },
              }),
            ],
            { type: "text/csv;charset=utf-8" },
          );
        const kmz = async () =>
          new Blob([await archive(items, pairs, labels, "kmz", budget)], {
            type: "application/vnd.google-earth.kmz",
          });
        const budget = 192 * 1024 * 1024;
        let blob: Blob;
        if (action === "xlsx" || action === "docx") {
          blob = (
            await (
              await import("../inspection/export")
            ).exportInspectionReport(
              items,
              { kind: "all" },
              action,
              readInspectionSettings(),
              extra(),
            )
          ).blob;
        } else if (action === "pdf") blob = await pdf(budget);
        else if (action === "csv") blob = csv();
        else if (action === "kml")
          blob = new Blob([kml(items, pairs, labels)], {
            type: "application/vnd.google-earth.kml+xml",
          });
        else if (action === "kmz") blob = await kmz();
        else {
          const attachments: Attachment[] = [];
          for (const format of formats) {
            if (format === "csv") continue;

            const file =
              format === "pdf"
                ? await pdf(budget)
                : format === "kmz"
                  ? await kmz()
                  : (
                      await (
                        await import("../inspection/export")
                      ).exportInspectionReport(
                        items,
                        { kind: "all" },
                        format,
                        readInspectionSettings(),
                        extra(),
                      )
                    ).blob;
            attachments.push({
              format,
              blob: file,
              evidenceIds: items.map((r) => r.id),
            });
          }
          blob = new Blob(
            [
              await archive(
                items,
                pairs,
                labels,
                "zip",
                budget,
                attachments,
                formats.includes("csv") ? csv : undefined,
              ),
            ],
            { type: "application/zip" },
          );
        }
        onDownload(
          blob,
          "MQSIO-PLUS-" + (scope === "day" ? day : "all") + "." + action,
        );
      }
      setFeedback(result.length ? result : ["✓ " + items.length]);
    } catch (e) {
      setFeedback([
        tr("Review required") +
          " · " +
          (e instanceof Error ? e.message : tr("Unavailable")),
      ]);
    } finally {
      onBusyChange(false);
    }
  }
  const disabled = busy || !items.length;
  return (
    <details
      className="plus-panel"
      data-testid="workbench"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>MQSIO PLUS · {tr("Session review")}</summary>
      {open && (
        <>
          <fieldset disabled={busy}>
            <label>
              <input
                type="checkbox"
                checked={sessionOnly}
                onChange={(e) => {
                  setSessionOnly(e.target.checked);
                  setFilter("");
                  setDone([]);
                  setFeedback([]);
                  setSummary("");
                }}
              />
              {tr("Session")} · {session.slice(0, 8)}
            </label>
            <label>
              {tr("Group by")}
              <select
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value as Group);
                  setFilter("");
                }}
              >
                {Object.entries(groups).map(([k, v]) => (
                  <option key={k} value={k}>
                    {tr(v)}
                    {k === "kind" ? " / " + tr("Video") : ""}
                  </option>
                ))}
              </select>
            </label>
            <select
              aria-label={
                "PLUS · " + tr("Group by") + " · " + tr(groups[group])
              }
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">{tr("All available records")}</option>
              {[...new Set(scoped.map(key))].map((v) => (
                <option key={v} value={v}>
                  {group === "kind" ? tr(v === "photo" ? "Photo" : "Video") : v}
                </option>
              ))}
            </select>
            <small>
              {items.length} · {ui.before} / {ui.after} ({pairs.length})
            </small>
            <label>
              {tr("Accuracy ±")} m
              <input
                type="number"
                min="0"
                value={accuracy}
                onChange={(e) => setAccuracy(e.target.value)}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
              />
              {tr("Observation")} *
            </label>
            <details>
              <summary>{tr("Review required")} · ✓</summary>
              <textarea
                aria-label={tr("Review required")}
                value={checklist}
                onChange={(e) => setChecklist(e.target.value)}
                dir="auto"
              />
              {checks.map((c) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={done.includes(c)}
                    onChange={(e) =>
                      setDone(
                        e.target.checked
                          ? [...done, c]
                          : done.filter((x) => x !== c),
                      )
                    }
                  />
                  {c}
                </label>
              ))}
            </details>
            <div className="plus-actions">
              {["validate", "duplicates"].map((k, i) => (
                <button key={k} disabled={disabled} onClick={() => execute(k)}>
                  {tr(i ? "Duplicates" : "Session review")}
                </button>
              ))}
              {sessionOnly && !filter && (
                <button disabled={disabled} onClick={() => execute("close")}>
                  {tr("Close session")}
                </button>
              )}
            </div>
            <label>
              {tr("Summary")}
              <textarea
                dir="auto"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </label>
            <details>
              <summary>{tr("Signatures")}</summary>
              {people.map((s, i) => (
                <div key={s.role} className="plus-person">
                  <label>
                    <input
                      type="checkbox"
                      checked={s.selected}
                      onChange={(e) =>
                        change(i, { selected: e.target.checked })
                      }
                    />
                    {roleLabel(language, s.role)}
                  </label>
                  {s.selected && (
                    <>
                      <input
                        dir="auto"
                        aria-label={roleLabel(language, s.role) + " · PLUS"}
                        value={s.name}
                        maxLength={120}
                        onChange={(e) => change(i, { name: e.target.value })}
                      />
                      <label>
                        <input
                          type="checkbox"
                          checked={s.signatureArea}
                          onChange={(e) =>
                            change(i, { signatureArea: e.target.checked })
                          }
                        />
                        {tr("Signatures")}
                      </label>
                    </>
                  )}
                </div>
              ))}
            </details>
            <div className="plus-actions">
              <button disabled={disabled} onClick={() => execute("preview")}>
                {tr("Preview")} / PDF
              </button>
              {["pdf", "xlsx", "docx", "csv", "kml", "kmz"].map((k) => (
                <button key={k} disabled={disabled} onClick={() => execute(k)}>
                  {k.toUpperCase()}
                </button>
              ))}
            </div>
            <details>
              <summary>ZIP · Manifest.json</summary>
              {formatOptions.map((f) => (
                <label key={f}>
                  <input
                    type="checkbox"
                    checked={formats.includes(f)}
                    onChange={(e) =>
                      setFormats(
                        e.target.checked
                          ? [...formats, f]
                          : formats.filter((x) => x !== f),
                      )
                    }
                  />
                  {f.toUpperCase()}
                </label>
              ))}
            </details>
            <button disabled={disabled} onClick={() => execute("zip")}>
              MQSIO PLUS · ZIP
            </button>
          </fieldset>
          <output aria-live="polite">
            {feedback.map((s, i) => (
              <div key={i}>{s}</div>
            ))}
          </output>
          {related.length > 0 && (
            <div className="plus-actions">
              {related.map((id) => (
                <button
                  key={id}
                  onClick={() =>
                    document
                      .getElementById("evidence-" + id)
                      ?.scrollIntoView({ block: "center" })
                  }
                >
                  {id.slice(0, 8)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {preview &&
        createPortal(
          <div role="dialog" aria-modal="true" className="plus-preview">
            <div className="plus-actions">
              <button onClick={() => window.print()}>
                {tr("Print")} / PDF
              </button>
              <button
                onClick={() => {
                  setPreview(undefined);
                  release();
                }}
              >
                {tr("Cancel")}
              </button>
            </div>
            <ComparisonReport {...preview} />
          </div>,
          document.body,
        )}
    </details>
  );
}
