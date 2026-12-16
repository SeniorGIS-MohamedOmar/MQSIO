import type { Observation } from "./evidence";
import { geoJSON } from "./geojson";
function xml(value: string) {
  if (
    /[^\x09\x0a\x0d\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)
  )
    throw Error("Invalid XML text");
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\r", "&#13;");
}
// XML Schema decimal does not permit scientific notation.
function decimal(value: number) {
  const [mantissa, power] = String(Math.abs(value)).split("e-");
  if (!power) return String(value);
  return (
    (value < 0 ? "-" : "") +
    "0." +
    "0".repeat(Number(power) - 1) +
    mantissa.replace(".", "")
  );
}
// Return both files together. The GeoJSON companion retains non-spatial records,
// all approved properties and original timestamp offsets.
export function gpxPackage(projectId: string, rows: readonly Observation[]) {
  const companion = geoJSON.write(projectId, rows);
  const missing: string[] = [];
  const waypoints: string[] = [];
  for (const row of rows) {
    if (!row.wgs84) {
      missing.push(row.evidenceId);
      continue;
    }
    const { latitude, longitude } = row.wgs84;
    if (longitude === 180) throw Error("GPX excludes +180 degrees longitude");
    if (
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(
        row.capturedAt,
      ) ||
      new Date(row.capturedAt.slice(0, 10)).toISOString().slice(0, 10) !==
        row.capturedAt.slice(0, 10) ||
      row.capturedAt.slice(11, 13) >= "24"
    )
      throw Error("Invalid GPX timestamp");
    const path = row.mediaPath.split("/").map(encodeURIComponent).join("/");
    waypoints.push(
      '<wpt lat="' +
        decimal(latitude) +
        '" lon="' +
        decimal(longitude) +
        '"><time>' +
        new Date(row.capturedAt).toISOString() +
        "</time><name>" +
        xml(row.evidenceId) +
        "</name>" +
        (row.description ? "<desc>" + xml(row.description) + "</desc>" : "") +
        '<link href="' +
        path +
        '"/><type>' +
        xml(row.kind) +
        "</type></wpt>",
    );
  }
  if (!waypoints.length) throw Error("No located observations");
  const gpx = new Blob(
    [
      '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="MQSIO PRO" xmlns="http://www.topografix.com/GPX/1/1">',
      ...waypoints,
      "</gpx>",
    ],
    { type: "application/gpx+xml" },
  );
  return { gpx, companion, missing };
}
