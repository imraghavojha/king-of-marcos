#!/bin/bash
# Lead's proof for the lens and the tests, in the cloud: tools/cloud/send.sh bash tools/characters/locomotion/zz-loco/proof.sh
cd "$(dirname "$0")/../../../.."; out=${OUT_DIR:-/tmp/zz-proof}; mkdir -p "$out"; export out N="node --experimental-strip-types --no-warnings" LAB_REPORTS=$PWD/tools/characters/locomotion/zz-loco/kept
one() { o=""; [ "$2" = old ] && o=--old; n=${1/:/-}; $N tools/characters/locomotion/filled.ts "$1" --minutes 3 --most 99 $o > "$out/$2-$n.txt" 2>&1; }; export -f one
{ for w in old new; do echo "film-01-quiet-hours-20261224-220533 $w"; for m in 01-quiet-hours 03-dine-in 06-home-court 08-command-performance 12-quiet-floor; do for s in 1 2 3; do echo "$m:$s $w"; done; done; done; } | xargs -P "$(nproc)" -L1 bash -c 'one "$0" "$1"'
for w in old new; do grep -hE "^$w" "$out"/$w-*.txt; for k in "an open door" "a wall fills" "he is" "lens in"; do grep -h "$k" "$out"/$w-*.txt | awk -v k="$k" -v w=$w '{s+=$1; n++; if($1>m)m=$1} END{printf "%s, %s: %d times over 0.3 s, %.1f s, longest %.1f\n",w,k,n,s,m}'; done; done
for f in src/client/core/*.test.ts tests/characters/still.test.ts; do node --test --experimental-strip-types --no-warnings $f > "$out/$(basename $f).txt" 2>&1; echo "$(basename $f) $(grep -E '^# (pass|fail)' "$out/$(basename $f).txt" | tr '\n' ' ') $(grep -E '^not ok' "$out/$(basename $f).txt")"; done
npx tsc --noEmit -p . > "$out/types.txt" 2>&1; echo "types: $(grep -c 'error TS' "$out/types.txt") errors"; head -5 "$out/types.txt"
