// Prove records survive an update and a rollback on one origin and browser profile.
// Usage: node scripts/release/upgrade.cjs <previous-dist> <candidate-dist>
const { chromium } = require("@playwright/test"),
  http = require("http"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  assert = require("assert/strict");
const [previous, candidate] = process.argv.slice(2).map((d) => path.resolve(d));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
let root = previous;
const server = http.createServer((req, res) => {
  const name = new URL(req.url, "http://x").pathname;
  const file = path.join(root, name === "/" ? "index.html" : decodeURIComponent(name));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
const snapshot = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open("geocamera");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const rows = await new Promise((ok) => {
      db.transaction("records").objectStore("records").getAll().onsuccess = (e) => ok(e.target.result);
    });
    const version = db.version;
    const settings = { ...localStorage };
    delete settings["mqsio-language"]; // Added by the first start of the new version.
    db.close();
    const records = [];
    for (const { blob, ...rest } of rows) {
      const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
      records.push({ ...rest, size: blob.size, sha256: [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("") });
    }
    return { version, records, settings };
  });
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "mqsio-upgrade-"));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    permissions: ["camera", "geolocation"],
    geolocation: { latitude: 24.7136, longitude: 46.6753 },
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = context.pages()[0];
    const entry = () => page.evaluate(() => document.querySelector("script[type=module]").src);
    await page.goto(url);
    // Production v2.0 has no language confirmation or field task yet.
    const ready = async () => {
      const confirm = page.getByRole("button", { name: "Confirm language" });
      await confirm.or(page.getByLabel("Project name")).first().waitFor();
      if (await confirm.isVisible()) await confirm.click();
      await page.getByLabel("Project name").waitFor();
      await page.locator(".launch-screen").waitFor({ state: "detached" });
    };
    await ready();
    await page.getByLabel("Project name").fill("موقع Upgrade");
    await page.getByLabel("Asset ID").fill("UP-009");
    if (await page.getByLabel("Field task").count()) await page.getByLabel("Field task").selectOption("Survey");
    await page.getByText("● GPS FIX").waitFor();
    await page.getByRole("button", { name: "Enable camera" }).click();
    await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
    await page.getByLabel("Capture photo").click();
    await page.getByText(/Photo saved/).waitFor();
    await page.getByRole("button", { name: "Video", exact: true }).click();
    await page.getByLabel("Start recording").click();
    await page.waitForTimeout(2000);
    await page.getByLabel("Stop recording").click();
    await page.getByText(/Video saved/).waitFor();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const before = await snapshot(page);
    assert.equal(before.records.length, 2);
    for (const [label, next] of [["Upgrade", candidate], ["Rollback", previous]]) {
      const old = await entry();
      root = next;
      const expected = /<script type="module"[^>]*src="([^"]+)"/.exec(fs.readFileSync(path.join(next, "index.html"), "utf8"))[1];
      await page.evaluate(async () => {
        const changed = new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }));
        await (await navigator.serviceWorker.getRegistration()).update();
        await changed;
      });
      await context.setOffline(true);
      await page.reload();
      await ready();
      assert.equal(new URL(await entry()).pathname, expected);
      assert.notEqual(await entry(), old);
      assert.deepEqual(await snapshot(page), before);
      await context.setOffline(false);
      console.log(`${label} PASS: new build served offline; 2 records, media hashes and settings identical; database version ${before.version}`);
    }
  } finally {
    await context.close();
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
