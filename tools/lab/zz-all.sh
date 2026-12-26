# Does the whole mission 6 patch hold on the joined state?
# Its own folder: two orders on one machine wrote into the same files of /tmp and mixed their answers.
TT=$(mktemp -d); export TT
N="node --experimental-strip-types --no-warnings"
( npx tsc --noEmit -p . && echo TSC DONE ) > $TT/o1 2>&1 &
$N --test tests/missions/home-court.test.ts tests/missions/every-6.test.ts > $TT/o2 2>&1 &
$N --test tests/sim/scatter.test.ts tests/sim/big.test.ts tests/sim/course.test.ts tests/stage/landing.test.ts tests/stage/things.test.ts tests/stage/stage.test.ts tests/stage/hanging.test.ts tests/stage/fall.test.ts > $TT/o3 2>&1 &
$N --test $(grep -rlE "stunts|swept|aloft|rungs" tests --include=*.test.ts) > $TT/o4 2>&1 &
$N tools/contact/board6.ts > $TT/o5 2>&1 &
$N --test tools/lab/zz-tunnel.test.ts > $TT/o6 2>&1 &
$N --test '--test-name-pattern=jumps|torches' tests/missions/zz-left.test.ts 2>&1 | cut -c1-900 > $TT/o7 &
wait; cat $TT/o7 $TT/o1 $TT/o5 $TT/o6 $TT/o2 $TT/o3 $TT/o4
echo "######## the rim"; bash tools/lab/zz-rim.sh
