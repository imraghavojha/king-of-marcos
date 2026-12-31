#!/bin/sh
# tools/clip/run.sh 06              One mission: plans its scenes (and the stretches of play below), films them, measures them, ranks everything there is.
# tools/clip/run.sh all             All sixteen. What was measured before goes to reports/clip/last/, to compare with.
# tools/clip/run.sh --go-on all     Goes on where the last run stopped: whatever is planned, filmed or measured stays.
# One thing at a time: planning and measuring wait in the line of tools/heavy.sh, filming in the one for the graphics chip. A raw recording is deleted as soon as it is measured.
cd "$(dirname "$0")/../.." || exit 1
[ $# -gt 0 ] || { sed -n 2,5p "$0"; exit 2; }
P="tools/heavy.sh node --experimental-strip-types --no-warnings"; J=reports/clip/jobs; O=reports/clip/out
PLAY="01/home 01/run 01/armed 01/truck 01/drive 01/overpass 06/yard 06/keys 06/pens 06/out 06/missing 06/board 06/zero 06/roof"
GO=; [ "$1" = --go-on ] && { GO=1; shift; }
[ "$1" = all ] && set -- 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16
for m in "$@"; do
  [ -n "$GO" ] || { mkdir -p reports/clip/last; for d in "$O/$m"-*; do [ -d "$d" ] && { rm -rf "reports/clip/last/$(basename "$d")"; mv "$d" reports/clip/last/; }; done; rm -rf "$J/$m"-*.json "reports/clip/raw/$m"-*; }
  $P tools/clip/plan.ts scenes "$m"
  for a in $PLAY; do [ "${a%/*}" = "$m" ] && [ ! -f "$J/$m-play-${a#*/}.json" ] && { $P tools/clip/plan.ts play "$m" --act "${a#*/}" --seconds 40 || echo "$a: no job"; }; done
  for f in "$J/$m"-*.json; do
    n=$(basename "$f" .json); [ -f "$f" ] || continue; [ -f "$O/$n/result.json" ] && continue
    [ -f "reports/clip/raw/$n/job.json" ] || node tools/clip/capture.mjs "$n" || { echo "$n: not filmed"; continue; }
    tools/heavy.sh node tools/clip/judge.mjs "$n" --short; case $n in *play*) $P tools/clip/solid.ts "$n" | head -1;; esac
    [ -f "$O/$n/result.json" ] && rm -r "reports/clip/raw/$n"
  done
done
node tools/clip/rank.mjs --md reports/clip/RANK.md | head -60
