#!/bin/sh
set -eu
export KOM_FIRST=1 KOM_QUICK=1
tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings --import ./tools/reuse-c/install.ts "$@"
