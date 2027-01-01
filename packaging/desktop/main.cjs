// Thin offline container for the unchanged web build. No preload, Node access or auto-update.
const { app, BrowserWindow, net, protocol, session, shell } = require("electron");
const path = require("node:path");
const { readFileSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const ORIGIN = "app://mqsio";
const EXTERNAL_HOSTS = new Set(["www.bigdatacloud.com"]);
const web = path.join(process.resourcesPath, "web");
const headers = JSON.parse(readFileSync(path.join(process.resourcesPath, "headers.json"), "utf8"))
  .headers.find((rule) => rule.source === "/(.*)").headers;

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

async function serve(request) {
  const url = new URL(request.url);
  const name = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const file = path.normalize(path.join(web, name));
  if (url.host !== "mqsio" || !file.startsWith(web + path.sep)) return new Response(null, { status: 404 });
  // Files are already local, so the browser cache worker is not needed here.
  if (name === "/registerSW.js") return new Response("", { headers: { "content-type": "text/javascript" } });
  try {
    const response = await net.fetch(pathToFileURL(file).toString());
    const result = new Response(response.body, { status: response.status, headers: response.headers });
    for (const { key, value } of headers) result.headers.set(key, value);
    return result;
  } catch {
    return new Response(null, { status: 404 });
  }
}
function openExternal(target) {
  try {
    const url = new URL(target);
    if (url.protocol === "https:" && EXTERNAL_HOSTS.has(url.hostname)) void shell.openExternal(url.href);
  } catch {
    /* Ignore malformed links. */
  }
}
function permitted(permission, details = {}) {
  if (permission === "media") return !(details.mediaTypes ?? []).includes("audio") && details.mediaType !== "audio";
  return ["geolocation", "persistent-storage", "clipboard-sanitized-write"].includes(permission);
}
function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 360,
    minHeight: 560,
    backgroundColor: "#F5EEE9",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false },
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event) => {
    if (!event.url.startsWith(ORIGIN + "/")) event.preventDefault();
  });
  void window.loadURL(ORIGIN + "/");
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(async () => {
    protocol.handle("app", serve);
    const trusted = (url) => url === ORIGIN || String(url).startsWith(ORIGIN + "/");
    session.defaultSession.setPermissionRequestHandler((contents, permission, callback, details) =>
      callback(trusted(details.requestingUrl || contents.getURL()) && permitted(permission, details)));
    session.defaultSession.setPermissionCheckHandler((_contents, permission, origin, details) =>
      trusted(origin) && permitted(permission, details));
    createWindow();
    app.on("activate", () => {
      if (!BrowserWindow.getAllWindows().length) createWindow();
    });
  });
}
