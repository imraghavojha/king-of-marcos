#!/bin/sh
# Runs one CPU-heavy job at low priority, at most three at a time across everyone on this machine.
# tools/heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 --python model.py
# When the battery runs low, tools/guard lowers the number, and at 5% nothing new starts until it has recovered.
# A test run starts one process per core on its own, and three of them at once choke every film. Two each are enough.
case " $* " in *" --test-concurrency"*) ;; *" --test "*) case $1 in node|*/node) node=$1; shift; set -- "$node" --test-concurrency=2 "$@";; esac;; esac
slots=/tmp/king-of-marcos-heavy
guard="$HOME/.cache/kingofmarcos/guard"
mkdir -p "$slots"
told=
while :; do
  case $(cat "$guard/level" 2>/dev/null) in 1) open="1 2";; 2) open="1";; 3|4) open="";; *) open="1 2 3";; esac
  [ "$(cat "$guard/disk" 2>/dev/null)" = full ] && open=""
  # Memory short (2 = macOS warns, 4 = critical): what runs goes on, nothing new starts. On 24 December this Mac went down because of it.
  [ "$(sysctl -n kern.memorystatus_vm_pressure_level 2>/dev/null || echo 1)" -ge 2 ] && open=""
  # A weak charger and an empty battery: the system puts four of the ten cores to sleep. Then one job less.
  [ "$open" = "1 2 3" ] && [ "$(sysctl -n kern.sched_recommended_cores 2>/dev/null | awk '{ for (n = 0; $1 >= 1; $1 = int($1 / 2)) n += $1 % 2; print n }')" = 6 ] && open="1 2"
  if [ -z "$open" ] && [ -z "$told" ]; then echo "Waiting: the battery, the memory or the free space of this Mac is too low (tools/guard/README.md). The job starts by itself." >&2; told=1; fi
  for n in $open; do
    slot="$slots/$n"
    owner=$(cat "$slot/pid" 2>/dev/null)
    # A slot whose job died without cleaning up is free again.
    [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && rm -rf "$slot"
    if mkdir "$slot" 2>/dev/null; then
      echo $$ > "$slot/pid"
      trap 'rm -rf "$slot"' EXIT
      trap 'exit 130' INT TERM
      node "$(dirname "$0")/owner.mjs" "$@" <&0 &
      job=$!
      trap 'kill -TERM "$job" 2>/dev/null; wait "$job"; exit 130' INT TERM HUP
      wait "$job"
      exit $?
    fi
  done
  [ -n "$open" ] && sleep 1 || sleep 15
done
