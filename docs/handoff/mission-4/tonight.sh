export WAIT=15; bash /tmp/glad-tools/round.sh tsc home roadA roadB glad > /tmp/glad-tools/round.txt 2>&1 & sleep 9
bash /tmp/glad-tools/watch.sh 1x1 2x1 3x1 4x1 1x2 2x4 > /dev/null 2>&1; wait; grep "^==\|error\|^# pass\|^# fail\|^not" /tmp/glad-tools/round.txt | cut -c1-300; python3 /tmp/glad-tools/sum.py w1x1 w2x1 w3x1 w4x1 w1x2 w2x4; echo "TONIGHT ENDED $(date)"
