set -eu
git apply -R tools/zzsunday.patch
node tools/zzbridge.ts m2 bridge
git apply tools/zzprofile.patch
node tools/zzbridge.ts m2 profile
node tools/zzbridge.ts m2 rider
python3 tools/zzmeasure.py "$OUT_DIR"/{bridge,profile,rider}.json
python3 tools/zzprofile.py "$OUT_DIR"
