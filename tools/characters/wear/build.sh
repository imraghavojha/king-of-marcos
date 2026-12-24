#!/usr/bin/env bash
# What players put on: sews, packs and measures it.
#   tools/characters/wear/build.sh                 every garment, four at a time
#   tools/characters/wear/build.sh brother vest    only these; the others keep the file they have
# ARMY_CACHE is the soldiers' build cache (their base body), WEAR_CACHE keeps the sewn garments (data/wear).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd) root=$(cd "$here/../../.." && pwd)
export ARMY_CACHE=${ARMY_CACHE:-$root/data/army} WEAR_CACHE=${WEAR_CACHE:-$root/data/wear}
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender} out=$root/assets/built/characters/players
[ -f "$ARMY_CACHE/human.npz" ] || { echo "ARMY_CACHE has no human.npz: $ARMY_CACHE"; exit 1; }
mkdir -p "$WEAR_CACHE"; all=(coats king sergeant tree brother vest); [ $# = 0 ] || all=("$@")
printf '%s\n' "${all[@]}" | xargs -P "${JOBS:-3}" -I{} sh -c '"$1" -b --factory-startup --python "$2/run.py" -- {} > "$3/{}.log" 2>&1 && grep PART "$3/{}.log" || { cat "$3/{}.log"; exit 255; }' _ "$blender" "$here" "$WEAR_CACHE"
cd "$root"; node "$here/pack.mjs" "$WEAR_CACHE" "$out"
for who in raghav aadin dhruv mohit; do node --experimental-strip-types --no-warnings "$here/fit.ts" "${all[@]}" --who $who --bad & done; wait
