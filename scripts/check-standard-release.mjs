// Run after npm run build: node scripts/check-standard-release.mjs [dist]
// Static artifact checks only; does not certify browser, native or store readiness.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
const root = resolve(process.argv[2] || "dist");
const failures = [];
function check(condition, label) {
  console.log((condition ? "PASS " : "FAIL ") + label);
  if (!condition) failures.push(label);
}
function read(path) {
  try {
    return readFileSync(path);
  } catch { return null; }
}
const manifestPath = resolve(root, "manifest.webmanifest");
const bytes = read(manifestPath);
let manifest;
try { manifest = JSON.parse(bytes?.toString() ?? "null"); } catch {}
check(!!manifest, "Valid JSON web app manifest");
check(manifest?.name === "MQSIO" && manifest?.short_name === "MQSIO", "Standard app identity");
check(manifest?.display === "standalone", "Standalone launch preference");
check(manifest?.theme_color?.toUpperCase() === "#681B35", "Approved burgundy theme");
check(manifest?.start_url === "." || manifest?.start_url === "./" || manifest?.start_url === "/", "Root start URL");
const index = read(resolve(root, "index.html"))?.toString() ?? "";
check(index.includes("manifest.webmanifest"), "HTML manifest reference");
check(index.includes("mqsio-icon-180.png"), "Apple touch icon reference");
check(existsSync(resolve(root, "sw.js")), "Generated service worker");
const pngSignature = Buffer.from([137,80,78,71,13,10,26,10]);
for (const size of [180,192,512]) {
  const name = "mqsio-icon-" + size + ".png";
  const image = read(resolve(root, name));
  const valid = !!image && image.length >= 24 && image.subarray(0,8).equals(pngSignature) &&
    image.toString("ascii",12,16) === "IHDR" &&
    image.readUInt32BE(16) === size && image.readUInt32BE(20) === size;
  check(valid, name + " PNG dimensions");
  if (size !== 180) {
    check(Array.isArray(manifest?.icons) && manifest.icons.some(icon =>
      typeof icon?.src === "string" && icon.src.replace(/^\.\//,"") === name &&
      icon.sizes === size + "x" + size && icon.type === "image/png"
    ), name + " manifest entry");
  }
}
const policy = read(resolve("vercel.json"))?.toString() ?? "";
const inline = [...index.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)];
check(inline.length > 0 && inline.every(([, code]) =>
  policy.includes("'sha256-" + createHash("sha256").update(code).digest("base64") + "'")
), "Inline script hash matches the hosted Content-Security-Policy");
check(!!read(resolve(root, "mqsio-full-logo.png")), "Bundled MQSIO logo");
// Only the approved MQSIO artwork may ship. Customer logos come from the user's own files.
check(readdirSync(root, { recursive: true }).map(String).filter((name) => /\.(png|jpe?g|svg|webp|gif)$/i.test(name))
  .every((name) => /^(mqsio|geocamera)-(full-logo|icon-\d+)\.png$/.test(name)), "No other logo or image is bundled");
if (failures.length) {
  console.error(failures.length + " static check(s) failed. Do not certify the artifact.");
  process.exitCode = 1;
} else console.log("Static artifact checks passed; runtime, device, signing and store gates remain separate.");
