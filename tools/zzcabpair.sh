set -eu
cp tools/zzoriginal.ts.patch src/client/core/zzbefore.ts
echo code apart total vehicle held changes first last old new
for n in 10 05 09 15; do node tools/zzcabpair.ts "$n" >"$OUT_DIR/$n.txt" 2>&1 || echo failed "$n"; head -c 400 "$OUT_DIR/$n.txt"; done
