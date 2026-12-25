#!/bin/zsh
# The dark hall of mission 6 from the stand, six moments, four of them with the light of a shot. One place in the picture line.
cd "${0:A:h}/../../.."
for try in 1 2 3; do
  node tools/bench/shot.mjs --query "lab&play&mission=06-home-court&act=dark&tier=medium" --size 1280x720 --shots reports/handoff/level-engine/shots.json > reports/handoff/level-engine/pictures.txt 2>&1 && break
done
echo "code $?" >> reports/handoff/level-engine/pictures.txt
