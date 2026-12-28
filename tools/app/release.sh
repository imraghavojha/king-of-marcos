#!/bin/bash
# Run from anywhere on the build Mac. Argument 1 is either the source tree or its dist directory.
set -eu
K="$HOME/.cache/kingofmarcos"
tree=$(cd "${1:?Give the source tree or its dist folder}" && pwd)
input=(--from-source)
if [ "${tree##*/}" = dist ]; then tree="${tree%/dist}"; input=(--from-dist); fi
[ -f "$tree/tools/app/release.mjs" ] || { echo 'A full tree is needed for the local server.'; exit 1; }
[ "$(cat "$K/guard/disk")" != full ] && [ "$(cat "$K/guard/level")" -lt 3 ] || { echo 'The disk or power guard is active'; exit 1; }
zips=("$HOME"/Library/Caches/electron/*/electron-v45.8.2-darwin-arm64.zip)
[ -f "${zips[0]}" ] || { echo 'Cached Electron 45.8.2 binaries missing'; exit 1; }
exec nice -n 5 "$HOME/.nvm/versions/node/v24.21.0/bin/node" --no-warnings "$tree/tools/app/release.mjs" --to "${2:-$K/app/out}" "${input[@]}" --for "${3:-mac-arm64,windows-x64,linux-x64}" --modules "$K/app/node_modules" --checked "$K/app/checked" --electron-zips "$(dirname "${zips[0]}")"
