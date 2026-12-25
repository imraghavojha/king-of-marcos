#!/bin/zsh
# collect.sh <list of "name id">: each answer into <name>.txt here, last line "code <n>". A git login that fails for a moment is tried again.
cd "${0:A:h}/../../.."; H=reports/handoff/level-engine
get() { local code=128 n; for n in 1 2 3 4 5 6; do SEND_WAIT=120 SEND_POLL=40 tools/cloud/send.sh --fetch $2 > $H/$1.txt 2>&1; code=$?; [ $code = 128 ] || break; sleep 60; done; echo "code $code" >> $H/$1.txt; }
while read -r name id; do [ -z "$id" ] || get $name $id & done < $1; wait; echo done
