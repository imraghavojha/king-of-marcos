#!/bin/sh
# tools/heavy.sh tools/models/things/make.sh    the ten small things: sheet, shapes, one file. Twenty seconds, no network.
# Makes assets/built/things/things.glb. The same input gives the same bytes on the same machine.
set -e
cd "$(dirname "$0")"
work=${THINGS_WORK:-/tmp/kom-things}
mkdir -p "$work"
half() { /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P build.py -- "$work" "--$1" > "$work/$1.log" 2>&1 || { tail -20 "$work/$1.log"; return 1; }; }
half sheet & one=$!
half shapes
wait $one
cat "$work/sheet.log" "$work/shapes.log" | grep BUILT
node pack.mjs "$work"
