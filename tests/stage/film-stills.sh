#!/bin/sh
# tests/stage/film-stills.sh wake 0.5,1.8,3 [more recorder arguments]: stills of a scene on one sheet. SECONDS_ and SIZE change the length and the size.
scene=$1; times=$2; shift 2; dir=refs/shots/stage/film; find $dir -maxdepth 1 -name "$scene-[0-9]*.png" -delete
node tests/stage/film.mjs --scene $scene --seconds ${SECONDS_:-14.5} --size ${SIZE:-960x540} --stills $times "$@" | cut -c1-900
tests/stage/film/sheet.sh $dir/$scene-sheet.jpg $(find $dir -maxdepth 1 -name "$scene-[0-9]*.png" | sort -t- -k2 -V)
