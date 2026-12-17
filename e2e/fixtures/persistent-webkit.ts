// Test-only: Windows WebKit's temporary contexts cannot persist Blob/File
// data in IndexedDB in the verified local diagnostic. Use a unique on-disk
// profile for each WebKit test; keep Chromium's existing fixture untouched.
import { test as base, webkit } from "@playwright/test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const test = base.extend({
  context: async ({ context, browserName, baseURL, viewport, permissions,
    geolocation, serviceWorkers, storageState, headless }, use) => {
    if (browserName !== "webkit") {
      await use(context);
      return;
    }
    const profile = await mkdtemp(join(tmpdir(), "mqsio-webkit-qa-"));
    try {
      const persistent = await webkit.launchPersistentContext(profile, {
        baseURL, viewport, permissions, geolocation, serviceWorkers, headless,
      });
      try {
        const state = typeof storageState === "string"
          ? JSON.parse(await readFile(storageState, "utf8"))
          : storageState;
        if (state?.cookies?.length) await persistent.addCookies(state.cookies);
        // Seed only the configured initial localStorage on a synthetic page,
        // before tests navigate. Do not re-inject settings on subsequent reloads.
        for (const origin of state?.origins ?? []) {
          const page = await persistent.newPage();
          try {
            await page.route(origin.origin + "/__mqsio_test_seed__", route =>
              route.fulfill({ contentType: "text/html", body: "<html></html>" }));
            await page.goto(origin.origin + "/__mqsio_test_seed__");
            await page.evaluate(entries => {
              for (const entry of entries) localStorage.setItem(entry.name, entry.value);
            }, origin.localStorage as {name: string; value: string}[]);
          } finally {
            await page.close();
          }
        }
        await use(persistent);
      } finally {
        await persistent.close();
      }
    } finally {
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  },
});
