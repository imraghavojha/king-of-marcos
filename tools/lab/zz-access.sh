set -u
check(){
 node --experimental-strip-types --test --test-name-pattern 'four die alone|whoever has stepped off|the flap at the west|the gate goes down: their|saved and restored in the middle of it: (batteries|gate)|the chain and the winch together' tests/missions/{toll-road,command}.test.ts
}
echo trial; check
node --experimental-strip-types --test --test-name-pattern '^(02 |08 )' tests/missions/fittings-stage.test.ts
sed -n '/^cp /p;/^rm /p' tools/lab/zz-body.sh | bash -e || exit 1
echo baseline; check
