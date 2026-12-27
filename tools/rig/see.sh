#!/bin/sh
# With no time, all sixty seconds. With one, the next second in 30ths.
set -eu
file=$1
if [ "$#" = 1 ]; then
  ffmpeg -threads 2 -loglevel error -y -i "$file.mp4" -filter_threads 1 -vf "fps=1,scale=224:-2,tile=6x10:padding=1" -frames:v 1 -q:v 2 "$file.jpg"
else
  ffmpeg -threads 2 -loglevel error -y -ss "$2" -i "$file.mp4" -filter_threads 1 -vf "fps=30,crop=iw*0.40:ih*0.84:iw*0.245:ih*0.16,scale=175:-2,tile=6x5:padding=1" -frames:v 1 -q:v 2 "$file-$2.jpg"
fi
