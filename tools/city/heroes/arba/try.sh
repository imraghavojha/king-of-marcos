#!/bin/sh
# try.sh [slug ...]   Models, prop library and a private copy of the game in /tmp/king-of-marcos-arba. The shared city stays as it is.
cd "$(dirname "$0")/../../../.." || exit 1
[ $# = 0 ] && set -- arba arba-one arba-three arba-four arba-club
for slug in "$@"; do (python3 "tools/city/heroes/$slug/model.py" > "/tmp/arba/$slug.log" 2>&1; grep -v "path-grid" "/tmp/arba/$slug.log" | tail -6) & done; wait
tools/heavy.sh python3 tools/city/heroes/arba-props/pack.py &
GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/quad-kit/stage.ts "$@" 2>&1 | grep -v Warn | cut -c1-200 &
wait
