# eight.sh <commit> <crew> <seeds> [patch]: whole games of mission 8 with the shared folder's lab players, and what each player sees of the big moments.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d) out=${OUT_DIR:?}; tree "$1" "$work/t"
[ -z "${4:-}" ] || (cd "$work/t"; patch -p1 -s < "$here/tools/zz-level/$4")
cp tools/zz-level/zz-acts.ts "$work/t/tools/lab/"; cp tools/lab/person.ts "$work/t/tools/lab/person.ts"
cd "$work/t"
if [ "$2" = moments ]; then npm run -s lab -- moments 08 --draw --seeds "$3" 2>&1 | tail -80; exit; fi
for s in $3; do echo "$s"; done | xargs -P 3 -I{} sh -c 'node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 08-command-performance '"$2"' {} 1100 > "'"$out"'/after-08-command-performance-'"$2"'-{}.json" 2> "'"$out"'/{}.err" || { echo "{} failed"; tail -5 "'"$out"'/{}.err"; }'
python3 -I "$here/tools/zz-level/tell.py" "$out"
