#!/usr/bin/env bash
set -euo pipefail
out=${1:?absolute evidence directory required}
[[ $out = /* ]]
mkdir "$out"
sha256sum -c scripts/a03/frozen.sha256
sha256sum -c branding/plus/SHA256SUMS
npm run typecheck
npm test -- --reporter=json --outputFile="$out/unit.json"
node --input-type=module -e 'import {unit,json} from "./scripts/a03/policy.mjs"; unit(json(process.argv[1]))' "$out/unit.json"
npm run build
find dist -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum >"$out/dist.sha256"
diff -u scripts/a03/dist.sha256 "$out/dist.sha256"
