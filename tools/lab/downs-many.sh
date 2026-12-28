#!/bin/bash
# downs-many.sh "01 02" "1 2" "1 4" [minutes] [level]: whole games of tools/lab/downs.ts by mission, seed and crew, as many at once as there are cores.
cd "$(dirname "$0")/../.." || exit 1
n=$(node -p 'require("os").availableParallelism()'); echo "cores $n"
for s in $2; do for m in $1; do for c in $3; do echo "$(basename content/missions/$m-*) $s $c"; done; done; done |
  xargs -P "$n" -L 1 bash -c 'node --experimental-strip-types --no-warnings tools/lab/downs.ts $0 --seed $1 --crew $2 --minutes '"${4:-22}"' --level '"${5:-regular}"' 2>&1 | cut -c1-1500'
