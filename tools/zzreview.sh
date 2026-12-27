set -eu
git apply -R tools/zzsunday.patch
node --test --test-name-pattern='during a roof fall' src/client/core/camera.test.ts >"$OUT_DIR/red" || grep -E 'not ok|error:|failure' "$OUT_DIR/red" |head -9
git apply tools/zzsunday.patch
node --test src/client/core/{camera,lens,steady,inside}.test.ts >"$OUT_DIR/green" || grep -E 'not ok|error:|failure' "$OUT_DIR/green" |head -9
tail -8 "$OUT_DIR/green"
npm run typecheck >"$OUT_DIR/types" 2>&1 || head -10 "$OUT_DIR/types"
bash tools/zztrial.sh "$1"
if [ "${2:-}" = pairs ]; then bash tools/zzpairsun.sh; fi
