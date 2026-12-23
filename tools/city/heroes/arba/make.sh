#!/bin/sh
# tools/city/heroes/arba/make.sh arba [arba-one ...]: models, then compiles, each block. They run side by side.
cd "$(dirname "$0")/../../../.." || exit 1
for slug in "$@"; do
  (
    python3 "tools/city/heroes/$slug/model.py" > "/tmp/arba/$slug.log" 2>&1 || { echo "== $slug model failed"; grep -v '^ *[~^][~^]*$' "/tmp/arba/$slug.log" | tail -45; exit 1; }
    sort "/tmp/arba/$slug.log" | uniq -c
    node --experimental-strip-types tools/city/buildings/hero.ts build "$slug" 2>&1 | grep -v Warning | cut -c1-1500
  ) &
done
wait
