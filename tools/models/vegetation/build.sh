#!/bin/zsh
# Builds every plant asset from scratch: scans, cards, textures, meshes, placement. Takes about six minutes after the downloads.
# tools/models/vegetation/build.sh [cards]   `cards` renders the leaf cards again even if they exist.
set -e
here=${0:A:h}; root=${here:h:h:h}; raw=$root/data/raw/vegetation; out=$root/assets/built/vegetation
heavy=$root/tools/heavy.sh; py=($root/tools/geo/.venv/bin/python -I); blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
$here/fetch.sh $raw
[[ -s $raw/leafboxes.json ]] || $py $here/leafboxes.py $raw

if [[ $1 == cards || ! -s $raw/cards/mulch_normal.png || ! -s $raw/cards/strap_normal.png ]]; then
  for some in liveoak_a,sabal,cane,redoak_a,grass_dry,grass_green,box,nandina,rosemary,cattail_a yaupon,inside,strap liveoak_b,elm,litter,liveoak_far,mossball,plume,muhly,ivy,weed,cattail_b shrub,pecan,crepe,juniper_a,juniper_b,cypress,pansy_y,pansy_p,rice,drift,mulch; do
    $heavy $blender -b --factory-startup --python $here/cards.py -- $raw $raw/cards 1024 $some > /dev/null &
  done
  wait
fi
$heavy $py $here/textures.py $raw $out &
$heavy node $here/grow.mjs $out > /dev/null &
# What the terrain and the buildings look like now decides where plants can stand. Run `build.sh` again after either changes.
$heavy node --experimental-strip-types $here/survey.mjs $root/assets/built $raw/survey
wait
$heavy $py $here/canopy.py $root/data/geo $root/data/raw $raw/survey
$heavy $py $here/place.py $root/data/geo $out $raw/survey $root/data/raw/naip.npy
$heavy node --experimental-strip-types $here/settle.mjs $root/assets/built $raw/survey
# Beds and hedges that buildings ask for, and no two hedge pieces alike.
$heavy node $here/planted.mjs $out
