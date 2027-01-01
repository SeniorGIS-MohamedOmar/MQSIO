import { test, expect, type Page } from "@playwright/test";
// Notes from using the live app on a phone, 2027-01-01. Each test failed before its fix.
const key = "geocamera-place-names-v1";
async function places(page: Page, delay = 0) {
  const calls: string[] = [];
  await page
    .context()
    .route("https://api.bigdatacloud.net/**", async (route) => {
      calls.push(route.request().url());
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      await route
        .fulfill({ json: { countryName: "Saudi Arabia", city: "Riyadh" } })
        .catch(() => {});
    });
  return calls;
}
async function portraitCamera(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1920;
      (window as any).cameraCanvas = c;
      const draw = () => {
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#d9c7a6";
        ctx.fillRect(0, 0, c.width, c.height);
        requestAnimationFrame(draw);
      };
      draw();
      return c.captureStream(24);
    };
  });
}
async function cities(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("geocamera", 1);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const all = await new Promise<any[]>((resolve, reject) => {
      const r = db.transaction("records").objectStore("records").getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    db.close();
    return all.map((r) => r.city);
  });
}
async function capture(page: Page, count: number) {
  await page
    .getByRole("button", { name: "Capture photo", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: new RegExp(`^Records ${count}$`) }),
  ).toBeVisible();
}
const city = (page: Page) => page.locator(".place-card");

test("one tap turns city and country on, and repeated Retry GPS never drops them from photos", async ({
  page,
  context,
}) => {
  const calls = await places(page);
  await page.goto("/");
  await expect(page.getByText("● GPS FIX")).toBeVisible();
  const ask = page.getByRole("region", { name: "City and country on photos" });
  await expect(ask).toContainText("BigDataCloud");
  expect(calls).toHaveLength(0);
  await ask.getByRole("button", { name: "Show them", exact: true }).click();
  await expect(ask).toHaveCount(0);
  await expect(city(page)).toContainText("City: Riyadh");
  await page.getByRole("button", { name: "Enable camera" }).click();
  // The app refuses a capture until the first camera frame has arrived.
  await expect
    .poll(() =>
      page
        .locator(".viewfinder video")
        .evaluate((v: HTMLVideoElement) => v.videoWidth),
    )
    .toBeGreaterThan(0);
  for (let i = 1; i <= 3; i++) {
    // A phone standing still reports a slightly different point every time.
    await context.setGeolocation({
      latitude: 24.7136 + i * 0.0006,
      longitude: 46.6753,
    });
    await page.getByRole("button", { name: /Retry GPS|Refresh GPS/ }).click();
    await expect(
      page.getByText(`${(24.7136 + i * 0.0006).toFixed(6)}°`),
    ).toBeVisible();
    await expect(city(page)).toContainText("City: Riyadh");
    await capture(page, i);
  }
  expect(await cities(page)).toEqual(["Riyadh", "Riyadh", "Riyadh"]);
  expect(calls).toHaveLength(1);
  await page.reload();
  await expect(city(page)).toContainText("City: Riyadh");
  await expect(ask).toHaveCount(0);
});

test("declining city and country sends nothing and does not ask again", async ({
  page,
}) => {
  const calls = await places(page);
  await page.goto("/");
  const ask = page.getByRole("region", { name: "City and country on photos" });
  await ask.getByRole("button", { name: "Not now", exact: true }).click();
  await expect(ask).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("● GPS FIX")).toBeVisible();
  await expect(ask).toHaveCount(0);
  expect(calls).toHaveLength(0);
});

test("small GPS changes do not cancel a city lookup that is still running", async ({
  page,
  context,
}) => {
  await page.addInitScript(
    (key) =>
      localStorage.setItem(key, JSON.stringify({ enabled: true, entries: [] })),
    key,
  );
  const calls = await places(page, 1500);
  await page.goto("/");
  await expect.poll(() => calls.length).toBe(1);
  await context.setGeolocation({ latitude: 24.7139, longitude: 46.6753 });
  await expect(page.getByText("24.713900°")).toBeVisible();
  await expect(city(page)).toContainText("City: Riyadh");
  expect(calls).toHaveLength(1);
});

test("a city lookup held back by the one-minute limit runs by itself", async ({
  page,
}) => {
  await page.addInitScript(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          enabled: true,
          entries: [],
          lastRequestAt: Date.now() - 55000,
        }),
      ),
    key,
  );
  const calls = await places(page);
  await page.goto("/");
  await expect(page.getByText("● GPS FIX")).toBeVisible();
  expect(calls).toHaveLength(0);
  await expect(city(page)).toContainText("City: Riyadh", { timeout: 15000 });
  expect(calls).toHaveLength(1);
});

test("the live picture fills the camera frame in portrait and after rotation", async ({
  page,
}) => {
  await portraitCamera(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Enable camera" }).click();
  const empty = () =>
    page.locator(".viewfinder").evaluate((frame) => {
      const v = frame.querySelector("video")!;
      if (!v.videoWidth) return 999;
      const scale = Math.min(
        v.clientWidth / v.videoWidth,
        v.clientHeight / v.videoHeight,
      );
      return Math.max(
        frame.clientWidth - v.videoWidth * scale,
        frame.clientHeight - v.videoHeight * scale,
      );
    });
  await expect.poll(empty).toBeLessThan(2);
  const panel = (await page.locator(".tabs").boundingBox())!;
  const frame = (await page.locator(".viewfinder").boundingBox())!;
  expect(frame.width).toBeCloseTo(panel.width, 0);
  // The shutter stays reachable while the tall picture is on screen.
  await page.locator(".viewfinder").evaluate((e) => e.scrollIntoView());
  await expect(
    page.getByRole("button", { name: "Capture photo", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => {
    const c = (window as any).cameraCanvas as HTMLCanvasElement;
    c.width = 1920;
    c.height = 1080;
  });
  await expect
    .poll(async () => (await page.locator(".viewfinder").boundingBox())!.height)
    .toBeLessThan(frame.width);
  await expect.poll(empty).toBeLessThan(2);
});

test("the home page ends with the developer signature", async ({ page }) => {
  await page.goto("/");
  const signature = page.getByText("SENIOR GIS : MOHAMED OMAR", {
    exact: true,
  });
  await signature.scrollIntoViewIfNeeded();
  await expect(signature).toBeInViewport();
});
