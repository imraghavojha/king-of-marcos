#!/bin/bash
# Every start waits for its own turn. Separate pages, never in parallel.
set -eu
root=reports/reuse-c
mkdir -p "$root"
for route in flat stair crowd truck use; do
  case $route in
    use) second=ray-state;;
    *) second=controls;;
  esac
  for mode in ours "$second"; do
    dir="$root/king-of-marcos-play/rc-$mode-$route"
    if [ ! -s "$dir/0002.mp4" ]; then
      bash tools/reuse-c/play.sh "$mode" "$route" >"$root/$mode-$route.log" 2>&1
    fi
    test -s "$dir/0002.mp4"
  done
  KOM_FIRST=1 KOM_QUICK=1 tools/heavy.sh ffmpeg -v error -y -i "$root/king-of-marcos-play/rc-ours-$route/0002.mp4" -i "$root/king-of-marcos-play/rc-$second-$route/0002.mp4" -filter_complex hstack -an -threads 2 -preset veryfast "$root/$route.mp4"
done
