#!/bin/bash
# Every film takes its own GPU turn. Close the page, browser and server before the next load.
set -eu
export PLAY_HOME="$PWD/reports/reuse-c"
mkdir -p "$PLAY_HOME"
tools/heavy.sh node tools/play/play.mjs serve rc-trials --reuse-batch ${1:+--solver "$1"} ${2:+--course "$2"}
