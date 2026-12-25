#!/bin/sh
# folder commit mission crew seed
cd /home/user/$1 || exit 1
f=/tmp/claude-0/s/143044450533/scratchpad/blows/raw/$2-$3-$4-$5
node --experimental-strip-types --no-warnings tools/lab/zz-blows.ts $3 $4 $5 > $f.log 2>&1
echo "exit $?" >> $f.log
