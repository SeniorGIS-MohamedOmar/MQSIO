import { test, expect, type Page } from "@playwright/test";
// Release-candidate defects found on 2026-12-31. Each test failed on the baseline build.
async function openCamera(page: Page) {
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) =>
      ((window as any).testStream = await open(constraints));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBeGreaterThan(0);
}
const failCamera = (page: Page, name: string) =>
  page.addInitScript((name) => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Browser-specific English wording", name);
    };
  }, name);

test("a disconnected camera cannot save its frozen last frame as a new photo", async ({
  page,
}) => {
  await openCamera(page);
  await page.evaluate(() => {
    const track = (window as any).testStream.getVideoTracks()[0];
    track.stop();
    track.dispatchEvent(new Event("ended"));
  });
  await expect(page.getByRole("status")).toContainText("The camera stopped");
  await expect(page.getByLabel("Capture photo")).toBeDisabled();
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect(page.getByLabel("Capture photo")).toBeEnabled();
  await expect(page.getByRole("status")).toContainText("Camera ready");
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.readyState),
    )
    .toBeGreaterThan(1);
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("Photo saved");
});
test("a paused preview is resumed instead of being captured as current", async ({
  page,
}) => {
  await openCamera(page);
  await page
    .locator(".viewfinder video")
    .evaluate((v: HTMLVideoElement) => v.pause());
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("No photo was saved");
  await expect(page.getByRole("button", { name: /Records/ })).toContainText(
    "0",
  );
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("Photo saved");
});
for (const [name, text] of [
  ["NotAllowedError", "رُفض الوصول إلى الكاميرا"],
  ["NotFoundError", "لم يُعثر على كاميرا"],
  ["NotReadableError", "أغلق التطبيقات الأخرى"],
])
  test(`${name} is explained in Arabic`, async ({ page }) => {
    await failCamera(page, name);
    await page.goto("/");
    await page.getByLabel("Language").selectOption("ar");
    await page.getByRole("button", { name: "تفعيل الكاميرا" }).click();
    await expect(page.getByRole("status")).toContainText(text);
  });
test("full storage reports the unsaved capture and keeps the Asset ID", async ({
  page,
}) => {
  await openCamera(page);
  await page.getByLabel("Asset ID").fill("A-009");
  await page.evaluate(() => {
    IDBObjectStore.prototype.add = () => {
      throw new DOMException("disk", "QuotaExceededError");
    };
  });
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText(
    "This capture was not saved",
  );
  await expect(page.getByLabel("Asset ID")).toHaveValue("A-009");
  await page.getByLabel("Language").selectOption("ar");
  await expect(page.getByRole("status")).toContainText("لم تُحفظ هذه اللقطة");
});
test.describe("after an update removed the open page's report files", () => {
  test.use({ serviceWorkers: "block" });
  test("export explains how to recover in both languages", async ({ page }) => {
    await openCamera(page);
    await page.getByLabel("Capture photo").click();
    await expect(page.getByRole("status")).toContainText("Photo saved");
    await page.route(/assets\/export-/, (route) =>
      route.fulfill({ status: 404, body: "" }),
    );
    await page.getByRole("button", { name: /Records/ }).click();
    await page.locator(".inspection-export button.export").click();
    await expect(page.locator(".report-error")).toContainText("reopen MQSIO");
    await page.getByLabel("Language").selectOption("ar");
    await page.locator(".inspection-export button.export").click();
    await expect(page.locator(".report-error")).toContainText(
      "تعذر تحميل أداة التقارير",
    );
  });
});
test("a capture after midnight appears in Records", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-06-01T23:59:00") });
  await page.goto("/");
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBeGreaterThan(0);
  await page.clock.runFor(120000);
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("Photo saved");
  await page.getByRole("button", { name: /Records/ }).click();
  await expect(page.locator("input[type=date]")).toHaveValue("2026-06-02");
  await expect(page.locator(".record")).toHaveCount(1);
});
test("the app runs under the hosted security policy", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  const response = await page.goto("/");
  expect(response!.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await expect(page.getByText("● GPS FIX")).toBeVisible();
  expect(
    await page.evaluate(() =>
      fetch("https://example.com/").then(
        () => "sent",
        () => "blocked",
      ),
    ),
  ).toBe("blocked");
  // Only the deliberate request above may be refused.
  expect(violations.filter((v) => !v.includes("example.com"))).toEqual([]);
});
test("photo and reports survive a graphics canvas that cannot be read back", async ({
  page,
}) => {
  // Seen in Safari 27.2 on a Mac without a usable GPU, even on a page with no app code:
  // default canvases encode to null while willReadFrequently canvases work.
  await page.addInitScript(() => {
    const readable = new WeakSet<HTMLCanvasElement>();
    const proto = HTMLCanvasElement.prototype as any;
    const { getContext, toBlob } = proto;
    proto.getContext = function (type: string, options?: any) {
      if (options?.willReadFrequently) readable.add(this);
      return getContext.call(this, type, options);
    };
    proto.toBlob = function (done: BlobCallback, ...rest: unknown[]) {
      if (readable.has(this)) toBlob.call(this, done, ...rest);
      else done(null);
    };
  });
  await openCamera(page);
  await page.getByLabel("Capture photo").click();
  await expect(page.getByRole("status")).toContainText("Photo saved");
  await page.getByRole("button", { name: /Records/ }).click();
  const download = page.waitForEvent("download");
  await page.locator(".inspection-export button.export").click();
  expect((await download).suggestedFilename()).toMatch(/\.(xlsx|docx)$/);
});
// Seen in Chrome on an Android emulator: a good clip can start with one empty black frame.
for (const [name, first, rest, saved] of [
  ["starts with a black frame", "black", "clip", true],
  ["never shows a picture", "black", "black", false],
  ["has a picture without the stamp", "white", "white", false],
  ["has an unstamped picture after a black frame", "black", "white", false],
] as const)
  test(`a video that ${name} is ${saved ? "saved" : "refused"}`, async ({
    page,
  }) => {
    await page.addInitScript(
      ({ first, rest }) => {
        const proto = CanvasRenderingContext2D.prototype as any;
        const draw = proto.drawImage;
        let began = 0;
        proto.drawImage = function (source: any, ...place: number[]) {
          if (!(source instanceof HTMLVideoElement) || !source.src)
            return draw.call(this, source, ...place);
          began ||= Date.now();
          const paint = Date.now() - began < 200 ? first : rest;
          if (paint === "clip") return draw.call(this, source, ...place);
          this.fillStyle = paint;
          this.fillRect(0, 0, this.canvas.width, this.canvas.height);
        };
      },
      { first, rest },
    );
    await openCamera(page);
    await page.getByRole("button", { name: "Video", exact: true }).click();
    await page.getByLabel("Start recording").click();
    await page.waitForTimeout(1500);
    await page.getByLabel("Stop recording").click();
    await expect(page.getByRole("status")).toContainText(
      saved ? "Video saved" : "did not produce a reliable video stamp",
      { timeout: 15000 },
    );
  });
