import { expect, it, vi } from "vitest";
import { localDictation, type LocalEngine } from "./dictation";
import { approvedText } from "./voice";
import type { Evidence } from "./evidence";
const record = { id: "a", project: "Project", sessionId: "s" } as Evidence;
function mock(status = "available") {
  const start = vi.fn(),
    abort = vi.fn(),
    available = vi.fn(async () => status);
  class Engine {
    static available = available;
    get processLocally() {
      return this.local;
    }
    set processLocally(value: boolean) {
      this.local = value;
    }
    local = false;
    lang = "";
    continuous = true;
    interimResults = true;
    onresult = null;
    onerror = null;
    onend = null;
    start() {
      start(this);
    }
    stop() {}
    abort = abort;
  }
  return {
    host: { SpeechRecognition: Engine satisfies LocalEngine },
    start,
    abort,
    available,
  };
}
it("refuses unsupported and downloadable speech without microphone or network fallback", async () => {
  expect(await localDictation("en", {})).toBeNull();
  const m = mock("downloadable");
  expect(await localDictation("ar", m.host)).toBeNull();
  expect(m.start).not.toHaveBeenCalled();
});
it("uses on-device final text only and requires review", async () => {
  const m = mock();
  const begin = await localDictation("zh-Hans", m.host);
  expect(m.available).toHaveBeenCalledWith({
    langs: ["zh-CN"],
    processLocally: true,
  });
  expect(m.start).not.toHaveBeenCalled();
  const run = begin!(record);
  const engine = m.start.mock.calls[0][0];
  expect(engine.processLocally).toBe(true);
  engine.onresult({
    results: [
      { isFinal: true, 0: { transcript: "Z5 12.50" } },
      { isFinal: false, 0: { transcript: "?" } },
    ],
  });
  engine.onend();
  const result = await run.result;
  expect(result.state).toBe("review");
  if (result.state === "review") {
    expect(result.draft.text).toBe("Z5 12.50");
    expect(() => approvedText(result.draft, record)).toThrow();
  }
});
it.each(["denied", "cancelled", "no-speech"])(
  "closes on %s without creating a finding",
  async (reason) => {
    const m = mock();
    const run = (await localDictation("en", m.host))!(record);
    const engine = m.start.mock.calls[0][0];
    if (reason === "cancelled") run.cancel();
    else if (reason === "denied") engine.onerror({ error: "not-allowed" });
    else engine.onend();
    expect(await run.result).toEqual({ state: "failed", reason });
    expect(engine.onresult).toBeNull();
  },
);
