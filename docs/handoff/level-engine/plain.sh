# plain.sh <commit> <pattern> <test file>: tests on that commit as it is.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; cd "$work/t"; cp "$here"/{tsconfig.json,index.html,vite.config.ts} .
node --test --experimental-strip-types --no-warnings --test-name-pattern="$2" "$3" 2>&1 | grep -E "^ *(not )?ok|error:|at .*\.ts" | cut -c1-220
