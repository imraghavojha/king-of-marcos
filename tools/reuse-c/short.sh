#!/bin/bash
set -e
for mode in ours controls player arm; do
  for file in steps through still; do
    args=()
    case $file in
       through) args+=('--test-name-pattern=through the lens: arba$');;
       still) args+=('--test-name-pattern=and where it once did not: arba');;
    esac
    KOM_LENS=$mode sh tools/reuse-c/check.sh "${args[@]}" "tests/characters/$file.test.ts" >"reports/reuse-c/$mode-$file.log" 2>&1 || true
  done
done
