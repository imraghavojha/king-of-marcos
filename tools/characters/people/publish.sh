#!/bin/sh
# Copies finished files into the game. Each file changes in one step, people.json last, so a page that loads in between never sees half a person.
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; next="${PEOPLE_WORK:-/tmp/people}/next"; out=assets/built/characters/people; mkdir -p "$out"
# Nobody with holes in the clothes goes in. Only who has changed is looked at, about ten seconds each, three at a time.
new=$(for f in "$next"/*.bin.gz; do b=$(basename "$f"); cmp -s "$f" "$out/$b" || echo "${b%.bin.gz}"; done)
if [ -n "$new" ]; then echo $new | xargs -n 3 -P 3 node tools/characters/people/holes.mjs "${PEOPLE_WORK:-/tmp/people}" "$next" || { echo 'Holes, nothing published. peek.mjs shows where.'; exit 1; }; fi
order=$(sed -n 's/^def \([a-z]*\)(k, p).*/\1/p' tools/characters/people/cast.py | paste -sd, -)
node tools/characters/people/pack.mjs /tmp "$next" --list "$order"
put() { cmp -s "$next/$1" "$out/$1" || { cp "$next/$1" "$out/.$1" && mv "$out/.$1" "$out/$1" && echo "published $1"; }; }
for f in "$next"/*.bin.gz "$next"/*.webp "$next"/motion.*; do [ -f "$f" ] && put "$(basename "$f")"; done; put people.json
