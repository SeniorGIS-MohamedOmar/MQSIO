import type { Evidence } from "./evidence";
import type { Language } from "./report";
import { transcript, type Transcript } from "./voice";

interface Recognition {
  processLocally: boolean;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
export interface LocalEngine {
  new (): Recognition;
  available(options: {
    langs: string[];
    processLocally: true;
  }): Promise<string>;
}
export type DictationOutcome =
  | { state: "review"; draft: Transcript }
  | {
      state: "failed";
      reason:
        | "denied"
        | "no-speech"
        | "cancelled"
        | "unavailable"
        | "recognition-error";
    };

// Probe before showing the record control. No download or remote fallback.
export async function localDictation(
  language: Language,
  host: {
    SpeechRecognition?: LocalEngine;
    webkitSpeechRecognition?: LocalEngine;
  } = globalThis as unknown as {
    SpeechRecognition?: LocalEngine;
    webkitSpeechRecognition?: LocalEngine;
  },
) {
  const Engine = host.SpeechRecognition ?? host.webkitSpeechRecognition;
  if (!Engine?.available || !("processLocally" in Engine.prototype))
    return null;
  const lang = language === "zh-Hans" ? "zh-CN" : language;
  try {
    if (
      (await Engine.available({ langs: [lang], processLocally: true })) !==
      "available"
    )
      return null;
  } catch {
    return null;
  }
  // Invoke only from the user's record gesture, separately from camera recording.
  return function start(evidence: Evidence) {
    let finish!: (result: DictationOutcome) => void;
    const result = new Promise<DictationOutcome>((resolve) => {
      finish = resolve;
    });
    let engine: Recognition | undefined;
    let ended = false;
    let text = "";
    const end = (outcome: DictationOutcome) => {
      if (ended) return;
      ended = true;
      if (engine) engine.onresult = engine.onerror = engine.onend = null;
      finish(outcome);
    };
    const fail = (
      reason: Extract<DictationOutcome, { state: "failed" }>["reason"],
    ) => end({ state: "failed", reason });
    try {
      engine = new Engine();
      engine.processLocally = true;
      if (engine.processLocally !== true)
        throw Error("Local recognition unavailable");
      engine.lang = lang;
      engine.continuous = false;
      engine.interimResults = false;
      engine.onresult = (event) => {
        text = Array.from(event.results)
          .filter((r) => r.isFinal)
          .map((r) => r[0].transcript)
          .join("");
      };
      engine.onerror = ({ error }) =>
        fail(
          error === "not-allowed" || error === "service-not-allowed"
            ? "denied"
            : error === "no-speech"
              ? "no-speech"
              : "recognition-error",
        );
      engine.onend = () =>
        text.trim()
          ? end({
              state: "review",
              draft: transcript(evidence, language, text),
            })
          : fail("no-speech");
      engine.start();
    } catch (error) {
      fail(
        error instanceof Error && error.name === "NotAllowedError"
          ? "denied"
          : "unavailable",
      );
    }
    return {
      result,
      stop() {
        if (!ended) engine?.stop();
      },
      cancel() {
        if (!ended) {
          fail("cancelled");
          engine?.abort();
        }
      },
    };
  };
}
