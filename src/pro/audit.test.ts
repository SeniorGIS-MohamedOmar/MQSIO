import { expect, it } from "vitest";
import { recordStep } from "./audit";
import { backupCheck } from "./backup";
const scope = { projectId: "P", sessionId: "S", fileId: "F" };
const job = {
  ...scope,
  key: "key",
  event: "capture" as const,
  channel: "email" as const,
  destinationId: "d",
  memberId: "m",
};
const pending = recordStep(job, [], { key: "key", at: 0, status: "pending" }, [
  job,
]);
const sending = recordStep(
  job,
  pending,
  { key: "key", at: 1, status: "sending" },
  [job],
);
it("requires current authorization and the same job for sending", () => {
  expect(() =>
    recordStep(job, pending, { key: "key", at: 1, status: "sending" }, []),
  ).toThrow();
  expect(() =>
    recordStep(job, pending, { key: "other", at: 1, status: "sending" }, [job]),
  ).toThrow();
  expect(
    recordStep(job, pending, { key: "key", at: 1, status: "cancelled" }, []),
  ).toHaveLength(2);
  expect(pending).toHaveLength(1);
});
it("prevents blind retries and accepts only matched receipts", () => {
  const unresolved = recordStep(
    job,
    sending,
    { key: "key", at: 2, status: "uncertain", reason: "timeout" },
    [job],
  );
  expect(() =>
    recordStep(job, unresolved, { key: "key", at: 3, status: "pending" }, [
      job,
    ]),
  ).toThrow();
  const sent = recordStep(
    job,
    unresolved,
    { key: "key", at: 3, status: "sent", providerId: "a" },
    [],
  );
  expect(() =>
    recordStep(
      job,
      sent,
      { key: "key", at: 4, status: "delivered", providerId: "b" },
      [],
    ),
  ).toThrow();
  expect(
    recordStep(
      job,
      sent,
      { key: "key", at: 4, status: "delivered", providerId: "a" },
      [],
    ),
  ).toHaveLength(5);
});
it("permits an authorized retry after a definite failure", () => {
  const failed = recordStep(
    job,
    sending,
    { key: "key", at: 2, status: "failed", reason: "rejected" },
    [],
  );
  expect(
    recordStep(job, failed, { key: "key", at: 3, status: "pending" }, [job]),
  ).toHaveLength(4);
});
const sha = "a".repeat(64);
const file = { ...scope, saved: true, expectedSHA256: sha, localSHA256: sha };
const targets = ["a", "b", "c", "d", "e"].map((id) => ({
  id,
  projectId: "P",
  enabled: id !== "e",
}));
it("compares destinations independently, preserving conflicts and isolation", () => {
  const result = backupCheck(file, targets, [
    { ...scope, destinationId: "a", state: "present", sha256: sha },
    { ...scope, destinationId: "b", state: "present", sha256: "b".repeat(64) },
    { ...scope, destinationId: "c", state: "absent" },
    { ...scope, sessionId: "other", destinationId: "d", state: "absent" },
  ]);
  expect(result.map((r) => r.status)).toEqual([
    "verified",
    "conflict",
    "pending",
    "unverified",
    "disabled",
  ]);
});
it("refuses an unsaved or changed original and duplicate destinations", () => {
  expect(() => backupCheck({ ...file, saved: false }, targets, [])).toThrow();
  expect(() =>
    backupCheck({ ...file, localSHA256: "0".repeat(64) }, targets, []),
  ).toThrow();
  expect(() => backupCheck(file, targets.concat(targets), [])).toThrow();
});
