import gulfUrl from "../../file_00000000e30c82438648e9277477d724 (2).png";
import neomUrl from "../../02_logo_3x_navy.png";
import type { ReportLogo } from "./generate";

export const defaults = { gulf: gulfUrl, consultant: "", neom: neomUrl };
export type LogoChoices = Record<keyof typeof defaults, string | File>;

// Only local PNG/JPEG uploads and bundled assets. Normalize uploads for both Office writers.
export async function loadLogo(
  source: string | File,
  signal?: AbortSignal,
): Promise<ReportLogo | undefined> {
  if (!source) return;
  try {
    let blob: Blob;
    if (typeof source === "string") {
      const response = await fetch(source, { signal });
      if (!response.ok) return;
      blob = await response.blob();
    } else blob = source;
    if (
      !["image/png", "image/jpeg"].includes(blob.type) ||
      blob.size > 10 * 1024 * 1024
    )
      return;
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const { naturalWidth: width, naturalHeight: height } = image;
      if (!width || !height) return;
      if (typeof source === "string")
        return {
          bytes: new Uint8Array(await blob.arrayBuffer()),
          width,
          height,
          label: source === neomUrl ? "NEOM Nature Reserve" : "Gulf Skyline",
        };
      const scale = Math.min(1, 800 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (png)
        return {
          bytes: new Uint8Array(await png.arrayBuffer()),
          width: canvas.width,
          height: canvas.height,
        };
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    // Unavailable branding never blocks evidence export.
  }
}
