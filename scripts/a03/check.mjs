import { audit, installed, json } from "./policy.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const out = process.argv[2];
const allowed = json("scripts/a03/advisories.json");
for (const scope of ["full", "prod"])
  audit(json(out + "/" + scope + ".json"), allowed[scope]);
installed(json(out + "/tree.json"));
const lock = json("package-lock.json");
for (const [path, entry] of Object.entries(lock.packages)) {
  if (!path) continue;
  assert(!path.endsWith("/tinypool"));
  assert.match(entry.integrity, /^sha512-/);
  assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//);
  if (entry.optional && !existsSync(path)) continue;
  const actual = json(path + "/package.json");
  assert.equal(actual.version, entry.version, path);
  assert.notEqual(actual.name, "tinypool");
}
const prefix = "node_modules/exceljs/dist/exceljs.min.js";
for (const [file, digest] of [
  [prefix, "7e49da68588e250dbb8bba190d2caa8ab3787cc0284bda1d8b2f805c4df742c9"],
  [
    prefix + ".map",
    "b65fb09908a8e2a3aaa6c751465c1662fc11fdfd59ae970b8b2d544fc18f6ac7",
  ],
])
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    digest,
    file,
  );
assert.equal(
  json(prefix + ".map").sources.filter((x) =>
    x.startsWith("node_modules/uuid/"),
  ).length,
  15,
);
console.log(
  "A03 installed and audit policy PASS. Legacy embedded UUID remains under review. No release clearance.",
);
