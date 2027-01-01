import { test, expect } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
test("landscape and portrait photographs fill the whole Excel and Word photo cell without cropping", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement("canvas");
      c.width = 1280;
      c.height = 720;
      (window as any).portraitCamera = c;
      function draw() {
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#d9c7a6";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = "#681B35";
        ctx.fillRect(0, 0, 40, 40);
        ctx.fillStyle = "#f47a26";
        ctx.fillRect(c.width - 40, c.height - 40, 40, 40);
        requestAnimationFrame(draw);
      }
      draw();
      return c.captureStream(24);
    };
  });
  await page.goto("/");
  await page.getByLabel("Asset ID").fill("FIT001");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBe(1280);
  await page
    .getByRole("button", { name: "Capture photo", exact: true })
    .click();
  await expect(page.getByRole("button", { name: /^Records 1$/ })).toBeVisible();
  await page.evaluate(() => {
    const c = (window as any).portraitCamera as HTMLCanvasElement;
    c.width = 720;
    c.height = 1280;
  });
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoHeight),
    )
    .toBe(1280);
  await page
    .getByRole("button", { name: "Capture photo", exact: true })
    .click();
  await expect(page.getByRole("button", { name: /^Records 2$/ })).toBeVisible();
  await page.getByRole("button", { name: /^Records 2$/ }).click();
  const report = page.getByRole("region", { name: "Export Inspection Report" });
  const excelDownload = page.waitForEvent("download");
  await report
    .getByRole("button", { name: "Export Inspection Report", exact: true })
    .click();
  const excel = await excelDownload;
  await excel.saveAs("/tmp/mqsio-report-fit.xlsx");
  const Excel = (await import("exceljs")).default;
  const workbook = new Excel.Workbook();
  await workbook.xlsx.load(await readFile("/tmp/mqsio-report-fit.xlsx"));
  const sheet = workbook.getWorksheet("Fence Inspection")!;
  const photos = sheet
    .getImages()
    .filter((image) => image.range.tl.nativeRow >= 4);
  expect(photos).toHaveLength(2);
  const column = sheet.getColumn(7).width! * 7;
  for (const [index, photo] of photos.entries()) {
    const { tl, br } = photo.range;
    // From the cell's first corner to its last one: no empty space on any side.
    expect([tl.nativeCol, tl.nativeRow]).toEqual([6, 4 + index]);
    expect([tl.nativeColOff, tl.nativeRowOff]).toEqual([0, 0]);
    expect([br.nativeCol, br.nativeRow]).toEqual([7, 5 + index]);
    expect([br.nativeColOff, br.nativeRowOff]).toEqual([0, 0]);
    const height = (sheet.getRow(5 + index).height * 96) / 72;
    expect(column / height).toBeCloseTo(
      index === 0 ? 1280 / 720 : 720 / 1280,
      1,
    );
  }
  expect(sheet.getRow(6).height).toBeGreaterThan(sheet.getRow(5).height);
  await page.getByLabel("Report format").selectOption("docx");
  const wordDownload = page.waitForEvent("download");
  await report
    .getByRole("button", { name: "Export Inspection Report", exact: true })
    .click();
  await (await wordDownload).saveAs("/tmp/mqsio-report-fit.docx");
  const word = await JSZip.loadAsync(
    await readFile("/tmp/mqsio-report-fit.docx"),
  );
  const xml = await word.file("word/document.xml")!.async("string");
  const pictures = (
    xml.match(/<wp:inline\b[\s\S]*?<\/wp:inline>/g) || []
  ).filter((s) => s.includes("Stamped photograph"));
  expect(pictures).toHaveLength(2);
  for (const [index, picture] of pictures.entries()) {
    const size = /<wp:extent cx="(\d+)" cy="(\d+)"/.exec(picture)!;
    const width = Number(size[1]) / 9525,
      height = Number(size[2]) / 9525;
    expect(width).toBe(258);
    expect(height).toBeLessThanOrEqual(460.01);
    expect(width / height).toBeCloseTo(
      index === 0 ? 1280 / 720 : 720 / 1280,
      2,
    );
    if (index === 1) expect(height).toBeGreaterThan(400);
  }
  // The photo cell is exactly as wide as its photo and has no inner margins.
  const cells = (xml.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).filter((s) =>
    s.includes("Stamped photograph"),
  );
  for (const cell of cells) {
    expect(Number(/<w:tcW[^>]*w:w="(\d+)"/.exec(cell)![1]) / 15).toBeCloseTo(
      258,
      -1,
    );
    expect(cell.match(/<w:tcMar>[\s\S]*<\/w:tcMar>/)![0]).not.toMatch(
      /w:w="[1-9]/,
    );
  }
  const tableMargins = xml.match(/<w:tblCellMar>[\s\S]*?<\/w:tblCellMar>/g)!;
  expect(tableMargins.at(-1)).toMatch(/<w:top [^>]*w:w="0"/);
  expect(tableMargins.at(-1)).toMatch(/<w:bottom [^>]*w:w="0"/);
  expect(xml).toContain("w:cantSplit");
  expect(xml).toContain("w:tblHeader");
});
