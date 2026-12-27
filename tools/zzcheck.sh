set -eu
cp src/client/core/camera.ts /tmp/current-camera.ts
cp tools/zzoriginal.ts.patch src/client/core/camera.ts
node --test --test-name-pattern='the final lens' src/client/core/camera.test.ts >"$OUT_DIR/red" || grep -E 'not ok|error:' "$OUT_DIR/red" |head -9
cp /tmp/current-camera.ts src/client/core/camera.ts
node --test src/client/core/{camera,lens,steady,inside}.test.ts >"$OUT_DIR/green" || grep -E 'not ok|error:' "$OUT_DIR/green" |head -9
tail -8 "$OUT_DIR/green"
npm run typecheck >"$OUT_DIR/types" 2>&1 || head -10 "$OUT_DIR/types"
bash tools/zzjumps.sh
