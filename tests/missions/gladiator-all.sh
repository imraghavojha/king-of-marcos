#!/bin/sh
# Every kind of player, three machines at a time. sh tests/missions/gladiator-all.sh [seeds]
for h in fighter driver refuses climber regicide hider leaver saboteur rescuer showman lurker coop; do
  tools/heavy.sh node --experimental-strip-types --no-warnings tests/missions/gladiator-runs.ts $h ${1:-1} > /tmp/gladiator-$h.log 2>&1 &
done
wait
cat /tmp/gladiator-*.log
