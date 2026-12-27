set -eu
cp tools/zzoriginal.ts.patch src/client/core/zzbefore.ts
node tools/zzroof.ts "${1:-2}" >"$OUT_DIR/report"
grep -E '^[1-6] ' "$OUT_DIR/report"
for n in $(seq 1 "${1:-2}"); do node tools/zzpose.ts "roof$n"; done
python3 tools/zzmeasure.py "$OUT_DIR"/roof*-pose.json
