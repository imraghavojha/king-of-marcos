#!/bin/sh
# Plays several bad players at once against a private copy, so a half-saved file elsewhere cannot stop a run.
# tests/missions/m1/run.sh "jumper 1 trace" "good 1 from=drive limit=260"
root=$(cd "$(dirname "$0")/../../.." && pwd); box=${BOX:-/tmp/m1-sim}; mkdir -p "$box"
for d in assets data node_modules tools package.json index.html vite.config.ts tsconfig.json public server refs; do [ -e "$box/$d" ] || [ ! -e "$root/$d" ] || ln -s "$root/$d" "$box/$d"; done
rsync -a --delete "$root/src/" "$box/src.new/"
mkdir -p "$box/tests/missions"; rsync -a --delete "$root/content/" "$box/content/"
rsync -a "$root/tests/missions/m1" "$root/tests/missions/c-path.ts" "$box/tests/missions/"
cd "$box" || exit 1
# Keep the shared code from the last time it loaded.
[ -d src ] && mv src src.old; mv src.new src
if ! node --experimental-strip-types -e "import('$box/src/sim/index.ts').catch((e) => { console.log(e.message); process.exit(1); })" 2>/dev/null; then
  if [ -d src.old ]; then echo "shared code does not load right now, using the last good copy"; rm -rf src; mv src.old src; else exit 1; fi
else rm -rf src.old; fi
[ $# -eq 0 ] && exit 0
n=0; for job in "$@"; do n=$((n + 1)); (tools/heavy.sh node --experimental-strip-types tests/missions/m1/play.ts $job > "$box/job-$n.log" 2>&1) & done; wait
n=0; for job in "$@"; do n=$((n + 1)); echo "#### $job"; grep -v -i 'warning' "$box/job-$n.log" | cut -c1-${WIDTH:-185} | tail -${LINES_:-45}; done
