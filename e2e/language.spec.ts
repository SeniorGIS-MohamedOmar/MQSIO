import { test, expect, type Page } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
// The chosen language alone appears on every element, 2027-01-01.
// Names, file formats and international terms stay as they are in both languages.
const terms =
  /SENIOR GIS : MOHAMED OMAR|GIS FIELD TOOLS|MQSIO|BigDataCloud|WGS84|UTM|GPS|HTTPS|Safari|iPhone|macOS|Excel|Word|CSV|ZIP|PNG|JPEG|\.xlsx|\.docx|English|العربية|ND-FW-001|v2\.0|\d+[NS]|\b[XY]\b/g;
const wrong = { ar: /[A-Za-z]{2,}/, en: /\p{Script=Arabic}/u };
async function texts(page: Page) {
  const all = await page.evaluate(() => {
    document.querySelectorAll("details").forEach((d) => (d.open = true));
    const found: string[] = [document.title];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const tag = walk.currentNode.parentElement?.tagName;
      if (tag !== "SCRIPT" && tag !== "STYLE" && tag !== "NOSCRIPT")
        found.push(walk.currentNode.textContent || "");
    }
    for (const e of document.querySelectorAll("*"))
      for (const name of ["aria-label", "placeholder", "title", "alt"])
        found.push(e.getAttribute(name) || "");
    // A visible native file field speaks the browser's language, not the app's.
    for (const e of document.querySelectorAll<HTMLElement>("input[type=file]"))
      if (e.offsetWidth > 1) found.push("Choose File اختر ملفًا");
    return found;
  });
  return all.map((s) => s.replace(terms, "").trim()).filter(Boolean);
}
for (const language of ["ar", "en"] as const)
  test(`only ${language} appears on screens, messages, stamps and reports`, async ({
    page,
    context,
  }) => {
    test.setTimeout(90000);
    const ar = language === "ar";
    const check = async (where: string) =>
      expect(
        (await texts(page)).filter((s) => wrong[language].test(s)),
        where,
      ).toEqual([]);
    await context.route("https://api.bigdatacloud.net/**", (route) =>
      route.fulfill({
        json:
          new URL(route.request().url()).searchParams.get(
            "localityLanguage",
          ) === "ar"
            ? { countryName: "السعودية", city: "الرياض" }
            : { countryName: "Saudi Arabia", city: "Riyadh" },
      }),
    );
    await page.addInitScript((language) => {
      localStorage.setItem("mqsio-language", language);
      const draw = CanvasRenderingContext2D.prototype.fillText;
      const stamp: string[] = ((window as any).stamp = []);
      CanvasRenderingContext2D.prototype.fillText = function (...a: any) {
        stamp.push(a[0]);
        return (draw as any).apply(this, a);
      };
    }, language);
    await page.goto("/");
    await expect(page.locator(".launch-screen")).toHaveCount(0);
    await check("start");
    await page.locator(".place-ask .primary").click();
    await expect(page.locator(".place-card")).toContainText(
      ar ? "الرياض" : "Riyadh",
    );
    await page.locator(".camera-empty button").click();
    await expect
      .poll(() =>
        page
          .locator(".viewfinder video")
          .evaluate((v: HTMLVideoElement) => v.videoWidth),
      )
      .toBeGreaterThan(0);
    await check("camera");
    await page.locator(".shutter").click();
    await expect(page.locator(".tabs span")).toHaveText("1");
    await check("saved");
    const stamp: string[] = await page.evaluate(() => (window as any).stamp);
    expect(stamp.length).toBeGreaterThan(5);
    expect(
      stamp
        .map((s) => s.replace(terms, ""))
        .filter((s) => wrong[language].test(s)),
    ).toEqual([]);
    expect(stamp.join()).toContain(ar ? "الرياض" : "Riyadh");
    await page.locator(".tabs button").nth(1).click();
    await expect(page.locator(".record")).toBeVisible();
    await check("records");
    for (const format of ["xlsx", "docx"]) {
      await page.locator(".report-options select").first().selectOption(format);
      const download = page.waitForEvent("download");
      await page.locator(".inspection-export button.export").click();
      const zip = await JSZip.loadAsync(
        await readFile((await (await download).path())!),
      );
      await expect(page.locator(".report-cancel")).toHaveCount(0);
      const shown: string[] = [];
      for (const name of Object.keys(zip.files).filter((n) =>
        /(document|header\d*|footer\d*|sharedStrings|workbook|sheet1)\.xml$/.test(
          n,
        ),
      )) {
        const xml = await zip.file(name)!.async("string");
        for (const m of xml.matchAll(
          /<(?:w:)?t(?: [^>]*)?>([^<]*)<|descr="([^"]*)"|<sheet [^>]*name="([^"]*)"|<odd(?:Footer|Header)>([^<]*)</g,
        ))
          shown.push(m[1] || m[2] || m[3] || m[4] || "");
      }
      expect(shown.length).toBeGreaterThan(10);
      expect(
        shown
          .map((s) => s.replace(terms, "").replace(/&amp;[A-Z]/g, ""))
          .filter((s) => wrong[language].test(s)),
        format,
      ).toEqual([]);
    }
    await check("report done");
    // A message from before a language change must not stay in the old language.
    await page
      .locator("aside select")
      .first()
      .selectOption(ar ? "en" : "ar");
    const other = ar ? "en" : "ar";
    await expect(page.locator(".place-card")).toContainText(
      ar ? "Riyadh" : "الرياض",
    );
    expect(
      (await texts(page)).filter((s) => wrong[other].test(s)),
      "after changing language",
    ).toEqual([]);
  });
