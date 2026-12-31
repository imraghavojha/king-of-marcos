#!/bin/sh
# tools/clip/faults.sh 15-stampede 16-siege     Builds the faults of faults.js into a throwaway copy of the committed state, films them there, judges them with the meter of this folder and writes the table.
# Each recording twice: as it is, with the figures moved, and once more with three spoiled shapes (faults-shape.js). The jobs must have been planned (tools/clip/plan.ts). The copy goes away again.
cd "$(dirname "$0")/../.." || exit 1; here=$PWD; copy=$(mktemp -d /tmp/clip-faults.XXXXXX); trap 'rm -rf "$copy"' EXIT
git ls-files -z | grep -zv '^tools/clip/README' | tar --null -cf - -T - | tar -xf - -C "$copy"; for f in faults.js faults-shape.js; do cp "tools/clip/$f" "$copy/tools/clip/"; done
ln -s "$here/node_modules" "$copy/node_modules"; rm -rf "$copy/assets"; ln -s "$here/assets" "$copy/assets"; for f in library colour surface; do [ -e "$copy/tools/city/heroes/arba-props/$f.bin" ] || ln -s "$(readlink "tools/city/heroes/arba-props/$f.bin" || echo "$here/tools/city/heroes/arba-props/$f.bin")" "$copy/tools/city/heroes/arba-props/$f.bin"; done
mkdir -p "$copy/reports/clip" reports/clip/raw; ln -s "$here/reports/clip/jobs" "$copy/reports/clip/jobs"; ln -s "$here/reports/clip/raw" "$copy/reports/clip/raw"
data=$copy/src/client/characters/army/data.ts
for n in "$@"; do (cd "$copy" && node tools/clip/capture.mjs "$n" --seconds 16 --place /tools/clip/faults.js --as "fault-$n") || exit 1; done
grep -q '^  settleFlesh(data);' "$data" || { echo "data.ts has changed, the shapes cannot be spoiled"; exit 1; }
sed -i '' "s#^  settleFlesh(data);#  settleFlesh(data); (await import('/tools/clip/faults-shape.js')).spoil(data);#" "$data"
for n in "$@"; do (cd "$copy" && node tools/clip/capture.mjs "$n" --seconds 3 --as "shape-$n") || exit 1; done
for n in "$@"; do set -- "$@" "fault-$n" "shape-$n"; shift; done; tools/heavy.sh node tools/clip/judge.mjs "$@" --short --pictures 80 && node tools/clip/faults.mjs "$@"
