state: working
step: on top of cloud/new-walk b588af37: stride:41 (yours), boss-gait:47 and the bottle (quiet:33) are done and pushed; the mission tests in which somebody is lured are running, then squad:7, squad:17, chase:36 and mission 11

## Take over
This branch is cloud/new-walk b588af37 with my commits on top. My older line is merged in and changes nothing in the game: of it only one test is new here (tests/sim/chase-pace.test.ts, soldiers on a long flight of stairs).
1. stride:41: done by you in b588af37, reason beside the number. Nothing left for me.
2. boss-gait:47: TEST, chance. Every attack is now counted until there are 60 of each, the limits are as they were. After 0.6 s the rider's cut in the house hits 6 of 62 with the old walk and 7 of 61 with the new, 0.10 and 0.11; over all fourteen attacks he is hit less often than before (-0.15 on average, -0.06 after 0.4 s and after 0.25 s). The file takes 49 s, about four times as long as before.
3. quiet:33: GAME and TEST, both mended.
   GAME: a guard whom a bottle called away looks for 281 ticks instead of 150. The number follows from the player's: `stretch(150, true)` in src/shared/stride.ts, for whoever has to do it sneaking (2.65 m/s before, 1.5 now). The plain `stretch` (202) was not enough. With the old walk nothing changes.
   TEST: the lab's player no longer throws the bottle at the man himself (`aim()` looks along the way it flies). That alone woke him in 6 of 18 games.
   The test's corridor, the guard at six places (18, 20, 22, 24 m on the middle, 22 m on either side), three players each. The places are my own choice, because yours are written down nowhere; so the old walk has 16 here and not 18:

   | | past without a fight | of these by the bottle alone, no knife, no dare |
   |---|---|---|
   | old walk | 16 of 18 | 11 |
   | new walk before | 10 of 18 | 3 |
   | new walk, throw mended, 150 ticks | 15 of 18 | 3 |
   | new walk now, 281 ticks | 16 of 18 | 13 |

   With twenty players at each place: old walk 96 of 120 (64 by the bottle alone), now 96 of 120 (59). A new test plays both walks at all six places.
tests/sim, tests/core and tests/lab on this state: 932 pass, none fails, and the 6 of boss-gait pass.

I looked at step() in src/sim/bosses/basis.ts, which you put together by hand: it is right.

## Open
squad:7, squad:17 and chase:36 as three numbers each; mission 11 alone, which goes down more often.
