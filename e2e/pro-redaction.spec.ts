import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import type { redactPhoto } from "../src/pro/redaction";

test("PRO redaction keeps original JPEG and omits its embedded comment from the PNG", async ({
  page,
}) => {
  // Exercise the isolated module without adding a route or changing the application bundle.
  const js = ts.transpileModule(readFileSync("src/pro/redaction.ts", "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText;
  await page.addScriptTag({ content: "window.exports={};" + js });
  const result = await page.evaluate(async () => {
    const redact = (
      window as unknown as { exports: { redactPhoto: typeof redactPhoto } }
    ).exports.redactPhoto;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 8;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 8, 8);
    const jpeg = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b!), "image/jpeg"),
    );
    const marker = "PRIVATE";
    const source = new Blob(
      [
        jpeg.slice(0, 2),
        new Uint8Array([255, 254, 0, marker.length + 2]),
        marker,
        jpeg.slice(2),
      ],
      { type: "image/jpeg" },
    );
    const bytes = await source.text();
    const mask = { x: 2, y: 2, width: 3, height: 3 };
    const result = await redact(source, "original", [mask]);
    const bitmap = await createImageBitmap(result.file);
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    let rejected = 0;
    for (const regions of [
      [],
      [{ ...mask, x: -1 }],
      [{ ...mask, width: 9 }],
      [{ ...mask, y: 1.2 }],
    ]) {
      try {
        await redact(source, "original", regions);
      } catch {
        rejected++;
      }
    }
    return {
      rejected,
      original: bytes.includes(marker) && bytes === (await source.text()),
      leaked: (await result.file.text()).includes(marker),
      type: result.file.type,
      masked: Array.from(ctx.getImageData(2, 2, 1, 1).data),
      untouched: ctx.getImageData(1, 1, 1, 1).data[0],
      audit: result.audit,
      review: result.requiresReview,
    };
  });
  expect(result).toMatchObject({
    rejected: 4,
    original: true,
    leaked: false,
    type: "image/png",
    masked: [0, 0, 0, 255],
    audit: { evidenceId: "original", transformation: "opaque-black" },
    review: true,
  });
  expect(result.untouched).toBeGreaterThan(240);
});
