#!/bin/sh
# One assembled release. A private copy keeps a rebuild from changing the run.
set -eu
cd "$(dirname "$0")/../.."
root=refs/perf
out=${RUN:-"$root/releases/$(date +%Y%m%d-%H%M%S)-$$"}
previous=${PREVIOUS:-$(cat "$root/last" 2>/dev/null || echo "$root/previous")}
dist="$out/dist"
frames=${FRAMES:-90}
export RAYON_NUM_THREADS=3
mkdir -p "$out"
echo "Writing $out"
# Snapshot the input files before joining the CPU queue. Mesh and audio
# bakes can replace large files while this run is waiting.
node --input-type=module - "${1:-}" "$out" <<'JS'
import { cpSync, constants, existsSync, renameSync } from 'node:fs';
const [src,out] = process.argv.slice(2);
function snapshot(from,to) {
  if (existsSync(to)) return;
  const staging=to+'.part-'+process.pid;
  cpSync(from,staging,{recursive:true,mode:constants.COPYFILE_FICLONE,filter:p=>!p.endsWith('.zip')});
  renameSync(staging,to);
}
if (src && !existsSync(src+'/packs/manifest.json')) throw Error('Specify an assembled game');
if (src) snapshot(src,out+'/dist');
snapshot(process.env.BUILT || 'assets/built',out+'/built');
JS
if [ ! -e "$out/damage.json" ]; then
  node tools/perf/areas.mjs --check > "$out/areas.txt"
  tools/heavy.sh sh -ec '
    export DIST="$1/dist" BUILT="$1/built"
    if [ ! -e "$DIST/packs/manifest.json" ]; then
      node tools/perf/build.mjs --maps --dist "$DIST" --assets "$BUILT"
    fi
    node tools/perf/verify.mjs --dist "$DIST" --assets "$BUILT"
    node --test tools/perf/load.test.mjs
    node tools/perf/clips.mjs --out "$1/clips" --frames "$2" --assets "$BUILT"
    node tools/perf/damage.mjs --clips "$1/clips" --out "$1/damage.json" --assets "$BUILT"
  ' release "$out" "$frames"
fi
node tools/perf/report.mjs --previous "$previous" --out "$out" --dist "$dist"
if [ "${PREPARE_ONLY:-0}" = 1 ]; then exit 0; fi
# Only one timing request in the queue at a time. Yield between batches.
status=0
node tools/perf/visit.mjs --dist "$dist" --out "$out/cold" --missions 1 --rate 50 --seconds 60 --resume || status=1
node tools/perf/run.mjs --dist "$dist" --out "$out" --clips "$out/clips" --frames "$frames" --waitSeconds 3600 --batchSeconds 30 --resume || status=1
node tools/perf/report.mjs --previous "$previous" --out "$out" --dist "$dist"
if [ -d "$previous" ]; then node tools/perf/compare.mjs --previous "$previous" --out "$out"; fi
# Rank the production samples first. Only re-open missions with a top-ten moment.
ids=$(node tools/perf/profile.mjs --base "$out" --pick)
if [ -n "$ids" ]; then
  node tools/perf/run.mjs --dist "$dist" --out "$out/profiles" --clips "$out/clips" --frames "$frames" --tiers low --missions "$ids" --profile --noShots --waitSeconds 3600 --batchSeconds 30 --resume || status=1
  node tools/perf/profile.mjs --base "$out" --out "$out/profiles" --dist "$dist" || status=1
fi
node tools/perf/visit.mjs --dist "$dist" --out "$out/visits" --seconds 60 --resume || status=1
node tools/perf/minutes.mjs --out "$out/visits" --base "$previous/visits"
if [ -d "$previous/visits" ]; then node tools/perf/compare.mjs --visits --previous "$previous/visits" --out "$out/visits"; fi
node tools/perf/release.mjs --out "$out" || status=1
if [ "$status" = 0 ]; then printf '%s\n' "$out" > "$root/last"; fi
exit "$status"
