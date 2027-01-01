/** Contain the complete photo, including its stamp. Small images may be enlarged proportionally. */
export function containPhoto(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
) {
  if (
    ![width, height, maxWidth, maxHeight].every(
      (n) => Number.isFinite(n) && n > 0,
    )
  )
    throw new Error("Invalid report photo dimensions.");
  return width / height >= maxWidth / maxHeight
    ? { width: maxWidth, height: (maxWidth * height) / width }
    : { width: (maxHeight * width) / height, height: maxHeight };
}
interface Size {
  width: number;
  height: number;
}
/**
 * The widest cell that every photo fills from edge to edge at its natural height.
 * Portrait photos narrow the column instead of leaving empty space beside them, so
 * nothing is cropped or stretched. `minWidth` stops one extreme picture shrinking the rest.
 */
function photoCells(
  photos: readonly Size[],
  maxWidth: number,
  maxHeight: number,
  minWidth: number,
) {
  const narrowest = Math.min(
    ...photos.map(
      ({ width, height }) =>
        containPhoto(width, height, maxWidth, maxHeight).width,
    ),
  );
  const width = Math.floor(Math.max(minWidth, narrowest));
  return {
    width,
    images: photos.map((photo) =>
      containPhoto(
        photo.width,
        photo.height,
        width,
        Math.min(maxHeight, (width * photo.height) / photo.width),
      ),
    ),
  };
}
// 96 dpi pixels. 440 px (330 pt) fits one landscape A4 page with the logo header and sign-off.
const EXCEL_WIDTH = 308;
const EXCEL_HEIGHT = 440;
export function excelPhotoLayout(photos: readonly Size[]) {
  const { width, images } = photoCells(photos, EXCEL_WIDTH, EXCEL_HEIGHT, 180);
  return {
    columnWidth: width,
    cellHeights: images.map((image) => image.height),
    images,
  };
}
const WORD_WIDTH = 352;
const WORD_HEIGHT = 460;
export function wordPhotoLayout(photos: readonly Size[]) {
  const { width, images } = photoCells(photos, WORD_WIDTH, WORD_HEIGHT, 180);
  return { cellWidth: width, images };
}
