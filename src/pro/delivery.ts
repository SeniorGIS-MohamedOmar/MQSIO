// Pure planning over caller-authorized profiles. Never resolve addresses or send here.
type Channel =
  "email" | "whatsapp" | "drive" | "onedrive" | "dropbox" | "custom";
type Payload = "photo" | "video" | "report" | "spatial";
type Scope = Readonly<{ projectId: string; sessionId: string }>;
type Route = Readonly<{
  channel: Channel;
  destinationId: string;
  payloads: readonly Payload[];
}>;
export type Member = Readonly<{
  id: string;
  projectId: string;
  name: string;
  role: string;
  routes: readonly Route[];
}>;
export type Group = Readonly<{
  id: string;
  projectId: string;
  members: readonly string[];
}>;
type Grant = Readonly<{
  memberId: string;
  destinationId: string;
  channel: Channel;
  payloads: readonly Payload[];
}>;
export type SessionPlan = Scope &
  Readonly<{
    enabled: boolean;
    mode: "instant" | "batch" | "hybrid";
    groups: readonly string[];
    add: readonly string[];
    exclude: readonly string[];
    grants: readonly Grant[];
    manualApproval: boolean;
  }>;
export type LocalOutput = Scope &
  Readonly<{
    fileId: string;
    saved: boolean;
    approved: boolean;
    event: "capture" | "close" | "report";
    contents: readonly Payload[];
  }>;
function unique<T extends { id: string }>(items: readonly T[]) {
  const index = new Map<string, T>();
  for (const item of items) {
    if (!item.id.trim() || index.has(item.id))
      throw Error("Ambiguous profile or group");
    index.set(item.id, item);
  }
  return index;
}
export function planDelivery(
  plan: SessionPlan,
  output: LocalOutput,
  members: readonly Member[],
  groups: readonly Group[],
) {
  const { projectId, sessionId, mode } = plan;
  if (
    plan.enabled !== true ||
    output.saved !== true ||
    (plan.manualApproval !== false && output.approved !== true)
  )
    return [];
  if (
    !projectId.trim() ||
    !sessionId.trim() ||
    projectId !== output.projectId ||
    sessionId !== output.sessionId ||
    !output.fileId.trim()
  )
    throw Error("Invalid session output");
  const { event, contents, fileId } = output;
  if (!contents.length || !["instant", "batch", "hybrid"].includes(mode))
    throw Error("Invalid plan");
  if (event === "capture") {
    if (mode === "batch") return [];
    if (contents.length !== 1 || !["photo", "video"].includes(contents[0]))
      throw Error("Expected captured media");
  } else if (event === "close") {
    if (mode === "instant") return [];
  } else if (
    event !== "report" ||
    contents.length !== 1 ||
    contents[0] !== "report" ||
    output.approved !== true
  )
    return [];
  const profiles = unique(members.filter((m) => m.projectId === projectId));
  const defaults = unique(groups.filter((g) => g.projectId === projectId));
  const selected = new Set(plan.add);
  for (const id of plan.groups) {
    const group = defaults.get(id);
    if (!group) throw Error("Unknown project group");
    for (const member of group.members) selected.add(member);
  }
  for (const id of plan.exclude) selected.delete(id);
  const keys = new Set<string>();
  const jobs = [];
  for (const memberId of selected) {
    const member = profiles.get(memberId);
    if (!member) throw Error("Unknown project member");
    for (const route of member.routes) {
      const { destinationId, channel } = route;
      if (
        !destinationId.trim() ||
        !contents.every((p) => route.payloads.includes(p))
      )
        continue;
      // The entire artifact must be permitted under one grant. Never send a broader ZIP.
      if (
        !plan.grants.some(
          (g) =>
            g.memberId === memberId &&
            g.channel === channel &&
            g.destinationId === destinationId &&
            contents.every((p) => g.payloads.includes(p)),
        )
      )
        continue;
      const key = JSON.stringify([
        projectId,
        sessionId,
        fileId,
        memberId,
        channel,
        destinationId,
      ]);
      if (keys.has(key)) continue;
      keys.add(key);
      jobs.push({
        key,
        projectId,
        sessionId,
        fileId,
        memberId,
        channel,
        destinationId,
        event,
      });
    }
  }
  return jobs;
}
