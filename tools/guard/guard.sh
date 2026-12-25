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
# Memory. tools/heavy.sh and the picture queue start nothing new while macOS warns. Git clean-ups that start each other are ended:
# more than fifty at once took all 64 GB on 24 December. Ending one loses nothing, git only throws its half-written pack away.
pressure=$(/usr/sbin/sysctl -n kern.memorystatus_vm_pressure_level 2>/dev/null || echo 1)
cleaning=$(/usr/bin/pgrep -f 'git-core/git (repack|maintenance run)' | /usr/bin/wc -l | /usr/bin/tr -d ' ')
if [ "$cleaning" -gt 4 ] || { [ "$pressure" -ge 4 ] && [ "$cleaning" -gt 0 ]; }; then
  /usr/bin/pkill -f 'git-core/git maintenance run'; /usr/bin/pkill -f 'git-core/git repack'; /usr/bin/pkill -f 'git-core/git pack-objects --local'
  echo "$(date '+%F %T') ended $cleaning git clean-ups, memory pressure $pressure" >> "$home/guard.log"
elif [ "$pressure" -ge 2 ]; then echo "$(date '+%F %T') memory pressure $pressure: $(/bin/ps -Ao rss=,comm= | /usr/bin/sort -rn | /usr/bin/head -3 | /usr/bin/awk '{printf "%.1f GB %s; ", $1/1048576, $2}')" >> "$home/guard.log"; fi
# Tests and simulations that somebody started past tools/heavy.sh give way to films and to the agents.
/bin/ps -Ao pid=,nice=,command= | /usr/bin/awk '$2 < 10 && ($3 ~ /(^|\/)node$/ || /\/tsc( |$)/) && !/run\.ts (film|judge)|serve|tests\/net\/server/ && (/--test |\.test\.ts|tools\/lab\/|\/tmp\/[^ ]*\.(m?ts|mjs)|\/tsc( |$)/) { print $1 }' | /usr/bin/xargs /usr/bin/renice 12 -p > /dev/null 2>&1
if [ -z "$(/usr/bin/find "$home/storage.stamp" -mmin -30 2>/dev/null)" ]; then touch "$home/storage.stamp"; "$node" "$here/guard.mjs" storage >> "$home/guard.log" 2>&1; fi
exit 0
