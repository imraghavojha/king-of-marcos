set -eu
cp tools/zzoriginal.ts.patch src/client/core/zzbefore.ts
for i in 10 02 06 11 15 03 09 12 08 14 01 04 05 07 13 16; do
 node tools/zzjumps.ts "$i" >"$OUT_DIR/$i.txt" 2>&1 || { head -c 590 "$OUT_DIR/$i.txt"; continue; }
 tr '\n' ' ' <"$OUT_DIR/$i.txt";echo
done
