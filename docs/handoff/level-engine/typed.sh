# typed.sh <commit> <patch> <test files>: type check and tests side by side, on that commit with one patch.
set -euo pipefail
. tools/zz-level/tree.sh; here=$PWD work=$(mktemp -d); tree "$1" "$work/t"; cd "$work/t"; patch -p1 -s < "$here/tools/zz-level/$2"; shift 2
( npx tsc --noEmit > "$work/tsc" 2>&1; echo "tsc $?" >> "$work/tsc" ) &
code=0; node --test --experimental-strip-types --no-warnings "$@" > "$work/tests" 2>&1 || code=$?
wait; tail -15 "$work/tsc" | cut -c1-220; grep -E "^ *not ok|^# (pass|fail)|^ℹ (pass|fail)|^ *✖|error:|expected|actual" "$work/tests" | cut -c1-220 || true; exit $code
