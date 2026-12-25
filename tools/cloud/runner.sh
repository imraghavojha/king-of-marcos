#!/usr/bin/env bash
# A cloud machine that lends its processors: takes the jobs that tools/cloud/send.sh pushes, runs them, pushes the answers.
#   tools/cloud/runner.sh [minutes]     nine by default, in the foreground, because a machine may fall asleep while something runs in the background.
# Then call it again at once: what is running goes on, nothing is lost. Ends with 4 while there is work, 0 when nothing came in all that time.
# Set the machine up once before: tools/cloud/setup.sh --no-check
set -uo pipefail
main() {
cd "$(dirname "$0")/../.."
root=$PWD remote=${RUN_REMOTE:-origin} home=${RUN_HOME:-$HOME/.cache/kom-run} most=${RUN_JOBS:-3} until=$((SECONDS + ${1:-9} * 60)) did=0 passed=
mkdir -p "$home"
# One of these at a time on a machine.
if ! mkdir "$home.lock" 2> /dev/null; then
  if kill -0 "$(cat "$home.lock/pid" 2> /dev/null)" 2> /dev/null; then echo "Another runner is at work here (process $(cat "$home.lock/pid"))."; exit 2; fi
fi
echo $$ > "$home.lock/pid"; trap 'rm -rf "$home.lock"' EXIT
me() { git -c user.name="${GIT_AUTHOR_NAME:-runner}" -c user.email="${GIT_AUTHOR_EMAIL:-runner@localhost}" "$@"; }

begin() {
  local id=$1 at=$home/$1 dir claim want
  # Only with the packs the job was sent with: on 24 December machines with the houses of the morning answered for the evening.
  want=$(git show "refs/remotes/run/$id:tools/cloud/inputs.json" 2> /dev/null | node -p 'JSON.parse(require("fs").readFileSync(0)).files.core.sha256' 2> /dev/null) || want=
  if [ -n "$want" ] && [ -e "$root/.cloud-core" ] && [ "$want" != "$(cat "$root/.cloud-core")" ]; then echo "$id left for others: it wants other packs. Here: git fetch, checkout of origin/build, tools/cloud/setup.sh --no-check"; passed+="$id"$'\n'; return 0; fi
  # Whoever pushes this name first has the job: a second push of another commit is refused.
  claim=$(me commit-tree "$(git mktree < /dev/null)" -m "$(hostname) $$ $RANDOM $(date +%s%N)")
  git push -q "$remote" "$claim:refs/heads/took/$id" 2> /dev/null || return 0
  mkdir -p "$at/files"; git worktree add -q --detach "$at/tree" "refs/remotes/run/$id" || { echo "Could not be checked out." > "$at/out"; echo 70 > "$at/code"; return 0; }
  for dir in node_modules data assets/built tools/city/heroes/arba-props/library.bin tools/city/heroes/arba-props/colour.bin tools/city/heroes/arba-props/surface.bin; do
    [ -e "$root/$dir" ] && [ ! -e "$at/tree/$dir" ] && { mkdir -p "$(dirname "$at/tree/$dir")"; ln -s "$root/$dir" "$at/tree/$dir"; }
  done
  echo "$(date +%H:%M) $id: $(sed -n 2p "$at/tree/JOB" | cut -c1-140)"
  ( cd "$at/tree"; export OUT_DIR=$at/files CI=1; code=0
    timeout -k 20 "$(sed -n 1p JOB)m" bash -c "$(sed -n 2p JOB)" > "$at/out" 2>&1 < /dev/null || code=$?
    [ $code != 124 ] || echo "Stopped: it took longer than $(sed -n 1p JOB) minutes (SEND_MINUTES)." >> "$at/out"
    echo $code > "$at/code.new"; mv "$at/code.new" "$at/code" ) &
  disown; echo $! > "$at/pid"
}
finish() {
  local id=$1 at=$home/$1 list tree
  # The end of a long talk says what happened.
  tail -c 600000 "$at/out" > "$at/said"
  list=$(printf '100644 blob %s\tCODE\n100644 blob %s\tOUT\n' "$(git hash-object -w "$at/code")" "$(git hash-object -w "$at/said")")
  if [ -n "$(ls -A "$at/files" 2> /dev/null)" ] && tar -czf "$at/files.tgz" -C "$at/files" . && [ "$(stat -c %s "$at/files.tgz" 2> /dev/null || stat -f %z "$at/files.tgz")" -lt 20000000 ]; then
    list+=$(printf '\n100644 blob %s\tFILES.tgz' "$(git hash-object -w "$at/files.tgz")"); fi
  tree=$(printf '%s\n' "$list" | git mktree) || return 1
  git push -q "$remote" "+$(me commit-tree "$tree" -m "Ran: $id"):refs/heads/ran/$id" 2> "$home/push" || { tail -1 "$home/push"; return 1; }
  echo "$(date +%H:%M) $id: done, code $(cat "$at/code")"
  git worktree remove --force "$at/tree" 2> /dev/null; rm -rf "$at"; git worktree prune
}
while :; do
  running=0
  for at in "$home"/*/; do [ -d "$at" ] || continue
    id=$(basename "$at")
    if [ -f "$at/code" ]; then finish "$id" && did=1
    elif [ -f "$at/pid" ] && kill -0 "$(cat "$at/pid")" 2> /dev/null; then running=$((running + 1))
    # The machine was started again in between.
    else echo "The cloud machine was restarted while this ran. Send it once more." >> "$at/out"; echo 75 > "$at/code"; fi
  done
  if [ $SECONDS -ge $until ]; then [ $running = 0 ] && [ $did = 0 ] && exit 0; echo "$running running. Call me again."; exit 4; fi
  if [ $running -lt "$most" ]; then
    git fetch -q --prune "$remote" '+refs/heads/run/*:refs/remotes/run/*' '+refs/heads/took/*:refs/remotes/took/*' 2> /dev/null
    # What was left for others is not looked at again. Once the oldest of them kept every later job waiting on all machines.
    next=$(comm -23 <(git for-each-ref --format='%(refname:lstrip=3)' refs/remotes/run | sort) <({ git for-each-ref --format='%(refname:lstrip=3)' refs/remotes/took; printf '%s' "$passed"; } | sort) | head -1)
    [ -z "$next" ] || { was=$passed; begin "$next"; [ "$was" != "$passed" ] || did=1; continue; }
  fi
  sleep "${RUN_POLL:-10}"
done
}
main "$@"; exit
