# named.sh <players> [seeds]: mission 11 on 120fc661 with the road rule and with its four streets named.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d) out=${OUT_DIR:?}; tree 120fc661 "$work/named"; cd "$work/named"
patch -p1 -s < "$here/tools/zz-level/roads.patch"; cp "$here/tools/zz-level/zz-acts.ts" tools/lab/
m=content/missions/11-last-mile/index.ts
sed -i.old -e "s/^import { areas, EAST,/import { areas, roads as ways, EAST,/" -e "s/^    areas: { ...areas, ...campAreas },/&\n    roads: { river: ways.river, hill: ways.hill, south: ways.south, out: ways.out },/" $m
grep -n "ways" $m; [ "$(grep -c ways $m)" = 2 ]
for s in ${2:-1 2 3 4}; do echo "$s"; done | xargs -P 4 -I{} sh -c 'node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 11-last-mile '"$1"' {} 600 > "'"$out"'/named-11-last-mile-'"$1"'-{}.json" 2> "'"$out"'/named-'"$1"'-{}.err" || echo "seed {} failed"'
python3 -I "$here/tools/zz-level/tell.py" "$out"
