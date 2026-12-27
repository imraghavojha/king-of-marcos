#!/bin/bash
# Runs a command with stair rails in the houses, before the packs of the cloud machines have them:
#   tools/cloud/send.sh bash tools/cloud/with-rails.sh npm run -s lab -- contact 15 --seed 1 --crew 1
# The checkout of the job gets a city of its own. What the machine shares with others stays as it is.
set -euo pipefail
cd "$(dirname "$0")/../.."
# The recreation center draws its signs with fontTools.
python3 -c "import fontTools" 2> /dev/null || python3 -m pip install -q --break-system-packages fonttools
[ -L assets/built ] || { echo "assets/built is no link: this is not a job's own checkout." >&2; exit 2; }
from=$(readlink -f assets/built); rm assets/built; mkdir -p assets/built/city/buildings
for f in "$from"/*; do [ "${f##*/}" = city ] || ln -s "$f" assets/built/; done
for f in "$from"/city/*; do [ "${f##*/}" = buildings ] || ln -s "$f" assets/built/city/; done
for f in "$from"/city/buildings/*; do case ${f##*/} in tiles|heroes) ;; *) ln -s "$f" assets/built/city/buildings/;; esac; done
# A folder of links: rails-now.ts puts new files beside them and changes none of the machine's own.
mkdir assets/built/city/buildings/heroes; for f in "$from"/city/buildings/heroes/*; do ln -s "$f" assets/built/city/buildings/heroes/; done
cp -R "$from/city/buildings/tiles" assets/built/city/buildings/tiles
run="node --experimental-strip-types --no-warnings"
# The recreation center drew its stairs too steep: its rails lie right only in the new mesh.
if [ -f tools/city/heroes/landmark-rec/model.mjs ] && [ -f "$from/city/buildings/heroes/landmark-rec.mesh" ]; then
  $run tools/city/heroes/landmark-rec/model.mjs > /dev/null
  $run tools/city/buildings/rails-hero.ts landmark-rec
fi
for i in 0 1 2; do $run tools/city/buildings/rails-now.ts assets/built/city/buildings $i/3 & done; wait
exec "$@"
