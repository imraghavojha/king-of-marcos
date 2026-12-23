#!/bin/sh
# Records in the background and tries again while other people's changes do not load.
# nohup tests/missions/m1/film.sh dawn --who good --seed 1 --limit 620 > /dev/null 2>&1 &
cd "$(dirname "$0")/../../.." || exit 1
tag=$1; shift; log=/tmp/m1-film-$tag.log; : > "$log"
for try in 1 2 3 4 5 6 7 8; do
  echo "== try $try" >> "$log"
  node tests/missions/m1/record.mjs --tag "$tag" "$@" >> "$log" 2>&1 && grep -q SAVED "$log" && exit 0
  sleep 45
done
