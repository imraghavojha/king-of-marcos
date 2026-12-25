n=(node --experimental-strip-types --no-warnings); S=/tmp/glad-tools/send.sh; export WAIT=8; cd /tmp/glad-tools/out
for j in "$@"; do case $j in
 tsc) $S tsc npx tsc --noEmit;; glad) $S glad "${n[@]}" --test tests/missions/gladiator.test.ts;;
 home) $S home "${n[@]}" --test --test-name-pattern "^home" tests/missions/road-04.test.ts;;
 roadA) $S roadA "${n[@]}" --test --test-name-pattern "^(way|riders)" tests/missions/road-04.test.ts;;
 roadB) $S roadB "${n[@]}" --test --test-name-pattern "^(camp|group|life)" tests/missions/road-04.test.ts;;
 life) $S life "${n[@]}" --test tests/missions/life-04.test.ts tests/missions/idle-04.test.ts;;
 moments) $S moments npm run -s lab -- moments 04 --draw;; esac & sleep 1.1; done; wait
for f in "$@"; do echo "== $f"; case $f in moments) grep -v "^remote\|^Sent\|^A cloud\|^$" moments.txt | tail -45 | cut -c1-230;; tsc) grep "error\|^code" tsc.txt | cut -c1-200 | head;; *) grep -E -A6 "^not ok|^# (pass|fail)|^code|^# home" $f.txt | grep -v "duration\|type:\|location\|failureType\|^  ---\|^--\|# (canc|skip|todo|dur)" | cut -c1-1500 | head -40;; esac; done
