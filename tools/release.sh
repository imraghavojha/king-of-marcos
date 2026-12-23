#!/bin/sh
# Builds the game and serves a frozen copy of it, so that later edits and rebuilds cannot reach people who are playing.
# tools/release.sh [port]     Copies live in ~/.cache/kingofmarcos/releases; the newest three are kept.
set -e
cd "$(dirname "$0")/.."
port=${1:-8080} releases="$HOME/.cache/kingofmarcos/releases"
copy="$releases/$(date +%Y%m%d-%H%M%S)"
node tools/pack/build.mjs
mkdir -p "$copy/assets/built/city" "$copy/assets/built/vehicles"
cp assets/built/vehicles/parked.json "$copy/assets/built/vehicles/"
rsync -a dist src server content package.json "$copy/"
rsync -a --exclude raw assets/built/city/ground "$copy/assets/built/city/"
rsync -a --exclude '*.mesh' --exclude textures assets/built/city/buildings "$copy/assets/built/city/"
ln -s "$PWD/node_modules" "$copy/node_modules"
old=$(cat "$releases/server.pid" 2>/dev/null || true)
[ -n "$old" ] && kill "$old" 2>/dev/null || true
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
PORT=$port HOST=127.0.0.1 TRUST_PROXY=1 nohup sh serve.sh > "$copy/server.log" 2>&1 &
echo $! > "$releases/server.pid"
sleep 2
curl -sf -o /dev/null "http://127.0.0.1:$port/" && echo "Serving $copy on port $port"
ls -d "$releases"/2* | sort -r | tail -n +4 | while read -r stale; do rm -rf "$stale"; done
