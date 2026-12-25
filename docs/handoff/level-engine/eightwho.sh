set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; [ -z "${2:-}" ] || (cd "$work/t"; patch -p1 -s < "$here/tools/zz-level/$2")
mkdir -p "$work/t/tools/zz-level"; cp tools/zz-level/zz-eight.ts "$work/t/tools/zz-level/"; cp tools/lab/person.ts "$work/t/tools/lab/person.ts"; cd "$work/t"
for a in "1 1" "1 2" "4 1"; do echo "$a"; done | xargs -P 3 -L 1 sh -c 'node --experimental-strip-types --no-warnings tools/zz-level/zz-eight.ts $0 $1 > '"$work"'/$0-$1.txt 2>&1 || true'; for f in "$work"/?-?.txt; do echo "== $(basename $f)"; tail -20 "$f"; done
