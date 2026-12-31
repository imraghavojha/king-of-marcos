#!/bin/bash
set -e
for mode in ours controls hybrid; do
  for file in still through steps; do
    args=()
    case $file in
       through) args+=('--test-name-pattern=through the lens: arba$');;
       still) args+=('--test-name-pattern=and where it once did not: arba');;
    esac
    KOM_FIRST=1 KOM_LENS=$mode tools/heavy.sh node --test --experimental-strip-types --no-warnings --import ./tests/fixtures/legacy-speed.mjs --import ./tools/reuse-c/install.ts "${args[@]}" "tests/characters/$file.test.ts" >"reports/reuse-c/$mode-$file.log" 2>&1 || status=1
  done
done
exit "$status"
