#!/bin/sh
# tools/films/play.sh <folder> [mission:act[:seconds] ...]   the scripted sequences during play, two at a time in the quick line, under a minute each.
out=$1; shift; mkdir -p "$out"
[ $# -gt 0 ] || set -- 01:home:60 01:run:60 02:out:60 03:supper:60 04:Below:50 "04:The bowl:60" 07:water:60 08:play:50 08:death:60 08:fall:50 09:lean:60 10:houses:50 10:power:40 10:star:60 11:chase:50 11:ride:50 12:fire:60 13:tower:60 14:site:60 14:forge:60 16:breach:60 16:king:60
printf '%s\n' "$@" | xargs -P "${PLACES:-2}" -I{} sh -c 'm=${1%%:*}; r=${1#*:}; a=${r%%:*}; s=${r#*:}; [ "$s" = "$r" ] && s=60; KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/films/play.ts $m "$a" --seconds $s --out "$2" --limit 54 > "$2/$m-$a.txt" 2>&1' _ {} "$out"
