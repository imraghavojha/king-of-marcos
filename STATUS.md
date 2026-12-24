state: ready
step: quiet openings with and without the repair of 67607024: all 14 played, no opening is lost

## Quiet openings, 67607024 (with) against the same with src/sim of de81cabf (without)
<!-- quiet -->
**No opening that could be done quietly before is lost with the repair.** All 14 missions in which one can begin unheard are played, 168 games. In every one of the 84 pairs it becomes loud for the first time at the same moment, in the same place and through the same man, or in neither; 26 pairs are the same to the end of the game.

| mission | through the opening unheard, of 6, without > with | where it became loud and what he was doing |
|---|---|---|
| 12 | 0 > 0 | The bell at 88 s in all twelve games. At 52 s and 68 s a brother comes down the stairs towards him at (-371, -1, 47) and (-374, -1, 44); he crouches still 4 m in front of him, and the brother goes and rings. 5 of 6 pairs of games are the same to the end, seed 5 parts at 354 s in `fire` |
| 01 | 6 > 6 | `home` unheard in every game. Loud at 194 to 214 s in `run`: the mission itself wakes the levies when `run` begins, 70 to 107 m from him, wherever he is |
| 03 | 6 > 6 | `among` and `kitchen` unheard in every game. Loud at 533 to 609 s in `supper`, ducked at (2660, -32, -334): the mission wakes the man who finds him |
| 04 | 6 > 6 | `Below` unheard in every game. Loud at 107 to 115 s in `The bowl`: round 1 begins. All six pairs are the same to the end |
| 05 | 0 > 0 | `shore` unheard 6 > 6. In `coats` seeds 3, 4 and 6 are loud at 116 to 154 s at the pier (837, -34, -541), ducked: he puts the knife into the clerk's back, the clerk lives, gets up and he shoots. Seeds 1, 2 and 5 are never loud, but still stand in `coats` after 8 minutes. 8 minutes a game here, not 25 |
| 06 | 2 > 2 | Loud at 131 to 284 s in `doors`, outside the pool, about (624, -36, 135), ducked in 5 of 6. Seeds 1, 3, 4 and 6: the patrol with the falconer recognises him from 7 to 20 m, before any shot. Seeds 2 and 5: the patrol gets up without anybody having recognised him |
| 07 | 6 > 6 | Loud at 19 to 32 s in `rain` and `bed` at (472, -40, 150), walking: the mission sends the crossbowmen by itself. 8 minutes a game here, not 25 |
| 08 | 0 > 0 | Loud at 5 to 6 s in `queue` at (102, -35, 267), walking: the ushers at the west door recognise him from 19 m |
| 10 | 2 > 2 | Seeds 2 and 3 get through `market` unheard, seeds 1 and 4 are unheard too but have not left it after 25 minutes. Seeds 5 and 6 are loud at 488 and 1337 s at its end (-212, -24, 696): the knife into the levy on the seat, who lives and gets up |
| 11 | 6 > 6 | `load` unheard in every game. Loud at 111 to 477 s in `chase` at (-165, -26, 685): the mission sends the street after him |
| 13 | 6 > 6 | Loud at 75 to 110 s in `rain` at (-515, 5, -2), ducked: the mission sends the men by itself, before any shot |
| 14 | 6 > 6 | Loud at 33 to 39 s in `site` at (-788, -1, 270), ducked in 4 of 6: the men with the boards get up at 10 to 16 s, 53 to 60 m from him, by the mission and before any shot |
| 15 | 0 > 0 | `stable` unheard 6 > 6. Loud at 29 to 86 s in `ready`, between (-1114, 21, 52) and (-1133, 20, 45), walking in 5 of 6: the men at the desk, the smokers or those with the tack recognise him from 7 to 21 m, before any shot |
| 16 | 6 > 6 | Loud at 64 to 66 s in `wall` at (-316, -7, 42), standing: the mission sends the assault |

- Left out: 02 and 09. They begin in a fight (02 at the wheel after 4 s, 09 with the climbers after 26 s).

- Through unheard: nobody recognised or heard him until the mission itself sent or woke men, however early that is (07 after 19 s). In mission 12: without the bell.
- In all 14 the first difference between a pair of games comes after it has become loud, never in the opening.
- **What this player cannot show:** he never shoots before he is found out. So the openings hardly touch the repair. It works after shots, that is in the later acts.

- **How it was played:** the command itself did not get to the quiet games on this machine. For missions 15 and 16 its 55 s of computing were used up before the first of the six ("No time for 6 more"). So I called the lab's own `run()` with the settings of the command (3 minutes, finish 25, seeds 1 to 6) and without that budget. Exceptions: 05 and 07 with 8 minutes a game, both ways, and mission 14 seed 3 with the repair, also 8.
- **One shot, then sneaking (a small extra, 48 games, 6 minutes each):** a trial player who fires once into the sky and then sneaks. The shot came inside the opening only in 05 and 06 (8 pairs). It makes both loud earlier, with and without the repair alike: 21 to 31 s in 05, 34 to 42 s in 06. The openings still end about when they did. A man who had heard the shot became sure of him again in 2 of these 8 pairs, 57 and 142 s later. In 01, 03 and 10 no shot was fired, in 11 only after the opening. So whether one can still sneak after a shot is hardly measured.

### On the way: do the later acts get harder? Not shown
An earlier version of this page warned of mission 14, `store`, and mission 15, `duel` and `officers`. **Six new seeds do not confirm it.** Seconds in the act, without > with; + means not through when the time was up:

| act | seeds 1 to 6 (25 minutes a game) | seeds 7 to 12 (12 minutes a game) |
|---|---|---|
| 14 `store` | 121 > 408, 80 > 1313+, 94 > 291+, 100 > 1304+, 101 > 99, 378 > 493 | 358 > 544+, 94 > 70, 157 > 152, 524+ > 229, 543+ > 543+, 208 > 525+ |
| 15 `duel` | 70 > 145, 54 > 178, 30 > 98, 81 > 179, 28 > 77, 89 > 73 | 144 > 148, 168 > 28, 94 > 148, 107 > 123, 107 > 59, 78 > 185 |
| 15 `officers` | 177 > 1041+, 147 > 878, 829 > 1191+, 977+ > 458, 156 > 837, 205 > 368 | 201+ > 352+, 228+ > 165, 306+ > 377+, 349+ > 334+, 302+ > 353+, 143 > 332+ |

- `store`: through 6 > 3 of 6 with the first seeds, 4 > 3 of 6 with the new ones. He gets stuck there without the repair too (seeds 10 and 11).
- `duel`: 59 > 125 s on average with the first seeds, 116 > 115 s with the new ones.
- I had picked these three because they stood out among some 80 acts. In all acts of the 14 missions together about as many got longer as shorter. A small difference in either direction cannot be ruled out with 12 seeds.
- The repair does do its work there: men who had heard a shot became sure of him again 56 and 19 times in `store` (seeds 1 and 2) and 26 and 5 times in `duel` (seeds 2 and 5). Without it: never.
<!-- /quiet -->

## The final walk, cloud/new-walk 558fd3ea, seeds 1 to 4
- **Mission 11, "pacifist":** it does not stand still any more, in none of the 4 games, and the old walk (LAB_GAIT=1) does not either.
- **Mission 6, "trespasser":** it still stands still, in 2 of 4 games (seeds 1 and 4), at the same marker by the north gate; the old walk does so in none of these 4, but it was caught by the same line at the dock on 28841ca6 (seed 4).

| stopped after 4 minutes without news | new walk | old walk (LAB_GAIT=1) |
|---|---|---|
| mission 6 | seed 1 at 594.6, -36.1, 44.6 and seed 4 at 598.0, -35.5, 47.1, both at tick 13892 in `doors` | none |
| mission 11 | none; longest time without news 112 to 163 s of 240 | none; 49 to 93 s |

- Mission 6: the marker jumps 2707 and 2882 times between the north gate and the court. With the changed `wayIn` from below, in a copy only, all 4 seeds go on with the new walk.
- 2 of 4 against 0 of 4 is too few to say whether the new walk gets into that trap more often. The trap itself is in the mission.
- Mission 11: seed 2 with the new walk ends as "onward" the moment `run` begins. So `run` itself was played in 3 games with the new walk and in 4 with the old one. The clock of the lab is unchanged; it can still stop a slow game.
- 16 games with the settings of the lab, and 4 with the changed `wayIn`.

## The two standstills on cloud/new-walk 28841ca6

### 1. Mission 6, "trespasser": the mission, not the walk
| seeds 1 to 4 | stuck in `doors` |
|---|---|
| 28841ca6 | 1 of 4: seed 1, the game of the lab to the tick (17643) |
| ec0bb15b | 1 of 4: seed 4, at 599.4, -35.5, 47.3. The lab played seed 1 only and did not see it |
| 28841ca6 with the old walk (LAB_GAIT=1) | 1 of 4: seed 4, at 572.9, -35.9, 82.0 |

- **Where.** (601.0, -35.6, 47.2), inside the hall, 6 m behind the north gate. He does not stand: in 7:48 he goes 454 m to and fro and hops, nearly always between z 41 and 51.
- **What he tries.** To go where the marker is. It jumps 3178 times (2494 on ec0bb15b), always between the north gate (599.6, 41.3) and the middle of the court (598.7, 82.8).
- **What stops him.** `wayIn` in `content/missions/06-home-court/index.ts:27`: `if (d(ways[0].at) < 6)`. Within 6 m of the gate the marker says "into the hall", one step further "back to the gate". The dock has the same line, and that is where the old walk is caught: 572.9 is 6 m from it.
- **Not the wall, not a climb, not the slower start, not the bot.** The floor is free: from z 44 at x 597 and 598 the legs go 12 m straight south, with the new walk as with the old one. At x 602 and 604 something stands at z 54.7, for both alike, and the lab's plan leads round it to the court. So there is no wall to show in a test.
- **Counter-check, in a copy only.** In at 6 m and out at 12 is not enough: seed 1 on 28841ca6 and seed 4 on ec0bb15b are caught again, only in a wider band. Once somebody has been within 6 m of a door the marker stays inside: 8 of 8 games go on, seed 1 in 2:34 instead of never. That is what I would change in `wayIn`.

`wayIn` is still the same on cloud/new-walk 558fd3ea.

### 2. Mission 11, "pacifist": the clock of the lab, not the walk
| seeds 1 to 4 | stopped in `run` | seconds in `run` |
|---|---|---|
| 28841ca6 | 1 of 4: seed 1, the game of the lab to the tick (18664) | seed 1 stopped after 420 (441 with a longer clock), seeds 2 and 4: 468 and 437 |
| ec0bb15b | 0 of 4 | 402 to 410 |
| 28841ca6 with the old walk (LAB_GAIT=1) | 0 of 4 | 286 to 442 |

Seed 3 on 28841ca6 says nothing about `run`: the lab ends that game as "onward" the moment `run` begins. So it is 1 of 3 that played it.

- **Where.** (-893.4, 15.6, -105.3), on the roof of a car, 2 m above the marker. She was put down beside that car 36 s before.
- **What he tries.** To drive on with her. He has "drive" on offer and has stood there for 2 s when the lab stops the game.
- **What stops him: the clock.** `tools/lab/play.ts:131` counts a signal as news only the first time. His last new one is at tick 11463; after that she is taken, falls and comes back again, and none of it counts, though he covers about a kilometre.
- **Counter-check, in a copy only.** The same game with 15 minutes on that clock instead of 4: he gets in at 18911, 8 s after the stop, and is at the wagons at 19314. His longest time without news is 260 s, 20 more than allowed. In the other six games that played `run` it is 85 to 127 s.
- **Why this one and not the others.** All six of those hear the winner of the joust on the way (`life/joust/chirps`): one call every 40 s, heard within 90 m. He is at 90 m when it calls, and it does not count. That is chance, and any change to the walk shifts it.
- **The wait on the roof is the bot, on both commits.** He often stands on a car for about 11 s with "drive" on offer before he presses. Read in the code, not tried: near the goal `players.ts:428` presses only once its plan is that car.
- **Not the wall, not a climb, not the slower start.** On foot he makes 3.4 m/s here, 2.9 to 3.5 in those six. No wall to show in a test here either.
- **What I would change,** in the lab and not in the mission: let `guest/taken`, `guest/falls` and `guest/back` count every time, or count the way made towards the goal as news.

How it was measured: 16 games with the settings of the lab, then 25 to compare (old walk, longer clock, two versions of `wayIn`), all played here. The changed copies are not in the repo. One seed more or less out of four is no difference between two commits.

## Take over
- `content/missions/04-new-year/road.ts`, `NOTES.md`, `tests/missions/road-04.test.ts`: the marker, and "Leave it" once.
- `content/missions/04-new-year/life.ts`, `road.ts`, `tests/missions/road-04.test.ts`: small corrections of mine from before that are still not in build (the pupil falls from his feet; the patrols of "Out" go home).
- `tests/missions/life-04.test.ts`: the test of Walter's shirt fails in build, because the stands now throw nothing in the first 28 s. The bowl is right, the test was old.
- `tests/needs/road/marker.ts` (jumps of the marker) and `alone.ts` (somebody alone from the beginning, by round).
- From the job before: `tests/needs/fourteen/chase.patch` for `src/sim/chase.ts`.

## Tested
### Mission 4, "The road"
**Why it turned round.** The marker stood at the bank on the other side of the car park. The machine ran there, at 24 m the ten stopped and the marker jumped back to them, at 12 m it jumped to the bank again. So there were two edges already, and it still turned round, because it followed the player and not the group.

**Now.** The marker is the next place for the ten, 7 to 21 m in front of them, and only goes on. It lies between the fires, until the ten are 6 m nearer to one of the other two ways. Whoever waits at it has not left them behind, however far it is.

The lab's machine from "Out" on, the same ten games: seeds 1 to 6 alone, 3 and 4 with two, 1 and 2 with four:

| | before | now |
|---|---|---|
| jumps of the marker in a game | 10 to 16 | 15 to 18, each to the next place |
| of them back to where it has been | 7 to 12 | 0 |
| the ten stand and wait | 45 s, all there is | 0 s |
| the camp gets up and fights | 10 of 10 games | 0 of 10 |
| the act takes | 3:10 to 4:14 | 3:26 to 4:34 |

- I never saw 42 jumps, 16 was the most. `arrow.ts 04 --act Out`, six games: 0 back, 0 to and fro.
- "Leave it. Leave it! What for?" is said once. The second time they only grumble and sit down.
- Tests: road 35 of 35, the arena 15 of 15, life 44 of 44 with the old test put right, `shape.test.ts` 16 of 16. The three new tests of the marker and the one of "Leave it" fail on the old code. The whole `npm test` was not run.

**Somebody alone.** Eight games from the beginning, without help: 8 of 8 come home, with all ten. But they need 17:38 to 24:28, and `shape.ts 4` stops at 15 minutes, so its row still says "not through (The bowl) / not through (The tower)".

| seed | restarts | Below | round 1 | 2 | 3 | 4 | The bowl in all | tower and out | road | home at |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 1:31 | 2:43 | 4:05 | 1:45 | 5:05 | 13:44 | 1:34 | 3:31 | 20:20 |
| 2 | 2 | 1:17 | 3:05 | 1:55 | 4:45 | 3:43 | 13:36 | 1:27 | 3:31 | 19:51 |
| 3 | 2 | 1:15 | 2:22 | 4:05 | 6:16 | 5:23 | 18:12 | 1:28 | 3:33 | 24:28 |
| 4 | 1 | 1:41 | 2:26 | 4:05 | 2:25 | 3:16 | 12:21 | 1:27 | 3:32 | 19:01 |
| 5 | 2 | 1:14 | 2:27 | 5:53 | 4:59 | 2:20 | 15:46 | 1:30 | 3:35 | 22:05 |
| 6 | 0 | 1:05 | 2:52 | 4:05 | 1:21 | 2:19 | 10:48 | 2:34 | 3:31 | 17:58 |
| 7 | 1 | 2:04 | 2:44 | 3:43 | 1:38 | 2:21 | 10:36 | 1:30 | 3:28 | 17:38 |
| 8 | 1 | 1:14 | 3:30 | 3:10 | 1:57 | 3:00 | 11:43 | 1:28 | 3:28 | 17:53 |

With 14 minutes for everything, and the other acts as they are, The bowl may take about 7:30. Its plan says 6 to 10. Round 2 ran until its clock ended it in four of eight games (`LONGEST` in evening.ts: 230 s). The ring is on the list of what I leave alone, so nothing is changed there.

### Mission 14 for two (the job before)
Regular, a person plays, 12 minutes at most, the games of `npm run lab -- numbers` (checked: the same to the tick). ± is one standard error between games.

**1. The table.** Downs in ten minutes for each player, seeds 1 to 10, and with two then more seeds:

| commit | alone, 10 | with two, 10 | with two, all |
|---|---|---|---|
| b8bc33e0 | 5.5 ± 0.8 | 2.9 ± 0.5 | 2.5 ± 0.3 (20) |
| 894f210a | 3.0 ± 0.8 | 2.3 ± 0.5 | 1.9 ± 0.3 (20) |
| 552917bc | 2.9 ± 0.6 | 3.3 ± 0.5 | 3.1 ± 0.3 (30) |
| 552917bc with the patch | 2.4 ± 0.6 | 1.8 ± 0.3 | 2.0 ± 0.2 (30) |
| b6c5193, build now | 2.4 ± 0.6 | 1.9 ± 0.4 | |
| b6c5193 with the patch | 2.6 ± 0.4 | 1.1 ± 0.3 | |

- It is harder for two since 894f210a: 1.9 to 3.1. Alone it is not.
- 0.6 is on none of the three commits. One game has 0 to 15 downs, so two or three games can say 0.6 as well as 5.
- In build now it is already less, after the new version of the mission.

**2. Who, where, how** (552917bc, two players, 177 downs in 30 games; shares are of the health lost in the twelve seconds before)

| | |
|---|---|
| Who | men on foot 41 % (of it spearman 46, levy 22, man-at-arms 16, sergeant 14), crossbow 20 %, fire 13 %, falling walls 8 % |
| Which act, downs in ten minutes | learned 5.0, gun 3.3, store 3.0, forge 0.4, site 0.3 |
| Side | front 57 %, back 26 %, side 16 % |
| Tell | told 82 %, unclear 18 % (fire, walls), without one 0 % |
| Whose men | of the blows by men on foot 78 % come from the patrols the engine puts into every act (`<act>/street`), not from the mission's own groups |
| Groups with a plan | 0.4 % (engineers, hooks) |
| A friend down within 6 m | 13 of 177 downs. In 4 of them he was helping. Before (894f210a) it was the same share |

**3. The cause.** Only one thing has grown: health lost to men on foot, 118 to 188. Crossbows (146, 143) and fire with walls (62, 68) have not.
- `src/sim/chase.ts:34`: `fleeing()` asks only how fast a player gets away. Whoever steps back and shoots does that too, and they run him down at 5.4 to 5.9 m/s and strike while they run. In the two games I counted, 86 % and 62 % of the chasing was after somebody who was facing them. The file came with 1dad490.
- Without `chase.ts`: 2.3 (30 seeds). So it is the engine, not the mission, not the groups, not the friend who helps.
- `ready.patch` is innocent. Without it twelve games are the same to the tick. Its line `population.ts:905` never ran in the three games I counted: whenever such a group is on its way here, `full` is already true. **So in mission 14 no group stands ready round the corner.** The owner of the groups may want to know that.

**4. The change.** Whoever has the man within 75 degrees of where he looks is not running away. With his back turned he is hunted as before. 3.1 becomes 2.0 with two; health lost to men on foot 188 to 109; restarts 39 to 20 in 30 games. The first ten seeds alone: 3.3 to 1.8.
- The new test fails without the patch and passes with it. The three old tests of the chase pass unchanged.
- On b6c5193 with the patch: `tests/sim` and the tests of mission 14, 865 of 867. The two that fail (`crew.test.ts`: a friend rings; `gait.test.ts`: from any speed to any other) fail without it too.
- Mission 2, two players, 18 seeds: 1.3 without, 1.0 with. Mission 12, 6 seeds: 2.6 and 1.2, too few to say more than that it does no harm.

## Pictures, please
None.

## Needs from others
- Owner of mission 4: for `shape.ts 4` The bowl has to be shorter for somebody alone, for example with lower limits for rounds 2 to 4. Your decision.
- Owner of `src/lab`: `startAt` (adapter.ts:43) puts whoever begins at "The road" where the marker of "Out" is, and that is inside the building. They cannot get out, and `arrow.ts 04 --act "The road"` then says "closed in". Until then begin at "Out".
- Owner of `src/sim`: `git apply tests/needs/fourteen/chase.patch`.
- Which build and how many games gave the 0.6?

## Open
- The machines that play do not step out of fire and do not look up when a ceiling creaks. A part of the 1.3 downs that remain without men on foot is theirs, not the game's.
- On b6c5193 there are only ten seeds, and 1.9 to 1.1 is 0.8 ± 0.5. The proof is the thirty seeds on 552917bc.
- When `gait=2` is switched on, a sprint is 6.0 m/s and a levy in chase runs 5.9 (`chase.ts`, LIGHT). Then a sprint is no longer safe either. The speeds there are written for 4.8 and 7.65.
