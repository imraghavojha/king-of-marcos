set -eu
git apply -R tools/zzcab.patch
node --test --test-name-pattern='the truck carrying a standing' src/client/core/camera.test.ts >"$OUT_DIR/red" || grep -E 'not ok|error:' "$OUT_DIR/red" |head -8
git apply tools/zzcab.patch
node --test src/client/core/{camera,lens,steady,inside}.test.ts >"$OUT_DIR/green" || grep -E 'not ok|error:' "$OUT_DIR/green" |head -9
tail -8 "$OUT_DIR/green"
npm run typecheck >"$OUT_DIR/types" 2>&1 || head -8 "$OUT_DIR/types"
bash tools/zzcab.sh
python3 tools/zzcabcheck.py "$OUT_DIR"
