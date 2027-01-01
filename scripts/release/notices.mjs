// Rebuild the licence inventory of everything that can ship in the web build. Run after npm ci.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const listed = execFileSync("npm", ["ls", "--omit=dev", "--all", "--parseable"], { encoding: "utf8" }).trim().split("\n").slice(1);
// The build tool also emits its offline runtime and React's scheduler.
const paths = [...listed, ...["workbox-core", "workbox-precaching", "workbox-routing", "workbox-strategies"].map((n) => join("node_modules", n))];
const entries = new Map();
for (const path of paths) {
  if (!existsSync(join(path, "package.json"))) throw new Error(path + " is not installed");
  const { name, version, license, licenses } = JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
  const file = readdirSync(path).find((f) => /^(licen[cs]e|copying)/i.test(f));
  entries.set(`${name} ${version}`, {
    license: license?.type ?? license ?? licenses?.map((l) => l.type).join(" OR ") ?? "UNDECLARED",
    text: file ? readFileSync(join(path, file), "utf8").trim() : "No separate licence file is included in this package.",
  });
}
const sorted = [...entries].sort(([a], [b]) => a.localeCompare(b, "en"));
writeFileSync("public/THIRD_PARTY_NOTICES.txt",
  "MQSIO STANDARD third-party notices\nThese packages keep their own licences. JSZip is used under its MIT option.\n\n" +
  sorted.map(([name, e]) => `==== ${name} (${e.license}) ====\n${e.text}\n`).join("\n").replace(/\r\n?/g, "\n"));
const counts = {};
for (const [, e] of sorted) counts[e.license] = (counts[e.license] ?? 0) + 1;
console.log(sorted.length, "packages", JSON.stringify(counts));
console.log(sorted.filter(([, e]) => /undeclared/i.test(e.license) || /^No separate/.test(e.text)).map(([n, e]) => `${n} (${e.license})`).join(", "));
