#!/bin/bash
# Sequential, one turn on the picture line at a time. Can resume after owner play.
set -eu
tree=${1:?private source tree}; out=${2:?output directory}; mkdir -p "$out"
missions=("$tree"/content/missions/[0-9][0-9]-*)
for ((i=${3:-1}; i<=${4:-16}; i++)); do
  mission=${missions[i-1]}
  id=${mission##*/}
  for tier in high low; do
    file="$out/$tier/turn-$id"
    if [ ! -f "$file.json.gz" ]; then
      RIG_CADENCE=uneven RIG_SECONDS=52 node tools/rig/run.mjs "$tree" "turn-$id" "$out/$tier" "tier=$tier"
    fi
    node tools/stay/read.mjs "$file" || echo "Rejected $tier $id"
  done
done
