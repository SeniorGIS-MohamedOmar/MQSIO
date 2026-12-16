import { useEffect, useRef, useState } from "react";
import type { RecordItem } from "../domain";
import { localDictation } from "./dictation";
import { t } from "./i18n";
import type { Language } from "./report";
import { readLocal, storeLocal, evidence } from "./session";
import { transcript, confirm, approvedText } from "./voice";

export function RecordNotes({
  record,
  language,
}: {
  record: RecordItem;
  language: Language;
}) {
  const key = "note-" + record.id;
  const [text, setText] = useState(() => readLocal(key, ""));
  const [feedback, setFeedback] = useState("");
  const [active, setActive] = useState(false);
  const [start, setStart] =
    useState<Awaited<ReturnType<typeof localDictation>>>(null);
  const running = useRef<{ stop(): void; cancel(): void } | null>(null);
  const [open, setOpen] = useState(false);
  const tr = (k: string) => t(language, k);
  useEffect(() => {
    let live = true;
    setStart(null);
    if (open)
      void localDictation(language).then((fn) => {
        if (live) setStart(() => fn);
      });
    return () => {
      live = false;
      running.current?.cancel();
      running.current = null;
    };
  }, [language, open]);
  async function dictate() {
    if (!start || running.current) return;
    const run = start(evidence(record, language));
    running.current = run;
    setActive(true);
    setFeedback("");
    const result = await run.result;
    if (running.current !== run) return;
    setActive(false);
    running.current = null;
    if (result.state === "review") {
      setText((old) => [old, result.draft.text].filter(Boolean).join(" "));
      setFeedback(tr("Review required"));
    } else setFeedback(tr("Unavailable"));
  }
  function save() {
    const r = evidence(record, language);
    try {
      const approved = text.trim()
        ? approvedText(confirm(transcript(r, language, text)), r)
        : "";
      storeLocal(key, approved);
      setFeedback(tr("Saved"));
    } catch {
      setFeedback(tr("Unavailable"));
    }
  }
  return (
    <details
      className="plus-panel"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        if (!e.currentTarget.open) setActive(false);
      }}
    >
      <summary>{tr("Observation")}</summary>
      <textarea
        aria-label={tr("Observation")}
        dir="auto"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setFeedback(tr("Review required"));
        }}
      />
      <div className="plus-actions">
        <button
          disabled={!start}
          onClick={() => (active ? running.current?.stop() : void dictate())}
        >
          {active ? tr("Stop recording") : tr("Dictate")}
        </button>
        {active && (
          <button onClick={() => running.current?.cancel()}>
            {tr("Cancel")}
          </button>
        )}
        <button disabled={active} onClick={save}>
          {tr("Save")} · {tr("Observation")}
        </button>
      </div>
      {!start && (
        <small>
          {tr("Dictate")} · {tr("Unavailable")}
        </small>
      )}
      <output>{feedback}</output>
    </details>
  );
}
