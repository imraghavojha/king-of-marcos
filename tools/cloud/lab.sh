#!/usr/bin/env bash
# All games of the test lab on several cloud machines, for one commit of build.
#   on a machine:  tools/cloud/lab.sh 2/4 [commit]       plays share 2 of 4 and pushes one file to the branch cloud/lab-<commit>-2-of-4
#                  It plays for eight minutes at a time, because a machine may fall asleep while something runs in the background. Code 4: not done yet,
#                  call the same command again, in the foreground. Finished games are kept. --slice 0 plays to the end in one go
#   on the Mac:    tools/cloud/lab.sh merge <commit>     puts the shares together: LAB.md of every mission, reports, reports/ALL.md
#                  --now    also when shares are missing. They are named in the table. Their branches can still be merged later
#                  --keep   leaves the branches where they are
# Ends with 0: no faults, 1: faults found, 3: not all shares are there yet, nothing written, 2: something is wrong with the run itself.
# More for the lab goes behind --, for example   lab.sh 2/4 -- --seeds 2
set -euo pipefail
# In one piece: the checkout below replaces this very file while it runs.
main() {
cd "$(dirname "$0")/../.."
remote=${LAB_REMOTE:-origin} what=${1:?2/4, or merge} commit= now=no keep=no slice=8 more=()
shift
while [ $# -gt 0 ]; do case $1 in --now) now=yes;; --keep) keep=yes;; --slice) slice=$2; shift;; --) shift; more=("$@"); break;; -*) echo "unknown: $1"; exit 2;; *) commit=$1;; esac; shift; done

if [ "$what" = merge ]; then
  [ -n "$commit" ] || { echo "Which commit?"; exit 2; }
  commit=$(git rev-parse --short=8 "$commit")
  names=$(git ls-remote --heads "$remote" "cloud/lab-$commit-*" | sed 's#.*refs/heads/##' | sort)
  [ -n "$names" ] || { echo "No share of $commit has arrived."; exit 3; }
  count=$(echo "$names" | wc -l | tr -d ' ') of=$(echo "$names" | head -1 | sed 's/.*-of-//')
  if [ "$count" -lt "$of" ] && [ $now = no ]; then echo "$count of $of shares of $commit have arrived."; exit 3; fi
  into=${LAB_REPORTS:-$PWD/reports}/lab/$commit; mkdir -p "$into"
  for b in $names; do
    git fetch -q "$remote" "refs/heads/$b"
    file=$(git ls-tree --name-only FETCH_HEAD | grep -E '^lab-[0-9]+-of-[0-9]+\.json\.gz$')
    git show "FETCH_HEAD:$file" > "$into/$file"
  done
  code=0; npm run --silent lab -- merge "$into" --commit "$commit" || code=$?
  # What has been told can go. The files stay in reports/lab.
  if [ $code -le 1 ] && [ $keep = no ]; then for b in $names; do git push -q "$remote" --delete "refs/heads/$b"; done; fi
  # Missing shares make a fault too. Whoever asked for --now knows.
  exit $code
fi

case $what in */*) ;; *) echo "2/4, or merge"; exit 2;; esac
k=${what%/*} n=${what#*/}
git fetch -q "$remote" build
commit=$(git rev-parse --short=8 "${commit:-FETCH_HEAD}")
# Whatever lies here belongs to the last run. This machine only plays.
git checkout -q --detach "$commit"
[ "$(uname)" != Linux ] || tools/cloud/setup.sh --no-check
into=$(mktemp -d); trap 'rm -rf "$into"' EXIT
code=0; npm run --silent lab -- all --share "$k/$n" --into "$into" --keep "${LAB_KEEP:-$HOME/.cache/kom-lab}/$commit-$k-of-$n" --slice "$slice" --commit "$commit" ${more[@]+"${more[@]}"} || code=$?
[ $code = 0 ] || exit $code
file=lab-$k-of-$n.json.gz branch=cloud/lab-$commit-$k-of-$n
# A branch with nothing but this file, and without the history of the game.
tree=$(printf '100644 blob %s\t%s\n' "$(git hash-object -w "$into/$file")" "$file" | git mktree)
sha=$(git -c user.name="${GIT_AUTHOR_NAME:-lab}" -c user.email="${GIT_AUTHOR_EMAIL:-lab@localhost}" commit-tree "$tree" -m "Lab: share $k of $n on $commit")
for t in 1 2 3 4; do git push -q "$remote" "$sha:refs/heads/$branch" && { echo "Pushed $(du -h "$into/$file" | cut -f1) to $branch"; exit 0; }; sleep $((t * 4)); done
echo "The file could not be pushed to $branch"; exit 2
}
main "$@"; exit
