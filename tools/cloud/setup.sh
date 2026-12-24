#!/usr/bin/env bash
# Turns a fresh cloud machine (Ubuntu, a clone of this repository) into a working copy, and checks it.
#   tools/cloud/setup.sh             simulation, lab, tests, content, code, campus models that are plain Python
#   tools/cloud/setup.sh --models    also the model sources of all hero buildings, for a full build of the city
#   tools/cloud/setup.sh --audio     also all finished sounds, voices and music
#   tools/cloud/setup.sh --army      also Blender and the soldiers' build cache, in data/army: export ARMY_CACHE=$PWD/data/army
#   tools/cloud/setup.sh --vehicles  also Blender, zsh and the vehicles' raw meshes
#   tools/cloud/setup.sh --blender   also Blender, for scripts that import bpy
#   tools/cloud/setup.sh --play      also everything one needs to see and hear the game: walls, plants, weapons, sound
#   --no-check                       leaves out the checks at the end
# Run it again at any time: what is there already is kept. Written for README.md in this folder.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ "$(uname)" = Linux ] || { echo "This is for cloud machines. On the Mac everything is here already."; exit 1; }
want=(core meshes arba) blender=no check=yes
for a in "$@"; do case $a in --models) want+=(models);; --audio) want+=(audio);; --play) want+=(audio play);; --vehicles) blender=yes; want+=(vehicles blender);; --army) blender=yes; want+=(army blender);; --blender) blender=yes; want+=(blender);; --no-check) check=no;; *) echo "unknown: $a"; exit 2;; esac; done
# A pack that this commit's list does not know yet is no reason to stop.
known=(); for k in "${want[@]}"; do if grep -q "\"$k\": {" tools/cloud/inputs.json; then known+=("$k"); else echo "no pack \"$k\" in inputs.json yet, going on without it"; fi; done; want=("${known[@]}")
began=$SECONDS logs=$(mktemp -d) sudo=; [ "$(id -u)" = 0 ] || sudo=sudo
say() { echo "[$((SECONDS - began)) s] $*"; }

node -e 'const [a, b] = process.versions.node.split(".").map(Number); if (a < 22 || (a === 22 && b < 18)) { console.error("Node 22.18 or newer is needed, this is " + process.version); process.exit(1); }'

# Files that belong on the Mac or in the release never go into a commit from here.
for line in '*.glb' 'data/' 'node_modules' 'reports/' '.cloud-*'; do grep -qxF "$line" "$(git rev-parse --git-path info/exclude)" 2>/dev/null || echo "$line" >> "$(git rev-parse --git-path info/exclude)"; done

system() {
  local need=()
  for t in rsync zstd xz curl zsh; do command -v $t > /dev/null || need+=(${t/#xz/xz-utils}); done
  [ $blender = no ] || need+=(libx11-6 libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libice6 libgl1 libegl1)
  [ ${#need[@]} = 0 ] || { $sudo apt-get update -qq; DEBIAN_FRONTEND=noninteractive $sudo apt-get install -y -qq --no-install-recommends "${need[@]}"; }
}
packages() { [ -f node_modules/.package-lock.json ] && [ node_modules/.package-lock.json -nt package-lock.json ] || PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund --loglevel=error; }
python() { python3 -c 'import numpy, PIL, scipy, shapely' 2> /dev/null || python3 -m pip install -q --break-system-packages numpy pillow scipy shapely; }

# owner/name from the remote, whatever stands in front of it: cloud machines reach GitHub through a proxy.
repo=${KOM_REPOSITORY:-$(git remote get-url origin | sed -E 's#\.git/?$##; s#/$##; s#^.*[:/]([^/:]+/[^/]+)$#\1#')}
field() { node -p 'const f = require("./tools/cloud/inputs.json"); const x = f.files[process.argv[1]]; process.argv[2] === "release" ? x.release ?? f.release : x[process.argv[2]]' "$1" "$2"; }
have() { [ "$(cat ".cloud-$1" 2> /dev/null)" = "$(field "$1" sha256)" ]; }
fetch() {
  local key=$1 name sum id file n
  have "$key" && return
  name=$(field "$key" name) sum=$(field "$key" sha256) file=${KOM_INPUTS:-/tmp/kom-inputs}/$name
  mkdir -p "$(dirname "$file")"
  for n in 1 2 3 4; do
    [ -f "$file" ] && echo "$sum  $file" | sha256sum -c --status && return
    id=$(gh api "repos/$repo/releases/tags/$(field "$key" release)" --jq ".assets[] | select(.name == \"$name\") | .id") &&
      gh api -H 'Accept: application/octet-stream' "repos/$repo/releases/assets/$id" > "$file" || true
    echo "$sum  $file" | sha256sum -c --status && return
    echo "$name: attempt $n did not work"; sleep $((n * 3))
  done
  echo "$name could not be fetched from the release $(field "$key" release)"; return 1
}

jobs=() names=()
start() { local label=$1; shift; "$@" > "$logs/$label" 2>&1 & jobs+=($!); names+=("$label"); }
finish() { local bad=0 i; for i in "${!jobs[@]}"; do wait "${jobs[$i]}" || { bad=1; echo "--- ${names[$i]} failed:"; tail -15 "$logs/${names[$i]}"; }; done; jobs=() names=(); [ $bad = 0 ]; }

start system system; start packages packages; start python python
for k in "${want[@]}"; do start "get-$k" fetch "$k"; done
finish || exit 1
say "programs, packages and inputs are here"

unpack() {
  have "$1" && return
  local file=${KOM_INPUTS:-/tmp/kom-inputs}/$(field "$1" name)
  if [ "$1" = blender ]; then $sudo mkdir -p /opt/blender; $sudo tar -xJf "$file" -C /opt/blender --strip-components=1
  else zstd -dc "$file" | tar -xf - --no-same-owner; fi
  field "$1" sha256 > ".cloud-$1"; rm -f "$file"
}
for k in "${want[@]}"; do start "unpack-$k" unpack "$k"; done
finish || exit 1
if [ $blender = yes ]; then
  # Every script names the program where it is on the Mac.
  $sudo mkdir -p /Applications/Blender.app/Contents/MacOS; $sudo ln -sf /opt/blender/blender /Applications/Blender.app/Contents/MacOS/Blender
  /Applications/Blender.app/Contents/MacOS/Blender --version | head -1
fi
say "unpacked: $(du -sh assets/built | cut -f1) of built files"
# Files that the game asks for and that nobody has put anywhere: better known now than by somebody who plays.
# Without --play the walls, plants, weapons and sounds are not here, and nobody needs them for the simulation.
if [[ " ${want[*]} " == *" play "* ]]; then node tools/cloud/asked.mjs || echo "Tell the coordinator in STATUS.md, under Needs from others."; fi
[ $check = yes ] || exit 0

quick() { node --test --experimental-strip-types --no-warnings 'tests/sim/*.test.ts'; }
lab() {
  # Its exit code says whether the mission has faults. Here only the machine is checked: a run without games proves nothing.
  npm run --silent lab -- 01 > "$logs/lab-text" 2>&1 || true
  cat "$logs/lab-text"; grep -qE '^control +1 of 1' "$logs/lab-text"
}
start types npx tsc --noEmit; start tests quick
finish && ok=yes || ok=no
start lab lab; finish || ok=no
sed -n '/^player/,$p' "$logs/lab-text" 2> /dev/null || true
[ $ok = yes ] && say "Ready." || { say "NOT READY: see above. Report it in STATUS.md, with the lines that failed."; exit 1; }
