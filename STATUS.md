state: ready
step: on top of cloud/new-walk b588af37: boss-gait:47 (f865c78f) and the bottle, quiet:33 (15bdd772), are done; stride:41 was yours; the three numbers each and mission 11 are below

## The three numbers you asked for
Old walk = this state with ?gait=1, ec0bb15b as it is, now = this state. Standing error behind ±.

| | seeds | old walk | ec0bb15b | now |
|---|---|---|---|---|
| squad:7, health one loses to eight men who stands and shoots | 200 | 74.9 ±2.3 | 65.7 ±1.8 | 65.3 ±1.6 |
| the same, how often he dies | 200 | 26 % | 10 % | 6 % |
| the same, health if he moves | 40 | 18 ±4 | 27 ±5 | 28 ±4 |
| squad:17, how many sides they come from | 200 | 1.75 ±0.03 | 1.38 ±0.04 | 1.37 ±0.04 |
| chase:36, metres to the nearest after 30 s of jogging | 40 | 12.0 ±0.1 | 9.2 ±0.6 | 9.3 ±0.6 |

The fights are as hard as on ec0bb15b, so no number in stride.ts has to change. Beside the old walk they are not the same: whoever stands loses a tenth less and dies more rarely, and they come from two sides less often.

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

## Broken without me
The mission tests in which somebody is lured, on this state: sixteen files, four tests fail, and all four fail on b588af37 without my commits too: still-water "whoever goes in beside the walk" (at 44 m the arrow turns round between two flights of steps, a note for the author of 5) life-13 "every flight of arrows is announced before it is heard", dine-in "running spills it" and life-04 "his shirt is known in the cheap seats".

## Mission 11 alone
Nothing in the soldiers' numbers makes it harder: with the new walk one goes down no more often there than with the old one, and I cannot find your 7.3 on 558fd3ea again.
Twelve games each, `person`, alone, regular, seeds 1 to 12, played with tools/lab/balance.ts; downs in ten minutes:

| | old walk | new walk |
|---|---|---|
| ec0bb15b | 8.4 ±0.7 | 3.8 ±0.3 |
| 558fd3ea | not played | 4.0 ±0.5 |
| this state | 4.2 ±0.3 | 3.9 ±0.6 |

If yours were played by somebody else, on hard, or over a few games only, that would explain the difference. The value is still above the bar of 2.5 for one alone, with either walk.

A fault I found on the way, not mine: **the truck chase of mission 11 is skipped.** On this state the act `chase` ends after one tick in all 24 games, with both walks; on ec0bb15b it lasts 40 to 70 s. Since 40a6aa55 the lab's player gets into the car the marker stands on, so he jumps into the truck 0.4 s after it is stolen, while it does 5.6 m/s with three thieves in it, and the mission takes that for won back. A real player who stands at the bonnet can do the same. It shows in the labs on 16b25ba8 (5 of 12) and 558fd3ea (1 of 12) as well. For the author of 11: nobody gets in while a thief sits at the wheel and the truck is moving. For the lab: until then its numbers for `chase` and `run` say little.

## Open
Nothing of mine. No full lab has been played on this commit; the change to the game since b588af37 is one number, how long a guard looks at a broken bottle.
