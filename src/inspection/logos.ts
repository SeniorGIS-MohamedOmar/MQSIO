import type { ReportLogo } from "./generate";

/** No third-party logo ships with the app. Each slot stays empty until the user picks a file. */
export type LogoChoices = Partial<
  Record<"company" | "consultant" | "owner", File>
>;

// Only local PNG/JPEG uploads. Normalize uploads for both Office writers.
export async function loadLogo(
  source: File | undefined,
  signal?: AbortSignal,
): Promise<ReportLogo | undefined> {
  if (!source) return;
  try {
    if (
      !["image/png", "image/jpeg"].includes(source.type) ||
      source.size > 10 * 1024 * 1024
    )
      return;
    const url = URL.createObjectURL(source);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const { naturalWidth: width, naturalHeight: height } = image;
      if (!width || !height) return;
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
