set -u
check(){
 node --experimental-strip-types --test --test-name-pattern 'each pen has|the hold before|the roof comes in' tests/missions/{dine-in,home-court}.test.ts
}
echo trial; check
sed -n '/^cp /p;/^rm /p' tools/lab/zz-body.sh | bash -e || exit 1
echo baseline; check
