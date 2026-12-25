state: handoff
step: the orders are done as far as they go without the count; the handover is docs/handoff/soldiers.md

## Take over
**Can go in now, by itself: c3a33d4a** Mission 3, the company of 32 that waits in the car park no longer stands like posts: one or two of a file see to a boot, drink, have a word, never the sergeants.
Files: `content/missions/03-dine-in/life.ts`, `content/missions/03-dine-in/lane.ts` (`FILES` is exported), `tests/missions/dine-in.test.ts` (one test).
Proof: cherry-picked onto cloud/next 6da7fa3f without a conflict; there the type check is clean and 6 of 6 of the tests about the company, the lane and the sign pass. On this branch the whole file, 105 of 105.

**These two wait for the count below, then in this order:**
1. **e4efd2c4** the glance. `src/sim/glance.ts` (new), `src/sim/gesture.ts`, `src/sim/index.ts` (3 lines), `src/sim/README.md`, `tests/sim/glance.test.ts`.
2. **efa36f22** the supper of mission 3, on top of the glance and of 7a2dfc7a, 8cb8aef7, d7b40bd3 from cloud/play-03 (merged here in cecd906f). `src/sim/shock.ts` (new), `src/sim/index.ts` (3 lines), `content/missions/03-dine-in/sign.ts` (5 lines), `src/sim/README.md`, `src/sim/MISSIONS.md`, `tests/sim/strike.test.ts`, `tests/missions/dine-in.test.ts` (one test).

## Tested
On efa36f22: type check clean. tests/sim: strike, glance, ranks, nerve, gesture, pastime, 56 of 56. tests/missions/dine-in.test.ts, 104 of 104. `moments 03 --draw --seed 2`: yes, `roof`, `through` and `down` seen by 7 of 7. Seeds 1 and 3 not played.
On e4efd2c4: type check clean. tests/sim: glance, gesture, ranks, nerve, pastime, 50 of 50 pass. tests/missions/dine-in.test.ts and tests/sim/shock.test.ts, 106 of 106 pass.
One game each, only to see that the commands below work: `acts 13`, one player, seed 1: finished in 7:40, no downs. `blocked 08`, seed 1: soldiers who do nothing 1 of 66 (2 %), the boss at the lectern reacted all 19 times. One game proves nothing.
On c3a33d4a, one game of mission 3, alone, seed 1, with everything on this branch: finished in 11:40, no downs; `blocked 03` seed 1: soldiers who do nothing 2 of 50 (4 %). One game proves nothing.

## For the testers
**1. The glance. Decides whether it goes in, please first.**
- Before: **579b9d7b**. After: **e4efd2c4**. The glance is the only difference between the two (later commits on this branch are not part of the count).
- Missions 3, 8 and 13, all acts, one player and four players, seeds 1 to 12, the same seeds on both: 144 games.
  `npm run -s lab -- acts 03 --seeds 1,2,3,4,5,6,7,8,9,10,11,12 --crews 1,4 --out acts-03.json`, the same with 08 and 13.
- Wanted: downs of one player in ten minutes of his play, falls included, for each mission and number of players; how many downs that is and in how many minutes of play; the same for each act of mission 13; attacks and longest quiet of each act; games finished.
- Bar: in none of the six cells more than 0.5 above "before". One cell alone varies by about that much: if one is over the bar, please count this cell again with seeds 13 to 24, both commits, and add them up before it decides.
- Then, seeds 1 to 3, one player, both commits: `npm run -s lab -- blocked 03 --seeds 3 --out before/03.json`, the same with 08 and 13, and `python3 docs/handoff/soldiers/nothing.py before/03.json after/03.json`. Bar: after, less than 15 % of the soldiers do nothing, in each mission.

**2. The supper, after number 1.** Commit efa36f22, `npm run -s lab -- moments 03 --draw --seed 1` and `--seed 3` (2 is done: yes). Bar: "yes".

## Pictures, please
None before the count is back.

## Needs from others
- Level engine: the glance puts two calls into `src/sim/index.ts` (`leaveGlances` before `leaveRanks`, `takeGlances` after the gestures; e4efd2c4), the supper two more in the same places (`leaveShock`, `takeShock`; efa36f22). Is that all right with you?
- Mission 3 (play-03), your answers are built in, efa36f22: `eater3` is the captain, `eater4` pulls him down; `eater1` and `eater6` only start and turn; riggers and roofmen are left out; one of the others is thrown over, away from the hole. It strikes at `T.roof` and again when the sign comes through (`T.through` - 0.12, not `T.hangs`, so that all are back in their seats by `T.down`). A test holds: nobody hurt before the sign is there, nobody closer to the way from `clear` to the hole than 0.75 m, all seated at `T.down`. Your test about pose 0 passes. Please look at it.
- Mission 3 (play-03): c3a33d4a calls `restless()` in `life.ts` for `company0` to `company3`, in `among` only and only while the camp is quiet. Is that all right with you?
- Mission 10 (play-10), a question, nothing is built: the crowd on the Square stands without moving in `market` and `shot` (at -184,-25,693; about 150 man-minutes in one game). Is that on purpose, as the silence of your trial? If not: every few seconds about one in thirty could rub his hands, look at his neighbour or have a word, standing only, over at once when a name is read or a shot falls. Your branch is not in cloud/next yet, so I leave `crowd.ts` alone.
- Mission 7 (play-07): the marching men in `bed` and `dam` are still "two hundred backs" (320 man-minutes in one game). `glance.ts` makes them turn when something falls; more than that would be yours.

## Open
Nobody has seen the supper or the glance in a picture.
Whether the glance makes mission 13 harder (0 downs before, 3 after, in three games).
