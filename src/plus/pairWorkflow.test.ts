import { expect, it, vi } from "vitest";
import { linkCapture, pendingAfter, type PairSnapshot } from "./pairWorkflow";
import { indexEvidence } from "./evidence";
const a = {
  id: "a",
  sessionId: "s1",
  project: "Site",
  asset: "01",
  stage: "A",
  createdAt: "2026-12-01T00:00:00Z",
  day: "2026-12-01",
  location: { latitude: 0, longitude: 0, accuracy: 1 },
  kind: "photo" as const,
  blob: new Blob(["a"]),
  mime: "image/jpeg",
};
const b = {
  ...a,
  id: "b",
  sessionId: "s2",
  createdAt: "2026-12-02T00:00:00Z",
  day: "2026-12-02",
  kind: "video" as const,
  mime: "video/mp4",
  blob: new Blob(["b"]),
};
function fixture() {
  let snapshot: PairSnapshot = {
    revision: "1",
    items: [a, b, { ...a, id: "c" }],
    pairs: [],
  };
  return {
    read: vi.fn(async () => structuredClone(snapshot)),
    commit: vi.fn(async (revision: string, pairs: PairSnapshot["pairs"]) => {
      if (snapshot.revision !== revision) return false;
      snapshot = {
        ...snapshot,
        revision: String(Number(revision) + 1),
        pairs: structuredClone(pairs),
      };
      return true;
    }),
  };
}
const before = { mode: "before", pairId: "p" } as const;
const after = { mode: "after", pairId: "p", decision: "confirm" } as const;
it("leaves the standard workflow untouched when disabled", async () => {
  const s = fixture();
  await linkCapture(s, "1", "a", { mode: "off" });
  expect(s.read).not.toHaveBeenCalled();
  expect(s.commit).not.toHaveBeenCalled();
});
it("resumes by project and links separate sessions without changing captures", async () => {
  const s = fixture();
  await linkCapture(s, "1", "a", before);
  expect((await pendingAfter(s, "Elsewhere")).pending).toHaveLength(0);
  const { pending, revision } = await pendingAfter(s, "Site");
  expect(pending[0].before.id).toBe("a");
  await linkCapture(s, revision, "b", after);
  expect((await s.read()).pairs).toEqual([
    { id: "p", before: "a", after: "b" },
  ]);
  expect((await pendingAfter(s, "Site")).pending).toHaveLength(0);
});
it("requires review when more than one before is nearby", async () => {
  const s = fixture();
  await linkCapture(s, "1", "a", before);
  await linkCapture(s, "2", "c", { ...before, pairId: "other" });
  await expect(linkCapture(s, "3", "b", after)).rejects.toThrow("Review");
  await linkCapture(s, "3", "b", { ...after, decision: "reviewed" });
  expect((await pendingAfter(s, "Site")).pending[0].pairId).toBe("other");
});
it("refuses stale decisions and conflicts without overwriting links", async () => {
  const s = fixture();
  await linkCapture(s, "1", "a", before);
  await expect(linkCapture(s, "1", "b", after)).rejects.toThrow("Refresh");
  s.commit.mockResolvedValueOnce(false);
  await expect(linkCapture(s, "2", "b", after)).rejects.toThrow("changed");
  expect((await s.read()).pairs[0].after).toBeUndefined();
});
it("rejects out-of-order linked evidence on reload", () => {
  expect(() =>
    indexEvidence([a, b], [{ id: "p", before: "b", after: "a" }]),
  ).toThrow("precedes");
});
