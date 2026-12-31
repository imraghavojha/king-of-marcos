#!/bin/sh
# tools/clip/batch.sh name...     Films many recordings, five in each turn at the graphics chip, so that others get theirs in between. What is filmed already is left alone.
cd "$(dirname "$0")/../.." || exit 1
set -- $(for n in "$@"; do [ -f "reports/clip/raw/$n/job.json" ] || echo "$n"; done)
while [ $# -gt 0 ]; do five=""; for i in 1 2 3 4 5; do [ $# -gt 0 ] && five="$five $1" && shift; done; node tools/clip/capture.mjs $five || echo "again:$five"; done
