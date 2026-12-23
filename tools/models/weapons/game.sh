#!/bin/sh
# game.sh <folder> '[{"name":"a","id":"pistol","az":90,"hour":8,"weather":"clear"}, ...]'   close views in the real renderer
cd "$(dirname "$0")/../../.."
mkdir -p "$1"
node -e '
const [dir, list] = process.argv.slice(1), boot = require("fs").readFileSync("tools/models/weapons/game.js", "utf8");
const shots = JSON.parse(list).map(({ name, id, ...o }, i) => ({ out: `${dir}/${name}.png`, eval: (i ? "" : boot) + `;await window.gun(${JSON.stringify(id)}, ${JSON.stringify(o)});`, wait: i ? 700 : 3000 }));
require("fs").writeFileSync(dir + "/shots.json", JSON.stringify(shots));' "$1" "$2"
node tools/bench/shot.mjs --query 'only=render,terrain' --size "${SIZE:-1200x700}" --shots "$1/shots.json"
