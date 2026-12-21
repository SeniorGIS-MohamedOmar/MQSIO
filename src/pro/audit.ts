import type { planDelivery } from "./delivery";
type Job = ReturnType<typeof planDelivery>[number];
type Step =
  | { status: "pending" | "sending" | "cancelled" }
  | { status: "failed" | "uncertain"; reason: string }
  | { status: "sent" | "delivered"; providerId: string };
type Entry = Readonly<Step & { key: string; at: number }>;
const transitions: Record<Step["status"], readonly Step["status"][]> = {
  pending: ["sending", "cancelled"],
  sending: ["failed", "sent", "uncertain"],
  uncertain: ["sent", "failed"],
  failed: ["pending", "cancelled"],
  sent: ["delivered"],
  delivered: [],
  cancelled: [],
};
// Provider adapters must authenticate receipts. "failed" means definitive non-delivery.
// Reconcile ambiguous responses before deciding whether a retry is safe.
export function recordStep(
  job: Job,
  history: readonly Entry[],
  entry: Entry,
  authorized: readonly Job[],
) {
  const last = history.at(-1);
  if (
    !Number.isSafeInteger(entry.at) ||
    entry.at < 0 ||
    entry.at < (last?.at ?? 0)
  )
    throw Error("Invalid audit time");
  if (entry.key !== job.key || history.some((e) => e.key !== job.key))
    throw Error("Unrelated job");
  if (
    last
      ? !transitions[last.status].includes(entry.status)
      : entry.status !== "pending"
  )
    throw Error("Invalid delivery transition");
  if (
    (entry.status === "sending" || entry.status === "pending") &&
    !authorized.some((x) => x.key === entry.key)
  )
    throw Error("Authorization no longer active");
  if (
    (entry.status === "failed" || entry.status === "uncertain") &&
    !entry.reason.trim()
  )
    throw Error("Missing reason");
  if (
    (entry.status === "sent" || entry.status === "delivered") &&
    !entry.providerId.trim()
  )
    throw Error("Missing provider reference");
  if (
    entry.status === "delivered" &&
    (last?.status !== "sent" || last.providerId !== entry.providerId)
  )
    throw Error("Receipt does not match");
  return [...history, { ...entry }];
}
