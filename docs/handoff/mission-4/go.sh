#!/bin/bash
# go.sh <job>...   jobs: moments trace:<habits>:<steps>[:every] glad road dbg tsc
S=/tmp/glad-tools/send.sh; n=(node --experimental-strip-types --no-warnings)
for j in "$@"; do case $j in
 moments) $S moments npm run -s lab -- moments 04 --draw;;
 trace:*) IFS=: read -r _ h s e <<< "$j"; $S trace "${n[@]}" tests/missions/gladiator-trace.ts "$h" "$s" "${e:-9}";;
 glad) $S glad "${n[@]}" --test tests/missions/gladiator.test.ts;; road) $S road "${n[@]}" --test tests/missions/road-04.test.ts;;
 dbg) $S dbg "${n[@]}" --test --test-name-pattern "down on the ground|nobody takes anybody|seven fires" tests/missions/road-04-dbg.test.ts;;
 tsc) $S tsc npx tsc --noEmit;; esac & sleep 1.1; done; wait
