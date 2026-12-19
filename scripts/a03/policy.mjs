import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
export const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const pins = {
  exceljs: "4.4.0",
  unzipper: "0.12.5",
  uuid: "11.1.1",
  vite: "6.4.6",
  vitest: "5.1.2",
  "cross-spawn": "7.1.2",
};
export function installed(tree) {
  const seen = new Set();
  function visit(node) {
    assert(
      !node.problems?.length &&
        !node.invalid &&
        !node.missing &&
        !node.extraneous,
      "invalid installed tree",
    );
    for (const [name, dep] of Object.entries(node.dependencies ?? {})) {
      assert(
        name !== "tinypool" && dep.name !== "tinypool",
        "Tinypool present",
      );
      if (Object.hasOwn(pins, name)) {
        assert.equal(dep.version, pins[name], name);
        seen.add(name);
      }
      visit(dep);
    }
  }
  visit(tree);
  assert.deepEqual(seen, new Set(Object.keys(pins)));
  for (const name of ["uuid", "unzipper"])
    assert.equal(
      tree.dependencies.exceljs.dependencies[name].version,
      pins[name],
    );
}
// Preserve paths, severity, affected version ranges and transitive relationships.
// Omit descriptions and npm remediation suggestions, which are not advisory IDs.
export function inventory(report) {
  assert.equal(report.auditReportVersion, 2);
  assert(!report.error);
  const rows = Object.entries(report.vulnerabilities);
  assert.deepEqual(report.metadata.vulnerabilities, {
    info: 0,
    low: 0,
    moderate: rows.length,
    high: 0,
    critical: 0,
    total: rows.length,
  });
  return Object.fromEntries(
    rows.map(([name, v]) => {
      assert.equal(v.name, name);
      assert.equal(v.severity, "moderate");
      const via = v.via.map((x) => {
        if (typeof x === "string") return x;
        assert.equal(x.severity, "moderate");
        assert.equal(x.dependency, name);
        assert.match(x.url, /^https:\/\/github\.com\/advisories\/GHSA-/);
        return x.url.split("/").pop() + " " + x.range;
      });
      return [
        name,
        { range: v.range, nodes: [...v.nodes].sort(), via: via.sort() },
      ];
    }),
  );
}
export function audit(report, expected) {
  assert.deepEqual(inventory(report), expected);
}
export function unit(r) {
  assert.equal(r.success, true);
  assert.equal(r.numPassedTests, 167);
  assert.equal(r.numTotalTests, 167);
  assert.equal(r.testResults.length, 19);
}
