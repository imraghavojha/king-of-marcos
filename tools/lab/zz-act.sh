#!/bin/sh
# Scratch: whole games of a mission with the lab's player. zz-act.sh <mission id> <limit in seconds> <crew> <seeds…>
m=$1 l=$2 crew=$3; shift 3
for s in "$@"; do node --experimental-strip-types --no-warnings tools/lab/zz-wall.ts play "$m" "$crew" "$s" "$l" & done
wait
