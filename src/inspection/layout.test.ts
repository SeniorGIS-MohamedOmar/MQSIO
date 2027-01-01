import { describe, expect, it } from "vitest";
import { containPhoto, excelPhotoLayout, wordPhotoLayout } from "./layout";
const landscape = { width: 1920, height: 1080 };
const portrait = { width: 1080, height: 1920 };
const tallPhone = { width: 1080, height: 2400 };
describe("report photos fill the whole photo cell", () => {
  for (const [name, photos] of Object.entries({
    landscape: [landscape],
    portrait: [portrait],
    mixed: [landscape, portrait, { width: 1200, height: 1200 }],
    "tall phone": [landscape, tallPhone],
  }))
    it(`${name}: no empty space, cropping or stretching in Excel or Word`, () => {
      const excel = excelPhotoLayout(photos);
      const word = wordPhotoLayout(photos);
      for (const [index, photo] of photos.entries()) {
        const ratio = photo.width / photo.height;
        expect(excel.columnWidth / excel.cellHeights[index]).toBeCloseTo(
          ratio,
          1,
        );
        expect(word.images[index].width).toBe(word.cellWidth);
        expect(
          word.images[index].width / word.images[index].height,
        ).toBeCloseTo(ratio, 1);
        // One landscape A4 page holds the tallest photograph, and Excel allows 409 pt rows.
        expect((excel.cellHeights[index] * 72) / 96).toBeLessThanOrEqual(330);
        expect(word.images[index].height).toBeLessThanOrEqual(460);
      }
    });
  it("gives landscape photographs the full column and portrait ones a larger size than before", () => {
    expect(excelPhotoLayout([landscape]).columnWidth).toBe(308);
    expect(excelPhotoLayout([portrait]).columnWidth).toBeGreaterThan(240);
    expect(wordPhotoLayout([landscape]).cellWidth).toBeGreaterThan(345);
  });
  it("does not let one extreme picture shrink every other photograph", () => {
    const excel = excelPhotoLayout([landscape, { width: 100, height: 2000 }]);
    expect(excel.columnWidth).toBeGreaterThanOrEqual(180);
    expect((excel.cellHeights[1] * 72) / 96).toBeLessThanOrEqual(330);
  });
  it("enlarges small photos proportionally and rejects broken dimensions", () => {
    expect(containPhoto(100, 50, 300, 200)).toEqual({
      width: 300,
      height: 150,
    });
    expect(() => containPhoto(0, 30, 300, 200)).toThrow();
    expect(() => excelPhotoLayout([{ width: 0, height: 30 }])).toThrow();
  });
});
