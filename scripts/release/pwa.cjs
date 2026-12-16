const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("assert/strict");
const manifestId = "http://127.0.0.1:4284/",
  profile = fs.mkdtempSync("/tmp/mqsio-r4-");
const open = (viewport = { width: 1280, height: 800 }) =>
  chromium.launchPersistentContext(profile, {
    executablePath: "/usr/bin/chromium",
    viewport,
    headless: true,
    args: [
      "--window-size=1280,800",
      "--ozone-platform=headless",
      "--no-sandbox",
      "--use-fake-device-for-media-stream",
    ],
    permissions: ["camera", "geolocation"],
    geolocation: { latitude: 24.7136, longitude: 46.6753 },
  });
(async () => {
  const { preview } = await import("vite");
  const server = await preview({
    preview: { host: "127.0.0.1", port: 4284, strictPort: true },
  });
  let ctx;
  try {
    ctx = await open();
    let p = ctx.pages()[0],
      cdp = await ctx.newCDPSession(p);
    let requests = [];
    await ctx.route("**/*", (r) => {
      if (r.request().url().startsWith(manifestId)) return r.continue();
      requests.push(r.request().url());
      return r.fulfill({ json: { countryName: "Test", city: "Test" } });
    });
    await p.goto(manifestId);
    await p.getByText("Confirm language").click();
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.getByText("● GPS FIX").waitFor();
    const { installabilityErrors } = await cdp.send(
      "Page.getInstallabilityErrors",
    );
    assert.deepEqual(installabilityErrors, []);
    console.log("Installability PASS");
    console.log(
      "cache",
      await p.evaluate(
        async () =>
          (await caches.keys()).length +
          " stores " +
          (
            await Promise.all(
              (await caches.keys()).map(
                async (k) => (await (await caches.open(k)).keys()).length,
              ),
            )
          ).join(","),
      ),
    );
    assert.equal(requests.length, 0);
    await p.locator(".place-card summary").click();
    await p.getByLabel("Use online place names").check();
    await p.waitForFunction(() =>
      document.body.innerText.includes("Country: Test"),
    );
    console.log("intercepted", requests);
    assert.deepEqual(requests, [
      "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=24.7136&longitude=46.6753&localityLanguage=en",
    ]);
    await p.getByLabel("Use online place names").uncheck();
    await p.getByLabel("Project name").fill("Synthetic R4");
    await p.getByText("Enable camera", { exact: true }).click();
    await p.waitForFunction(() => document.querySelector("video")?.videoWidth);
    await p.getByLabel("Capture photo", { exact: true }).click();
    await p.getByText(/Photo saved/).waitFor();
    await cdp.send("PWA.install", {
      manifestId,
      installUrlOrBundleUrl: manifestId,
    });
    console.log(
      "installed",
      await cdp.send("PWA.getOsAppState", { manifestId }),
    );
    if (process.argv.includes("--prefer-window")) {
      await cdp.send("PWA.changeAppUserSettings", {
        manifestId,
        displayMode: "standalone",
      });
      console.log("Explicit standalone preference");
    }
    await ctx.newPage();
    for (const page of ctx.pages())
      if (page.url() === manifestId) await page.close();
    await server.close();
    await ctx.close();
    ctx = await open(null);
    await ctx.setOffline(true);
    p = ctx.pages()[0];
    cdp = await ctx.newCDPSession(p);

    const pending = ctx.waitForEvent("page", { timeout: 10000 });
    const { targetId } = await cdp.send("PWA.launch", { manifestId });
    p = await pending;
    // PWA.launch returns a tab target, whereas Playwright controls its page target.
    const { targetInfos } = await cdp.send("Target.getTargets", {
      filter: [{}],
    });
    assert(
      targetInfos.some((t) => t.targetId === targetId && t.type === "tab"),
    );
    await p.waitForURL(manifestId);
    await p.getByLabel("Project name").waitFor({ timeout: 10000 });
    assert.equal(
      await p.getByLabel("Project name").inputValue(),
      "Synthetic R4",
    );
    await p.getByRole("button", { name: "Records 1" }).press("Enter");
    await p.waitForFunction(
      () => document.querySelector(".record img")?.naturalWidth > 0,
    );
    const standalone = await p.evaluate(
      () => matchMedia("(display-mode: standalone)").matches,
    );
    console.log(
      "Offline cold restart and photo decode PASS; standalone",
      standalone,
    );
    if (!standalone) process.exitCode = 2;
    await cdp.send("PWA.uninstall", { manifestId });
  } finally {
    if (server.httpServer.listening) await server.close();
    await ctx?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
