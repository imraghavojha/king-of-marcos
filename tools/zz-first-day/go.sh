#!/bin/bash
# Scratch: several jobs at once in the cloud. go.sh name command -- name command ...
O=tools/zz-first-day/out; mkdir -p $O; name=""; cmd=()
fire() { [ -n "$name" ] && tools/cloud/send.sh "${cmd[@]}" > "$O/$name.txt" 2>&1 & }
for a in "$@"; do if [ "$a" = "//" ]; then fire; name=""; cmd=(); elif [ -z "$name" ]; then name=$a; elif [ "$a" = "TS" ]; then cmd+=(node --experimental-strip-types --no-warnings); else cmd+=("$a"); fi; done
fire; wait
