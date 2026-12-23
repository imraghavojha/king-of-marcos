#!/bin/sh
set -eu
out=refs/shots/combat
mkdir -p "$out"
for light in day rain night;do
  node tools/bench/shot.mjs --query "only=combat&range=action&pause&light=$light" --size 5120x3240 --wait 10 --eval tools/models/weapons/film.js --out "$out/film-$light.png"
  ffmpeg -loglevel error -y -framerate 1 -i "$out/film-$light.png" -an -vf 'untile=8x9,setpts=N/(24*TB),fps=24' -c:v libx264 -pix_fmt yuv420p -crf 15 -movflags +faststart "$out/$light.mp4"
  node tools/bench/shot.mjs --query "only=combat&range=inspect&pause&light=$light" --size 2400x1080 --wait 10 --eval tools/models/weapons/gallery.js --out "$out/models-$light.png"
done
