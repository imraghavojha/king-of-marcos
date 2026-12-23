#!/bin/sh
# Model, then a private staged copy of the city with it. tools/city/heroes/science-kit/try.sh landmark-ingram
cd "$(dirname "$0")/../../../.." || exit 1
for s in "$@"; do python3 "tools/city/heroes/$s/model.py" > /tmp/model-$s.log 2>&1 || { tail -6 /tmp/model-$s.log; exit 1; }; tail -1 /tmp/model-$s.log; done
GAME_ROOT=${GAME_ROOT:-/tmp/king-of-marcos-science} tools/heavy.sh node --experimental-strip-types --no-warnings tools/city/heroes/quad-kit/stage.ts "$@" 2>&1 | cut -c1-2500 | tail -25
