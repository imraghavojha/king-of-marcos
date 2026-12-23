#!/bin/sh
# run.sh walk|finish|fixture [slug ...]     run.sh bake <slug ...>: both power states, through heavy.sh, side by side
k=tools/city/heroes/square-kit; tool=$1; shift
n() { node --no-warnings --experimental-strip-types "$@"; }
case $tool in
  walk) for s in "$@"; do n $k/walk.mjs "$s" & done; wait ;;
  bake) for s in "$@"; do for p in on off; do tools/heavy.sh node --no-warnings --experimental-strip-types $k/bake.mjs "$s" $p & done; done; wait ;;
  *) n $k/$tool.mjs "$@" ;;
esac
