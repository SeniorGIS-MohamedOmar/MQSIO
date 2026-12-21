import { expect, it } from "vitest";
import { planDelivery, type LocalOutput, type SessionPlan } from "./delivery";
const scope = { projectId: "p", sessionId: "s" };
const route = {
  destinationId: "d",
  channel: "email",
  payloads: ["photo", "report"],
} as const;
const members = ["a", "b", "c"].map((id) => ({
  projectId: "p",
  id,
  name: "private",
  role: "engineer",
  routes: [route, route],
}));
const groups = [
  { projectId: "p", id: "team", members: Object.freeze(["a", "b"]) },
];
const plan: SessionPlan = {
  ...scope,
  enabled: true,
  mode: "hybrid",
  groups: ["team"],
  add: ["a", "c"],
  exclude: ["b"],
  manualApproval: false,
  grants: members.map((m) => ({ ...route, memberId: m.id })),
};
const file: LocalOutput = {
  ...scope,
  saved: true,
  fileId: "file",
  event: "capture",
  contents: ["photo"],
  approved: false,
};
const run = (p: Partial<SessionPlan> = {}, f: Partial<LocalOutput> = {}) =>
  planDelivery({ ...plan, ...p }, { ...file, ...f }, members, groups);
it.each([
  ["instant", 2, 0],
  ["batch", 0, 2],
  ["hybrid", 2, 2],
] as const)("%s filters triggers", (mode, i, b) => {
  expect(run({ mode })).toHaveLength(i);
  expect(
    run({ mode }, { event: "close", contents: ["photo", "report"] }),
  ).toHaveLength(b);
});
it("isolates overrides, redacts contacts and deduplicates routes", () => {
  expect(run().map((j) => j.memberId)).toEqual(["a", "c"]);
  expect(run({ exclude: [], add: [] }).map((j) => j.memberId)).toEqual([
    "a",
    "b",
  ]);
  expect(JSON.stringify(run())).not.toContain("private");
  expect(run()[0].key).toBe(run()[0].key);
  expect(run()[0].key).not.toBe(
    run({ sessionId: "other" }, { sessionId: "other" })[0].key,
  );
});
it("requires opt-in, saved file and configured approvals", () => {
  expect(run({ enabled: false })).toEqual([]);
  expect(run({}, { saved: false })).toEqual([]);
  expect(run({ manualApproval: true })).toEqual([]);
  expect(run({ manualApproval: true }, { approved: true })).toHaveLength(2);
  expect(run({ grants: [] })).toEqual([]);
});
it("denies unauthorized packages, reports and changed destinations", () => {
  expect(run({}, { event: "close", contents: ["photo", "video"] })).toEqual([]);
  expect(
    run(
      { grants: [{ ...route, memberId: "a", payloads: ["photo"] }] },
      { event: "close", contents: ["photo", "report"] },
    ),
  ).toEqual([]);
  expect(
    run({ grants: [{ ...route, memberId: "a", destinationId: "other" }] }),
  ).toEqual([]);
  expect(run({}, { event: "report", contents: ["report"] })).toEqual([]);
  expect(
    run({}, { event: "report", contents: ["report"], approved: true }),
  ).toHaveLength(2);
});
it("rejects scope mismatch and ambiguous inputs", () => {
  expect(() => run({}, { sessionId: "other" })).toThrow();
  expect(() => run({}, { projectId: "other" })).toThrow();
  expect(() => run({ groups: ["unknown"] })).toThrow();
  expect(() =>
    planDelivery(plan, file, members.concat(members), groups),
  ).toThrow();
});
