#!/bin/sh
cd /home/user/work-1 || exit 1
S=/tmp/claude-0/s/143044450533/scratchpad/ten
for m in 13 14; do
  for c in 1 4; do
    seeds=1,2,3,4,5,6,7,8; [ $c = 4 ] && seeds=1,2,3,4
    f=$S/ten-$m-$c
    date +%s > $f.start
    npm run -s lab -- acts $m --seeds $seeds --crews $c --out $f.json > $f.log 2>&1
    echo "exit $?" >> $f.log
    date +%s > $f.end
  done
done
echo ALL > $S/done
