#!/bin/sh
# tests/stage/film-menu.sh [raw.mp4]: the picture behind the menu. Records scenes/menu.ts (or takes a recording that is there already)
# and writes assets/built/menu/title.mp4 and title.jpg: 14 s, silent, no jump. The end melts into the 1.5 s before the first frame.
set -e
raw=${1:-refs/shots/stage/film/menu.mp4}; out=assets/built/menu; tmp=$(mktemp -d); fade=1.5; long=14
[ -n "$1" ] || node tests/stage/film.mjs --scene menu --file menu --stage title --size 1920x1080 --seconds 15.8 --tier high --out "${raw%.mp4}" | cut -c1-600
mkdir -p $out
ffmpeg -loglevel error -y -i "$raw" -filter_complex "[0:v]split[a][b];[a]trim=$fade:$(echo "$fade+$long" | bc),setpts=PTS-STARTPTS,fps=30,settb=AVTB[m];[b]trim=0:$fade,setpts=PTS-STARTPTS,fps=30,settb=AVTB[h];[m][h]xfade=transition=fade:duration=$fade:offset=$(echo "$long-$fade" | bc),format=yuv420p[v]" -map "[v]" -an -c:v libx264 -preset slow -crf 12 "$tmp/loop.mp4"
for pass in 1 2; do ffmpeg -loglevel error -y -i "$tmp/loop.mp4" -an -c:v libx264 -preset slow -profile:v high -b:v 3000k -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -movflags +faststart -pass $pass -passlogfile "$tmp/log" $([ $pass = 1 ] && echo "-f null /dev/null" || echo "$out/title.mp4"); done
ffmpeg -loglevel error -y -i "$tmp/loop.mp4" -frames:v 1 -q:v 3 $out/title.jpg
# How far apart the last and the first frame are, next to two frames that follow each other. The two numbers should be alike.
ffmpeg -loglevel error -y -sseof -0.05 -i $out/title.mp4 -update 1 -q:v 2 "$tmp/last.png"; ffmpeg -loglevel error -y -i $out/title.mp4 -frames:v 2 "$tmp/f%d.png"
for p in "last f1" "f1 f2"; do set -- $p; printf '%s to %s: ' $1 $2; ffmpeg -i "$tmp/$1.png" -i "$tmp/$2.png" -lavfi ssim -f null - 2>&1 | grep -o "All:[0-9.]*"; done
ls -l $out; ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 $out/title.mp4; rm -r "$tmp"
