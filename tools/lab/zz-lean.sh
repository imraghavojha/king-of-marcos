#!/bin/bash
# tools/lab/zz-lean.sh 09-top-down lean "1 2 3 4" [new]   every habit with each seed, as many at once as there are processors.
new=(); [ "${4:-}" != new ] || new=(--import 'data:text/javascript,globalThis.name="?gait=2"')
for seed in $3; do for habit in "plays along" "looks away" "stops" "runs back" "shoots elsewhere" "goes down" "stays behind"; do printf '%s\0%s\0' "$seed" "$habit"; done; done |
  xargs -0 -n 2 -P "$(getconf _NPROCESSORS_ONLN)" node "${new[@]}" --experimental-strip-types --no-warnings tools/lab/zz-lean.ts "$1" "$2"
