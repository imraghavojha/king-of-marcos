#!/bin/sh
# pictures.sh <round> <views> [<views> ...]: each list of views is one browser. They queue for the GPU with everyone else, so run this in the background.
cd "$(dirname "$0")/../../../.." || exit 1
round=$1; shift; lane=0
for views in "$@"; do LANE=$lane node tools/city/heroes/arba/shots.mjs "$round" "$views" > "/tmp/arba/pic-$lane.log" 2>&1 & lane=$((lane + 1)); done
wait
grep -h -A3 "errors\|rror:" /tmp/arba/pic-*.log | cut -c1-260
