# cuesp.sh <commit> <patch>: names without a row, with a patch.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; cd "$work/t"; cp "$here"/{tsconfig.json,index.html,vite.config.ts} .; patch -p1 -s < "$here/tools/zz-level/$2"
node --test --experimental-strip-types --no-warnings tests/missions/c-signals.test.ts 2>&1 | grep -E "^not ok|^    \+   |^# (pass|fail)" || true
