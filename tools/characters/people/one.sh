#!/bin/sh
# one.sh <id>... : builds these people side by side, each in its own Blender. tools/heavy.sh decides how many run at once.
root=$(cd "$(dirname "$0")/../../.." && pwd); cd "$root"; work="${PEOPLE_WORK:-/tmp/people}"; mkdir -p "$work/log"
for who in "$@"; do ( tools/heavy.sh "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 --python tools/characters/people/build.py -- "$who" > "$work/log/$who.log" 2>&1; grep -E "rror|line [0-9]+, in|^saved|[0-9] s$" "$work/log/$who.log" | tail -6 ) & done; wait
