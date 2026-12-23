#!/bin/sh
# Packs the finished parts and swaps them into the game in one step, so a running page never reads half a file.
# ARMY_CACHE=<scratch folder> tools/characters/army/publish.sh
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd)
next=$(mktemp -d)
"$root/tools/heavy.sh" node "$root/tools/characters/army/pack.mjs" "$ARMY_CACHE" "$next"
# The game reads either folder. The second goes away once the runtime has moved.
for to in "$root/assets/built/characters/army" "$root/assets/built/army"; do
  mkdir -p "$to"
  for f in army.bin.gz army.json; do cp "$next/$f" "$to/.$f" && mv "$to/.$f" "$to/$f"; done
done
rm -r "$next"
