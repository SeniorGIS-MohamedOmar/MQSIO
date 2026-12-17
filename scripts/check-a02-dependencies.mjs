// A02 regression guard. Read-only; no dependency installation or remediation.
// Run from candidate root with the exact reviewed A01 reference and npm ls JSON.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

function stable(value) {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value !== null && typeof value === "object") return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + stable(value[k])).join(",") + "}";
  return JSON.stringify(value);
}

function verify(manifest, lock, baselineManifest, baselineLock, installed) {
  const errors = [];
  const pins = { vitest: "5.1.2", vite: "6.4.6", "cross-spawn": "7.1.2" };
  const pkgs = lock.packages ?? {};
  const root = pkgs[""] ?? {};
  if (manifest.devDependencies?.vitest !== pins.vitest || root.devDependencies?.vitest !== pins.vitest) errors.push("Vitest declaration must be exactly 5.1.2");
  if (stable(manifest.dependencies) !== stable(baselineManifest.dependencies) || stable(root.dependencies) !== stable(baselineLock.packages?.[""]?.dependencies)) errors.push("Production root declarations changed");
  const production = l => Object.fromEntries(Object.entries(l.packages ?? {}).filter(([p,v]) => p && !v.dev));
  if (stable(production(lock)) !== stable(production(baselineLock))) errors.push("Production lockfile entries changed");
  const seenLock = new Set(), seenTree = new Set();
  for (const [path, p] of Object.entries(pkgs)) {
    if (!path) continue;
    const name = p.name ?? path.split("node_modules/").at(-1);
    if (name === "tinypool" || path.endsWith("/tinypool")) errors.push("Forbidden Tinypool lock entry: " + path);
    if (Object.hasOwn(pins,name)) { seenLock.add(name); if (p.version !== pins[name]) errors.push("Unexpected lock version: " + path); }
    if (typeof p.resolved !== "string" || !p.resolved.startsWith("https://registry.npmjs.org/") || !/^sha512-[A-Za-z0-9+/]{86}==$/.test(p.integrity ?? "")) errors.push("Unexpected registry source or integrity: " + path);
  }
  if (!installed || typeof installed !== "object" || Array.isArray(installed) || installed.error || installed.problems?.length) errors.push("Invalid npm dependency tree");
  function visit(node, path) {
    for (const [key, d] of Object.entries(node?.dependencies ?? {})) {
      const name = d?.name ?? key;
      const next = path + " > " + key;
      if (name === "tinypool" || key === "tinypool") errors.push("Forbidden installed Tinypool: " + next);
      if (Object.hasOwn(pins,name)) { seenTree.add(name); if (d?.version !== pins[name] || d.invalid || d.missing) errors.push("Unexpected installed version: " + next); }
      if (d?.invalid || d?.extraneous) errors.push("Invalid or extraneous dependency: " + next);
      visit(d, next);
    }
  }
  visit(installed, "root");
  for (const n of Object.keys(pins)) if (!seenLock.has(n) || !seenTree.has(n)) errors.push("Missing required package: " + n);
  return errors;
}

function selfTest() {
  const integrity = "sha512-"+"A".repeat(86)+"==";
  const pkg = (version,dev=true) => ({version,dev,resolved:"https://registry.npmjs.org/test/-/test.tgz",integrity});
  const manifest={dependencies:{example:"1.0.0"},devDependencies:{vitest:"5.1.2"}};
  const lock={packages:{"":manifest,"node_modules/example":pkg("1.0.0",false),"node_modules/vitest":pkg("5.1.2"),"node_modules/vite":pkg("6.4.6"),"node_modules/cross-spawn":pkg("7.1.2")}};
  const tree={dependencies:{vitest:{version:"5.1.2"},vite:{version:"6.4.6"},"cross-spawn":{version:"7.1.2"}}};
  const baseline=JSON.parse(JSON.stringify(lock));
  const cases=[
    ["approved",()=>{},true],
    ["old Vitest declaration", (m,l,t)=>{m.devDependencies.vitest="3.2.7"},false],
    ["nested Tinypool lock", (m,l,t)=>{l.packages["node_modules/x/node_modules/tinypool"]=pkg("1.1.1")},false],
    ["nested installed Tinypool", (m,l,t)=>{t.dependencies.x={dependencies:{tinypool:{version:"1.1.1"}}}},false],
    ["changed production", (m,l,t)=>{l.packages["node_modules/example"].version="2.0.0"},false],
    ["missing integrity", (m,l,t)=>{delete l.packages["node_modules/vitest"].integrity},false],
    ["older nested Vite", (m,l,t)=>{t.dependencies.x={dependencies:{vite:{version:"6.4.5"}}}},false],
    ["missing cross-spawn", (m,l,t)=>{delete t.dependencies["cross-spawn"]},false],
    ["invalid npm tree", (m,l,t)=>{t.problems=["invalid"]},false],
    ["foreign registry", (m,l,t)=>{l.packages["node_modules/vitest"].resolved="https://example.invalid/p.tgz"},false]
  ];
  for(const [name,mutate,expected] of cases) {
    const m=JSON.parse(JSON.stringify(manifest)),l=JSON.parse(JSON.stringify(lock)),t=JSON.parse(JSON.stringify(tree));
    mutate(m,l,t);
    if ((verify(m,l,manifest,baseline,t).length===0)!==expected) throw Error("Self-test failed: "+name);
  }
  return cases.length;
}

function readJson(path) { return JSON.parse(readFileSync(path,"utf8").replace(/^\uFEFF/,"")); }
function reviewed(path, expected) {
  const bytes=readFileSync(path);
  if(createHash("sha256").update(bytes).digest("hex")!==expected) throw Error("A01 reference fingerprint mismatch: "+path);
  return JSON.parse(bytes.toString("utf8"));
}
function checkAudit(full, prod, baselineProd) {
  const accepted = {exceljs:"high",unzipper:"high",archiver:"moderate","archiver-utils":"moderate",glob:"moderate",rimraf:"moderate",uuid:"moderate","zip-stream":"moderate",minimatch:"moderate",terser:"moderate","vite-plugin-pwa":"moderate","workbox-build":"moderate"};
  const rank={info:0,low:1,moderate:2,high:3,critical:4};
  for (const [label,a] of [["full",full],["production",prod],["baseline production",baselineProd]]) {
    const counts=a.metadata?.vulnerabilities;
    if(a.error || !counts || !a.vulnerabilities || !Number.isInteger(counts.total) || Object.keys(a.vulnerabilities).length!==counts.total) throw Error("Invalid audit evidence: "+label);
    if(counts.critical!==0) throw Error("Critical audit finding: "+label);
    for(const [name,v] of Object.entries(a.vulnerabilities)) {
      if(!Object.hasOwn(accepted,name) || !Object.hasOwn(rank,v.severity) || rank[v.severity]>rank[accepted[name]]) throw Error("New or worsened audit package: "+label+" "+name);
    }
  }
  // Compare full advisory records, not only totals, for the production dependency tree.
  for(const [name,v] of Object.entries(prod.vulnerabilities)) {
    const prior=baselineProd.vulnerabilities[name];
    if(!prior || stable(v)!==stable(prior)) throw Error("Production advisory record differs from A01: "+name);
  }
  console.log("A02 audit guard: PASS (remaining findings are not cleared)");
}
try {
  if(process.argv[2]==="--self-test") console.log("A02 synthetic guard cases: "+selfTest()+"/"+selfTest()+" PASS");
  else if(process.argv[2]==="--audit") {
    checkAudit(...process.argv.slice(3,6).map(readJson));
  } else {
    const [baseline,treePath]=process.argv.slice(2);
    if(!baseline || !treePath) throw Error("Usage: node scripts/check-a02-dependencies.mjs BASELINE_DIRECTORY NPM_LS_JSON");
    const bm=reviewed(join(baseline,"package.json"),"d9062cbe2f3e1f67daf721016f5e415c310af15ec4bacf33a7618eb6a0d8e830");
    const bl=reviewed(join(baseline,"package-lock.json"),"d9e1f7bb5856e1a4b155650ddcb7e59dbe8693603b41e049d113bf17a1078d65");
    const errors=verify(readJson("package.json"),readJson("package-lock.json"),bm,bl,readJson(treePath));
    if(errors.length) throw Error(errors.join("\n"));
    console.log("A02 dependency guard: PASS — exact pins, no Tinypool, production entries unchanged, registry/integrity declarations valid");
  }
} catch(e) { console.error("A02 guard: FAIL — "+e.message); process.exitCode=1; }
