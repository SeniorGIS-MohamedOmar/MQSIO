import { associate, indexEvidence, type Evidence, type Pair } from "./evidence";

// The Standard adapter owns transactions, persistence and revision assignment.
// A failed compare-and-set must leave both evidence and links intact.
export interface PairSnapshot {
  readonly revision: string;
  readonly items: readonly Evidence[];
  readonly pairs: readonly Pair[];
}
export interface PairStore {
  read(): Promise<PairSnapshot>;
  commit(revision: string, pairs: readonly Pair[]): Promise<boolean>;
}
export type CaptureChoice =
  | { mode: "off" }
  | { mode: "before"; pairId: string }
  | {
      mode: "after";
      pairId: string;
      tolerance?: number;
      decision: "confirm" | "reviewed";
    };

export async function pendingAfter(store: PairStore, project: string) {
  const { items, pairs, revision } = await store.read();
  const { records } = indexEvidence(items, pairs);
  return {
    revision,
    pending: pairs
      .filter(
        (p) =>
          p.after === undefined && records.get(p.before)!.project === project,
      )
      .map((p) => ({ pairId: p.id, before: records.get(p.before)! })),
  };
}
export async function linkCapture(
  store: PairStore,
  revision: string,
  evidenceId: string,
  choice: CaptureChoice,
) {
  if (choice.mode === "off") return;
  const snapshot = await store.read();
  if (snapshot.revision !== revision)
    throw Error("Refresh evidence before linking");
  const { items, pairs } = snapshot;
  const next =
    choice.mode === "before"
      ? [...pairs, { id: choice.pairId, before: evidenceId }]
      : associate(
          items,
          pairs,
          choice.pairId,
          evidenceId,
          choice.decision,
          choice.tolerance,
        );
  indexEvidence(items, next);
  if (!(await store.commit(revision, next)))
    throw Error("Evidence changed during review");
}
