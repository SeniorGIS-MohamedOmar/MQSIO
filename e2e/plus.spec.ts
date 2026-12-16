import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import { languages } from "../src/plus/report";
test.describe("PLUS first run", () => {
  test.use({ locale: "fr-FR", storageState: { origins: [], cookies: [] } });
  test("French first launch and offline switching across 15 languages with a fixed report locale", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await expect(page.locator("select")).toHaveValue("fr");
    await page.getByRole("button", { name: "Confirmer" }).click();
    const ui = page.locator("aside select").first();
    const report = page.getByTestId("report-language");
    await report.selectOption("ur");
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await context.setOffline(true);
    for (const l of languages) {
      await ui.selectOption(l);
      await expect(page.locator("html")).toHaveAttribute(
        "dir",
        ["ar", "ur"].includes(l) ? "rtl" : "ltr",
      );
      await expect(page.locator("html")).toHaveAttribute("lang", l);
      await expect(report).toHaveValue("ur");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        l,
      ).toBeTruthy();
    }
    await page.reload();
    await expect(ui).toHaveValue("sw");
    await expect(report).toHaveValue("ur");
  });
});
test("offline pending link across reload, localized report, review and real package", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByLabel("Project name").fill("P1 المحطة");
  await page.getByLabel("Asset ID").fill("A-001");
  await page.getByTestId("report-language").selectOption("ar");
  async function camera() {
    await page.getByRole("button", { name: "Enable camera" }).click();
    await expect
      .poll(() =>
        page
          .locator(".viewfinder video")
          .evaluate((v: HTMLVideoElement) => v.videoWidth),
      )
      .toBeGreaterThan(0);
  }
  await camera();
  await page.getByTestId("phase").selectOption("before");
  await page.getByLabel("Capture photo").click();
  await expect(page.locator(".tabs")).toContainText("1");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await camera();
  await page.getByTestId("phase").selectOption("after");
  await expect(page.getByLabel("Capture photo")).toBeDisabled();
  await page.getByTestId("target").selectOption({ index: 1 });
  page.once("dialog", async (d) => {
    expect(d.message()).toContain("A-001");
    await d.accept();
  });
  await page.getByLabel("Capture photo").click();
  await expect(page.locator(".tabs")).toContainText("2");
  await page.getByRole("button", { name: /Records/ }).click();
  await expect(page.locator(".record")).toHaveCount(2);
  const note = page.locator(".record details").first();
  await note.locator("summary").click();
  await note.locator("textarea").fill("Manual Z-12");
  await note.getByRole("button", { name: /Save/ }).click();
  await expect(note.locator("output")).toHaveText("Saved");
  const w = page.getByTestId("workbench");
  await w.locator("summary").first().click();
  await w.getByRole("button", { name: "Session review" }).click();
  await expect(w.locator("output")).not.toContainText("Pending After");
  await w.getByRole("button", { name: "Duplicates" }).click();
  await expect(w.locator("output")).not.toHaveText("…");
  await w.getByText("Signatures", { exact: true }).first().click();
  await w.locator(".plus-person").first().locator("input").first().check();
  await w.locator(".plus-person input[dir=auto]").first().fill("Test Author");
  await w.getByRole("button", { name: /Preview/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("article")).toHaveAttribute("dir", "rtl");
  for (const value of ["قبل", "بعد", "Test Author", "Manual Z-12"])
    await expect(dialog).toContainText(value);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await w.getByText("ZIP · Manifest.json").click();
  await w.getByLabel("PDF", { exact: true }).check();
  await w.getByLabel("XLSX").check();
  await w.getByLabel("DOCX").check();
  const download = page.waitForEvent("download", { timeout: 45000 });
  await w.getByRole("button", { name: "MQSIO PLUS · ZIP" }).click();
  const z = await JSZip.loadAsync(
    await readFile(await (await download).path()),
    { checkCRC32: true },
  );
  const m = JSON.parse(await z.file("Manifest.json")!.async("string"));
  const csv = await z.file("reports/report.csv")!.async("string");
  for (const r of m.records) expect(csv).toContain("../" + r.path);
  const pdf = await z.file("reports/report.pdf")!.async("nodebuffer");
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.subarray(-6).toString()).toContain("%%EOF");
  expect(m.language).toBe("ar");
  expect(m.records).toHaveLength(2);
  expect(m.pairs[0].after).toBe(m.records[1].id);
  for (const r of m.records)
    expect(
      (await z.file(r.path)!.async("uint8array")).byteLength,
    ).toBeGreaterThan(500);
  for (const f of ["xlsx", "docx"]) {
    const doc = await JSZip.loadAsync(
      await z.file("reports/report." + f)!.async("uint8array"),
    );
    const xml = await doc
      .file(f === "xlsx" ? "xl/sharedStrings.xml" : "word/document.xml")!
      .async("string");
    for (const value of ["قبل", "بعد", "Test Author", "Manual Z-12"])
      expect(xml).toContain(value);
  }
  expect(errors).toEqual([]);
});
