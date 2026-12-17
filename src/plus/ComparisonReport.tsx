import { comparisonStatus } from "./session";
import { t } from "./i18n";
import { indexEvidence, located, type Evidence, type Pair } from "./evidence";
import {
  reportLocale,
  observationLabels,
  selectedSignatories,
  type Preference,
  type Language,
  type Signatory,
} from "./report";
import { roleLabel, taskLabel, type TaskKey } from "./reportLabels";
import { approvedText, type Transcript } from "./voice";

// URLs belong to the calling preview. Never fetch remote content for a report.
type LocalImage = { src: string; alt: string };
function localImage(src: string) {
  if (
    !src.startsWith("blob:") &&
    !/^data:image\/(png|jpeg|webp);base64,/i.test(src)
  )
    throw Error("Local report images only");
  return src;
}
export interface ComparisonInput {
  items: readonly Evidence[];
  pairs: readonly Pair[];
  language: Language;
  preference: Preference;
  task: TaskKey;
  custom?: string;
  signatories: readonly Signatory[];
  logos?: readonly LocalImage[];
  images: ReadonlyMap<string, string>;
  reviewedNotes?: ReadonlyMap<string, string>;
  transcripts?: ReadonlyMap<string, Transcript>;
  group?: "project" | "asset" | "activity" | "kind" | "location";
  reviewedSummary?: string;
}

export function ComparisonReport(input: ComparisonInput) {
  const { language, dir } = reportLocale(input.language, input.preference);
  const labels = observationLabels(language);
  const { records, links } = indexEvidence(input.items, input.pairs);
  const signatures = selectedSignatories(input.signatories);
  const rows = [...records.values()]
    .filter((r) => links.get(r.id)?.after !== r.id)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const groupKey = (r: Evidence) =>
    !input.group
      ? ""
      : input.group === "location"
        ? r.location
          ? [r.location.latitude, r.location.longitude].join(", ")
          : "—"
        : r[input.group] || "—";
  if (input.group)
    rows.sort((a, b) => groupKey(a).localeCompare(groupKey(b), language));
  function observation(r: Evidence, label?: string) {
    const p = r.location;
    const note = input.transcripts?.get(r.id);
    const src = input.images.get(r.id);
    if (!src && r.kind === "photo")
      throw Error("Missing report photograph: " + r.id);
    return (
      <section
        key={r.id}
        style={{
          flex: "1 1 0",
          minWidth: 0,
          borderTop: "1px solid #777",
          paddingBlock: "3mm",
        }}
      >
        {label && <strong>{label}</strong>}
        <div>
          <bdi>{r.project}</bdi> · <bdi>{r.stage}</bdi> · <bdi>{r.asset}</bdi>
        </div>
        <div>
          <bdi>{r.sessionId}</bdi> · <bdi>{r.id}</bdi> · <bdi>{r.mime}</bdi>
        </div>
        {src && (
          <img
            src={localImage(src)}
            alt={r.id}
            style={{
              display: "block",
              width: "100%",
              height: "52mm",
              objectFit: "contain",
            }}
          />
        )}
        <div dir="ltr">{r.createdAt}</div>
        <div dir="ltr">
          WGS84 {located(p) ? [p.latitude, p.longitude].join(", ") : "—"}
          {located(p) && Number.isFinite(p.accuracy) && p.accuracy >= 0
            ? " ± " + p.accuracy + " m"
            : ""}
        </div>
        {r.activity && <div dir="auto">{r.activity}</div>}
        <div dir="auto">{input.reviewedNotes?.get(r.id)}</div>
        {note && <div dir="auto">{approvedText(note, r)}</div>}
      </section>
    );
  }
  return (
    <article
      lang={language}
      dir={dir}
      style={{
        fontFamily: "sans-serif",
        fontSize: "10pt",
        lineHeight: 1.5,
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        color: "#172331",
      }}
    >
      <header style={{ breakAfter: "avoid" }}>
        {input.logos?.map(({ src, alt }, i) => (
          <img
            key={i}
            src={localImage(src)}
            alt={alt}
            style={{ maxWidth: "30%", maxHeight: "18mm", objectFit: "contain" }}
          />
        ))}
        <h1>{taskLabel(language, input.task, input.custom)}</h1>
      </header>
      {input.reviewedSummary && <p dir="auto">{input.reviewedSummary}</p>}
      {rows.map((r, index) => {
        const pair = links.get(r.id);
        return (
          <div key={r.id} style={{ breakInside: "avoid", marginBottom: "5mm" }}>
            {input.group &&
              (index === 0 || groupKey(rows[index - 1]) !== groupKey(r)) && (
                <h2 dir="auto">{groupKey(r)}</h2>
              )}
            {pair && (
              <div>
                <bdi>{pair.id}</bdi> {comparisonStatus(pair, language)}
                {!pair.after && (
                  <>
                    {" "}
                    · <strong>{labels.pending}</strong>
                  </>
                )}
              </div>
            )}
            <div style={{ display: "flex", gap: "5mm" }}>
              {observation(
                r,
                pair
                  ? labels.before
                  : r.plus?.phase === "after"
                    ? labels.after + " · " + t(language, "Review required")
                    : undefined,
              )}
              {pair?.after &&
                observation(records.get(pair.after)!, labels.after)}
            </div>
          </div>
        );
      })}
      {signatures.map((s, i) => (
        <div key={i} style={{ breakInside: "avoid", marginBlock: "3mm" }}>
          <strong>{roleLabel(language, s.role)}</strong> · <bdi>{s.name}</bdi>
          {s.signatureArea && (
            <div
              style={{
                height: "12mm",
                width: "55mm",
                borderBottom: "1px solid #777",
              }}
            />
          )}
        </div>
      ))}
    </article>
  );
}
