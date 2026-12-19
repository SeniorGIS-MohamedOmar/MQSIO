#!/usr/bin/env bash
set -euo pipefail
out=${1:?absolute evidence directory required}
[[ $out = /* ]]
mkdir "$out"
sha256sum -c scripts/a03/frozen.sha256
npm ls --all --json >"$out/tree.json"
npm ls vite cross-spawn --all --json | node scripts/check-a01-dependencies.mjs
for scope in full prod; do
  args=()
  if [[ $scope == prod ]]; then args+=(--omit=dev); fi
  status=0
  npm audit --prefer-online --json "${args[@]}" >"$out/$scope.json" || status=$?
  echo "$scope npm audit exit $status"
  # Code 1 also covers registry failures. Validate both JSON payloads below.
  (( status <= 1 ))
done
node scripts/a03/check.mjs "$out"
