set -eu
cp tools/zzoriginal.ts.patch src/client/core/zzbefore.ts
node tools/zzother.ts m10
git apply -R tools/zz15.patch
node tools/zzother.ts m6
python3 tools/zzmeasure.py "$OUT_DIR"/m*-pose.json
git apply tools/zz15.patch
git apply --exclude=src/sim/vehicles.ts --exclude=src/sim/specialists.ts tools/hook14.patch
git apply tools/hook-vehicle.patch tools/hook-specialists.patch tools/hook-setup.patch
node tools/lab/zzhook-fixture.ts
node tools/zzhook.ts hook
python3 tools/zzmeasure.py "$OUT_DIR"/hook-pose.json
