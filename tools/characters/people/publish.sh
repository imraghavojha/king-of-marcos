#!/bin/sh
# Copies finished files into the game. Each file changes in one step, people.json last, so a page that loads in between never sees half a person.
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; next="${PEOPLE_WORK:-/tmp/people}/next"; out=assets/built/characters/people; mkdir -p "$out"
order=$(sed -n 's/^def \([a-z]*\)(k, p).*/\1/p' tools/characters/people/cast.py | paste -sd, -)
node tools/characters/people/pack.mjs /tmp "$next" --list "$order"
put() { cmp -s "$next/$1" "$out/$1" || { cp "$next/$1" "$out/.$1" && mv "$out/.$1" "$out/$1" && echo "published $1"; }; }
for f in "$next"/*.bin.gz "$next"/*.webp "$next"/motion.*; do [ -f "$f" ] && put "$(basename "$f")"; done; put people.json
