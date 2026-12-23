#!/bin/sh
# tools/city/heroes/arba-props/build.sh [scan|made|pack ...]   The prop library. Everything already built and unchanged is kept.
cd "$(dirname "$0")/../../../.." || exit 1
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
mkdir -p /tmp/arba/props
for step in "${@:-made}"; do
  if [ "$step" = pack ]; then tools/heavy.sh python3 tools/city/heroes/arba-props/pack.py; continue; fi
  for i in 0 1 2; do
    tools/heavy.sh "$blender" -b --python-exit-code 1 --python "tools/city/heroes/arba-props/$step.py" -- $i 3 > "/tmp/arba/$step-$i.log" 2>&1 &
  done
  wait
  grep -h -A12 "FAILED\|^Error" /tmp/arba/$step-[012].log
  grep -hc "^MADE\|^SCAN" /tmp/arba/$step-[012].log | tr '\n' ' '; echo "$step done"
done
