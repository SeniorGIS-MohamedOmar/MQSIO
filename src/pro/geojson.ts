import type { Observation } from "./evidence";
export interface SpatialWriter {
  readonly extension: string;
  write(projectId: string, rows: readonly Observation[]): Blob;
}
// RFC 7946 uses WGS84 longitude/latitude without a custom CRS member.
export const geoJSON: SpatialWriter = {
  extension: ".geojson",
  write(projectId, rows) {
    const seen = new Set<string>();
    if (!projectId.trim()) throw Error("Missing project");
    const features = rows.map((row) => {
      const {
        evidenceId,
        sessionId,
        fileId,
        mediaPath,
        capturedAt,
        kind,
        assetId,
        caseId,
        locationId,
        description,
        pair,
        reviewedAttributes,
        wgs84,
      } = row;
      if (
        row.projectId !== projectId ||
        ![evidenceId, sessionId, fileId, mediaPath, capturedAt].every((s) =>
          s.trim(),
        )
      )
        throw Error("Missing identity or mixed projects");
      if (seen.has(evidenceId)) throw Error("Duplicate evidence ID");
      seen.add(evidenceId);
      if (
        !Number.isFinite(Date.parse(capturedAt)) ||
        !/(Z|[+-]\d\d:\d\d)$/.test(capturedAt)
      )
        throw Error("Invalid timestamp");
      if (
        /[:\\?#%\x00-\x1f]/.test(mediaPath) ||
        mediaPath
          .split("/")
          .some((s) => !s.trim() || [".", ".."].includes(s.trim()))
      )
        throw Error("Expected relative package path");
      let geometry = null;
      if (wgs84 !== null) {
        const { longitude, latitude, accuracyMeters } = wgs84;
        if (
          !Number.isFinite(longitude) ||
          Math.abs(longitude) > 180 ||
          !Number.isFinite(latitude) ||
          Math.abs(latitude) > 90 ||
          (accuracyMeters !== null &&
            (!Number.isFinite(accuracyMeters) || accuracyMeters < 0))
        )
          throw Error("Invalid WGS84 fix");
        geometry = { type: "Point", coordinates: [longitude, latitude] };
      }
      if (
        Object.values(reviewedAttributes ?? {}).some(
          (v) => typeof v === "number" && !Number.isFinite(v),
        )
      )
        throw Error("Non-finite attribute");
      return {
        type: "Feature",
        id: evidenceId,
        geometry,
        properties: {
          projectId,
          evidenceId,
          sessionId,
          fileId,
          mediaPath,
          capturedAt,
          kind,
          assetId,
          caseId,
          locationId,
          description,
          pairId: pair?.id,
          pairRole: pair?.role,
          accuracyMeters: wgs84?.accuracyMeters ?? null,
          reviewedAttributes,
        },
      };
    });
    return new Blob([JSON.stringify({ type: "FeatureCollection", features })], {
      type: "application/geo+json",
    });
  },
};
