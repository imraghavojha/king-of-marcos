#!/usr/bin/env bash
# Makes a private copy of the game with the patches and tries them there. Nothing of the checkout is changed. The checkout must not have the patches yet.
#   bash src/client/characters/motion/hooks/try.sh <new folder> [players army yard]
# Afterwards the folder is a whole game: `npm run dev` in it, and ?motion=feet,weight in the address, shows what the switches do.
set -euo pipefail
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); to=${1:?Say which folder. It must be new or empty.}; shift; which=("$@"); [ ${#which[@]} -eq 0 ] && which=(players army yard)
mkdir -p "$to"; if [ -n "$(ls -A "$to")" ]; then echo "$to is not empty"; exit 1; fi; to=$(cd "$to" && pwd)
(cd "$root" && git ls-files -z --cached --others --exclude-standard | grep -zv '^\(docs\|data\|assets\)/' | tar --null -T - -cf - --ignore-failed-read 2>/dev/null) | tar -xf - -C "$to"
for d in node_modules data docs assets; do [ -e "$root/$d" ] && ln -s "$root/$d" "$to/$d"; done
for p in "${which[@]}"; do (cd "$to" && GIT_CEILING_DIRECTORIES="$(dirname "$to")" git apply "$root/src/client/characters/motion/hooks/$p.patch"); echo "applied $p"; done
cd "$to"; run="node --experimental-strip-types --no-warnings"; m=src/client/characters/motion; jobs=()
npx tsc --noEmit > types.txt 2>&1 & jobs+=($!); $run --test $m/*.test.ts src/client/characters/army/*.test.ts > tests.txt 2>&1 & jobs+=($!); $run $m/bench/same.ts "$root" "$to" > same.txt 2>&1 & jobs+=($!)
MOTION=feet,weight $run $m/bench/today.ts "$to" > players.txt 2>&1 & jobs+=($!)
bad=0; for j in "${jobs[@]}"; do wait "$j" || bad=1; done; MOTION=horse $run $m/bench/mounts.ts "$to" > horse.txt 2>&1 || bad=1; MOTION=ranks,weight $run $m/bench/army.ts "$to" > army.txt 2>&1 || bad=1
echo "types:"; cat types.txt; echo "tests:"; grep -E '^# (tests|pass|fail|skipped)|^not ok' tests.txt; echo "all off, against the checkout:"; cat same.txt; echo "players, feet and weight on:"; tail -2 players.txt; echo "soldiers, ranks and weight on:"; tail -1 army.txt; echo "horse on:"; cat horse.txt; echo "$to"; [ $bad = 0 ] && echo "all of it ran" || { echo "SOMETHING FAILED, see above"; exit 1; }
