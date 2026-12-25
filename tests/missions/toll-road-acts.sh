#!/bin/bash
# The counter of the gameplay pass for mission 2, on a copy of the working tree, so that one can write on meanwhile. Four games at a time.
#   tests/missions/toll-road-acts.sh <folder for results> "1:1 1:2 … 4:1" [minutes of the game, 20] [acts to show in detail …]
# Eight games alone up to and with `batteries` (5.5 minutes) take about 100 s, four with four players (5 minutes) about 100 s, twelve whole ones about 6 minutes.
# HANDS=1: somebody who takes the shafts of the cart, which the lab's player never does. HOLD=1: `batteries` counts as `hold` from the moment the cart moves.
set -e
cd "$(dirname "$0")/../.."; R=$PWD; O=$(realpath -m "$1"); GAMES=$2; export MIN=${3:-20}; shift $(( $# < 3 ? $# : 3 ))
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; mkdir -p "$O" "$D/assets"
for x in src content server tools tests package.json tsconfig.json; do cp -r $x "$D/"; done
for f in assets/*; do ln -s "$R/$f" "$D/assets/"; done; ln -s "$R/node_modules" "$D/"; [ -e data ] && ln -s "$R/data" "$D/"
git show origin/cloud/acts-558fd3ea:tools/lab/zz-acts.ts > "$D/tools/lab/zz-acts.ts"
python3 - "$D/tools/lab/zz-acts.ts" <<'P'
import sys
p=sys.argv[1]; t=open(p).read()
def r(a,b):
    global t
    assert t.count(a)==1,('the counter has changed',a); t=t.replace(a,b)
r("  const id = this.mission.acts[s.step]?.id ?? 'end';","  const act = this.mission.acts[s.step]?.id ?? 'end', id = process.env.HOLD && act === 'batteries' && s.counters['cart/moves'] !== undefined ? 'hold' : act;")
r("minutes: 20 }","minutes: Number(process.env.MIN ?? 20) }")
if __import__('os').environ.get('HANDS'):
    r("const tick = (Game.prototype as any).tick;\n","(await import('../../tests/missions/toll-road-hands.ts')).hands(Game);\nconst tick = (Game.prototype as any).tick;\n")
open(p,'w').write(t)
P
export O; cd "$D"
tr ' ' '\n' <<< "$GAMES" | xargs -P4 -I{} bash -c 'j={}; node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 02-toll-road ${j%:*} ${j#*:} 1200 > "$O/${j%:*}-${j#*:}.json" 2> "$O/${j%:*}-${j#*:}.err"'
python3 tests/missions/toll-road-acts.py "$O" "$@"
