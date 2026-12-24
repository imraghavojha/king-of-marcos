# cues.sh <commit>: what the signal test says in full.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; cd "$work/t"; cp "$here"/{tsconfig.json,index.html,vite.config.ts} .
node --test --experimental-strip-types --no-warnings --test-name-pattern="${2:-.}" tests/missions/c-signals.test.ts 2>&1 | grep -E "^not ok|^    \+   " || true
node --test --experimental-strip-types --no-warnings --test-name-pattern="every camera of the film" tests/missions/home-court.test.ts 2>&1 | grep -A25 "^not ok" || true
