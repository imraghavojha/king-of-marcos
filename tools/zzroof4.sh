set -eu
git apply -R tools/zztrace.patch
git apply --include=src/client/core/camera.test.ts tools/zzroof4.patch
cp src/client/core/camera.ts /tmp/second.ts
cp tools/zzoriginal.ts.patch src/client/core/camera.ts
node --test --test-name-pattern='during a roof fall|the final lens' src/client/core/camera.test.ts >"$OUT_DIR/red" || grep -E 'not ok|error:' "$OUT_DIR/red"|head -12
cp /tmp/second.ts src/client/core/camera.ts
git apply --exclude=src/client/core/camera.test.ts tools/zzroof4.patch
node --test src/client/core/{camera,lens,steady,inside}.test.ts >"$OUT_DIR/green" || grep -E 'not ok|error:' "$OUT_DIR/green"|head -12
tail -8 "$OUT_DIR/green"
npm run typecheck >"$OUT_DIR/types" 2>&1 || head -10 "$OUT_DIR/types"
bash tools/zztrial.sh 6
