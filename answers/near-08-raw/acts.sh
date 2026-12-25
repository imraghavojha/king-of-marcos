#!/bin/sh
for c in 4 3; do
  for w in "with work-3" "before work-4"; do
    set -- $w; cd /home/user/$2 || exit 1
    npm run -s lab -- acts 8 --seeds 1,2,3,4,5,6,7,8 --crews $c --out /tmp/claude-0/s/143044450533/scratchpad/near/raw/$1-$c.json > /tmp/claude-0/s/143044450533/scratchpad/near/raw/$1-$c.log 2>&1
    echo "exit $?" >> /tmp/claude-0/s/143044450533/scratchpad/near/raw/$1-$c.log
  done
  echo ok > /tmp/claude-0/s/143044450533/scratchpad/near/half-$c
done
