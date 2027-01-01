import { utm, type Location, type Settings } from "../domain";
import type { PlaceNames } from "../places";
import { calendarDate, clock } from "../standard";
export interface StampMetadata extends Settings, PlaceNames {
  location: Location | null;
}
export function currentLocation(
  location: Location | null,
  gpsAt: number,
  error: string,
  now = Date.now(),
) {
  return location && !error && gpsAt <= now + 30000 && now - gpsAt < 60000
    ? { ...location }
    : null;
}
// Invisible marks that keep typed text and number groups in their own order inside Arabic.
const typed = (text: string) => `\u2068${text}\u2069`;
const leftToRight = (text: string) => `\u2066${text}\u2069`;
/** The stamp uses the app language alone. Typed names and identifiers are never translated. */
export function stampLines(
  meta: StampMetadata,
  date = new Date(),
  ar = false,
): string[] {
  const p = meta.location;
  const none = ar ? "غير متاح" : "Unavailable";
  // Records store the fixed word "Unavailable" for a missing place name.
  const value = (text?: string) =>
    !text || text === "Unavailable" ? none : ar ? typed(text) : text;
  let grid = `UTM: ${none}`;
  if (p)
    try {
      const u = utm(p.latitude, p.longitude);
      const position = `UTM ${u.zone}${u.hemisphere} · X ${u.easting.toFixed(1)}`;
      grid = ar
        ? `${leftToRight(`${position} · Y ${u.northing.toFixed(1)}`)} م`
        : `${position} m · Y ${u.northing.toFixed(1)} m`;
    } catch {
      grid = ar
        ? "خارج نطاق UTM · إحداثيات WGS84 محفوظة"
        : "UTM: Outside coverage · WGS84 retained";
    }
  const wgs84 =
    p && `WGS84 ${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}`;
  const accuracy = p && `±${p.accuracy.toFixed(0)}`;
  if (ar)
    return [
      `${leftToRight("MQSIO")} · ${calendarDate(date, ar)} · ${clock(date, ar)}`,
      `المشروع: ${value(meta.project)}`,
      `المرحلة: ${value(meta.stage)} · الأصل: ${value(meta.asset)}`,
      wgs84 && accuracy
        ? `${leftToRight(wgs84)} · الدقة ${leftToRight(accuracy)} م`
        : `WGS84: ${none} · دقة الموقع: ${none}`,
      grid,
      `الدولة: ${value(meta.country)} · المدينة: ${value(meta.city)}`,
      `المنطقة: ${value(meta.area)}`,
    ];
  return [
    `MQSIO · ${calendarDate(date, ar)} · ${clock(date, ar)}`,
    `Project: ${value(meta.project)}`,
    `Stage: ${value(meta.stage)} · Asset: ${value(meta.asset)}`,
    wgs84
      ? `${wgs84} · Accuracy ${accuracy} m`
      : `WGS84: ${none} · GPS accuracy: ${none}`,
    grid,
    `Country: ${value(meta.country)} · City: ${value(meta.city)}`,
    `Area/region: ${value(meta.area)}`,
  ];
}
/** Shared renderer burns the same metadata into JPEG and every recorded video frame. */
export function drawStamp(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  meta: StampMetadata,
  date = new Date(),
  ar = false,
) {
  const lines = stampLines(meta, date, ar);
  const size = Math.max(8, Math.min(28, width / 48, height / 45));
  const pad = size * 0.7;
  const lineHeight = size * 1.3;
  const blockHeight = lines.length * lineHeight + pad * 2;
  ctx.save();
  ctx.fillStyle = "#230c15";
  ctx.fillRect(0, height - blockHeight, width, blockHeight);
  ctx.textBaseline = "middle";
  ctx.direction = ar ? "rtl" : "ltr";
  ctx.textAlign = ar ? "right" : "left";
  lines.forEach((line, index) => {
    let font = size;
    ctx.font = `${font}px sans-serif`;
    const available = width - pad * 2;
    if (ctx.measureText(line).width > available) {
      font = Math.max(8, (size * available) / ctx.measureText(line).width);
      ctx.font = `${font}px sans-serif`;
    }
    ctx.fillStyle = index === 0 ? "#E8C58C" : "#F5EEE9";
    ctx.fillText(
      line,
      ar ? width - pad : pad,
      height - blockHeight + pad + lineHeight * (index + 0.5),
      available,
    );
  });
  ctx.restore();
}
