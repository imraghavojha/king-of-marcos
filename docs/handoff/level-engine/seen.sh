# seen.sh <commit> <mission> <seed> [patch]: what the seven kinds of player see of every big moment, one seed, as a table and as $OUT_DIR/seen-<seed>.json.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d) out=${OUT_DIR:?}; tree "$1" "$work/t"; [ -z "${4:-}" ] || (cd "$work/t"; patch -p1 -s < "$here/tools/zz-level/$4")
cp tools/lab/person.ts "$work/t/tools/lab/person.ts"; cd "$work/t"
npm run -s lab -- moments "$2" --draw --seed "$3" --out "$out/seen-$3.json" 2>&1 | cut -c1-420 | tail -90 || true
[ -s "$out/seen-$3.json" ]
