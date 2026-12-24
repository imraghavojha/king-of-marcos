#!/bin/sh
# Scratch of mission 11: whole games with the lab's player. zz-mile.sh <crew> <seeds…>
crew=$1; shift
for s in "$@"; do node --experimental-strip-types --no-warnings tools/lab/zz-wall.ts play 11-last-mile "$crew" "$s" 1200 & done
wait
