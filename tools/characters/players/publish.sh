#!/bin/sh
# publish.sh <staging folder> [private copy of the game] : copies finished player files into the game, only if all four are whole.
# With a private copy its src/client/characters/players goes in at the same moment, after checking that code and pack fit each other.
# Several people publish. <private copy>/.base remembers what each file was when this copy last agreed with the game: what only somebody else has changed
# since is fetched, what only you have changed goes in, and what both have changed stops everything until you have merged it by hand.
# Published from another folder than the private copy's own, shared files (takes, grips, garments) go into the private copy too, or old ones would come back with the next bodies.
# publish.sh <staging folder> <private copy> sync : only fetches, publishes nothing. Do it before you start working.
# Each person's two files carry the same length and bone count, so a page that loads in between says so instead of drawing loose pieces.
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; out=assets/built/characters/players; code=src/client/characters/players
put() { cp "$1" "$(dirname "$2")/.$(basename "$2")" && mv "$(dirname "$2")/.$(basename "$2")" "$2"; }
# agree <mine> <the game's> <base> : fetches what is newer there and complains about what both have changed.
agree() {
  mkdir -p "$3"; both=
  for f in "$2"/*; do [ -f "$f" ] || continue; n=$(basename "$f"); m="$1/$n"; b="$3/$n"
    if [ ! -e "$m" ] || { [ -e "$b" ] && cmp -s "$m" "$b" && ! cmp -s "$f" "$b"; }; then put "$f" "$m"; echo "fetched $n, somebody else changed it"
    elif ! cmp -s "$m" "$f" && { [ ! -e "$b" ] || ! cmp -s "$f" "$b"; }; then both="$both $n"; continue; fi
    cmp -s "$f" "$b" 2>/dev/null || put "$f" "$b"
  done
  [ -z "$both" ] || { echo "Not published. You and somebody else have both changed:$both"; echo "The game's is in $2, what you both started from in $3. Merge (git merge-file), read the result, then copy the game's file into $3."; exit 1; }
}
if [ -n "$2" ]; then
  agree "$2/$code" "$code" "$2/.base/code"; agree "$1" "$out" "$2/.base/pack"; [ "$3" != sync ] || { echo "In step with the game."; exit 0; }
  # whole.mjs does not load everything, so the compiler looks at the code first. A merge left half done went live once.
  bad=$(cd "$2" && npx tsc --noEmit -p tsconfig.json --preserveSymlinks 2>&1 | grep "characters/players" || true); [ -z "$bad" ] || { echo "Not published, the player code does not compile:"; echo "$bad"; exit 1; }
  GAME_ROOT="$2" node tools/characters/players/whole.mjs "$1"
else node tools/characters/players/whole.mjs "$1"; fi
# The checks take a while, and somebody may have written in the meantime. So look again right before the files go in; once a change of nine seconds was lost.
if [ -n "$2" ]; then agree "$2/$code" "$code" "$2/.base/code" > /tmp/players-late.txt || { cat /tmp/players-late.txt; exit 1; }; [ ! -s /tmp/players-late.txt ] || { cat /tmp/players-late.txt; echo "Not published: this changed while the checks ran. Start again."; exit 1; }; fi
for f in "$1"/*; do n=$(basename "$f"); cmp -s "$f" "$out/$n" || { put "$f" "$out/$n"; echo "published $n"; }; [ -z "$2" ] || { put "$f" "$2/.base/pack/$n"; mine="$2/$out/$n"; [ "$f" -ef "$mine" ] || [ "$f" -ef "$(readlink "$mine" 2>/dev/null)" ] || case $n in motion.*|moves.*|grips.*|wear*) put "$f" "$mine";; esac; }; done
[ -z "$2" ] || for f in "$2/$code"/*.ts; do n=$(basename "$f"); cmp -s "$f" "$code/$n" || { put "$f" "$code/$n"; echo "published code $n"; }; put "$f" "$2/.base/code/$n"; done
