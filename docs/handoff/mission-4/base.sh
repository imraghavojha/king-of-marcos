#!/bin/bash
# my files of the shared checkout on top of origin/build, in the private clone
R=.; G=/tmp/glad-git; cd $G || exit 1
git checkout -q -f --detach $(git -C $R rev-parse origin/build); git clean -fdq content src tests tools
cp $R/content/missions/04-new-year/*.ts content/missions/04-new-year/; cp $R/content/missions/SIGNALS.md content/missions/; cp $R/content/missions/10-epiphany/cast.ts content/missions/10-epiphany/
cp $R/src/client/stage/bowl/*.ts src/client/stage/bowl/; cp $R/src/client/stage/stand.ts src/client/stage/; cp $R/src/client/stage/missions/04*.ts src/client/stage/missions/; cp $R/src/client/stage/film/banners.ts src/client/stage/film/
cp $R/src/client/audio/detail.ts src/client/audio/; cp $R/src/sim/pastime.ts src/sim/
cp $R/tests/missions/{gladiator*,road-04.test.ts,life-04.test.ts,idle-04.test.ts} tests/missions/; cp $R/tools/cloud/send.sh tools/cloud/
git apply --exclude='tests/*' $R/reports/lab-player/on-843a01ac.patch 2>/dev/null && echo "lab player applied" || echo "CONFLICT lab player"
git log --oneline -1 | cat; git status --short | wc -l
cp /tmp/glad-tools/watch-dbg.ts tests/missions/
cp /tmp/glad-tools/walk-dbg.ts tests/missions/
