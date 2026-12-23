#!/bin/sh
# tools/city/heroes/arba/bake.sh arba:home arba:block arba-club:club   The three shares of each volume, side by side in the shared slots.
cd "$(dirname "$0")/../../../.." || exit 1
for v in "$@"; do for share in sky small lamps; do
  tools/heavy.sh node --experimental-strip-types tools/city/heroes/arba/bake.mjs "${v%%:*}" "${v##*:}" $share 2>&1 | grep -v Warning &
done; done
wait
