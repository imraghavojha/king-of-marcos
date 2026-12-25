S=/tmp/glad-tools/send.sh; export WAIT=8; cd /tmp/glad-tools/out
for q in 1 2 3 4; do $S seed$q npm run -s lab -- moments 04 --draw --seed $q & sleep 1.4; done; $S glad node --experimental-strip-types --no-warnings --test tests/missions/gladiator.test.ts & sleep 1.4
$S acts npm run -s lab -- help & wait
for q in 1 2 3 4; do echo "seed $q"; grep "midnight\|is needed\|NO\|yes" seed$q.txt | sed 's/midnight 100%, //;s/2nd: midnight 100%, //;s/   (refused.*//' | cut -c1-170; done; grep "^# pass\|^# fail\|^not" glad.txt; grep -v "^remote" acts.txt | cut -c1-200 | tail -40
