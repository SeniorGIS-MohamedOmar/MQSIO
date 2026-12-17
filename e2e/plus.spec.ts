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
  await expect(dialog.locator('img[alt="gulf"], img[alt="neom"], img[alt="consultant"]')).toHaveCount(0);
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
    if (f === "docx") {
      const header = await doc.file("word/header1.xml")!.async("string");
      expect(header.match(/<w:drawing>/g)?.length ?? 0).toBe(0);
    } else {
      const drawing = await doc.file("xl/drawings/drawing1.xml")!.async("string");
      expect(drawing.match(/<xdr:pic>/g)?.length ?? 0).toBe(2);
    }
  }
  expect(errors).toEqual([]);
});
test("PLUS video label survives encoding and a declined link retains both captures", async ({
  page,
}) => {
  test.setTimeout(75000);
  await page.goto("/");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBeGreaterThan(0);
  await page.getByTestId("phase").selectOption("before");
  await page.getByRole("button", { name: "Video", exact: true }).click();
  await page.getByLabel("Start recording").click();
  await page.waitForTimeout(1800);
  await page.getByLabel("Stop recording").click();
  await expect(page.locator(".tabs")).toContainText("1");
  await page.getByRole("button", { name: /Records 1/ }).click();
  const v = page.locator(".record video");
  const check = await v.evaluate(async (video: HTMLVideoElement) => {
    video.muted = true;
    await video.play();
    await new Promise<void>((resolve) =>
      video.requestVideoFrameCallback(() => resolve()),
    );
    video.pause();
    const c = document.createElement("canvas");
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(video, 0, 0);
    const size = Math.max(8, Math.min(28, c.width / 48, c.height / 45));
    const y = Math.floor(c.height - (8 * 1.3 + 1.4) * size + 2 * size);
    const pixels = ctx.getImageData(0, y, c.width, Math.floor(size * 1.3)).data;
    let ink = 0,
      beyond = 0;
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] > 140 && pixels[i + 1] > 140) {
        if ((i / 4) % c.width < 6 * size) ink++;
        else beyond++;
      }
    return { ink, beyond };
  });
  expect(check.ink).toBeGreaterThan(10);
  expect(check.beyond).toBeLessThan(15);
  const w = page.getByTestId("workbench");
  await w.locator("summary").first().click();
  for (const format of ["XLSX", "DOCX"]) {
    const pending = page.waitForEvent("download", { timeout: 20000 });
    await w.getByRole("button", { name: format, exact: true }).click();
    const z = await JSZip.loadAsync(
      await readFile(await (await pending).path()),
    );
    expect(
      await z
        .file(format === "DOCX" ? "word/document.xml" : "xl/sharedStrings.xml")!
        .async("string"),
    ).toContain("Pending After");
  }
  await page.getByRole("button", { name: "Camera", exact: true }).click();
  await page.getByRole("button", { name: "Photo", exact: true }).click();
  await page.getByTestId("phase").selectOption("after");
  await page.getByTestId("target").selectOption({ index: 1 });
  page.once("dialog", (d) => d.dismiss());
  await page.getByLabel("Capture photo").click();
  await expect(page.locator(".tabs")).toContainText("2");
  await page.reload();
  await page.getByRole("button", { name: /Records 2/ }).click();
  await expect(page.locator(".record")).toHaveCount(2);
  await expect(page.locator(".record-info").last()).toContainText(
    "Pending After",
  );
  await expect(page.locator(".record-info").first()).toContainText(
    "Review required",
  );
});

test("only an explicit startup retry bypasses a failed application URL", async ({
  page,
}) => {
  const requests = new Set<string>();
  await page.route(/\/assets\/App-[\w-]+\.js$/, (route) => {
    requests.add(route.request().url());
    return requests.size === 1 ? route.abort() : route.continue();
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "MQSIO could not start" }),
  ).toBeVisible();
  expect(requests.size).toBe(1);
  await page.getByRole("button", { name: "Retry Startup" }).click();
  await expect(
    page.getByRole("heading", { name: "Field camera", exact: true }),
  ).toBeVisible();
  expect(requests.size).toBe(2);
});
