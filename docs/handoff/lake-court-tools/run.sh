#!/bin/bash
# From the root of the repository. Results in reports/play05/<name> (not in git); a name can be used once. Run nothing beside it. PAR=4 at the same time.
#   run.sh <name> whole ["4,1 4,2 1,1 …"]                        whole games as curve.ts plays them: "crew,seed"; without a list 8 alone and 4 with four, about 9 minutes, in the background
#   run.sh <name> <from act> <until act> <who> "1,1 1,2 4,1"     single acts, about 30 s a game. who: usual careful past stands back shoots
# The table again: python3 docs/handoff/lake-court-tools/tab.py <name>[,<name>] [act,act]
H=docs/handoff/lake-court-tools; o=reports/play05/$1; [ -e $o ] && { echo "$1 is there already"; exit 1; }; mkdir -p $o; export o H N="node --experimental-strip-types --no-warnings"
if [ "$2" = whole ]; then
  [ -e tools/lab/zz-acts.ts ] || { git fetch -q origin cloud/acts-558fd3ea && git show FETCH_HEAD:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts; }
  printf '%s\n' ${3:-4,1 4,2 4,3 4,4 1,1 1,2 1,3 1,4 1,5 1,6 1,7 1,8} | xargs -P${PAR:-4} -I{} bash -c 'g={}; timeout 900 $N tools/lab/zz-acts.ts play 05-still-water ${g%,*} ${g#*,} > $o/${g/,/-}.json 2> $o/${g/,/-}.err; echo "$g exit $? $SECONDS s" >> $o/log'
else
  export from=$2 until=$3 who=${4:-usual}
  printf '%s\n' ${5:-1,1 1,2 1,3} | xargs -P${PAR:-4} -I{} bash -c 'g={}; timeout 400 $N $H/part.ts $from $until ${g%,*} ${g#*,} $who trace > $o/${g/,/-}.json 2> $o/${g/,/-}.err; echo "$g exit $? $SECONDS s" >> $o/log'
fi
echo done >> $o/log; tr '\n' ';' < $o/log; echo; python3 $H/tab.py $1
