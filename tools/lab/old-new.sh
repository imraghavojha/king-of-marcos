#!/bin/sh
# The lab's own player before and after a change, in the same game:   tools/cloud/send.sh sh tools/lab/old-new.sh <commit with the old one> 01 --seeds 3 --seconds 1200
# Says one line of JSON for each game (manners.ts), marked old or new. Read them with manners.ts --compare <file ...>.
set -e
rev=$1; shift
old=tools/lab-old; rm -rf $old; cp -R tools/lab $old
for f in person.ts players.ts; do git show "$rev:tools/lab/$f" > $old/$f; done
run() { node --experimental-strip-types --no-warnings $1/manners.ts $3 $4 $5 $6 $7 $8 $9 2>&1 | sed "s/^{/{\"player\":\"$2\",/"; }
run $old old "$@" & run tools/lab new "$@" & wait
rm -rf $old
