#!/bin/sh
# Builds the game and serves a frozen copy of it, so that later edits and rebuilds cannot reach people who are playing.
# tools/release.sh [port]     Copies live in ~/.cache/kingofmarcos/releases. The newest three and those being served are kept.
# Every port has its own server, so a trial build on another port leaves the game on 8080 alone.
# The new server has to answer on a spare port before the old one is stopped. If it doesn't, nothing changes for anyone.
# tools/release.sh 8081 <commit>   builds exactly that commit instead of the files as they lie here, with the built files of this Mac (assets/built).
# tools/release.sh 8080 same 8081   puts exactly the game that was tested on 8081 on 8080 as well, without building anything.
set -e
cd "$(dirname "$0")/.."
# Reports from the lab stay in the project, not in the copy.
export LAB_REPORTS="${LAB_REPORTS:-$PWD/reports}"
if [ -n "$2" ] && [ "$2" != same ]; then
  commit=$(git rev-parse --short=8 "$2^{commit}") here="$PWD" clean="$HOME/.cache/kingofmarcos/commits/$(git rev-parse --short=8 "$2^{commit}")"
  if [ ! -e "$clean/.git" ]; then git worktree prune; mkdir -p "$(dirname "$clean")"; git worktree add -q --detach "$clean" "$commit"; fi
  # Whatever git doesn't know: clones, so that a build there can't reach the files here.
  mkdir -p "$clean/assets"; rm -rf "$clean/assets/built"; cp -cR "$here/assets/built" "$clean/assets/built"
  for f in library colour surface; do cp -c "$here/tools/city/heroes/arba-props/$f.bin" "$clean/tools/city/heroes/arba-props/$f.bin" 2>/dev/null || true; done
  [ -e "$clean/node_modules" ] || ln -s "$here/node_modules" "$clean/node_modules"
  cp "$here/tools/release.sh" "$clean/tools/release.sh"; cp "$here/tools/pack/whole.mjs" "$clean/tools/pack/whole.mjs"
  cp "$here/tools/audio/soundpack.py" "$clean/tools/audio/soundpack.py"
  echo "Building $commit in $clean"
  exec "$clean/tools/release.sh" "$1"
fi
port=${1:-8080} releases="$HOME/.cache/kingofmarcos/releases"
copy="$releases/$(date +%Y%m%d-%H%M%S)"
project="$PWD"
if [ "$2" = same ]; then
  from=$(cat "$releases/${3:?the port it was tested on}.copy"); echo "Taking $from"
  cp -cR "$from" "$copy"; rm -f "$copy/server.log" "$copy/trial.log" "$copy/node_modules"
else
# A sound index that doesn't fit its files leaves whole missions without music, and the game only whispers it to the console.
python3 tools/audio/soundpack.py assets/built/audio
# Freeze first, build from that. Other people change the files all the time, and the page and the server must be the same game.
work=$(mktemp -d "${TMPDIR:-/tmp}/king-of-marcos-release-XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/tools/city" "$work/tests/missions" "$work/assets"
rsync -a src server content package.json index.html vite.config.ts tsconfig.json "$work/"
if [ -f src/client/ui/credits.ts ]; then
  mkdir -p "$work/tools/audio"
  cp CREDITS.md "$work/"
  cp tools/audio/CREDITS.md "$work/tools/audio/"
fi
rsync -a tools/pack tools/lab "$work/tools/"
cp tests/missions/*.ts "$work/tests/missions/"
rsync -a --exclude '*.py' --exclude '*.pyc' --exclude '*.png' --exclude '*.blend*' --exclude '*.glb' tools/city/heroes "$work/tools/city/"
# A clone costs a second and no space. Where the disk cannot do that, it is a copy.
cp -cR assets/built "$work/assets/built" 2>/dev/null || { rm -rf "$work/assets/built"; cp -R assets/built "$work/assets/built"; }
ln -s "$project/node_modules" "$work/node_modules"
cd "$work"
node tools/pack/build.mjs
mkdir -p "$copy/assets/built/city" "$copy/assets/built/vehicles" "$copy/assets/built/vegetation" "$copy/tools/city" "$copy/tests"
cp assets/built/vehicles/parked.json "$copy/assets/built/vehicles/"
# Without it the server lets people walk through trees that stop them on their own screen.
cp assets/built/vegetation/trunks.bin "$copy/assets/built/vegetation/"
cp -cR dist "$copy/dist" 2>/dev/null || { rm -rf "$copy/dist"; cp -R dist "$copy/dist"; }
rsync -a src server content package.json "$copy/"
# The simulation and the missions read a few tables and functions that live with the hero buildings.
rsync -a --prune-empty-dirs --include='*/' --include='*.json' --include='*.mjs' --include='*.js' --include='*.ts' --exclude='*' tools/city/heroes "$copy/tools/city/"
rsync -a --exclude raw assets/built/city/ground "$copy/assets/built/city/"
rsync -a --exclude '*.mesh' --exclude textures assets/built/city/buildings "$copy/assets/built/city/"
# The lab goes along, so that machines can test exactly what people play: npm run lab -- 01 --game $port
rsync -a tools/lab "$copy/tools/"
rsync -a tests/missions "$copy/tests/"
# npm run server serves dist/ of the project. A checkout of one commit needs none.
[ ! -d "$project/.git" ] || rsync -a --delete dist/ "$project/dist/"
fi
cd "$project"
# The real folder and not a link to a link: the checkout of a commit goes away, and the server must be able to start again without it.
ln -s "$(readlink -f "$PWD/node_modules")" "$copy/node_modules"
cd "$copy"
cat > serve.sh <<'KEEP'
#!/bin/sh
# Starts the server again if it ever stops, and says so in the log.
trap 'kill "$child" 2>/dev/null; exit 0' TERM INT
while :; do
  node --experimental-strip-types --no-warnings server/main.ts & child=$!
  wait "$child"; echo "$(date '+%F %T') the server stopped with code $?, starting again"; sleep 1
done
KEEP
trial=$((port + 900))
PORT=$trial HOST=127.0.0.1 node --experimental-strip-types --no-warnings server/main.ts > "$copy/trial.log" 2>&1 & tried=$!
answered=no
for _ in 1 2 3 4 5 6 7 8 9 10; do sleep 1; curl -sf -o /dev/null "http://127.0.0.1:$trial/" && answered=yes && break; done
kill "$tried" 2>/dev/null || true
if [ "$answered" = no ]; then echo "The new build's server doesn't start. The game on port $port is unchanged."; head -20 "$copy/trial.log"; exit 1; fi
old=$(cat "$releases/$port.pid" 2>/dev/null || true)
[ -n "$old" ] && kill "$old" 2>/dev/null || true
# In a session of its own. When the program that called this script ends or starts again, the game goes on.
PORT=$port HOST=127.0.0.1 TRUST_PROXY=1 node -e '
const log = require("fs").openSync("server.log", "w"), child = require("child_process").spawn("sh", ["serve.sh"], { detached: true, stdio: ["ignore", log, log] });
child.unref(); console.log(child.pid);' > "$releases/$port.pid"
echo "$copy" > "$releases/$port.copy"
up=no
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do sleep 1; curl -sf -o /dev/null "http://127.0.0.1:$port/" && up=yes && break; done
[ $up = yes ] && echo "Serving $copy on port $port" || echo "The server on port $port has not answered for 20 seconds. Look at $copy/server.log"
# Whoever installs the game needs every one of its files.
[ $up = no ] || node "$project/tools/pack/whole.mjs" "http://127.0.0.1:$port" || true
ls -d "$releases"/2* | sort -r | tail -n +4 | while read -r stale; do
  grep -qxF "$stale" "$releases"/*.copy || rm -rf "$stale"
done
