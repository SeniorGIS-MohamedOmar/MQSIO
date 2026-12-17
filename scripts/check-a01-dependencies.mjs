// A01 regression guard: run after npm ci, using the installed npm dependency tree.
// npm ls vite cross-spawn --all --json | node scripts/check-a01-dependencies.mjs
// This checks approved minimum versions, not the absence of future advisories.
import { readFileSync } from "node:fs";

function verify(tree) {
  const minimum = { vite: [6, 4, 6], "cross-spawn": [7, 1, 2] };
  const found = new Map(Object.keys(minimum).map((name) => [name, []]));
  const errors = [];
  function meets(version, floor) {
    const match = typeof version === "string" && /^(\d+)\.(\d+)\.(\d+)(?:\+[0-9A-Za-z.-]+)?$/.exec(version);
    if (!match) return false;
    const parts = match.slice(1, 4).map(Number);
    for (let i = 0; i < 3; i++) {
      if (parts[i] !== floor[i]) return parts[i] > floor[i];
    }
    return true;
  }
  function visit(node, path) {
    for (const [name, dep] of Object.entries(node.dependencies ?? {})) {
      const next = `${path} > ${name}`;
      if (found.has(name)) {
        const version = dep?.version;
        found.get(name).push(`${version ?? "missing"} (${next})`);
        if (!meets(version, minimum[name]) || dep?.invalid || dep?.missing)
          errors.push(`${next}: expected stable ${minimum[name].join(".")} or later, got ${version ?? "missing"}`);
      }
      if (dep && typeof dep === "object") visit(dep, next);
    }
  }
  visit(tree, tree.name ?? "root");
  for (const [name, versions] of found) {
    if (!versions.length) errors.push(`${name}: absent from installed dependency tree`);
  }
  return { errors, versions: Object.fromEntries(found) };
}

try {
  const tree = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  if (!tree || typeof tree !== "object" || Array.isArray(tree)) throw new Error("Invalid dependency tree");
  if (tree.error || tree.problems?.length) throw new Error("npm reports dependency tree problems");
  const result = verify(tree);
  for (const [name, versions] of Object.entries(result.versions)) {
    console.log(name + ": " + versions.join("; "));
  }
  if (result.errors.length) throw new Error(result.errors.join("\n"));
  console.log("A01 dependency guard: PASS");
} catch (error) {
  console.error("A01 dependency guard: FAIL — " + error.message);
  process.exitCode = 1;
}
