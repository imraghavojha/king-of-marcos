set -eu
cp tools/zzoriginal.ts.patch src/client/core/zzbefore.ts
for rate in 60 30 20; do node tools/zzcab.ts "$rate"; done
for d in 100 150 200 250; do node tools/zzcab.ts 60 "$d" 1080; done
