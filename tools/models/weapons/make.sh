#!/bin/sh
# make.sh [--fast] <weapon...>   shape, bake, finish, pack. Goes through tools/heavy.sh, so it waits its turn.
cd "$(dirname "$0")"
fast=; res=4096
[ "$1" = --fast ] && { fast=--fast; res=2048; shift; }
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip -q install --only-binary :all: numpy scipy pillow; }
for w in "$@"; do
  ../../heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P bake.py -- "$w" --res $res 2>&1 | grep -E "SHAPE|BAKED|Error|error|line [0-9]|non-manifold|empty coll"
  ../../heavy.sh .venv/bin/python finish.py "$w" && ../../heavy.sh node pack.mjs "$w" $fast
done
