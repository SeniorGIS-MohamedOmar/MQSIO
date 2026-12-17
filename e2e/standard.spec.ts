import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";
test.use({ storageState: { cookies: [], origins: [] } });
for (const locale of ["ar-SA", "en-GB", "nl-NL"]) {
  test.describe(locale, () => {
    test.use({ locale });
    test("confirm language, switch and reopen offline", async ({
      page,
      context,
    }) => {
      await page.goto("/");
      const arabic = locale === "ar-SA";
      await expect(page.locator("select")).toHaveValue(arabic ? "ar" : "en");
      await expect(page.locator(".viewfinder")).toHaveCount(0);
      await page.locator("select").selectOption("ar");
      await page.getByRole("button", { name: "تأكيد اللغة" }).click();
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await page.getByLabel("اسم المشروع").fill("North الموقع");
      await expect(page.locator(".privacy")).toContainText("بياناتك");
      await expect(page.locator(".developer-signature")).toHaveText(
        "SENIOR GIS : MOHAMED OMAR",
      );
      await expect(page.locator(".developer-signature + footer")).toContainText(
        "MQSIO",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await expect
        .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
        .toBe(true);
      await context.setOffline(true);
      await page.reload();
      await expect(page.getByLabel("اسم المشروع")).toHaveValue("North الموقع");
      await page.getByLabel("اللغة").selectOption("en");
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
      await page.reload();
      await expect(page.getByLabel("Project name")).toHaveValue("North الموقع");
      await expect(page.locator("footer")).toContainText("BUILT FOR THE FIELD");
    });
  });
}
test("task snapshots, optional logos, GPS provenance and Arabic Office downloads", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByRole("button", { name: "Confirm language" }).click();
  const task = page.getByLabel("Field task");
  await expect(task).toHaveValue("Inspection");
  for (const name of [
    "Inspection",
    "Documentation",
    "Monitoring",
    "Assessment",
    "Survey",
    "Maintenance",
    "Other",
  ]) {
    await task.selectOption(name);
    await expect(task).toHaveValue(name);
  }
  await expect(page.getByLabel("Capture photo")).toBeDisabled();
  await page.getByLabel("Custom task name").fill("Survey");
  await page.getByLabel("Stage name").fill("مشروع 17");
  await page.reload();
  await expect(page.getByLabel("Custom task name")).toHaveValue("Survey");
  await expect(page.getByText("● GPS FIX")).toBeVisible();
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBeGreaterThan(0);
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("Photo saved");
  await task.selectOption("Monitoring");
  await page.getByRole("button", { name: /Records/ }).click();
  const download = async (selector: string) => {
    const pending = page.waitForEvent("download", { timeout: 15000 });
    await page.locator(selector).click();
    return JSZip.loadAsync(await readFile((await (await pending).path())!));
  };
  const csv = await (
    await download("button.export:not(.inspection-export button)")
  )
    .file("records.csv")!
    .async("string");
  expect(csv).toMatch(/"Survey","browser-geolocation","[^"]+Z","false"/);
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("ar");
  await expect(page.locator(".inspection-export")).toContainText(
    "تقرير مراقبة",
  );
  await page.locator(".logo-options summary").click();
  const logoChecks = page.locator(".logo-options input[type=checkbox]");
  await expect(logoChecks).toHaveCount(3);
  for (const checkbox of await logoChecks.all()) await expect(checkbox).not.toBeChecked();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  for (let mask = 0; mask < 8; mask++) {
    // The first exports exercise untouched defaults. Upload is explicit opt-in.
    if (mask === 1) {
      await page.locator(".logo-options input[type=file]").nth(1).setInputFiles("public/mqsio-icon-192.png");
      await expect(logoChecks.nth(1)).toBeChecked();
    }
    for (let i = 0; mask !== 0 && i < 3; i++)
      await page
        .locator(".logo-options input[type=checkbox]")
        .nth(i)
        .setChecked(!!(mask & (1 << i)));
    const count = mask.toString(2).replaceAll("0", "").length;
    for (const format of ["docx", "xlsx"]) {
      await page.locator(".report-options select").first().selectOption(format);
      const zip = await download(".inspection-export button.export");
      const word = format === "docx";
      const header = await zip
        .file(word ? "word/header1.xml" : "xl/sharedStrings.xml")!
        .async("string");
      expect(header).toContain("تقرير مراقبة");
      const text = word
        ? await zip.file("word/document.xml")!.async("string")
        : header;
      expect(text).toContain("النشاط الميداني");
      expect(text).toContain("Survey");
      expect(text).toContain("مشروع 17");
      expect(text).not.toContain("SENIOR GIS");
      const layout = word
        ? text
        : await zip.file("xl/worksheets/sheet1.xml")!.async("string");
      expect(layout).toContain(word ? "w:bidiVisual" : 'rightToLeft="1"');
      if (word) expect(header.match(/<w:drawing>/g)?.length ?? 0).toBe(count);
      else
        expect(
          (await zip.file("xl/drawings/drawing1.xml")!.async("string")).match(
            /<xdr:pic>/g,
          ),
        ).toHaveLength(count + 1);
    }
  }
  await page
    .locator("input[type=file]")
    .nth(1)
    .setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("broken"),
    });
  await download(".inspection-export button.export");
  await expect(page.locator(".report-progress")).toContainText("تخطي شعار");
});

test("Arabic recovery retries denied storage and preserves the confirmed task", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("select").selectOption("ar");
  await page.getByRole("button", { name: "تأكيد اللغة" }).click();
  await page.getByLabel("المهمة الميدانية").selectOption("Documentation");
  await page.addInitScript(() => {
    const original = window.indexedDB;
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      get() {
        if (!sessionStorage.getItem("allow-test-db"))
          throw new DOMException("Storage unavailable", "SecurityError");
        return original;
      },
    });
  });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("لم تُحذف بياناتك");
  await page.evaluate(() => sessionStorage.setItem("allow-test-db", "yes"));
  await page.getByRole("button", { name: "إعادة تحميل السجلات" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByLabel("المهمة الميدانية")).toHaveValue(
    "Documentation",
  );
});
