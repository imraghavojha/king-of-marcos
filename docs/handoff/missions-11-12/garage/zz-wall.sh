#!/bin/sh
# Scratch of mission 16: the act `wall` with the lab's player. zz-wall.sh <crew> <seeds…>
crew=$1; shift
for s in "$@"; do node --experimental-strip-types --no-warnings tools/lab/zz-wall.ts play 16-first-day "$crew" "$s" 420 & done
wait
