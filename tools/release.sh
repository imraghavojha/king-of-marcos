#!/bin/sh
# Builds the game and serves a frozen copy of it, so that later edits and rebuilds cannot reach people who are playing.
# tools/release.sh [port]     Copies live in ~/.cache/kingofmarcos/releases. The newest three and those being served are kept.
# Every port has its own server, so a trial build on another port leaves the game on 8080 alone.
# The new server has to answer on a spare port before the old one is stopped. If it doesn't, nothing changes for anyone.
set -e
cd "$(dirname "$0")/.."
# Reports from the lab stay in the project, not in the copy.
export LAB_REPORTS="$PWD/reports"
port=${1:-8080} releases="$HOME/.cache/kingofmarcos/releases"
copy="$releases/$(date +%Y%m%d-%H%M%S)"
node tools/pack/build.mjs
mkdir -p "$copy/assets/built/city" "$copy/assets/built/vehicles" "$copy/tools/city"
cp assets/built/vehicles/parked.json "$copy/assets/built/vehicles/"
rsync -a dist src server content package.json "$copy/"
# The simulation and the missions read a few tables and functions that live with the hero buildings.
rsync -a --prune-empty-dirs --include='*/' --include='*.json' --include='*.mjs' --include='*.js' --include='*.ts' --exclude='*' tools/city/heroes "$copy/tools/city/"
rsync -a --exclude raw assets/built/city/ground "$copy/assets/built/city/"
rsync -a --exclude '*.mesh' --exclude textures assets/built/city/buildings "$copy/assets/built/city/"
# The lab goes along, so that machines can test exactly what people play: npm run lab -- 01 --game $port
mkdir -p "$copy/tests/missions"
rsync -a tools/lab "$copy/tools/"
cp tests/missions/opening-pilot.ts tests/missions/b-path.ts "$copy/tests/missions/"
ln -s "$PWD/node_modules" "$copy/node_modules"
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
PORT=$port HOST=127.0.0.1 TRUST_PROXY=1 nohup sh serve.sh > "$copy/server.log" 2>&1 &
echo $! > "$releases/$port.pid"
echo "$copy" > "$releases/$port.copy"
sleep 2
curl -sf -o /dev/null "http://127.0.0.1:$port/" && echo "Serving $copy on port $port"
ls -d "$releases"/2* | sort -r | tail -n +4 | while read -r stale; do
  grep -qxF "$stale" "$releases"/*.copy || rm -rf "$stale"
done
