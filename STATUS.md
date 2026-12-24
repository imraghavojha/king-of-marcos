state: working
step: mission 4, "The road": the marker stays with the next place for the ten; measuring somebody alone

## Take over
- `tests/needs/fourteen/chase.patch`: three lines in `src/sim/chase.ts` and a test. Applies to b6c5193. For the owner of `src/sim`.
- `tests/needs/fourteen/who.ts`: who puts players down, for any mission. `README.md` beside it.

## Tested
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
- Owner of `src/sim`: `git apply tests/needs/fourteen/chase.patch`.
- Which build and how many games gave the 0.6?

## Open
- The machines that play do not step out of fire and do not look up when a ceiling creaks. A part of the 1.3 downs that remain without men on foot is theirs, not the game's.
- On b6c5193 there are only ten seeds, and 1.9 to 1.1 is 0.8 ± 0.5. The proof is the thirty seeds on 552917bc.
- When `gait=2` is switched on, a sprint is 6.0 m/s and a levy in chase runs 5.9 (`chase.ts`, LIGHT). Then a sprint is no longer safe either. The speeds there are written for 4.8 and 7.65.
