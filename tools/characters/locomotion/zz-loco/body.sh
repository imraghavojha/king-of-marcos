#!/bin/bash
# The tests of the body, each file on its own.
cd "$(dirname "$0")/../../../.."; out=${OUT_DIR:-/tmp/zz-body}; mkdir -p "$out"; export out
t() { f=$1; node --test --experimental-strip-types --no-warnings "$f" > "$out/$(basename $f).txt" 2>&1; echo "$(basename $f) $(grep -E '^# (pass|fail)' "$out/$(basename $f).txt" | tr '\n' ' ') $(grep -E '^ *not ok' "$out/$(basename $f).txt" | head -3 | tr '\n' ' ')"; }; export -f t
find tests/characters src/client/characters src/shared -name '*.test.ts' | xargs -P "$(nproc)" -I{} bash -c 't {}'
npx tsc --noEmit -p . > "$out/types.txt" 2>&1; grep 'error TS' "$out/types.txt" | head -8
