#!/bin/sh
# make.sh [--fast] <weapon...>   shape, bake, finish, pack. Two weapons at a time, each step through tools/heavy.sh.
cd "$(dirname "$0")"
fast=; res=4096
[ "$1" = --fast ] && { fast=--fast; res=2048; shift; }
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip -q install --only-binary :all: numpy scipy pillow; }
export fast res
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c '
  ../../heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P bake.py -- "$1" --res $res 2>&1 | grep -E "SHAPE|BAKED|Error|error|line [0-9]|non-manifold"
  ../../heavy.sh .venv/bin/python finish.py "$1" && ../../heavy.sh node pack.mjs "$1" $fast' sh {}
