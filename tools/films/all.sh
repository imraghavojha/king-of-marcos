#!/bin/sh
# tools/films/all.sh <folder> [mission[:film] ...]   every film of the campaign, or those named, two at a time in the quick line. About half a minute each.
# tools/films/table.mjs <folder> [<folder before>]   counts them afterwards.
out=$1; shift; mkdir -p "$out"
[ $# -gt 0 ] || set -- 01:wake 01:title 02:hazard 02:tray 03:soup 03:caught 04:below 05:still 05:lamp 06:court 06:lights 07:turtle 07:brown 08:playbill 08:page 09:roof 09:brothers 09:down 10:epiphany 10:names 10:string 11:key 11:porch 12:pen 12:roll 13:rain 13:counted 14:printer 14:recoil 14:pins 15:broom 15:stampede 15:holland 16:siege 16:swords 16:lesson 16:beside 16:absent
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'm=${1%%:*}; f=${1#*:}; [ "$f" = "$1" ] && f=; KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/films/meter.ts $m $f --out "$2" --limit 55 > "$2/$m-${f:-all}.txt" 2>&1' _ {} "$out"
