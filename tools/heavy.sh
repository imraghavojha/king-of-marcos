#!/bin/sh
# Runs one CPU-heavy job at low priority, first come first served, one at a time across everyone on this machine.
# tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tests/sim/boards.test.ts
# A test run gets two workers. The number of jobs is in /tmp/king-of-marcos-cpu.jobs (1 without that file). Only the lead writes it, after looking at memory,
# swap and load (docs/STATE.md). When battery, memory or space run low, tools/guard lowers it further.
case " $* " in *" --test-concurrency"*) ;; *" --test "*) case $1 in node|*/node) node=$1; shift; set -- "$node" --test-concurrency=2 "$@";; esac;; esac
# Play and films wait for the graphics chip by themselves. Waiting there they would hold up every test here.
case " $* " in *tools/play/play.mjs*|*tests/stage/film.mjs*|*tests/stage/film/continuous.mjs*|*tests/core/solo-exit.mjs*) exec "$@";; esac
# Checking the types takes three seconds.
case "$*" in "npm run typecheck"|*tsc\ --noEmit*) exec "$@";; esac
# KOM_QUICK=1: a measurement of a few seconds does not wait behind suites of twenty minutes. Two at a time, on lanes of their own, and it is ended after a minute.
if [ -n "$KOM_QUICK" ]; then
  lane=/tmp/king-of-marcos-quick line=/tmp/king-of-marcos-quick.line; mkdir -p "$line"
  me="$line/${KOM_FIRST:+0}$(date +%s)_$$"; : > "$me"
  trap 'rm -f "$me"' EXIT; trap 'exit 130' INT TERM HUP
  # Whoever came first goes first here too: who asked at the right moment used to win, and others waited for ten minutes.
  while :; do
    first=
    for place in "$line"/*; do if kill -0 "${place##*_}" 2>/dev/null; then first=$place; break; else rm -f "$place"; fi; done
    # Two lanes: with twenty-five short checks in one line everybody waited for half an hour (31 December).
    if [ "$first" = "$me" ]; then
      mkdir "$lane" 2>/dev/null && break
      mkdir "${lane}2" 2>/dev/null && { lane=${lane}2; break; }
    fi
    [ -f "$me" ] || : > "$me"
    for l in "$lane" "${lane}2"; do owner=$(cat "$l/pid" 2>/dev/null); [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && rm -rf "$l"; done
    sleep 0.3
  done
  echo $$ > "$lane/pid"; trap 'rm -rf "$lane"' EXIT; rm -f "$me"
  export KOM_TURN=1
  "$@" <&0 &
  job=$!; end=$(($(date +%s) + 60))
  while kill -0 "$job" 2>/dev/null; do
    [ "$(date +%s)" -ge "$end" ] && { kill -TERM "$job"; echo "Ended after a minute: what takes longer goes through the ordinary line (without KOM_QUICK)." >&2; break; }
    sleep 0.2
  done
  wait "$job"; exit $?
fi
slots=/tmp/king-of-marcos-heavy
line=/tmp/king-of-marcos-heavy.line
guard="$HOME/.cache/kingofmarcos/guard"
mkdir -p "$slots" "$line"
# KOM_FIRST=1 goes ahead of the others: only for what everybody waits for, a merge above all.
me="$line/${KOM_FIRST:+0}$(date +%s)_$$"
: > "$me"
trap 'rm -f "$me"' EXIT
trap 'exit 130' INT TERM HUP
told=
while :; do
  jobs=$(cat /tmp/king-of-marcos-cpu.jobs 2>/dev/null)
  case ${jobs:-1} in 2) open="1 2";; 3) open="1 2 3";; *) open="1";; esac
  case $(cat "$guard/level" 2>/dev/null) in 2) open="1";; 3|4) open="";; esac
  [ "$(cat "$guard/disk" 2>/dev/null)" = full ] && open=""
  # Memory short (2 = macOS warns, 4 = critical): what runs goes on, nothing new starts. On 24 December this Mac went down because of it.
  [ "$(sysctl -n kern.memorystatus_vm_pressure_level 2>/dev/null || echo 1)" -ge 2 ] && open=""
  # A weak charger and an empty battery: the system puts four of the ten cores to sleep. Then one job less.
  [ "$open" = "1 2 3" ] && [ "$(sysctl -n kern.sched_recommended_cores 2>/dev/null | awk '{ for (n = 0; $1 >= 1; $1 = int($1 / 2)) n += $1 % 2; print n }')" = 6 ] && open="1 2"
  if [ -z "$open" ] && [ -z "$told" ]; then echo "Waiting: the battery, the memory or the free space of this Mac is too low (tools/guard/README.md). The job starts by itself." >&2; told=1; fi
  # Whoever came first goes first. A dead one gives up its place.
  first=
  for place in "$line"/*; do
    if kill -0 "${place##*_}" 2>/dev/null; then first=$place; break; else rm -f "$place"; fi
  done
  [ -n "$first" ] && [ "$first" != "$me" ] && { [ -f "$me" ] || : > "$me"; sleep 1; continue; }
  for n in $open; do
    slot="$slots/$n"
    owner=$(cat "$slot/pid" 2>/dev/null)
    # A slot whose job died without cleaning up is free again.
    [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && rm -rf "$slot"
    if mkdir "$slot" 2>/dev/null; then
      echo $$ > "$slot/pid"
      rm -f "$me"
      trap 'rm -rf "$slot"' EXIT
      # tests/fixtures/legacy-speed.mjs asks for this, so nobody starts a test run past the line by mistake.
      export KOM_TURN=1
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
