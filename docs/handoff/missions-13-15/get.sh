#!/bin/bash
# get.sh <id>...: fetches answers that are still on the remote (after a restart of the Mac) into reports/ran/m13/<id>.txt. Deletes nothing.
cd "$HOME/.t3/projects/kingofmarcos"; O=reports/ran/m13; mkdir -p $O; refs=$(git ls-remote --heads origin 'refs/heads/ran/*')
want=(); for i in "$@"; do s=$(grep "ran/$i\$" <<<"$refs" | cut -f1); [ -n "$s" ] && want+=("refs/heads/ran/$i") || echo "$i: no answer yet"; done
[ ${#want[@]} -gt 0 ] || exit 75; git fetch -q --no-write-fetch-head --refmap= origin "${want[@]}"
for i in "$@"; do s=$(grep "ran/$i\$" <<<"$refs" | cut -f1); [ -n "$s" ] || continue; git show $s:OUT > $O/$i.txt; echo "$i code $(git show $s:CODE), $(head -1 $O/$i.txt | cut -c1-60), $(wc -l < $O/$i.txt) lines, $(grep -m1 '^== ' $O/$i.txt | cut -c1-90)"; done
