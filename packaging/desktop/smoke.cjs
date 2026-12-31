// Drive an installed copy: node smoke.cjs <executable> <first|again>. Uses a simulated camera and no network.
const { _electron } = require("playwright");
const assert = require("node:assert/strict");
const { statSync, readFileSync, mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const [executablePath, phase] = process.argv.slice(2);
(async () => {
  const app = await _electron.launch({
    executablePath,
    args: ["--use-fake-device-for-media-stream", "--host-resolver-rules=MAP * ~NOTFOUND"],
    timeout: 60000,
  });
  try {
    const page = await app.firstWindow();
    await page.locator(".launch-screen").waitFor({ state: "detached", timeout: 30000 }).catch(() => {});
    const state = await page.evaluate(() => ({ origin: location.origin, secure: isSecureContext, node: typeof process }));
    assert.deepEqual(state, { origin: "app://mqsio", secure: true, node: "undefined" });
    if (phase === "first") {
      await page.getByRole("button", { name: "Confirm language" }).click();
      await page.locator(".launch-screen").waitFor({ state: "detached" });
      await page.getByLabel("Project name").fill("موقع Desktop");
      await page.getByRole("button", { name: "Enable camera" }).click();
      await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
      await page.getByLabel("Capture photo").click();
      await page.getByText(/Photo saved/).waitFor();
    }
    assert.equal(await page.getByLabel("Project name").inputValue(), "موقع Desktop");
    await page.getByRole("button", { name: "Records 1" }).click();
    await page.waitForFunction(() => document.querySelector(".record img")?.naturalWidth > 0);
    const dir = mkdtempSync(path.join(tmpdir(), "mqsio-desktop-"));
    for (const format of ["xlsx", "docx"]) {
      const file = path.join(dir, "report." + format);
      await app.evaluate(({ session }, file) => {
        globalThis.saved = new Promise((resolve) =>
          session.defaultSession.once("will-download", (_event, item) => {
            item.setSavePath(file);
            item.once("done", (_e, state) => resolve(state));
          }));
      }, file);
      await page.getByLabel("Report format").selectOption(format);
      await page.locator(".inspection-export button.export").click();
      assert.equal(await app.evaluate(() => globalThis.saved), "completed");
      assert.equal(readFileSync(file).subarray(0, 2).toString(), "PK");
      console.log(`${format} exported offline, ${statSync(file).size} bytes`);
    }
    console.log(`PASS ${process.platform} ${phase}: installed app launched offline, record and photo available`);
  } finally {
    await app.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
