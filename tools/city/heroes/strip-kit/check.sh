#!/bin/sh
set -eu
dir=tools/city/heroes/strip-kit
area="$1"
case "$area" in
strip) start=2647.35,-32.3,-344.86; sky='hour=21.4&weather=rain&wetness=1';;
lake) start=912,-36,-474; sky='hour=7.48&weather=fog&wetness=0.42';;
sewell) start=441.59,-40.65,121.62; sky='hour=15.5&weather=storm&wetness=1';;
esac
dest="refs/shots/$area/$2"
mkdir -p "$dest"
sed "s#OUT/#$dest/#g" "$dir/$area.json" > "$dest/views.json"
node tools/bench/shot.mjs --query "only=render,terrain,buildings,vegetation&play&mission=walk:$start&tier=low&district=$area&$sky" --size 1200x750 --eval "$dir/walk.js" --shots "$dest/views.json"
