// Read-only projection supplied by the authorized PLUS adapter. Never persist this as a replacement record.
export type Observation = Readonly<{
  projectId: string;
  sessionId: string;
  evidenceId: string;
  fileId: string;
  capturedAt: string;
  mediaPath: string;
  kind: "photo" | "video";
  assetId?: string;
  locationId?: string;
  caseId?: string;
  pair?: Readonly<{ id: string; role: "before" | "after" }>;
  wgs84: Readonly<{
    latitude: number;
    longitude: number;
    accuracyMeters: number | null;
  }> | null;
  description?: string;
  reviewedAttributes?: Readonly<
    Record<string, string | number | boolean | null>
  >;
}>;

export type RegistryEntry = Readonly<{
  projectId: string;
  code: string;
  assetId: string;
}>;
// Caller supplies only entries the current user may see. Null means no registry available.
export function resolveScan(
  projectId: string,
  code: string,
  registry: readonly RegistryEntry[] | null,
) {
  if (
    !projectId.trim() ||
    !/^[\p{L}\p{N}_-][\p{L}\p{N}_.-]{0,127}$/u.test(code)
  )
    return { status: "invalid" } as const;
  if (registry === null) return { status: "unavailable" } as const;
  const matches = registry.filter(
    (r) => r.projectId === projectId && r.code === code,
  );
  if (!matches.length) return { status: "unknown" } as const;
  if (matches.length > 1) return { status: "ambiguous" } as const;
  const { assetId } = matches[0];
  if (!assetId.trim()) return { status: "missing" } as const;
  return { status: "review", assetId, projectId } as const;
}

export function history(
  rows: readonly Observation[],
  projectId: string,
  key: "assetId" | "caseId" | "locationId",
  value: string,
) {
  if (!value.trim() || !projectId.trim())
    throw Error("Missing history identity");
  return rows
    .filter((r) => r.projectId === projectId && r[key] === value)
    .map((row) => {
      const time = Date.parse(row.capturedAt);
      if (!Number.isFinite(time) || !/(Z|[+-]\d\d:\d\d)$/.test(row.capturedAt))
        throw Error("Expected timestamp with timezone");
      return { row, time };
    })
    .sort((a, b) => a.time - b.time)
    .map((x) => x.row);
}
