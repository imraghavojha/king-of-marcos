#!/bin/bash
# Runs a command that needs no graphics chip on a cloud machine, with the code as it lies here now, and prints what it said.
#   tools/cloud/send.sh node --test --experimental-strip-types tests/sim/acts.test.ts
#   tools/cloud/send.sh npm run -s lab -- moments 13
#   SEND_FILES='src/sim content' tools/cloud/send.sh ...     only these changes on top of the last commit, when somebody else's half-finished work would get in the way
#   SEND_MINUTES=60    longest time for the command itself (40)        SEND_WAIT=0    don't wait: prints how to fetch the answer
#   tools/cloud/send.sh --fetch <id>                         waits for the answer of an earlier one
# Files the command puts into $OUT_DIR (up to 20 MB) come back to reports/ran/<id>/. Ends with the code of the command. 75: no answer in time.
# On the other side stands tools/cloud/runner.sh. Its built files (assets/built) are the last packed ones, not yours: whoever has just made new ones tests here.
set -euo pipefail
cd "$(dirname "$0")/../.."
remote=${RUN_REMOTE:-origin} wait=${SEND_WAIT:-150}

# How many seconds ago this file or folder was written; very many when there is none.
age() { echo $(( $(date +%s) - $(stat -f %m "$1" 2> /dev/null || stat -c %Y "$1" 2> /dev/null || echo 0) )); }

# Is there such a branch? One question to the server every 15 seconds for everybody who waits on this Mac. When each asked for itself, two hundred of them kept several cores busy.
heads() {
  local list="$HOME/.cache/kingofmarcos/cloud-heads-$(printf %s "$remote" | tr -c 'A-Za-z0-9' _)"
  mkdir -p "${list%/*}"
  if [ "$(age "$list")" -ge 15 ]; then
    [ ! -d "$list.asking" ] || [ "$(age "$list.asking")" -lt 60 ] || rmdir "$list.asking" 2> /dev/null || true
    if mkdir "$list.asking" 2> /dev/null; then
      if git ls-remote --heads "$remote" 'refs/heads/ran/*' 'refs/heads/took/*' > "$list.$$" 2> /dev/null; then mv "$list.$$" "$list"; else rm -f "$list.$$"; fi
      rmdir "$list.asking" 2> /dev/null || true
    fi
  fi
  grep -q "refs/heads/$1\$" "$list" 2> /dev/null
}

fetch() {
  local id=$1 until=$((SECONDS + wait * 60)) said= code
  while ! heads "ran/$id"; do
    [ $SECONDS -lt $until ] || { echo "No answer yet. Later: tools/cloud/send.sh --fetch $id" >&2; exit 75; }
    if [ -z "$said" ] && heads "took/$id"; then echo "A cloud machine has it." >&2; said=1; fi
    sleep "${SEND_POLL:-15}"
  done
  # By its own number and without touching FETCH_HEAD or origin/*: others fetch in this folder at the same moment, and one would read their answer.
  local sha try; sha=$(git ls-remote --heads "$remote" "refs/heads/ran/$id" | cut -f1)
  for try in 1 2 3 4 5; do git fetch -q --no-write-fetch-head --refmap= "$remote" "refs/heads/ran/$id" && git cat-file -e "$sha:CODE" 2> /dev/null && break; sleep 3; done
  git cat-file -e "$sha:CODE" || { echo "The answer is there but could not be fetched. Again: tools/cloud/send.sh --fetch $id" >&2; exit 75; }
  git show "$sha:OUT"; code=$(git show "$sha:CODE")
  if git cat-file -e "$sha:FILES.tgz" 2> /dev/null; then mkdir -p "reports/ran/$id"; git show "$sha:FILES.tgz" | tar -xzf - -C "reports/ran/$id"; echo "Files: $PWD/reports/ran/$id" >&2; fi
  for n in run took ran; do git push -q "$remote" --delete "refs/heads/$n/$id" 2> /dev/null || true; done
  exit "$code"
}
[ "${1:-}" != --fetch ] || fetch "${2:?which one}"
[ $# -gt 0 ] || { sed -n '2,9p' "$0"; exit 2; }

# A copy of the list of files, so that nobody's own is touched. Tracked files as they lie here, and new ones that are code.
list=$(git rev-parse --git-path index) mine=$(mktemp -t kom-send); trap 'rm -f "$mine"' EXIT
cp "$list" "$mine"; export GIT_INDEX_FILE=$mine
# The ignore list was once cut short by accident. Then nothing leaves this Mac.
for d in refs/ dist/ assets/built/ reports/; do grep -qxF "$d" .gitignore || { echo "Stopped: .gitignore does not name $d any more." >&2; exit 2; }; done
read -r -a only <<< "${SEND_FILES:-src content tests tools server}"
[ -z "${SEND_FILES:-}" ] || git read-tree HEAD
have=(); for f in "${only[@]}"; do [ ! -e "$f" ] || have+=("$f"); done
# A new file that git does not know yet would stop all the others. It comes with the next command.
for f in ${have[@]+"${have[@]}"}; do [ -z "$(git ls-files -- "$f" | head -1)" ] || git add -u -- "$f"; done
git ls-files -z --others --exclude-standard -- "${have[@]}" | while IFS= read -r -d '' f; do
  case $f in *.ts|*.mjs|*.js|*.json|*.py|*.sh|*.patch) [ "$(stat -f %z "$f")" -gt 1000000 ] || printf '%s\0' "$f";; esac
done | git update-index --add -z --stdin
# Nothing private leaves this Mac. A file whose changes hold a home path, a private address, a key or a mail address goes as it was in the last commit.
export PRIVATE="/Users/[a-z]|\\.ts\\.net|PRIVATE KEY-{5}|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9-]{24,}|AKIA[0-9A-Z]{16}|[A-Za-z0-9._%+-]+@[a-z0-9-]+\\.(com|edu|net|org)|$(id -un)"
printf '%s\n' "$@" | perl -ne 'exit 1 if /$ENV{PRIVATE}/' || { echo "The command names a path of this Mac or something private. Paths from the root of the project, please." >&2; exit 2; }
git diff --cached -U0 --no-color --no-ext-diff --no-renames HEAD | perl -ne 'if (m{^\+\+\+ b/(.*)}) { $f = $1 } elsif (/^\+/ && !/noreply\@/ && /$ENV{PRIVATE}/) { print "$f\n" }' | sort -u | while IFS= read -r f; do
  echo "Left as in the last commit, private text in it: $f" >&2
  was=$(git ls-tree HEAD -- "$f" | awk '{ print $1 "," $3 }')
  if [ -n "$was" ]; then git update-index --cacheinfo "$was,$f"; else git update-index --force-remove -- "$f"; fi
done
# The machines hold the packs that cloud/next names, and leave a job that wants others. With SEND_FILES, or from an older copy, it named the packs of the last commit and waited for ever.
# Two sets of houses since 26 December: the code says which it is made for (noRails), head.mjs refuses the other pair.
houses=plain; if git grep -q --cached noRails -- tools/city/buildings/overrides.json; then houses=rails; fi
# A third pack since 26 December, 12:00: the new houses with the plant files for the solid trunks. Code that knows solid trunks brings this test.
# A fourth since 26 December, 14:00: the new houses with the new gym of mission 15. Code that has the gym's machines brings gear/gym.py.
if [ $houses = rails ]; then if [ -n "$(git ls-files -- tests/sim/trees.test.ts)" ]; then houses=trees; elif [ -n "$(git ls-files -- tools/city/heroes/landmark-rec/gear/gym.py)" ]; then houses=gym; fi; fi
packs=$(git rev-parse -q --verify "refs/remotes/origin/cloud/next:tools/cloud/inputs-$houses.json" || git rev-parse -q --verify refs/remotes/origin/cloud/next:tools/cloud/inputs.json || true); [ -z "$packs" ] || git update-index --add --cacheinfo "100644,$packs,tools/cloud/inputs.json"
# First the machine says with what it works, and refuses if that is out of date: also one with an old runner.sh. An older copy gets the script from cloud/next.
head=$(git rev-parse -q --verify refs/remotes/origin/cloud/next:tools/cloud/head.mjs || git rev-parse -q --verify :tools/cloud/head.mjs || true); [ -z "$head" ] || git update-index --add --cacheinfo "100644,$head,tools/cloud/head.mjs"
job=$(printf '%s\n' "${SEND_MINUTES:-40}" "${head:+node tools/cloud/head.mjs || exit 75; }$(printf '%q ' "$@")" | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$job,JOB"
id=$(date +%m%d-%H%M%S)-$$
sha=$(git commit-tree "$(git write-tree)" -p HEAD -m "Run: $(printf '%s ' "$@" | cut -c1-90)")
git push -q "$remote" "$sha:refs/heads/run/$id"
echo "Sent as $id" >&2
[ "$wait" != 0 ] || { echo "Later: tools/cloud/send.sh --fetch $id"; exit 0; }
rm -f "$mine"; unset GIT_INDEX_FILE; trap - EXIT
fetch "$id"
