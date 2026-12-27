#!/usr/bin/env bash
# On the Mac, for the coordinator: packs what git leaves out and cloud machines need, and puts it into a release of this private repository.
#   tools/cloud/pack.sh <folder for the archives> [--publish]      then commit inputs.json
#   ONLY='core meshes models' tools/cloud/pack.sh ...               only these, the others stay as they are
# Nothing from refs/ or data/raw goes in. Every pack is a new release, so machines that are running keep theirs.
set -euo pipefail
cd "$(dirname "$0")/../.."
out=$1 publish=${2:-} release=cloud-inputs-$(date +%m%d-%H%M)
export COPYFILE_DISABLE=1; mkdir -p "$out"; lists=$(mktemp -d); trap 'rm -rf "$lists"' EXIT
city=assets/built/city
{ find data/geo $city/ground $city/buildings/tiles assets/built/characters/players assets/built/characters/people assets/built/characters/army assets/built/probes assets/built/vehicles -type f; echo $city/buildings/index.json; find $city/buildings/heroes -type f ! -name '*.mesh'; } | grep -vE '/raw/|\.DS_Store|/\.' | sort > "$lists/core"
find $city/buildings/heroes -type f -name '*.mesh' | sort > "$lists/meshes"
ls tools/city/heroes/*/model.glb | sort > "$lists/models"
# The furniture of the Arba flats. The game itself asks for these three, so every copy needs them, not only one that builds the city.
ls tools/city/heroes/arba-props/{library,colour,surface}.bin > "$lists/arba"
# What only somebody needs who wants to see the game: walls, plants, weapons, the lean renderer, the picture of the menu. 600 MB, so it is not in the plain setup.
find $city/buildings/textures assets/built/vegetation assets/built/weapons assets/built/lean assets/built/menu -type f ! -name '.*' ! -name '*.mp4' | sort > "$lists/play"
# The army's build cache: the free MakeHuman body, joints, heads, and the finished parts. ARMY_CACHE says where it is.
mkdir -p data/army; [ -z "${ARMY_CACHE:-}" ] || rsync -a --delete --exclude packed --exclude '.*' "$ARMY_CACHE/" data/army/
find data/army -type f | sort > "$lists/army"
# The only thing from data/raw: our own vehicle meshes before the last step, and the free wood textures.
find data/raw/vehicles/mesh data/raw/vehicles/wood -type f ! -name '.*' | sort > "$lists/vehicles"
find assets/built/audio -type f ! -name '.*' | sort > "$lists/audio"
if grep -hE '^(refs|data/raw)/|\.(heic|mov|mp4)$' "$lists"/* | grep -v '^data/raw/vehicles/'; then echo "That must not leave this Mac."; exit 1; fi
for k in ${ONLY:-core meshes arba models audio army vehicles play}; do
  tools/heavy.sh sh -c "tar --no-mac-metadata --no-xattrs --uid 0 --gid 0 --uname '' --gname '' -cf - -T '$lists/$k' | zstd -9 -T2 -q -f -o '$out/$k.tar.zst'"
done
[ -f "$out/blender-5.3.1-linux-x64.tar.xz" ] || curl -fsSL -o "$out/blender-5.3.1-linux-x64.tar.xz" https://download.blender.org/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz
node - "$out" "$release" <<'JS'
const fs = require('fs'), crypto = require('crypto'), [, , out, release] = process.argv;
const old = fs.existsSync('tools/cloud/inputs.json') ? JSON.parse(fs.readFileSync('tools/cloud/inputs.json')) : { files: {} }, up = [];
const files = Object.fromEntries(Object.entries({ core: 'core.tar.zst', meshes: 'meshes.tar.zst', arba: 'arba.tar.zst', models: 'models.tar.zst', audio: 'audio.tar.zst', army: 'army.tar.zst', vehicles: 'vehicles.tar.zst', play: 'play.tar.zst', blender: 'blender-5.3.1-linux-x64.tar.xz' }).map(([k, name]) => {
  // Not asked for this time: it stays as it was.
  if (process.env.ONLY && !process.env.ONLY.split(' ').includes(k)) return [k, old.files[k]];
  const data = fs.readFileSync(`${out}/${name}`), sha256 = crypto.createHash('sha256').update(data).digest('hex'), was = old.files[k];
  // What has not changed stays in the release it is in.
  const same = was?.sha256 === sha256; if (!same) up.push(`${out}/${name}`);
  return [k, { name, bytes: data.length, sha256, release: same ? was.release ?? old.release : release }]; }).filter(([, x]) => x));
// What a machine shows before every job (head.mjs). They all lie in core, so they only change when core is packed.
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(`assets/built/${f}`)).digest('hex').slice(0, 8), kept = process.env.ONLY && !process.env.ONLY.split(' ').includes('core');
const sums = kept ? old.sums : Object.fromEntries(['characters/players/motion.bin', 'characters/people/motion.bin', 'characters/players/raghav.bin.gz', 'characters/players/raghav_home.bin.gz', 'city/ground/height.bin', 'city/buildings/index.json'].map((f) => [`assets/built/${f}`, md5(f)]));
fs.writeFileSync('tools/cloud/inputs.json', JSON.stringify({ files, sums }, null, 1) + '\n'); fs.writeFileSync(`${out}/upload.txt`, up.join('\n') + (up.length ? '\n' : '')); console.log(files);
JS
[ "$publish" = --publish ] || { echo "Packed for $release, not published."; exit 0; }
[ "$(gh repo view --json isPrivate --jq .isPrivate)" = true ] || { echo "The repository is not private. Nothing was uploaded."; exit 1; }
[ -s "$out/upload.txt" ] || { echo "Nothing has changed."; exit 0; }
# One archive at a time: a dropped connection then costs one file, not the release.
gh release create "$release" --target build --prerelease --title "Built inputs for cloud machines" --notes "Generated files that git leaves out. Fetched by tools/cloud/setup.sh."
while read -r f; do for n in 1 2 3 4 5; do gh release upload "$release" "$f" --clobber && break; sleep 15; done; done < "$out/upload.txt"
gh release view "$release" --json assets --jq '.assets[] | .name + " " + (.size | tostring)'
