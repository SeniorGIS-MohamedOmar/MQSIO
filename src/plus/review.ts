import { digest } from "./export";
import { indexEvidence, type Evidence, type Pair } from "./evidence";

// Difference hash over a 9 by 8 luminance grid.
export function differenceHash(grid: Uint8Array) {
  if (grid.length !== 72) throw Error("Expected 9x8");
  let bits = 0n;
  for (let i = 0; i < 72; i++)
    if (i % 9 !== 8) bits = bits * 2n + BigInt(grid[i] > grid[i + 1]);
  return bits;
}
export async function imageHash(blob: Blob) {
  const image = await createImageBitmap(blob, {
    resizeWidth: 9,
    resizeHeight: 8,
  });
  try {
    const canvas = new OffscreenCanvas(9, 8);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas unavailable");
    ctx.drawImage(image, 0, 0, 9, 8);
    const pixels = ctx.getImageData(0, 0, 9, 8).data;
    return differenceHash(
      Uint8Array.from({ length: 72 }, (_, i) =>
        Math.round(
          0.299 * pixels[i * 4] +
            0.587 * pixels[i * 4 + 1] +
            0.114 * pixels[i * 4 + 2],
        ),
      ),
    );
  } finally {
    image.close();
  }
}
// Run outside capture in a worker. The caller chooses the visual review threshold.
export async function* candidates(
  items: readonly Evidence[],
  pairs: readonly Pair[],
  threshold: number,
  visual = imageHash,
) {
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 64)
    throw Error("Invalid threshold");
  const { links } = indexEvidence(items, pairs);
  const seen: { item: Evidence; hash: string; bits?: bigint }[] = [];
  for (const item of items) {
    const hash = await digest(await item.blob.arrayBuffer());
    const bits =
      item.kind === "photo"
        ? await visual(item.blob).catch(() => undefined)
        : undefined;
    for (const prev of seen) {
      const exact = hash === prev.hash;
      if (!exact) {
        if (bits === undefined || prev.bits === undefined) continue;
        let diff = prev.bits ^ bits,
          n = 0;
        while (diff) {
          diff &= diff - 1n;
          n++;
        }
        if (n > threshold) continue;
      }
      yield {
        ids: [prev.item.id, item.id],
        type: exact ? "identical" : "similar",
        paired:
          links.has(item.id) && links.get(item.id) === links.get(prev.item.id),
        sameAsset:
          !!item.asset &&
          item.asset === prev.item.asset &&
          item.project === prev.item.project,
      };
    }
    seen.push({ item, hash, bits });
  }
}
