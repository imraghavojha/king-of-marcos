#!/bin/zsh
# Collects the answers of my cloud runs, each into its own file here; writes "code <n>" as the last line of each.
cd "${0:A:h}/../../.."
get() { SEND_WAIT=120 tools/cloud/send.sh --fetch $2 > reports/handoff/level-engine/$1.txt 2>&1; echo "code $?" >> reports/handoff/level-engine/$1.txt; }
get neighbour-next 1224-172203-71134 &
get eight-who 1224-172301-89591 &
get eight-alone 1224-172235-83256 &
get eight-four 1224-172235-83248 &
get eight-moments 1224-172235-83251 &
wait
