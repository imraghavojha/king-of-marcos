#!/bin/bash
# games.sh <crew> <seeds> [missions]: whole games, one per core
export BLOWS
crew=$1 seeds=$2; shift 2; m=${@:-$(ls content/missions | grep -E '^[0-9]')}
for s in $seeds; do for x in $m; do echo "$x $s"; done; done | xargs -P $(getconf _NPROCESSORS_ONLN) -L1 bash -c 'node --experimental-strip-types --no-warnings tools/lab/downs.ts $0 --seed $1 --crew '$crew' --minutes 22 $BLOWS > /tmp/g-$0-$1 2>&1; cat /tmp/g-$0-$1'
