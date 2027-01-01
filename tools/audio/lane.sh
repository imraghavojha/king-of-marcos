#!/bin/sh
# One sound model at a time on this Mac, first come first served: tools/audio/lane.sh python generate.py …
# A model on the graphics chip takes it from the pictures of everybody else. Load it once, make many takes, twenty minutes at most, then let the next one in.
line=/tmp/king-of-marcos-model.line lane=/tmp/king-of-marcos-model; mkdir -p "$line"
me="$line/$(date +%s)_$$"; : > "$me"
trap 'rm -f "$me"' EXIT; trap 'exit 130' INT TERM HUP
while :; do
  first=
  for place in "$line"/*; do if kill -0 "${place##*_}" 2>/dev/null; then first=$place; break; else rm -f "$place"; fi; done
  [ "$first" = "$me" ] && mkdir "$lane" 2>/dev/null && break
  owner=; read -r owner 2>/dev/null < "$lane/pid"; [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && rm -rf "$lane"
  [ -f "$me" ] || : > "$me"
  sleep 2
done
echo $$ > "$lane/pid"; rm -f "$me"; trap 'rm -rf "$lane"' EXIT
nice -n 10 "$@"
