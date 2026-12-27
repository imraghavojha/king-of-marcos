set -eu
cp src/sim/structures.ts zz-structures
cp src/shared/landmark-fittings.ts zz-build
check(){
 node --test --experimental-strip-types --test-name-pattern 'each pen has|the hold before|four die alone|saved and restored in the middle of it: (batteries|gate)' tests/missions/{home-court,command,toll-road}.test.ts || true
}
echo joined-new
check
echo only-houses
sed -i 's/if (mission.fittings?.length/if (false \&\& mission.fittings?.length/' src/sim/structures.ts
check
cp zz-structures src/sim/structures.ts
echo only-stage
sed -i 's/if (!items) return;/return;/' src/shared/landmark-fittings.ts
check
cp zz-build src/shared/landmark-fittings.ts
sed -n '/^cp /p;/^rm /p' tools/lab/zz-body.sh | bash -e
echo night-control
check
