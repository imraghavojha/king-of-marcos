#!/bin/sh
# One tick of the battery and storage guard. macOS starts it every minute (see README.md); nothing stays running in between.
# The usual tick only reads the battery and ends within a few milliseconds. guard.mjs does the rest when something has to be done.
home="$HOME/.cache/kingofmarcos/guard"; here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$home"
percent=$(/usr/bin/pmset -g batt | /usr/bin/grep -o '[0-9]*%' | /usr/bin/head -1 | /usr/bin/tr -d %)
level=$(cat "$home/level" 2>/dev/null || echo 0)
[ -n "$percent" ] && echo "$(date '+%F %T'),$percent,$level" >> "$home/battery.csv"
node=/opt/homebrew/bin/node; [ -x "$node" ] || node=$(command -v node)
if [ "${percent:-100}" -lt 10 ] || [ "$level" != 0 ]; then "$node" "$here/guard.mjs" battery "${percent:-100}" >> "$home/guard.log" 2>&1; fi
if [ -z "$(/usr/bin/find "$home/storage.stamp" -mmin -30 2>/dev/null)" ]; then touch "$home/storage.stamp"; "$node" "$here/guard.mjs" storage >> "$home/guard.log" 2>&1; fi
exit 0
