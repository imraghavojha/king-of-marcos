# seeds.sh <name> <mission> <act>
N="node --experimental-strip-types --no-warnings"
bash $HOME/.t3/projects/kingofmarcos/reports/handoff/missions-13-15/t.sh $1 bash -c "for s in 1 2 3; do $N tools/zz-seeds.ts $2 $3 \$s > \$s.txt 2>&1 & done; wait; cat 1.txt 2.txt 3.txt"
