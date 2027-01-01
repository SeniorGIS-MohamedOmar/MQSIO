// Qualify the review APK lifecycle and the candidate web build in Chrome for Android on a booted emulator.
const { _android } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs"), assert = require("assert/strict");
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();
const id = "io.github.seniorgis.mqsio.review", dir = "packaging/android/";
const results = [];
async function step(name, run) {
  try { results.push({ name, status: "PASS", detail: await run() }); }
  catch (error) { results.push({ name, status: "FAIL", detail: String(error.message).slice(0, 7000) }); }
  console.log(results.at(-1).status, name, results.at(-1).detail ?? "");
}
(async () => {
  fs.mkdirSync("android-results", { recursive: true });
  const version = () => /versionCode=(\d+)/.exec(adb("shell", "dumpsys", "package", id))?.[1];
  await step("APK install", () => { const f = fs.readdirSync(dir + "release").find((x) => x.endsWith(".apk")); adb("install", dir + "release/" + f); assert.equal(version(), "1"); });
  const launch = async () => {
    adb("logcat", "-c");
    const out = adb("shell", "am", "start", "-W", "-n", id + "/com.google.androidbrowserhelper.trusted.LauncherActivity");
    await new Promise((r) => setTimeout(r, 6000));
    const crash = adb("logcat", "-d", "-b", "crash");
    assert(!crash.includes(id), "Crashed: " + crash.slice(0, 6000));
    return out.replace(/\s+/g, " ") + " | top: " + (/ResumedActivity[^\n]*/.exec(adb("shell", "dumpsys", "activity", "activities"))?.[0] ?? "");
  };
  await step("APK launches without crashing", launch);
  await step("APK in-place upgrade", () => { adb("install", "-r", dir + "upgrade/app-debug.apk"); assert.equal(version(), "2"); });
  await step("APK launches after the upgrade", launch);
  await step("APK uninstall", () => { adb("uninstall", id); assert(!adb("shell", "pm", "list", "packages").includes(id)); });
  // The first minutes after boot run background updates that starve the software video encoder.
  const load = () => Number(adb("shell", "cat", "/proc/loadavg").split(" ")[0]);
  for (let i = 0; i < 40 && load() > 4; i++) await new Promise((r) => setTimeout(r, 6000));
  console.log("Load before the browser checks:", load());
  const [device] = await _android.devices();
  adb("reverse", "tcp:4173", "tcp:4173");
  adb("shell", "pm", "grant", "com.android.chrome", "android.permission.CAMERA");
  adb("shell", "pm", "grant", "com.android.chrome", "android.permission.ACCESS_FINE_LOCATION");
  adb("emu", "geo", "fix", "46.6753", "24.7136");
  const context = await device.launchBrowser({ args: ["--use-fake-ui-for-media-stream", "--disable-fre", "--no-first-run"], permissions: ["camera", "geolocation"], viewport: null });
  const page = context.pages()[0] ?? (await context.newPage());
  // Records what the app's stamp check saw, and keeps the clip so it can be decoded again independently.
  await page.addInitScript(() => {
    window.samples = [];
    const read = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...a) { const d = read.apply(this, a); if (a[2] === 1) window.samples.push([this.canvas.width, this.canvas.height, a[0], a[1], ...d.data].join()); return d; };
    const make = URL.createObjectURL;
    URL.createObjectURL = (b) => { if (b.type?.startsWith("video")) window.clip = b; return make.call(URL, b); };
  });
  // Opens the last clip repeatedly and measures how long each canvas type needs to show its picture.
  const paintDelay = () => page.evaluate(async () => {
    const out = {};
    for (let trial = 0; trial < 4; trial++)
      for (const cpu of [false, true]) {
        const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(window.clip);
        await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("decode")); void v.play().catch(() => {}); });
        const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
        const x = c.getContext("2d", cpu ? { willReadFrequently: true } : undefined);
        const began = Date.now(); let pixel, endedAt = null;
        do { x.drawImage(v, 0, 0); pixel = [...x.getImageData(14, c.height - 2, 2, 1).data].slice(0, 4); if (pixel[0] >= 16) break; if (v.ended) endedAt ??= Date.now() - began; await new Promise((r) => setTimeout(r, 50)); } while (Date.now() - began < 1500);
        (out[cpu ? "cpu" : "gpu"] ??= []).push((pixel[0] >= 16 ? Date.now() - began + "ms" : "never") + " " + pixel.join() + (endedAt === null ? "" : " ended@" + endedAt));
        v.removeAttribute("src"); v.load();
      }
    return out;
  }).catch((e) => String(e).slice(0, 300));
  try {
    await step("Chrome for Android opens the candidate", async () => {
      await page.goto("http://127.0.0.1:4173/");
      await page.getByRole("button", { name: "Confirm language" }).click();
      await page.locator(".launch-screen").waitFor({ state: "detached" });
      await page.getByLabel("Project name").fill("موقع Android");
      return page.evaluate(() => navigator.userAgent + " " + innerWidth + "x" + innerHeight);
    });
    await step("Location reading", async () => { const fix = page.getByText("● GPS FIX"); await fix.waitFor({ timeout: 30000 }); return page.locator(".latlon").innerText(); });
    await step("Photo from the emulator camera", async () => {
      await page.getByRole("button", { name: "Enable camera" }).click();
      await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
      await page.getByLabel("Capture photo").click();
      await page.getByText(/Photo saved/).waitFor();
    });
    await step("Switch to video", () => page.getByRole("button", { name: "Video", exact: true }).click());
    for (let take = 1; take <= 5; take++)
      await step("Stamped video " + take, async () => {
        const began = Date.now();
        await page.getByLabel("Start recording").click();
        await page.waitForTimeout(3000);
        await page.getByLabel("Stop recording").click();
        const outcome = page.getByRole("status").filter({ hasNotText: /Photo saved|Camera ready|^Recording stamped video|Finalizing|Validating|Checking/ });
        await outcome.waitFor({ timeout: 45000 });
        const message = await outcome.innerText();
        console.log("Take", take, "stamp samples:", await page.evaluate(() => window.samples.splice(0)));
        console.log("Take", take, "time to picture:", JSON.stringify(await paintDelay()));
        const dismiss = page.locator(".message button");
        if (await dismiss.isVisible()) await dismiss.click();
        assert(message.includes("Video saved"), message);
        const frames = await page.locator("video").evaluate((v) => v.getVideoPlaybackQuality().totalVideoFrames);
        return (Date.now() - began) + " ms, camera frames so far " + frames;
      });
    await step("Offline reload keeps records", async () => {
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      adb("reverse", "--remove", "tcp:4173");
      await page.reload();
      assert.equal(await page.getByLabel("Project name").inputValue(), "موقع Android");
      await page.getByRole("button", { name: /Records/ }).click();
      await page.waitForFunction(() => document.querySelector(".record img")?.naturalWidth > 0);
      return (await page.locator(".record").count()) + " records";
    });
    await page.screenshot({ path: "android-results/chrome.png" });
  } finally {
    if (results.some((r) => r.status !== "PASS")) {
      console.log("App message:", await page.locator(".message").innerText({ timeout: 2000 }).catch((e) => String(e.message).slice(0, 80)));
      console.log("Load:", adb("shell", "uptime"));
      console.log("Crashes:", adb("logcat", "-d", "-b", "crash").slice(-3000));
      console.log("Chrome:", adb("logcat", "-d", "-s", "chromium:*", "ActivityManager:I", "lowmemorykiller:*", "MediaCodec:E").slice(-5000));
    }
    fs.writeFileSync("android-results/results.json", JSON.stringify(results, null, 2));
    await context.close().catch(() => {});
    await device.close();
  }
  if (results.some((r) => r.status !== "PASS")) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
