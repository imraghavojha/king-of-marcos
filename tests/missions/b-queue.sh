#!/bin/sh
# tests/missions/b-queue.sh <mission> <seeds>: all six groups through the shared queue. Results in /tmp/b-runs/<mission>/<team><skill>.
# Start it in the background. The solo and four-player halves are separate jobs, so a busy machine delays neither for long.
out=/tmp/b-runs/$1; rm -rf "$out"; mkdir -p "$out"; cd "$(dirname "$0")/../.." || exit 1
for team in 1 4; do
  tools/heavy.sh sh -c "for skill in 0 1 2; do node --experimental-strip-types tests/missions/b-runs.ts $1 $2 $team \$skill trace > $out/$team\$skill.part 2>&1; mv $out/$team\$skill.part $out/$team\$skill; done" &
done
wait
grep -hE '^team|STOPPED|rror' "$out"/*
