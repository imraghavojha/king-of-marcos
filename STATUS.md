state: ready
step: b588af37 is not harder alone than ec0bb15b; proposal: change no number of the soldiers or of the player. Second table

## Alone: downs in ten minutes, by part
tools/lab/zz-acts.ts, one player, seeds 1 to 4, mission 10, 11, 13. In brackets the number of downs. Four games are few: with five downs the true value can be anything from half to twice as much.

| | 10 | 11 | 13 | all three, and the range chance allows | squad:7 damage / squad:17 sides, 200 seeds |
|---|---|---|---|---|---|
| ec0bb15b, 28841ca6, 558fd3ea, as you wrote | 0.8, 0.8, 3.8 | 3.8, 5.2, 7.3 | 0.0, 2.6, 5.3 | | 65.7 / 1.38 on ec0bb15b |
| **b588af37** | 1.0 (5) | 4.2 (21) | 1.6 (8) | 2.3 (34), 1.7 to 2.9 | 65.3 / 1.37 |
| soldiers without `hurry` | 2.6 (13) | 4.9 (26) | 0.0 (0) | 2.9 (39), 2.1 to 3.7 | 59.9 / 1.23 |
| player with PUSH.rest = 1 | 2.8 (14) | 3.5 (15) | 0.8 (3) | 2.4 (32), 1.8 to 3.1 | 65.3 / 1.37 |
| `heed` as on ec0bb15b (10 ticks for 12) | 1.0 (5) | 4.9 (23) | 2.4 (11) | 2.7 (39), 2.3 to 3.2 | 66.9 / 1.39 |
| soldiers lose nothing on stairs | 2.7 (13) | 4.9 (29) | 0.2 (1) | 2.9 (43), 2.3 to 3.6 | 65.3 / 1.37 |
| the lab's player as on 28841ca6 | 1.2 (6) | 5.1 (27) | 3.0 (17) | 3.1 (50), 2.8 to 3.4 | not touched |

The range is nine out of ten draws of twelve games from the twelve that were played. **No part taken back makes it easier: all five are as hard as b588af37 or harder, and all ranges overlap.** So none of the four numbers is the cause, as far as twelve games can show it. Single games decide the sums: the boss in `court` of mission 10 alone gives 3 to 10 downs in four games.

**What matters for tonight: alone, b588af37 is not harder than ec0bb15b.** The same three missions with seeds 1 to 8, 24 games each:

| | 10 | 11 | 13 | all three, and the range chance allows |
|---|---|---|---|---|
| ec0bb15b | 1.6 (16) | 5.7 (49) | 0.5 (4) | 2.6 (69), 2.2 to 3.0 |
| 558fd3ea | 2.5 (25) | 7.0 (70) | 2.5 (26) | 4.0 (121), 3.3 to 4.7 |
| 558fd3ea with the lab's player of b588af37 | 2.5 (25) | 3.0 (30) | 2.3 (21) | 2.6 (76), 2.0 to 3.3 |
| **b588af37** | 1.0 (10) | 3.8 (40) | 1.2 (10) | **2.1 (60), 1.7 to 2.5** |

- 558fd3ea really was harder, you measured right. In mission 11 it was the lab's own player and not the soldiers: with his two files of today (tools/lab/person.ts and players.ts) it falls from 7.0 to 3.0. Part of that is the truck chase he skips since then (see below).
- In 10 and 13 he makes no difference. There 2.5 became about 1 through something else between 558fd3ea and b588af37. I have not taken it apart. No number of the soldiers changed in between; the net while a commander raises his hand, the horses, falling men and the speeds of the crowd in 10 did.
- ec0bb15b looked better than it was: its seeds 5 to 8 give 3.0, 1 to 4 give 2.2.
- Mission 11 stays above the bar of 2.5, on every state. On b588af37 25 of its 40 downs are in `wagons`.

**Proposal: change no number.** The nearest candidate would be `PUSH.hurry` for soldiers, 1.6 to 1. It makes the missions no easier (2.9 against 2.3 on the same four seeds, within chance), but the eight men weaker: squad:7 from 65.3 to 59.9 damage, squad:17 from 1.37 to 1.23 sides. PUSH.rest = 1 for the player: 2.4 against 2.3, nothing gained either. If 11 has to become easier, that is for its author, in `wagons`.

The last two lines are my addition: soldiers on stairs and the lab's own player (tools/lab/players.ts, he brakes before the end of his way) changed between 28841ca6 and 558fd3ea as well.

## The three numbers you asked for
Old walk = b588af37 with ?gait=1, ec0bb15b as it is, now = b588af37 with the new walk (what came in since then does not touch how soldiers fight; I have not counted again). Standing error behind ±.

| | seeds | old walk | ec0bb15b | now |
|---|---|---|---|---|
| squad:7, health one loses to eight men who stands and shoots | 200 | 74.9 ±2.3 | 65.7 ±1.8 | 65.3 ±1.6 |
| the same, how often he dies | 200 | 26 % | 10 % | 6 % |
| the same, health if he moves | 40 | 18 ±4 | 27 ±5 | 28 ±4 |
| squad:17, how many sides they come from | 200 | 1.75 ±0.03 | 1.38 ±0.04 | 1.37 ±0.04 |
| chase:36, metres to the nearest after 30 s of jogging | 40 | 12.0 ±0.1 | 9.2 ±0.6 | 9.3 ±0.6 |

The fights are as hard as on ec0bb15b, so no number in stride.ts has to change. Beside the old walk they are not the same: whoever stands loses a tenth less and dies more rarely, and they come from two sides less often.

## Take over
This branch is cloud/new-walk 129e396a and two test files. `git diff origin/cloud/new-walk` shows nothing else but this STATUS.md. tests/sim/chase-pace.test.ts has one test more, soldiers on a long flight of stairs.
1. stride:41: done by you in b588af37, reason beside the number. Nothing left for me.
2. boss-gait:47: TEST, chance. Every attack is now counted until there are 60 of each, the limits are as they were. After 0.6 s the rider's cut in the house hits 6 of 62 with the old walk and 7 of 61 with the new, 0.10 and 0.11; over all fourteen attacks he is hit less often than before (-0.15 on average, -0.06 after 0.4 s and after 0.25 s). The file takes 49 s now.
3. quiet:33: done twice. While I was at it, 129e396a came into cloud/new-walk and does the same in a better way, so my own answer (15bdd772) is taken out again: do not take that commit. I played 129e396a over six places and twenty players of my own choice as a check: past without a fight 111 of 120, with the old walk 101 of 120.

tests/sim, tests/core and tests/lab on this state: 946 pass, none fails.

I looked at step() in src/sim/bosses/basis.ts, which you put together by hand: it is right.

## Broken without me
The mission tests in which somebody is lured, played on 15bdd772, before 129e396a came in: sixteen files, four tests fail, and all four fail on b588af37 without my commits too: still-water "whoever goes in beside the walk" (at 44 m the arrow turns round between two flights of steps, a note for the author of 5) life-13 "every flight of arrows is announced before it is heard", dine-in "running spills it" and life-04 "his shirt is known in the cheap seats". 2703b8fe (build, already in cloud/new-walk) mends tests of missions; I have not played these sixteen again after it.

## Mission 11 alone
What stood here, that I could not find your 7.3 on 558fd3ea again, is out of date: I had used another script (tools/lab/balance.ts, 4.0). With yours I get 7.0.

A fault I found on the way, not mine: **the truck chase of mission 11 is skipped.** On 15bdd772 the act `chase` ends after one tick in all 24 games, with either walk; on ec0bb15b it lasts 40 to 70 s. Since 40a6aa55 the lab's player gets into the car the marker stands on, so he jumps into the truck 0.4 s after it is stolen, while it does 5.6 m/s with three thieves in it, and the mission takes that for won back. A real player who stands at the bonnet can do the same. It could happen before that commit too, only more rarely: 5 of 12 games in the lab on 16b25ba8, 1 of 12 on 558fd3ea. For the author of 11: nobody gets in while a thief sits at the wheel and the truck is moving. For the lab: until then its numbers for `chase` and `run` say little.

## Open
Nothing of mine. The full lab has not been played on this commit.
