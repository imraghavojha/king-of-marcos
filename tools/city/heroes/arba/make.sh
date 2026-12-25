#!/bin/sh
# tools/city/heroes/arba/make.sh arba [arba-one ...]: makes the models side by side, then publishes all of them in one compile.
# One compile, not one each: they would wait for each other on the city's lock, and when the guard freezes the one that holds it, nobody can publish.
# With LIBRARY=<folder> a new prop library (pack.py with OUT) goes live in the same moment as the lists that name its pieces.
cd "$(dirname "$0")/../../../.." || exit 1
for slug in "$@"; do
  (
    python3 "tools/city/heroes/$slug/model.py" > "/tmp/arba/$slug.log" 2>&1 || { echo "== $slug model failed"; grep -v '^ *[~^][~^]*$' "/tmp/arba/$slug.log" | tail -45; touch "/tmp/arba/$slug.bad"; }
  ) &
done
wait
for slug in "$@"; do [ -f "/tmp/arba/$slug.bad" ] && { rm -f /tmp/arba/*.bad; echo "== nothing published"; exit 1; }; done
props=tools/city/heroes/arba-props
if [ -n "$LIBRARY" ]; then
  python3 - "$LIBRARY" "$@" <<'P' || { echo "== NOT published: the new library lacks pieces"; exit 1; }
import json, sys
have = set(json.load(open(f'{sys.argv[1]}/library.json'))['models'])
lack = {p[0] for s in sys.argv[2:] for p in json.load(open(f'tools/city/heroes/{s}/props.json'))['props']} - have
print(len(have), 'pieces, lacking', sorted(lack)[:20]); sys.exit(bool(lack))
P
fi
if tools/heavy.sh node --experimental-strip-types tools/city/buildings/hero.ts build "$@" > /tmp/arba/publish.pub 2>&1; then
  if [ -n "$LIBRARY" ]; then for f in library.bin colour.bin surface.bin library.json; do cp "$LIBRARY/$f" "$props/$f.new" && mv "$props/$f.new" "$props/$f"; done; fi
  # The prop list that belongs to the published building. Later trial builds change props.json, not this one.
  for slug in "$@"; do [ -f "tools/city/heroes/$slug/props.json" ] && cp "tools/city/heroes/$slug/props.json" "tools/city/heroes/$slug/props.live.json"; done
  echo "PUBLISHED $*"
else echo "== NOT published"; grep -v Warning /tmp/arba/publish.pub | cut -c1-1500; exit 1; fi
grep -v Warning /tmp/arba/publish.pub | cut -c1-300 | tail -20
