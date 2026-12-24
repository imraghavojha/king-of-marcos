# SEE=12 [FLASH=22] groups.sh <commit> <mission> <act> [patch]: zz-groups for crews 1 and 4, seeds 1 to 3.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; cp tools/zz-level/zz-groups.ts "$work/t/tools/lab/"; cd "$work/t"
[ -z "${4:-}" ] || patch -p1 -s < "$here/tools/zz-level/$4"
if [ -n "${SEE:-}" ]; then sed -i -e "s/if (d > 75) continue;/if (d > (t - fired < 10 ? ${FLASH:-22} : $SEE)) { noticed.delete(v.id[j]); continue; }/" tools/lab/person.ts; grep -c 'noticed.delete(v.id\[j\]); continue; }$' tools/lab/person.ts; fi
for c in ${CREWS:-1 4}; do for s in ${SEEDS:-1 2 3}; do echo "$2 $3 $c $s"; done; done | xargs -P 4 -L 1 sh -c 'node --experimental-strip-types --no-warnings tools/lab/zz-groups.ts "$0" "$1" "$2" "$3" > "'"$work"'/$2-$3.txt" 2>&1 || echo "$2 $3 failed"'
for f in "$work"/?-?.txt; do echo "== $(basename "$f")"; grep -v "ordered - put 0 men 0" "$f" | cut -c1-900; done
