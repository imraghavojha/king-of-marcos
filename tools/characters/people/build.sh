#!/bin/sh
# Rebuilds people and publishes them:  tools/characters/people/build.sh [id...]     Without ids: everybody in cast.py.
#   build.sh sheets : skins, relief and hair.   build.sh clips : how they move.
# Each person is built and packed on its own; tools/heavy.sh decides how many at once. Needs what the players' build needs, see README.md.
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; here=tools/characters/people; export PEOPLE_WORK="${PEOPLE_WORK:-/tmp/people}"; work="$PEOPLE_WORK"; next="$work/next"; mkdir -p "$next" "$work/log"
case "$1" in
  sheets) for s in hair skin relief; do tools/heavy.sh python3 $here/textures.py $s & done; wait; shift ;;
  clips) python3 $here/clips.py "$next"; shift ;;
  *) [ $# -gt 0 ] || set -- $(sed -n 's/^def \([a-z]*\)(k, p).*/\1/p' $here/cast.py)
     for who in "$@"; do ( $here/one.sh "$who" && [ "$work/built/$who.npz" -nt $here/build.py ] && tools/heavy.sh node $here/pack.mjs "$work" "$next" "$who" ) & done; wait ;;
esac
# Brows are painted into the skins from the hairs of whoever is packed.
[ -f "$work/clean/skins.webp" ] && [ -f "$next/people.json" ] && node $here/brows.mjs "$next" "$work/clean/skins.webp" "$next/skins.webp"
$here/publish.sh
