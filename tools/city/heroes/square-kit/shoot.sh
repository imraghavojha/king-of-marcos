#!/bin/sh
# Pictures of the private square: sh shoot.sh shots.json [extra query]
export GAME_ROOT="$PWD/refs/shots/square/game" GAME_CACHE="$PWD/refs/shots/square/cache"
node tools/bench/shot.mjs --query "only=render,terrain,buildings,vegetation&play&mission=walk:-172,-27,765&tier=low&day=10&$2" --shots "$1"
