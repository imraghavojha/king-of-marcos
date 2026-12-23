#!/bin/sh
# Use a new folder for every run, preserving the raw evidence even on failure.
set -eu
cd "$(dirname "$0")/../.."
root=refs/perf
out="$root/runs/$(date +%Y%m%d-%H%M%S)-$$"
previous=$(cat "$root/last" 2>/dev/null || echo "$root/previous")
mkdir -p "$out"
echo "Writing $out"
export RAYON_NUM_THREADS=3
tools/heavy.sh node tools/perf/build.mjs
node tools/perf/verify.mjs
tools/heavy.sh node tools/perf/clips.mjs --out "$out/clips" "$@"
tools/heavy.sh node tools/perf/damage.mjs --clips "$out/clips" --out "$out/damage.json" "$@"
status=0
node tools/perf/run.mjs --clips "$out/clips" --out "$out" "$@" || status=$?
node tools/perf/report.mjs --previous "$previous" --out "$out"
if [ -d "$previous" ]; then node tools/perf/compare.mjs --previous "$previous" --out "$out"; fi
if [ "$status" = 0 ]; then printf '%s\n' "$out" > "$root/last"; fi
exit "$status"
