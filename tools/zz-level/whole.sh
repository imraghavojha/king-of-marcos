# whole.sh <share 1 to 4>: every recording of ec0bb15b in that share, to its last tick, on the code of ec0bb15b.
set -euo pipefail
. tools/zz-level/tree.sh; work=$(mktemp -d); tree ec0bb15b "$work/t"; cp tools/zz-level/zz-whole.ts "$work/t/tools/lab/"
git fetch -q origin "cloud/lab-ec0bb15b-$1-of-4"; name=$(git ls-tree -r --name-only FETCH_HEAD | grep "lab-$1-of-4.json.gz$" | head -1); git show "FETCH_HEAD:$name" > "$work/r.json.gz"
n=$(node -e 'console.log(JSON.parse(require("zlib").gunzipSync(require("fs").readFileSync(process.argv[1]))).results.map((r, i) => r.recording ? i : -1).filter((i) => i >= 0).join("\n"))' "$work/r.json.gz")
cd "$work/t"; node --experimental-strip-types --no-warnings -e 'const { simBuild } = await import("./tools/lab/level.ts"); console.log("build here", simBuild(), "recorded on 1664bc66")'
echo "$n" | xargs -P 4 -I{} sh -c 'node --experimental-strip-types --no-warnings tools/lab/zz-whole.ts "'"$work"'/r.json.gz" {} || echo "recording {} failed"'
