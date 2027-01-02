#!/bin/sh
# tools/films/all.sh <folder> [mission[:film[+film]] ...]   every film of the campaign, or those named, two at a time in the quick line. About half a minute each.
# node tools/films/table.mjs <folder> [<folder before>] [--long]   counts them afterwards.
out=$1; shift; mkdir -p "$out"
[ $# -gt 0 ] || set -- 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16:siege+swords 16:lesson+beside+absent
printf '%s\n' "$@" | xargs -P "${PLACES:-2}" -I{} sh -c 'm=${1%%:*}; f=${1#"$m"}; f=$(echo "${f#:}" | tr + " "); KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/films/meter.ts $m $f --out "$2" --limit 57 > "$2/$1.txt" 2>&1' _ {} "$out"
