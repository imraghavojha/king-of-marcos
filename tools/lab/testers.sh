#!/usr/bin/env bash
# For the testers (docs/TESTERS.md): runs long counts one after another on a cloud machine and keeps every answer.
#   tools/lab/testers.sh a            the fixed list of machine A        tools/lab/testers.sh b     of machine B
#   tools/lab/testers.sh one <name> <command …>      a single count      tools/lab/testers.sh show  what is there so far
# It works for nine minutes and then ends with 4: CALL THE SAME COMMAND AGAIN, at once. What is running goes on, nothing is lost or done twice.
# Ends with 0 when everything has an answer. Each count that broke has been repeated once by then; if it broke again its line says BROKEN.
# Results: reports/testers/<commit>/<name>.txt (what it said) and the .json files beside it. A changed file gives another folder, so old answers never mix with new ones.
set -uo pipefail
main() {
cd "$(dirname "$0")/../.."
commit=$(git rev-parse --short=8 HEAD)
# The lab itself writes a LAB.md for each mission and a table of the tests. Those change nothing in a game.
mine=$(git status --porcelain -- src content tools tests server ':!content/missions/*/LAB.md' ':!tests/TABLE.md'); changed=$( { echo "$mine"; git diff HEAD -- src content tools tests server ':!content/missions/*/LAB.md' ':!tests/TABLE.md'; } | git hash-object --stdin | cut -c1-6)
[ -z "$mine" ] || { commit=$commit-changed-$changed; echo "CAREFUL: files differ from the commit. Say so in the answer."; }
out=$PWD/reports/testers/$commit; mkdir -p "$out"; export OUT=$out LAB_LANES=${LAB_LANES:-$(getconf _NPROCESSORS_ONLN)}
what=${1:-show}; [ $# = 0 ] || shift
case $what in
  # In the order of importance, and so that both take about as long. Blocked has one seed here: enough for all missions together, not for one of them.
  a) list=(tests $(each moments | head -9) $(each blocked));;
  b) list=($(each moments | tail -n +10) $(each acts));;
  one) name=${1:?a name}; shift; [ $# -gt 0 ] || { echo "Which command?"; exit 2; }; printf '%q ' "$@" > "$out/$name.command"; list=("$name");;
  show) show; exit 0;;
  worker) worker "$@"; exit 0;;
  *) sed -n 2,7p "$0"; exit 2;;
esac
# One worker at a time: two side by side would only take longer, and "slow" would mean nothing.
if ! kill -0 "$(cat "$out/pid" 2> /dev/null)" 2> /dev/null; then
  nohup bash "$PWD/tools/lab/testers.sh" worker "${list[@]}" > "$out/worker.log" 2>&1 < /dev/null &
  echo $! > "$out/pid"
else echo "Something is still running here: $(cat "$out/now" 2> /dev/null). This waits for it."; fi
until=$((SECONDS + ${MINUTES:-9} * 60))
while kill -0 "$(cat "$out/pid")" 2> /dev/null; do
  [ $SECONDS -lt $until ] || { show; echo "Not done yet. Call the same command again now."; exit 4; }
  sleep 5
done
show
for n in "${list[@]}"; do [ -f "$out/$n.code" ] || { echo "$n has no answer yet. Call the same command again now."; exit 4; }; done
}

# One count for each mission: a game that crashes costs one mission its answer and not the whole list.
each() { local m; for m in $(ls content/missions | grep -oE '^[0-9]{2}'); do echo "$1-$m"; done; }

# What each count of the fixed list is. Below it a piece of text that is only there if the count got to its end.
command_of() {
  case $1 in
    tests)   echo 'node tests/run.mjs --table; code=$?; cp tests/TABLE.md "$OUT/tests-table.md"; git checkout -q -- tests/TABLE.md; exit $code';;
    *) if [ -f "$out/$1.command" ]; then cat "$out/$1.command"; else echo "npm run -s lab -- ${1%-*} ${1##*-} --seeds $(case $1 in blocked-*) echo 1;; *) echo 3;; esac)$(case $1 in moments-*) echo ' --draw';; acts-*) echo ' --crews 1,4';; esac) --out \"\$OUT/$1.json\""; fi;;
  esac
}
proof_of() {
  case $(command_of "$1") in
    *tests/run.mjs*) echo ' pass, ';;
    *'-- moments '*) printf '%s\n' 'Seen by six of seven' 'has no big moment yet';;
    *'-- acts '*)    echo '| act | games |';;
    *'-- blocked '*) echo 'no turn, step, word or crouch';;
    *'run -s lab -- '[0-9]*) echo 'minutes of play in';;
  esac
}

worker() {
  local n try began code
  for n in "$@"; do
    [ ! -f "$out/$n.code" ] || continue
    for try in 1 2; do
      echo "$n, try $try, since $(date +%H:%M)" > "$out/now"; began=$SECONDS
      bash -c "$(command_of "$n")" > "$out/$n.txt" 2> "$out/$n.err" < /dev/null; code=$?
      # 0 and 1 are answers: 1 means that something is outside the bar. Anything else, or an answer without its end, is a broken run.
      if [ $code -le 1 ] && grep -qF -- "$(proof_of "$n")" "$out/$n.txt"; then break; fi
      { cat "$out/$n.err"; tail -n 3 "$out/$n.txt"; echo "(code $code, and the answer has no end$([ -s "$out/$n.txt" ] || echo ': it printed nothing at all'))"; } > "$out/$n.broken-$try"; code=BROKEN
    done
    echo $((SECONDS - began)) > "$out/$n.seconds"; echo $code > "$out/$n.code"
  done
  rm -f "$out/now"
}
show() {
  local f n
  echo "Results in reports/testers/$commit"
  for f in "$out"/*.code; do [ -f "$f" ] || continue; n=$(basename "$f" .code)
    case $(cat "$f") in 0) echo "  $n: done, code 0 ($(cat "$out/$n.seconds") s)";; 1) echo "  $n: done, code 1, something is outside the bar ($(cat "$out/$n.seconds") s)";; *) echo "  $n: BROKEN twice, see $n.broken-2: $(tail -n 2 "$out/$n.broken-2" | cut -c1-300)";; esac
  done
  [ ! -f "$out/now" ] || echo "  running: $(cat "$out/now")"
}
main "$@"; exit
