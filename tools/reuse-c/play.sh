#!/bin/bash
# Every film takes its own GPU turn. Close the page, browser and server before the next load.
set -eu
export PLAY_HOME="$PWD/reports/reuse-c"
mkdir -p "$PLAY_HOME"
record_trials() { tools/heavy.sh node tools/play/play.mjs serve rc-trials --reuse-batch "$@"; }
# Each Chrome profile registers a cleanup listener until its Node process exits.
if [ "$#" = 0 ]; then
  record_trials --course camera
  record_trials --course use
else
  record_trials --solver "$1" --course "$2"
fi
