#!/bin/sh
# tests/stage/film-stills.sh wake 0.5,1.8,3 [more recorder arguments]: stills of a scene on one sheet.
scene=$1; times=$2; shift 2; dir=refs/shots/stage/film; rm -f $dir/$scene-[0-9]*.png
node tests/stage/film.mjs --scene $scene --seconds 14.5 --size 960x540 --stills $times "$@" | cut -c1-900
ffmpeg -loglevel error -y $(ls $dir/$scene-[0-9]*.png | sort -t- -k2 -V | sed 's/^/-i /') -filter_complex "$(ls $dir/$scene-[0-9]*.png | awk 'BEGIN{n=0}{printf "[%d:v]scale=640:-1[a%d];",n,n;n++}END{l="";for(i=0;i<n;i++){printf "[a%d]",i;l=l (i?"|":"") (i%3)*640 "_" int(i/3)*360};printf "xstack=inputs=%d:layout=%s:fill=black",n,l}')" -frames:v 1 $dir/$scene-sheet.jpg
