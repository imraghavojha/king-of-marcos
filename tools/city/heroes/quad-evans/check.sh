#!/bin/sh
# Everything that has to hold for one of the three old buildings round the Quad, after its model.py has run:
#   tools/city/heroes/quad-evans/check.sh quad-evans 11.6,18,-0.3 [set to walk without]
# Stages the building in /tmp, compares it with the record in before.json, looks for curtains, walks it with doors open, shut and without its
# set, and walks with the game's own movement: the routes of walks.json as they are, with quad-kit/walk.ts and every shut door
# shut, and those of through.json with the doors broken, because they lead through one; there, on a route whose name begins with "hop", the
# player goes bent and jumps now and then.
cd "$(dirname "$0")/../../../.." || exit 1
slug=$1; from=$2; set_=$3; here=tools/city/heroes; export GAME_ROOT="/tmp/st-${slug#quad-}"; run="node --experimental-strip-types --no-warnings"; out=$(mktemp -d)
$run $here/quad-kit/stage.ts "$slug" || exit 1
node --test --experimental-strip-types --no-warnings --test-name-pattern "$slug" $here/quad-evans/places.test.ts > "$out/1 record" 2>&1 &
$run $here/landmark-supple/curtains.ts "$slug" > "$out/2 curtains" 2>&1 &
$here/science-kit/walk.sh "$slug" "$from" > "$out/3 doors open" 2>&1 &
$here/science-kit/walk.sh "$slug" "$from" --shut > "$out/4 doors shut" 2>&1 &
if [ -n "$set_" ]; then $here/science-kit/walk.sh "$slug" "$from" --without "$set_" > "$out/5 without $set_" 2>&1 & fi
(repo=$PWD; cd "$GAME_ROOT" && $run "$repo/$here/quad-kit/walk.ts" "$slug") > "$out/6 routes, doors shut" 2>&1 &
if [ -f "$here/$slug/through.json" ]; then
  way=$here/quad-kit/.open-$slug.ts; sed "s/walks\.json/through.json/g; s/buttons: 0/buttons: name.startsWith('hop') ? (seq % 24 < 3 ? 4 : 16) : 0/; s|^  for (const \[name, points\]|  g.world.boxes.forEach((b, i) => { if (b.panel.kind === 'door') g.world.hp[i] = 0; }); g.world.revision++;\n&|" $here/quad-kit/walk.ts > "$way"
  (repo=$PWD; cd "$GAME_ROOT" && $run "$repo/$way" "$slug") > "$out/7 routes through doors" 2>&1 &
fi
SLUG=$slug $run $here/landmark-supple/falls.ts . 2>&1 | head -1 > "$out/8 names" &
wait; rm -f "${way:-/nonexistent}"
for f in "$out"/*; do echo "== $(basename "$f")"; grep -E "^not ok|^# (pass|fail)|^[^#o ]|^ +(windows|the others)|error|ok  " "$f" | grep -v "^TAP\|^1\.\."; done; rm -r "$out"
