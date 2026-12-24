#!/bin/zsh
# Rebuilds every vehicle asset into assets/built/vehicles. Raw meshes and downloads stay in data/raw/vehicles. build.sh [model...] rebuilds only those models.
set -e
cd "$(dirname "$0")"
export B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender} OUT=../../../assets/built/vehicles RAW=../../../data/raw/vehicles
mkdir -p $OUT/high $RAW/mesh $RAW/wood
cars=(pickup sedan suburban hatch90 economy midsize00 fullsize90 compact10 midsize20 coupe estate suv00 crossover boxcar minivan truck10 truck90 van)
others=(bus golfCart dirtBike glassBoat); wrecks=(wreckSedan wreckWagon wreckTruck); siege=(wagon cart ram siegeTower mantlet trebuchet ballista)
for m in diff nor_gl arm; do [[ -f $RAW/wood/rough_wood_$m.jpg ]] || curl -sfL -m 60 -o $RAW/wood/rough_wood_$m.jpg https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_wood/rough_wood_${m}_1k.jpg; done
[[ -f $OUT/detail.jpg ]] || ../../heavy.sh $B -b --python-exit-code 1 --python textures.py > /dev/null
[[ -f $OUT/wood.jpg ]] || python3 -I wood.py $RAW/wood $OUT/wood.jpg
[[ $OUT/decals.png -nt decals.mjs && $OUT/decals.png -nt atlas.json ]] || node decals.mjs
job() { (( ${cars[(Ie)$1]} )) && echo cars.py $1; (( ${others[(Ie)$1]} )) && echo others.py $1; (( ${siege[(Ie)$1]} )) && echo siege.py $1; (( ${wrecks[(Ie)$1]} )) && echo wrecks.py $1; return 0 }
for m in ${@:-$cars $others $siege $wrecks}; do for n in ${=m}; do job $n; done; done | xargs -P 3 -L 1 zsh -c '../../heavy.sh $B -b --python-exit-code 1 --python $0 -- $1 2>&1 | grep -E "FAILED|Error|verts|^  File" || true'
node finalize.mjs
