#!/bin/sh
# Scratch: the garage judged by the seven kinds of player, one cloud job per seed, all at the same time. zz-garage.sh <name> [seeds…]   Answers: reports/ran/m11/<name>-<seed>.txt
name=$1; shift; [ $# -gt 0 ] || set -- 1 2 3
for s in "$@"; do SEND_POLL=5 tools/cloud/send.sh node --experimental-strip-types --no-warnings tools/lab/zz-garage.ts "$s" > "reports/ran/m11/$name-$s.txt" 2>&1 & sleep 1; done
wait
for s in "$@"; do grep -v '^remote' "reports/ran/m11/$name-$s.txt" | cut -c1-400; done
