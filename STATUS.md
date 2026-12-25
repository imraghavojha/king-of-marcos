state: working
step: the glance waits for its count; meanwhile the supper of mission 3 (shock) is fitted to the answers in cloud/play-03

## Take over
Nothing yet. **e4efd2c4 (the glance) must NOT go in before the count below is back.**

## Tested
On e4efd2c4: type check clean. tests/sim: glance, gesture, ranks, nerve, pastime, 50 of 50 pass. tests/missions/dine-in.test.ts and tests/sim/shock.test.ts, 106 of 106 pass.
One game each, only to see that the commands below work: `acts 13`, one player, seed 1: finished in 7:40, no downs. `blocked 08`, seed 1: soldiers who do nothing 1 of 66 (2 %), the boss at the lectern reacted all 19 times. One game proves nothing.

## For the testers
**1. The glance. Decides whether it goes in, please first.**
- Before: **579b9d7b**. After: **e4efd2c4**. The glance is the only difference between the two.
- Missions 3, 8 and 13, all acts, one player and four players, seeds 1 to 12, the same seeds on both: 144 games.
  `npm run -s lab -- acts 03 --seeds 1,2,3,4,5,6,7,8,9,10,11,12 --crews 1,4 --out acts-03.json`, the same with 08 and 13.
- Wanted: downs of one player in ten minutes of his play, falls included, for each mission and number of players; how many downs that is and in how many minutes of play; the same for each act of mission 13; attacks and longest quiet of each act; games finished.
- Bar: in none of the six cells more than 0.5 above "before". One cell alone varies by about that much: if one is over the bar, please count this cell again with seeds 13 to 24, both commits, and add them up before it decides.
- Then, seeds 1 to 3, one player, both commits: `npm run -s lab -- blocked 03 --seeds 3 --out before/03.json`, the same with 08 and 13, and `python3 docs/handoff/soldiers/nothing.py before/03.json after/03.json`. Bar: after, less than 15 % of the soldiers do nothing, in each mission.

## Pictures, please
None before the count is back.

## Needs from others
- Level engine: the glance puts two calls into `src/sim/index.ts` (`leaveGlances` before `leaveRanks`, `takeGlances` after the gestures; e4efd2c4). Is that all right with you?

## Open
Whether the glance makes mission 13 harder (0 downs before, 3 after, in three games).
