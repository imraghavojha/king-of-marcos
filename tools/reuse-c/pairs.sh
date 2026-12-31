#!/bin/bash
# Contact sheets for inspecting equal film frames, with order recorded separately.
set -eu
base=reports/reuse-c
for out in "$@"; do
  route=$out
  second=controls
  if [ "$route" = use ]; then second=ray-state; fi
  if [ "$route" = hybrid ]; then second=hybrid; route=crowd; fi
  first=ours
  if [ $((RANDOM % 2)) = 1 ]; then first=$second; second=ours; fi
  echo "$first $second" >"$base/$out.key"
  # Fit up to 7 s in one sheet. The full frame pairs stay in the movies.
  KOM_FIRST=1 KOM_QUICK=1 tools/heavy.sh ffmpeg -loglevel error -y \
    -i "$base/king-of-marcos-play/rc-$first-$route/0002.mp4" -i "$base/king-of-marcos-play/rc-$second-$route/0002.mp4" \
    -filter_complex "hstack,select='not(mod(n,9))',scale=560:158,tile=2x12:padding=4" -frames:v 1 -q:v 3 "$base/$out.jpg"
done
