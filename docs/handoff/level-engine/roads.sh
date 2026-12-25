# roads.sh <mission> <players> [seeds]: the same games on 120fc661 without and with the road rule.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d) out=${OUT_DIR:?}
tree 120fc661 "$work/before"; tree 120fc661 "$work/after"
(cd "$work/after" && patch -p1 -s < "$here/tools/zz-level/roads.patch")
for d in before after; do cp tools/zz-level/zz-acts.ts "$work/$d/tools/lab/"; done
for s in ${3:-1 2 3 4}; do for d in before after; do echo "$d $1 $2 $s"; done; done |
  xargs -P 4 -L 1 sh -c 'cd "'"$work"'/$0" && node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play "$1" "$2" "$3" 600 > "'"$out"'/$0-$1-$2-$3.json" 2> "'"$out"'/$0-$1-$2-$3.err" || echo "$0 $1 $2 $3 failed"'
python3 -I tools/zz-level/tell.py "$out"
