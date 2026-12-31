#!/bin/bash
# One page, closed before the next load. tools/play takes its own GPU turn.
set -eu
export PLAY_HOME="$PWD/reports/reuse-c"
mkdir -p "$PLAY_HOME"
mode=$1
route=$2
export KOM_LENS=$mode
name="rc-$mode-$route"
play() { tools/heavy.sh node tools/play/play.mjs "$1" "$name" "${@:2}"; }
case "$route" in
  use) mission=04-new-year; set -- --compare-hand; order="wait 3; wait 0.4 turn 85 -10; w 1.1; wait 0.2; e 0.33; wait 0.3; e 1; wait 0.2"; unset KOM_LENS; export KOM_HAND=$mode;;
  flat) mission=01-quiet-hours; set -- --act home; order="tab 1.4; s 0.9; w+d 1.2; w 1.1; d 0.6 turn 60 0; a 0.7 turn -60 0";;
  stair) mission=12-quiet-floor; set -- --act quiet; order="w 1.6; d 0.45; wait 0.4; rmb 0.6; q+rmb 0.4; rmb 0.3";;
  crowd) mission=08-command-performance; set -- --act battle; order="wait 0.4; w 1; d 0.6 turn 50 0; a 0.6 turn -50 0";;
  truck) mission=11-last-mile; set -- --act run; order="w 1.75; e 0.3; wait 2; w 0.8";;
esac
dir="$PLAY_HOME/king-of-marcos-play/$name"
mkdir -p "$dir"
if [ -e "$dir/trace.jsonl" ]; then echo "Existing capture $dir, move it aside before repeating." >&2; exit 1; fi
play serve --mission "$mission" --size 704x396 --tier low "$@" --film-order "$order"
