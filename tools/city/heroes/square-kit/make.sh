#!/bin/sh
# Models the named heroes, three at a time, without touching the running city. publish.sh puts them in.
# sh tools/city/heroes/square-kit/make.sh courthouse square-nw
export PYTHONDONTWRITEBYTECODE=1
if [ "$1" = one ]; then
  nice -n 10 python3 "tools/city/heroes/$2/model.py" > "refs/shots/square/$2.log" 2>&1 || { echo "$2 model failed"; tail -9 "refs/shots/square/$2.log"; exit 1; }
  cat "refs/shots/square/$2.log"
  :
else
  printf '%s\n' "$@" | xargs -P 3 -n 1 sh "$0" one
fi
