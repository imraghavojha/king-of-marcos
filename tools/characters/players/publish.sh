#!/bin/sh
# publish.sh <staging folder> : copies finished player files into the game, only if all four players are whole with the code as it is now.
# Each person's two files carry the same length and bone count, so a page that loads in between says so instead of drawing loose pieces.
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; out=assets/built/characters/players
node tools/characters/players/whole.mjs "$1"
for f in "$1"/*; do n=$(basename "$f"); cmp -s "$f" "$out/$n" || { cp "$f" "$out/.$n" && mv "$out/.$n" "$out/$n" && echo "published $n"; }; done
