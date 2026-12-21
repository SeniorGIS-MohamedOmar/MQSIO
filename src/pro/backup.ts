// Compare independently verified digest observations. No transmission or overwrite operation.
type LocalFile = Readonly<{
  projectId: string;
  sessionId: string;
  fileId: string;
  saved: boolean;
  expectedSHA256: string;
  localSHA256: string;
}>;
type Target = Readonly<{ id: string; projectId: string; enabled: boolean }>;
type Remote = Readonly<{
  destinationId: string;
  projectId: string;
  sessionId: string;
  fileId: string;
}> &
  ({ state: "absent" | "unavailable" } | { state: "present"; sha256: string });
const digest = (s: string) => /^[a-f0-9]{64}$/i.test(s);
export function backupCheck(
  file: LocalFile,
  targets: readonly Target[],
  observations: readonly Remote[],
) {
  const { projectId, sessionId, fileId } = file;
  if (
    !projectId.trim() ||
    !sessionId.trim() ||
    !fileId.trim() ||
    file.saved !== true ||
    !digest(file.expectedSHA256) ||
    file.expectedSHA256.toLowerCase() !== file.localSHA256.toLowerCase()
  )
    throw Error("Unverified local original");
  const seen = new Set<string>();
  return targets.map((target) => {
    if (
      !target.id.trim() ||
      seen.has(target.id) ||
      target.projectId !== projectId
    )
      throw Error("Invalid destination");
    seen.add(target.id);
    const ref = {
      projectId,
      sessionId,
      fileId,
      destinationId: target.id,
      sha256: file.expectedSHA256,
    };
    if (target.enabled !== true) return { ...ref, status: "disabled" } as const;
    const hits = observations.filter(
      (o) =>
        o.destinationId === target.id &&
        o.projectId === projectId &&
        o.sessionId === sessionId &&
        o.fileId === fileId,
    );
    if (hits.length > 1) throw Error("Ambiguous remote state");
    const hit = hits[0];
    if (!hit || hit.state === "unavailable")
      return { ...ref, status: "unverified" } as const;
    if (hit.state === "absent") return { ...ref, status: "pending" } as const;
    if (hit.state !== "present" || !digest(hit.sha256))
      return { ...ref, status: "unverified" } as const;
    return {
      ...ref,
      status:
        hit.sha256.toLowerCase() === file.expectedSHA256.toLowerCase()
          ? "verified"
          : "conflict",
    } as const;
  });
}
