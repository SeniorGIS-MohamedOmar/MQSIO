import type { Evidence } from "./evidence";
import type { Language } from "./report";

// Transcription is supplied by a separately reviewed local adapter.
// No audio, microphone, storage or network access occurs here.
export type Transcript = Readonly<{
  evidenceId: string;
  sessionId: string;
  project: string;
  language: Language;
  state: "failed" | "review" | "confirmed";
  text: string;
}>;
export function transcript(
  r: Evidence,
  language: Language,
  text: string | null,
): Transcript {
  return {
    evidenceId: r.id,
    sessionId: r.sessionId,
    project: r.project,
    language,
    state: text?.trim() ? "review" : "failed",
    text: text ?? "",
  };
}
export function edit(t: Transcript, text: string): Transcript {
  return { ...t, text, state: "review" };
}
export function confirm(t: Transcript): Transcript {
  if (t.state !== "review" || !t.text.trim()) throw Error("Review required");
  return { ...t, state: "confirmed" };
}
export function approvedText(t: Transcript, r: Evidence) {
  if (
    t.state !== "confirmed" ||
    r.id !== t.evidenceId ||
    r.sessionId !== t.sessionId ||
    r.project !== t.project
  )
    throw Error("Unapproved observation");
  return t.text;
}
