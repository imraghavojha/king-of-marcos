#!/bin/sh
# publish.sh <staging folder> [private copy of the game] : copies finished player files into the game, only if all four are whole.
# With a private copy its src/client/characters/players goes in at the same moment, after checking that code and pack fit each other.
# Each person's two files carry the same length and bone count, so a page that loads in between says so instead of drawing loose pieces.
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; out=assets/built/characters/players; code=src/client/characters/players
# whole.mjs does not load everything, so the compiler looks at the code first. A merge left half done went live once.
if [ -n "$2" ]; then bad=$(cd "$2" && npx tsc --noEmit -p tsconfig.json --preserveSymlinks 2>&1 | grep "characters/players" || true); [ -z "$bad" ] || { echo "Not published, the player code does not compile:"; echo "$bad"; exit 1; }; fi
if [ -n "$2" ]; then GAME_ROOT="$2" node tools/characters/players/whole.mjs "$1"; else node tools/characters/players/whole.mjs "$1"; fi
for f in "$1"/*; do n=$(basename "$f"); cmp -s "$f" "$out/$n" || { cp "$f" "$out/.$n" && mv "$out/.$n" "$out/$n" && echo "published $n"; }; done
[ -z "$2" ] || for f in "$2/$code"/*.ts; do n=$(basename "$f"); cmp -s "$f" "$code/$n" || { cp "$f" "$code/.$n" && mv "$code/.$n" "$code/$n" && echo "published code $n"; }; done
