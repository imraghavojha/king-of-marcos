set -eu
bad=0
node --test src/client/core/{camera,lens,steady,inside,leaves,supper}.test.ts src/client/stage/aside.test.ts >"$OUT_DIR/green" 2>&1 || bad=1
grep -E '^(not ok|# (pass|fail)|  error:)' "$OUT_DIR/green" |head -20 || :
npm run typecheck >"$OUT_DIR/types" 2>&1 || { head -12 "$OUT_DIR/types"; bad=1; }
exit "$bad"
