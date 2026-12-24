#!/bin/sh
# Rebuilds the players. After adding photos to refs/faces/<id>/ run:  tools/characters/players/build.sh <id>
# With no id it rebuilds all four, dressed and just out of bed (<id>_home). `shared` rebuilds clips and textures, `photo` in front of an id fits the face again.
# Needs Blender, node, python3 with numpy and pillow, and the CC0 sources listed in README.md.
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd); here="$root/tools/characters/players"; cd "$root"
export PLAYERS_WORK="${PLAYERS_WORK:-/tmp/players}" ARMY_CACHE="${ARMY_CACHE:-/tmp/army/cache}"
live="$root/assets/built/characters/players"; out="$PLAYERS_WORK/next"; blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"; python="${PYTHON:-python3}"
run() { "$root/tools/heavy.sh" "$blender" -b --factory-startup --python-exit-code 1 --python "$@" 2>&1 | grep -E "rror|line [0-9]|step 15|^height|No photos" || true; }
person() {
  face=${1%_home}  # aadin and aadin_home are the same person: one photo, one head of hair
  # A new or changed photo is fitted first. The result stays beside the photo, which is never tracked.
  if [ -n "$(find "$root/refs/faces/$face" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.heic' \) 2>/dev/null)" ]; then
    if [ ! -f "$root/refs/faces/$face/fit.json" ] || [ -n "$(find "$root/refs/faces/$face" -type f -newer "$root/refs/faces/$face/fit.json" ! -name fit.json ! -name '.*')" ]; then run "$here/fit.py" -- "$face"; fi
  fi
  [ "$1" != "$face" ] && [ -f "$PLAYERS_WORK/built/hair_$face.png" ] || "$python" "$here/textures.py" "$face"; run "$here/build.py" -- "$1"; "$root/tools/heavy.sh" node "$here/pack.mjs" "$PLAYERS_WORK" "$out" "$1"
}
# Built beside the game and published together at the end, after a check that nobody misses a part.
mkdir -p "$live" "$out"; cp -p "$live"/* "$out"/ 2>/dev/null || true
[ $# -gt 0 ] || set -- raghav aadin dhruv mohit raghav_home aadin_home dhruv_home mohit_home
for who in "$@"; do
  if [ "$who" = shared ]; then { run "$here/crumple.py"; "$python" "$here/textures.py" shared; } & "$python" "$here/clips.py" "${CMU_BVH:-/tmp/players/bvh}" "$out" & else person "$who" & fi
done
wait
"$here/publish.sh" "$out"
