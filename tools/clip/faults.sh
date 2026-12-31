#!/bin/sh
# tools/clip/faults.sh [people] [soldiers] [rifle] [shapes]     Builds the faults of faults.js into a throwaway copy of this source, films them there, judges them with the meter of this folder and writes the table to reports/clip/FAULTS.md.
# Each argument is a planned job (tools/clip/plan.ts) and the second in it from which on time stands still: in the first there are people of the stage on their feet, in the second soldiers on their feet,
# in the third the player with a long gun in his hands, in the fourth soldiers with helmets, coats and spears, filmed once more with three spoiled shapes (faults-shape.js). None of them may be inside a film then, it holds the lens. The copy goes away again.
cd "$(dirname "$0")/../.." || exit 1; here=$PWD; people=${1:-08-play-call:21}; men=${2:-10-play-list:23}; rifle=${3:-12-play-fire:6}; shapes=${4:-08-play-call:17}
copy=$(mktemp -d /tmp/clip-faults.XXXXXX); trap 'rm -rf "$copy"' EXIT; git ls-files -z -co --exclude-standard | tar --null -cf - -T - 2>/dev/null | tar -xf - -C "$copy"
ln -s "$here/node_modules" "$copy/node_modules"; rm -rf "$copy/assets"; ln -s "$here/assets" "$copy/assets"; for f in library colour surface; do ln -sf "$(readlink "tools/city/heroes/arba-props/$f.bin" || echo "$here/tools/city/heroes/arba-props/$f.bin")" "$copy/tools/city/heroes/arba-props/$f.bin"; done
mkdir -p reports/clip/raw; rm -rf "$copy/reports"; ln -s "$here/reports" "$copy/reports"; data=$copy/src/client/characters/army/data.ts
film() { name=${1%%:*}; from=${1##*:}; shift; (cd "$copy" && node tools/clip/capture.mjs "$name" --skip "$from" "$@"); }
film "$people" --seconds $((${people##*:} + 16)) --place /tools/clip/faults.js --as fault-people && film "$men" --seconds $((${men##*:} + 16)) --place /tools/clip/faults.js --as fault-men && film "$rifle" --seconds $((${rifle##*:} + 16)) --place /tools/clip/faults.js --as fault-rifle || exit 1
grep -q '^  settleFlesh(data);' "$data" || { echo "data.ts has changed, the shapes cannot be spoiled"; exit 1; }
sed -i '' "s#^  settleFlesh(data);#  settleFlesh(data); (await import('/tools/clip/faults-shape.js')).spoil(data);#" "$data"
film "$shapes" --seconds $((${shapes##*:} + 4)) --as shape-men || exit 1
set -- fault-people fault-men fault-rifle shape-men; tools/heavy.sh node tools/clip/judge.mjs "$@" --short --pictures 80 && node tools/clip/faults.mjs "$@" --md reports/clip/FAULTS.md
