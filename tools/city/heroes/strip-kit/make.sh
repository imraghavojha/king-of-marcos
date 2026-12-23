#!/bin/sh
set -eu
for slug in "$@";do
  path="tools/city/heroes/$slug/model.py"
  tools/heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b -t 3 --python-exit-code 1 --python "$path" > "refs/shots/strip/$slug.log" 2>&1 || { tail -24 "refs/shots/strip/$slug.log"; exit 1; }
  tools/heavy.sh node --experimental-strip-types tools/city/buildings/hero.ts build "$slug"
done
