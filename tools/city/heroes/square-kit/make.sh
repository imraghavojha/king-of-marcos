#!/bin/sh
# Models and compiles the named heroes, three at a time. Plain Python and Node: a few seconds each, so no heavy.sh slot.
# sh tools/city/heroes/square-kit/make.sh courthouse square-nw
export PYTHONDONTWRITEBYTECODE=1
if [ "$1" = one ]; then
  nice -n 10 python3 "tools/city/heroes/$2/model.py" > "refs/shots/square/$2.log" 2>&1 || { echo "$2 model failed"; tail -9 "refs/shots/square/$2.log"; exit 1; }
  cat "refs/shots/square/$2.log"
  nice -n 10 node --no-warnings --experimental-strip-types tools/city/buildings/hero.ts build "$2" 2>&1 | cut -c1-700 | grep -v "^ *at " | head -12
else
  printf '%s\n' "$@" | xargs -P 3 -n 1 sh "$0" one
fi
