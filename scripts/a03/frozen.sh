#!/usr/bin/env bash
set -euo pipefail
sha256sum -c scripts/a03/frozen.sha256
# Include filenames and contents to catch edits, removal and additions.
actual=$(git ls-files -- src e2e public branding index.html vite.config.ts 'playwright*.ts' 'tsconfig*.json' |
  LC_ALL=C sort | xargs -d '\n' sha256sum | sha256sum)
[[ $actual == "26d4be8dbc9c1f2760f55a1cc70eeba7843311c6e3e1aa7d872bc4c45e75877d  -" ]] ||
  { echo "A02 runtime, branding or test inputs changed" >&2; exit 1; }
