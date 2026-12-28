#!/bin/sh
# Tree or release directory, tape, output directory, optional query.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
tree=$1
name=$2
out=${3:-rig-films}
node "$here/run.mjs" "$tree" "$name" "$out" "${4:-}"
case "$name" in *.json) name=personal;; esac
"$here/../heavy.sh" node "$here/score.mjs" "$out/$name"
