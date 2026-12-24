#!/usr/bin/env bash
# Makes a private copy of the game with the patches and tries them there. Nothing of the checkout is changed.
#   bash src/client/characters/motion/hooks/try.sh [folder] [players army yard]
# Afterwards the folder is a whole game: `npm run dev` in it shows what the patches do. To keep them: git apply hooks/<name>.patch
set -euo pipefail
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); to=${1:-$(mktemp -d)}; [ $# -gt 0 ] && shift; which=("$@"); [ ${#which[@]} -eq 0 ] && which=(players army yard)
mkdir -p "$to"; if [ -n "$(ls -A "$to")" ]; then echo "$to is not empty"; exit 1; fi
(cd "$root" && git ls-files -z --cached --others --exclude-standard | grep -zv '^\(docs\|data\|assets\)/' | tar --null -T - -cf - --ignore-failed-read 2>/dev/null) | tar -xf - -C "$to"
for d in node_modules data docs assets; do [ -e "$root/$d" ] && ln -s "$root/$d" "$to/$d"; done
for p in "${which[@]}"; do (cd "$to" && git apply --unsafe-paths --directory="" "$root/src/client/characters/motion/hooks/$p.patch"); echo "applied $p"; done
cd "$to"; run="node --experimental-strip-types --no-warnings"; m=src/client/characters/motion
npx tsc --noEmit > types.txt 2>&1 & t=$!; $run --test $m/*.test.ts src/client/characters/army/*.test.ts > tests.txt 2>&1 & u=$!; $run $m/bench/today.ts "$to" > players.txt 2>&1 & v=$!; $run $m/bench/army.ts "$to" > army.txt 2>&1 & w=$!
wait $t || true; echo "types:"; cat types.txt; wait $u || true; echo "tests:"; grep -E '^# (tests|pass|fail|skipped)|^not ok' tests.txt; wait $v || true; echo "players:"; tail -2 players.txt; wait $w || true; echo "army:"; tail -1 army.txt; echo "$to"
