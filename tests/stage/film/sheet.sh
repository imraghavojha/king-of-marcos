#!/bin/sh
# tests/stage/film/sheet.sh out.jpg a.png b.png ...: pictures side by side, three to a row, in the order given.
out=$1; shift; n=$#; inputs=; scale=; layout=; pads=; i=0
for f in "$@"; do inputs="$inputs -i $f"; scale="$scale[$i:v]scale=640:360[a$i];"; pads="$pads[a$i]"; layout="$layout${layout:+|}$(( (i % 3) * 640 ))_$(( (i / 3) * 360 ))"; i=$((i + 1)); done
ffmpeg -loglevel error -y $inputs -filter_complex "$scale${pads}xstack=inputs=$n:layout=$layout:fill=black" -frames:v 1 "$out"
