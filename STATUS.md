state: working
step: on top of cloud/new-walk b588af37: boss-gait:47 done, now the thrown bottle (src/sim/lure.ts, quiet:33)

## Take over
This branch is cloud/new-walk b588af37 with my commits on top. My older line is merged in and changes nothing in the game: of it only one test is new here (tests/sim/chase-pace.test.ts, soldiers on a long flight of stairs).
1. stride:41: done by you in b588af37, reason beside the number. Nothing left for me.
2. boss-gait:47: TEST, chance. Every attack is now counted until there are 60 of each, the limits are as they were. After 0.6 s the rider's cut in the house hits 6 of 62 with the old walk and 7 of 61 with the new, 0.10 and 0.11; over all fourteen attacks he is hit less often than before (-0.15 on average, -0.06 after 0.4 s and after 0.25 s). The file takes 49 s, about four times as long as before.
3. The bottle: in work.

I looked at step() in src/sim/bosses/basis.ts, which you put together by hand: it is right.

## Open
squad:7, squad:17 and chase:36 as three numbers each; mission 11 alone, which goes down more often.
