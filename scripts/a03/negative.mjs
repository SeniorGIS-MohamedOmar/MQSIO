import assert from "node:assert/strict";
import { audit, installed, json, unit } from "./policy.mjs";
const out = process.argv[2];
const allowed = json("scripts/a03/advisories.json");
const report = json(out + "/full.json");
const tree = json(out + "/tree.json");
const verify = (r) => audit(r, allowed.full);
verify(report);
installed(tree);
let total = 0;
function reject(source, change, check) {
  const clone = structuredClone(source);
  change(clone);
  assert.throws(() => check(clone), assert.AssertionError);
  total++;
}
for (const change of [
  (r) => (r.error = "audit unavailable"),
  (r) => r.metadata.vulnerabilities.high++,
  (r) => r.metadata.vulnerabilities.critical++,
  (r) => (r.vulnerabilities.glob.severity = "high"),
  (r) => r.vulnerabilities.glob.nodes.push("unexpected"),
  (r) =>
    (r.vulnerabilities.glob.via.find((x) => x.url).url =
      "https://github.com/advisories/GHSA-other"),
  (r) => delete r.vulnerabilities.archiver,
])
  reject(report, change, verify);
for (const change of [
  (t) => (t.dependencies.exceljs.dependencies.uuid.version = "8.3.2"),
  (t) => delete t.dependencies.exceljs.dependencies.unzipper,
  (t) => (t.dependencies.vitest.dependencies.tinypool = { version: "1.1.1" }),
  (t) => (t.dependencies.vite.invalid = true),
  (t) => (t.dependencies.vite.version = "6.4.5"),
  (t) => (t.dependencies.vitest.version = "3.2.7"),
  (t) => (t.dependencies.exceljs.version = "4.3.0"),
])
  reject(tree, change, installed);
reject(
  {
    success: true,
    numPassedTests: 167,
    numTotalTests: 167,
    testResults: Array(19),
  },
  (r) => r.numPassedTests--,
  unit,
);
console.log(total, "negative control cases rejected");
