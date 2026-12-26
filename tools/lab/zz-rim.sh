# The rim: does he go over it a second time? With the rule and without it, and everything else of the fall.
# Its own folder: two orders on one machine wrote into the same files of /tmp and mixed their answers.
TT=$(mktemp -d); export TT
N="node --experimental-strip-types --no-warnings --test"; T='second cable|big moment|jumps down|saved game|rope goes|eighty men|somebody who joins|crowd under the board'
cp -r . $TT/old; ( cd $TT/old; node -e 'const f="content/missions/06-home-court/fall.ts",fs=require("fs");let s=fs.readFileSync(f,"utf8");const a=s.indexOf("  // Up again, nobody runs over the rim a second time"),b=s.indexOf("  // Whoever steps off again after the jerk");if(a<0||b<a)process.exit(9);fs.writeFileSync(f,s.slice(0,a)+s.slice(b));'; $N '--test-name-pattern=second cable' tests/missions/home-court.test.ts ) > $TT/r-old 2>&1 &
$N "--test-name-pattern=$T" tests/missions/home-court.test.ts > $TT/r-new 2>&1 &
( npx tsc --noEmit -p . && echo TSC DONE ) > $TT/r-tsc 2>&1 &
for x in "1 forward" "1 back" "4 forward"; do node --experimental-strip-types --no-warnings tools/lab/zz-board.ts $x > "$TT/b-$x" 2>&1 & done
wait; cat $TT/r-tsc; echo "=== without the rule"; grep "^not ok\|^ok\|rim\|error:" $TT/r-old; echo "=== with it"; grep "^not ok\|^ok\|^# pass\|^# fail\|error:" $TT/r-new; for x in "1 forward" "1 back" "4 forward"; do echo "=== $x"; grep "p0\|END\|BROUGHT" "$TT/b-$x" | tail -45; done
