# out.sh <commit> [patch]: zz-out.ts on that commit.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; mkdir -p "$work/t/tools/zz-level"; cp tools/zz-level/zz-out.ts "$work/t/tools/zz-level/"; cd "$work/t"; [ -z "${2:-}" ] || patch -p1 -s < "$here/tools/zz-level/$2"
node --experimental-strip-types --no-warnings tools/zz-level/zz-out.ts
