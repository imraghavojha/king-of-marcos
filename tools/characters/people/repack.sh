#!/bin/sh
# Packs everybody who is built again, after a change in pack.mjs, and publishes. Three at a time through tools/heavy.sh.
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; work="${PEOPLE_WORK:-/tmp/people}"
for f in "$work"/built/*.npz; do echo "$(basename "$f" .npz)"; done | xargs -P 3 -n 5 tools/heavy.sh node tools/characters/people/pack.mjs "$work" "$work/next"
tools/characters/people/publish.sh
