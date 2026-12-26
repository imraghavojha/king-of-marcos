#!/bin/sh
# make.sh [folder]   Paints the sheet and builds the shapes into assets/built/things, or into another folder. The same files every time, no network, about a minute.
cd "$(dirname "$0")" || exit 1
out=${1:-../../../assets/built/things}
mkdir -p "$out"; out=$(cd "$out" && pwd)
python=../weapons/.venv/bin/python
[ -x "$python" ] || { python=.venv/bin/python; [ -x "$python" ] || { python3 -m venv .venv && .venv/bin/pip -q install --only-binary :all: numpy pillow; }; }
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
# The pictures and the shapes do not need each other.
"$python" skin.py "$out" & paint=$!
../../heavy.sh "$blender" -b --factory-startup --python-exit-code 1 -P build.py -- "$out" 2>&1 | grep -E "THING|WROTE|Error|line [0-9]"
wait $paint || exit 1
ls "$out/things.bin" > /dev/null
