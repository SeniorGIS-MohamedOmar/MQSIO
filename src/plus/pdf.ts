import { comparisonStatus } from "./session";
import { t } from "./i18n";
import type { ComparisonInput } from "./ComparisonReport";
import { indexEvidence, located, type Evidence } from "./evidence";
import { observationLabels, reportLocale, selectedSignatories } from "./report";
import { taskLabel, roleLabel } from "./reportLabels";

// A4 at roughly 150 dpi. Canvas uses the browser's offline text shaping and
// fallback fonts. Keep HTML print available for selectable text.
const width = 1240,
  height = 1754,
  margin = 76;
export function pdfFromPages(pages: readonly Blob[]) {
  if (!pages.length) throw Error("No pages");
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let size = 0;
  function append(part: string | Blob) {
    const data = typeof part === "string" ? new Blob([part]) : part;
    parts.push(data);
    size += data.size;
  }
  function object(value: string, stream?: Blob) {
    offsets.push(size);
    append(offsets.length - 1 + " 0 obj\n" + value + "\n");
    if (stream) {
      append("stream\n");
      append(stream);
      append("\nendstream\n");
    }
    append("endobj\n");
  }
  append("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object(
    "<< /Type /Pages /Count " +
      pages.length +
      " /Kids [" +
      pages.map((_, i) => 3 + 3 * i + " 0 R").join(" ") +
      "] >>",
  );
  pages.forEach((page, i) => {
    const id = 3 + i * 3;
    object(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im " +
        (id + 1) +
        " 0 R >> >> /Contents " +
        (id + 2) +
        " 0 R >>",
    );
    object(
      "<< /Type /XObject /Subtype /Image /Width " +
        width +
        " /Height " +
        height +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        page.size +
        " >>",
      page,
    );
    const content = new Blob(["q 595 0 0 842 0 0 cm /Im Do Q"]);
    object("<< /Length " + content.size + " >>", content);
  });
  const start = size;
  append("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (const offset of offsets.slice(1))
    append(String(offset).padStart(10, "0") + " 00000 n \n");
  append(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      start +
      "\n%%EOF\n",
  );
  return new Blob(parts, { type: "application/pdf" });
}

export async function comparisonPDF(input: ComparisonInput, budget: number) {
  const { language, dir } = reportLocale(input.language, input.preference);
  const labels = observationLabels(language);
  const { records, links } = indexEvidence(input.items, input.pairs);
  const title = taskLabel(language, input.task, input.custom);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  const pages: Blob[] = [];
  const maxY = height - margin;
  let y = 0,
    size = 0;
  await document.fonts.ready;
  async function flush() {
    c.direction = "ltr";
    c.textAlign = "center";
    c.font = "20px sans-serif";
    c.fillStyle = "#435c78";
    c.fillText(
      "MQSIO PLUS    /    " + (pages.length + 1),
      width / 2,
      height - 28,
    );
    const page = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error("PDF"))),
        "image/jpeg",
        0.92,
      ),
    );
    size += page.size;
    if (size > budget) throw Error("Export budget exceeded");
    pages.push(page);
  }
  function start() {
    c.fillStyle = "white";
    c.fillRect(0, 0, width, height);
    c.fillStyle = "#155aa9";
    c.fillRect(margin, margin, width - 2 * margin, 5);
    y = margin + 36;
  }
  async function space(h: number) {
    if (y + h > maxY) {
      await flush();
      start();
    }
  }
  async function text(
    value: string,
    px = 24,
    strong = false,
    direction: CanvasDirection = dir === "rtl" ? "rtl" : "ltr",
  ) {
    if (!value) return;
    const font = (strong ? "bold " : "") + px + "px sans-serif";
    const leading = Math.ceil(px * 1.55);
    const line = async (s: string) => {
      await space(leading);
      c.direction = direction;
      c.font = font;
      c.textAlign = "start";
      c.fillStyle = strong ? "#164787" : "#162f50";
      c.fillText(s, direction === "rtl" ? width - margin : margin, y + px);
      y += leading;
    };
    for (const paragraph of value.split("\n")) {
      let buffer = "";
      c.font = font;
      for (const word of paragraph.split(/(\s+)/u)) {
        if (buffer && c.measureText(buffer + word).width > width - 2 * margin) {
          await line(buffer);
          buffer = "";
        }
        if (c.measureText(word).width <= width - 2 * margin) {
          buffer += word;
          continue;
        }
        for (const char of word) {
          if (c.measureText(buffer + char).width > width - 2 * margin) {
            await line(buffer);
            buffer = "";
          }
          buffer += char;
        }
      }
      await line(buffer);
    }
  }
  async function draw(src: string, x: number, w: number, h: number) {
    if (!src.startsWith("blob:")) throw Error("Local image required");
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * scale,
      ih = img.naturalHeight * scale;
    c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  start();
  const logos = input.logos ?? [];
  for (const [i, logo] of logos.entries())
    await draw(logo.src, margin + i * 365, 335, 95);
  if (logos.length) y += 120;
  await text(title, 40, true);
  await text(input.reviewedSummary ?? "");
  async function row(r: Evidence, label: string) {
    const src = input.images.get(r.id);
    await space(src ? 600 : 220);
    await text(
      [label, r.project, r.stage, r.asset].filter(Boolean).join(" · "),
      29,
      true,
    );
    await text([r.activity, r.mime, r.createdAt].join(" · "));
    await text(r.sessionId + " · " + r.id, 19, false, "ltr");
    const p = r.location;
    await text(
      located(p)
        ? "WGS84  " +
            p.latitude +
            ", " +
            p.longitude +
            "  ± " +
            p.accuracy +
            " m"
        : "WGS84 —",
      22,
      false,
      "ltr",
    );
    if (src) {
      await space(420);
      await draw(src, margin, width - margin * 2, 400);
      y += 420;
    }
    await text(input.reviewedNotes?.get(r.id) ?? "");
    y += 24;
  }
  const group = input.group;
  const key = (r: Evidence) =>
    !group
      ? ""
      : group === "location"
        ? r.location
          ? [r.location.latitude, r.location.longitude].join(",")
          : "—"
        : (r[group] ?? "");
  for (const r of [...input.items].sort(
    (a, b) =>
      key(a).localeCompare(key(b), language) ||
      a.createdAt.localeCompare(b.createdAt),
  )) {
    const pair = links.get(r.id);
    if (pair?.after === r.id) continue;
    if (pair) {
      await space(pair.after ? 1330 : 680);
      await text(pair.id + " · " + comparisonStatus(pair, language), 21, true);
    }
    await row(
      r,
      !pair
        ? r.plus?.phase === "after"
          ? labels.after + " · " + t(language, "Review required")
          : ""
        : pair.after
          ? labels.before
          : labels.before + " · " + labels.pending,
    );
    if (pair?.after) await row(records.get(pair.after)!, labels.after);
  }
  for (const person of selectedSignatories(input.signatories)) {
    await space(155);
    await text(
      roleLabel(language, person.role) + " · " + person.name,
      24,
      true,
    );
    if (person.signatureArea) {
      y += 70;
      c.fillStyle = "#557195";
      c.fillRect(dir === "rtl" ? width - margin - 360 : margin, y, 360, 2);
      y += 20;
    }
  }
  await flush();
  return pdfFromPages(pages);
}
