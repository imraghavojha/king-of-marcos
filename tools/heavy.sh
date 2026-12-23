#!/bin/sh
# Runs one CPU-heavy job at low priority, at most three at a time across everyone on this machine.
# tools/heavy.sh /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 --python model.py
slots=/tmp/king-of-marcos-heavy
mkdir -p "$slots"
while :; do
  for n in 1 2 3; do
    slot="$slots/$n"
    owner=$(cat "$slot/pid" 2>/dev/null)
    # A slot whose job died without cleaning up is free again.
    [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && rm -rf "$slot"
    if mkdir "$slot" 2>/dev/null; then
      echo $$ > "$slot/pid"
      trap 'rm -rf "$slot"' EXIT
      trap 'exit 130' INT TERM
      nice -n 10 "$@"
      exit $?
    fi
  done
  sleep 1
done
