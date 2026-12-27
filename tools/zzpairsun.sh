set -eu
for n in truck kellam m2; do node tools/zzpose.ts "$n"; done
git apply tools/zzboard.patch
for n in board1 board; do node tools/zzpose.ts "$n"; done
git apply -R tools/zzboard.patch
git apply tools/zz13pre.patch
git apply tools/zz13.patch
node tools/zzpose.ts bridge2
