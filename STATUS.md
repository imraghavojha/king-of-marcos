state: done
step: round 3, d9a5b559 against base 93d394b2: 188 files, 0 new red, 2 old. See next-tests-3.txt
## Take over
next-tests.txt (5c3f14b6), next-tests-2.txt (79c70778), next-tests-3.txt (d9a5b559). No game file and no test was changed.
## Tested
Round 3: missions 16, 2, 3, 5, 9, 13, 15 and the rest of the list, everything in tests/sim, tests/net, tests/client, tests/core, tests/render, tests/characters and src.
life-16 "on foot, quad: one gets to each of them" is green.
Round 2: 108 files of missions, stage, characters and lab. 3 new red, all known from round 1. Two of them are green since (toll-road, thrown).
## Needs from others
- way-14.test.ts: the test depends on the luck of seed 2, the base does the same with other seeds.
- c-game.test.ts: mission 4 never sends stadium/encore. Nothing is lost in play, see next-tests-2.txt. One cue at the end of the mission makes it whole.
- tests/order.mjs is missing in the repository, tests/run.mjs needs it.
## Open
71 files ran on 79c70778 and not on d9a5b559, see next-tests-3.txt. One test was left out for want of the town (tests/client/indoors.test.ts).
