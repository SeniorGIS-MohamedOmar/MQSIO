#!/usr/bin/env bash
# One unique evidence directory per invocation, including failed runs.
set -euo pipefail
out=${1:?absolute evidence directory required}
[[ $out = /* ]]
mkdir "$out"
failed=0
run() {
  local label=$1 count=$2
  shift 2
  local args=()
  if [[ $label != webkit ]]; then
    # Run full Chromium headed under Xvfb, including system Chromium.
    args+=(--headed)
  fi
  if ! PLAYWRIGHT_JSON_OUTPUT_NAME="$out/$label.json" \
    ./node_modules/.bin/playwright test "$@" "${args[@]}" --retries=0 \
    --trace retain-on-failure --output="$out/$label" --reporter=list,json \
    2>&1 | tee "$out/$label.log"; then
    failed=1
  fi
  if ! node --input-type=module - "$out/$label.json" "$count" <<'JS'
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {stats, errors} = JSON.parse(readFileSync(process.argv[2]));
assert.equal(errors.length, 0);
assert.equal(stats.expected, Number(process.argv[3]));
assert.equal(stats.unexpected + stats.flaky + stats.skipped, 0);
JS
  then failed=1; fi
}
run chromium 49 --workers=1
run webkit 16 --config playwright.webkit.config.ts --workers=1
run video 10 --workers=1 --repeat-each=5 --grep 'video contains burned|PLUS video label'
exit "$failed"
