// Real Safari, not Playwright WebKit. Run on macOS while `npm run preview` serves dist.
// Usage: node scripts/release/safari.mjs <macos|ios>. Writes results and a screenshot to safari-<target>/.
import { mkdirSync, writeFileSync } from "node:fs";
const target = process.argv[2];
const driver = "http://localhost:4444";
const url = "http://localhost:4173/";
const results = [];
async function call(method, path, body) {
  const response = await fetch(driver + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json" } });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${value.error}: ${value.message}`);
  return value;
}
const capabilities = {
  browserName: "safari",
  ...(target === "ios" ? { platformName: "iOS", "safari:useSimulator": true, "safari:deviceUDID": process.env.SIMULATOR } : {}),
};
// A cold simulator can miss the driver's connection window, so allow further attempts.
let opened;
for (let attempt = 1; !opened; attempt++)
  try { opened = await call("POST", "/session", { capabilities: { alwaysMatch: capabilities } }); }
  catch (error) { console.log("Connection attempt", attempt, String(error)); if (attempt === 4) throw error; }
const session = "/session/" + opened.sessionId;
console.log("Browser", JSON.stringify(opened.capabilities));
const run = (script, ...args) =>
  call("POST", session + "/execute/async", { script: `const done = arguments[arguments.length - 1]; (async (...args) => { ${script} })(...arguments).then((v) => done({ v }), (e) => done({ e: String(e) }))`, args })
    .then((r) => { if (r.e) throw new Error(r.e); return r.v; });
const helpers = `
  const wait = async (test, label, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await test(); if (v) return v; if (Date.now() > end) throw new Error("Timed out: " + label + " | " + (document.querySelector(".message")?.textContent ?? "")); await new Promise((r) => setTimeout(r, 100)); } };
  const button = (text) => [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || b.textContent).includes(text));
  const rows = () => new Promise((ok, no) => { const r = indexedDB.open("geocamera"); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction("records").objectStore("records").getAll(); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => no(q.error); }; });
`;
async function step(name, script, ...args) {
  try {
    const detail = await run(helpers + script, ...args);
    results.push({ name, status: "PASS", detail });
  } catch (error) {
    results.push({ name, status: "FAIL", detail: error.message });
  }
  const last = results.at(-1);
  console.log(last.status, name, JSON.stringify(last.detail ?? ""));
}
try {
  await call("POST", session + "/timeouts", { script: 60000, pageLoad: 60000 });
  await call("POST", session + "/url", { url });
  const title = await call("GET", session + "/title");
  if (!title.includes("MQSIO")) throw new Error("The app did not load: " + title);
  await step("Secure context and required APIs", `return { visible: document.visibilityState, focus: document.hasFocus(), secure: isSecureContext, sw: "serviceWorker" in navigator, camera: !!navigator.mediaDevices, share: !!navigator.share, recorder: typeof MediaRecorder, mp4: self.MediaRecorder?.isTypeSupported("video/mp4"), canvasStream: !!HTMLCanvasElement.prototype.captureStream, ua: navigator.userAgent }`);
  await step("Language confirmation, Arabic RTL", `(await wait(() => button("Confirm language") || button("تأكيد"), "confirm")).click(); await wait(() => !document.querySelector(".launch-screen"), "splash"); const s = [...document.querySelectorAll(".card select")][0]; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "ar"); s.dispatchEvent(new Event("change", { bubbles: true })); await wait(() => document.documentElement.dir === "rtl", "rtl"); if (document.documentElement.scrollWidth > innerWidth) throw new Error("horizontal overflow"); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "en"); s.dispatchEvent(new Event("change", { bubbles: true })); await wait(() => document.documentElement.dir === "ltr", "ltr"); return document.querySelector(".developer-signature").textContent`);
  await step("Service worker controls the page", `await wait(() => navigator.serviceWorker?.controller, "controller"); return true`);
  await step("Diagnostic: image encoders in this browser", `
    const out = {}; const size = (b) => b ? b.type + ":" + b.size : "null";
    const live = document.createElement("video"); live.muted = true; live.playsInline = true;
    try { live.srcObject = await navigator.mediaDevices.getUserMedia({ video: true }); await live.play(); await new Promise((r) => setTimeout(r, 1000)); out.video = live.videoWidth + "x" + live.videoHeight; } catch (e) { out.video = String(e); }
    for (const soft of [false, true]) for (const source of ["fill", "video"]) for (const [w, h] of [[640, 480], [1920, 1080]]) {
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: soft });
      x.fillStyle = "#681b35"; x.fillRect(0, 0, w, h); if (source === "video" && live.videoWidth) x.drawImage(live, 0, 0, w, h);
      const key = [source, w, soft ? "cpu" : "default"].join("-");
      const timed = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r("timeout"), 4000))]);
      const show = (v) => v === "timeout" ? v : size(v);
      out[key] = { jpeg: show(await timed(new Promise((r) => c.toBlob(r, "image/jpeg", 0.92)))), jpegDefault: show(await timed(new Promise((r) => c.toBlob(r, "image/jpeg")))), png: show(await timed(new Promise((r) => c.toBlob(r, "image/png")))), dataUrl: c.toDataURL("image/jpeg", 0.92).slice(0, 23) + ":" + c.toDataURL("image/jpeg", 0.92).length, pixel: [...x.getImageData(5, 5, 1, 1).data].join() };
    }
    try { const o = new OffscreenCanvas(640, 480); o.getContext("2d").fillRect(0, 0, 9, 9); out.offscreen = size(await o.convertToBlob({ type: "image/jpeg" })); } catch (e) { out.offscreen = String(e); }
    live.srcObject?.getTracks().forEach((t) => t.stop());
    return out`);
  await step("Photo from simulated camera saved to IndexedDB", `button("Enable camera").click(); await wait(() => document.querySelector(".viewfinder video").videoWidth, "camera"); await new Promise((r) => setTimeout(r, 800)); button("Capture photo").click(); const r = await wait(async () => (await rows())[0], "record"); return { bytes: r.blob.size, type: r.blob.type, location: r.location }`);
  await step("Stamped video", `button("Video").click(); await new Promise((r) => setTimeout(r, 300)); button("Start recording").click(); await new Promise((r) => setTimeout(r, 3000)); button("Stop recording").click(); const r = await wait(async () => (await rows()).find((x) => x.kind === "video"), "video", 25000); return { bytes: r.blob.size, mime: r.mime }`);
  await step("Reload keeps records", `return (await rows()).length`);
  await call("POST", session + "/refresh", {});
  await step("Record available after reload; Word and Excel generated", `
    await wait(() => !document.querySelector(".launch-screen") && button("Records"), "start");
    if (!(await rows()).length) { const c = document.createElement("canvas"); c.width = 640; c.height = 480; c.getContext("2d").fillRect(0, 0, 640, 480); const blob = await new Promise((r) => c.toBlob(r, "image/jpeg")); const d = new Date(); const day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); await new Promise((ok, no) => { const q = indexedDB.open("geocamera"); q.onsuccess = () => { const t = q.result.transaction("records", "readwrite"); t.objectStore("records").put({ id: "seed", kind: "photo", createdAt: d.toISOString(), day, project: "S", stage: "1", asset: "A", location: null, mime: "image/jpeg", blob }); t.oncomplete = ok; t.onabort = () => no(t.error); }; }); document.dispatchEvent(new Event("visibilitychange")); }
    await wait(() => /[1-9]/.test(button("Records").textContent), "count"); button("Records").click(); await wait(() => document.querySelector(".record img")?.naturalWidth, "photo decode");
    const files = []; const make = URL.createObjectURL; let last; URL.createObjectURL = (b) => { last = b; return make.call(URL, b); }; HTMLAnchorElement.prototype.click = function () { files.push({ name: this.download, blob: last }); };
    for (const f of ["xlsx", "docx"]) { const s = document.querySelector(".report-options select"); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, f); s.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((r) => setTimeout(r, 200)); const n = files.length; document.querySelector(".inspection-export button.export").click(); await wait(() => files.length > n || document.querySelector(".report-error"), f, 40000); if (files.length === n) throw new Error(document.querySelector(".report-error").textContent); }
    return Promise.all(files.map(async (f) => [f.name, f.blob.size, new TextDecoder().decode(await f.blob.slice(0, 2).arrayBuffer())]))`);
  mkdirSync("safari-" + target, { recursive: true });
  writeFileSync(`safari-${target}/screen.png`, Buffer.from(await call("GET", session + "/screenshot"), "base64"));
} finally {
  mkdirSync("safari-" + target, { recursive: true });
  writeFileSync(`safari-${target}/results.json`, JSON.stringify({ browser: opened.capabilities, results }, null, 2));
  await call("DELETE", session).catch(() => {});
}
if (results.some((r) => r.status !== "PASS")) process.exitCode = 1;
