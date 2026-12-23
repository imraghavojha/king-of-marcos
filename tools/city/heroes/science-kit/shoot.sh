#!/bin/sh
# tools/city/heroes/science-kit/shoot.sh <pass> <slug> [ids ...]   TIER=low|high, GAME_ROOT for a staged copy. Pictures go to refs/shots/science/<pass>.
cd "$(dirname "$0")/../../../.." || exit 1
list=$(python3 tools/city/heroes/science-kit/views.py "$@") || exit 1
GAME_ROOT=${GAME_ROOT:-/tmp/king-of-marcos-science} GAME_CACHE=${GAME_CACHE:-/tmp/king-of-marcos-science-vite} exec node tools/bench/shot.mjs --size 1500x940 \
  --query "only=render,terrain,buildings,vegetation&play&mission=walk:-600,-4,245&hour=14&day=5&weather=clear&tier=${TIER:-high}&seed=1" \
  --eval tools/city/heroes/science-kit/aim.js --shots "$list"
