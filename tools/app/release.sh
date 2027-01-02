#!/bin/bash
# Run from anywhere on the build Mac. Argument 1 is either the source tree or its dist directory.
set -eu
K="$HOME/.cache/kingofmarcos"
tree=$(cd "${1:?Give the source tree or its dist folder}" && pwd)
input=(--from-source)
if [ "${tree##*/}" = dist ]; then tree="${tree%/dist}"; input=(--from-dist); fi
[ -f "$tree/tools/app/release.mjs" ] || { echo 'A full tree is needed for the local server.'; exit 1; }
# The rule of tools/heavy.sh: nothing new below 15 GB. guard/disk still says "full" at 30, which the owner lifted on 31 December.
[ "$(cat "$K/guard/free")" -ge 15 ] && [ "$(cat "$K/guard/level")" -lt 3 ] || { echo 'The disk or power guard is active'; exit 1; }
zips=("$HOME"/Library/Caches/electron/*/electron-v45.8.2-darwin-arm64.zip)
[ -f "${zips[0]}" ] || { echo 'Cached Electron 45.8.2 binaries missing'; exit 1; }
# What was found clean before is taken along, and what is new is written beside the archives, not into the shared folder.
to="${2:-$HOME/.t3/king-of-marcos-release}"
mkdir -p "$to"
[ -f "$to/.checked" ] || cp "$K/app/checked" "$to/.checked" 2>/dev/null || true
exec nice -n 5 "$HOME/.nvm/versions/node/v24.21.0/bin/node" --no-warnings "$tree/tools/app/release.mjs" --to "$to" "${input[@]}" --for "${3:-mac-arm64,windows-x64,linux-x64}" --modules "$K/app/node_modules" --checked "$to/.checked" --electron-zips "$(dirname "${zips[0]}")" ${KEEP_PACKS:+--keep-packs}
