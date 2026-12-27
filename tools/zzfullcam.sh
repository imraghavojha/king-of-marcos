set -eu
# Current camera, visibility regressions, typecheck, and one paired replay per mission.
bad=0
node --test src/client/core/{camera,lens,steady,inside,leaves,supper}.test.ts src/client/stage/aside.test.ts > "$OUT_DIR/green" 2>&1 || bad=1
grep -E '^not ok|^# (fail|pass)' "$OUT_DIR/green" |head -22 || :
npm run typecheck > "$OUT_DIR/types" 2>&1 || { head -15 "$OUT_DIR/types"; bad=1; }
cp tools/zz45j.ts.patch src/client/core/zzbefore.ts
for n in 09 15 02 11 10 08 13 12 03 01 04 05 07 14 16 06; do
  node tools/zzstudy.ts "$n" > "$OUT_DIR/$n.txt" 2>&1 || { head -c 480 "$OUT_DIR/$n.txt"; bad=1; continue; }
  tr '\n' ' ' <"$OUT_DIR/$n.txt"; echo
done
exit "$bad"
