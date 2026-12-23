#!/bin/sh
# view.sh <out.png> '<json>'   e.g. '{"lights":["sun"],"shots":[{"id":"pistol","az":90}]}'
cd "$(dirname "$0")/../../.."
f=$(mktemp /tmp/kom-view.XXXXXX)
printf 'const VIEW = %s;\n' "$2" > "$f"; tail -n +2 tools/models/weapons/view.js | sed 's/^const V = VIEW;//;1i\
const V = VIEW;
' >> "$f"
size=$(node -e 'const v=JSON.parse(process.argv[1]),c=v.cols??2,n=v.shots.length*(v.lights??[1]).length;console.log((v.w??1200)*c+"x"+(v.h??700)*Math.ceil(n/c))' "$2")
node tools/bench/shot.mjs --query 'only=combat&range=inspect&pause' --size "$size" --eval "$f" --wait 10 --out "$1"
rm -f "$f"
