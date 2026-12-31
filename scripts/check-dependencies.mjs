// Fail closed on missing audit data or any critical/high advisory. Lower findings are printed for review.
import { spawnSync } from "node:child_process";
for (const scope of [[], ["--omit=dev"]]) {
  const { stdout } = spawnSync("npm", ["audit", "--json", ...scope], { encoding: "utf8", shell: process.platform === "win32" });
  const counts = JSON.parse(stdout).metadata?.vulnerabilities;
  if (!Number.isInteger(counts?.total)) throw new Error("npm audit returned no usable result");
  console.log(scope[0] ?? "all dependencies", JSON.stringify(counts));
  if (counts.critical || counts.high) process.exitCode = 1;
}
