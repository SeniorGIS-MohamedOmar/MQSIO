type Region = Readonly<{ x: number; y: number; width: number; height: number }>;
// Coordinates are pixels in the decoded, orientation-corrected bitmap shown for review.
// Keep audit information internal. Only the freshly encoded PNG is a sharing candidate.
export async function redactPhoto(
  source: Blob,
  evidenceId: string,
  regions: readonly Region[],
) {
  if (
    !evidenceId.trim() ||
    !regions.length ||
    !["image/png", "image/jpeg"].includes(source.type)
  )
    throw Error("Expected an identified still image and selected regions");
  const masks = regions.map(({ x, y, width, height }) => ({
    x,
    y,
    width,
    height,
  }));
  const image = await createImageBitmap(source, {
    imageOrientation: "from-image",
  });
  const canvas = document.createElement("canvas");
  try {
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas unavailable");
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = "#000";
    for (const { x, y, width, height } of masks) {
      if (
        ![x, y, width, height].every(Number.isSafeInteger) ||
        x < 0 ||
        y < 0 ||
        width < 1 ||
        height < 1 ||
        x + width > image.width ||
        y + height > image.height
      )
        throw Error("Mask outside image");
      ctx.fillRect(x, y, width, height);
    }
    const file = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b?.size && b.type === "image/png"
            ? resolve(b)
            : reject(Error("Cannot encode derivative")),
        "image/png",
      ),
    );
    return {
      file,
      label: "Redacted copy",
      requiresReview: true,
      audit: {
        evidenceId,
        transformation: "opaque-black",
        width: image.width,
        height: image.height,
        masks,
      },
    };
  } finally {
    image.close();
    canvas.width = canvas.height = 0;
  }
}
