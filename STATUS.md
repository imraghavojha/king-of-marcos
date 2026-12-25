state: ready. final, 14 of 16 missions (16 and 11 have no big moment, so nothing was played there), moments on fb54fb29 (`final-moments.md`). No step fails. Worse than on 53d2176c: 06 shuts −2, 03 through −1, 02 falls −1, 06 runs −1, 10 falls −1, 14 quiet −1. Only by the stricter rule of the lab fails: 13 street, falls; 06 shuts. All 109 steps pass; the new camera costs nothing on the whole (92.6 % of the time in sight before and now, without 08). 08 is mended.

state: ready. next, 9 of 10 missions (16 has no big moment, so nothing could be played), moments on 53d2176c (`next-moments.md`). Looks bad: 08 death/first, death/second, death/fall, death/cut, death/rise, death/theirs. Only by the stricter rule of the lab (nobody but the impatient one may miss it) fails: 03 roof; 08 death/king. The failures of 08 are the lab's player, not the mission: he takes the actors on the stage for a threat (`person.ts`, `drawn`); with that one condition changed in a scratch copy all of 08 passes in 42 games. Not the wall repair either.

state: ready. **`m11-new-2.md`, for the author of mission 11:** the state with the rule for roads (dacea312), played with a chase, beside c6c73111 with the same lab player. Alone 1.6 downs in ten minutes (4.3 before, goal 1 to 2.5), all eight finish, `run` 4:16 (7:48 before, goal 3 to 4). With four 2.4 (2.2 before, goal 2 to 4.5), but 22 of the 48 downs are one game, and one chase lasts 10:37. Nobody is hunted on the roads. The death at (-1068, 12) does not repeat itself. Mrs. Ybarra did not get stuck in any game, but inside of a wreck she still does in 19 of 64 positions (34 before). 74 of 75 tests pass; the one that fails is a fault of the test. Before it: `m11-new.md` and `m11-downs.md`.
step: **`m11-downs.md`, for the author of mission 11, first job:** alone 6.0 downs in ten minutes with the new walk and 5.2 with the old one, seeds 1 to 4, so it is not the walk. 17 of 31 downs are the riders the engine sends after anybody outside of all regions (`hunt()`, `src/sim/director.ts`), and the streets of the drive are outside. Part of it is the lab's player, who gets out of the truck when Mrs. Ybarra is taken. Scripts: `tools/lab/m11-downs.ts`, `tools/lab/m11-exits.ts`. Downs of missions 9 to 16 on e0ef4115: 8 of 8 played, below.

<!-- walk -->
# Downs on the final new walk, e0ef4115 (558fd3ea and one script), missions 9 to 16
8 of 8 played. The bar: downs for each player in ten minutes, alone 1 to 2.5, with four 2 to 4.5. ▼ under it, ▲ over it. Bold: both games together, behind it seed 1 / seed 2. The two older commits: alone / with four. Every line as it was printed: `acts-558fd3ea.jsonl`.

| mission | alone | with four | 28841ca6 | ec0bb15b (north-halls) | minutes alone | minutes with four |
|---|---|---|---|---|---|---|
| 09-top-down | ▼ **0.4** (0.0 / 0.8) | ▼ **0.3** (0.3 / 0.3) | 0.4 / 0.4 | 0.8 / 0.7 | 12:14 / 11:52 | 8:31 / 8:41 |
| 10-epiphany | ▲ **3.8** (2.4 / 5.2) | ▼ **1.2** (0.9 / 1.5) | 0.8 / 1.1 | 0.8 / 1.7 | 12:36, 1 restart / 13:23, helped 1, 2 restarts | 11:44 / 11:41 |
| 11-last-mile | ▲ **7.3** (9.5 / 4.3) | ▼ **1.6** (2.2 / 1.1) | 5.2 / 2.8 | 3.8 / 1.4 | 15:52, helped 3, 6 restarts / 11:35, helped 2, 1 restart | 13:25, helped 1 / 17:39, helped 1, 1 restart |
| 12-quiet-floor | **1.4** (0.0 / 3.2) | ▼ **0.0** (0.0 / 0.0) | 0.0 / 0.2 | 0.0 / 0.6 | 8:04 / 6:18, 1 restart | 5:41 / 4:48 |
| 13-bus-loop | ▲ **5.3** (7.3 / 1.1) | ▼ **1.4** (0.3 / 2.3) | 2.6 / 3.8 | 0.0 / 2.6 | 19:18, helped 3, 4 restarts / 9:13 | 7:29 / 8:38, helped 1 |
| 14-office-hours | **1.0** (0.9 / 1.2) | ▼ **0.9** (0.9 / 0.9) | 2.0 / 0.6 | 2.6 / 3.9 | 10:56, helped 1 / 8:07 | 8:09 / 8:30 |
| 15-open-gym | ▼ **0.0** (0.0 / 0.0) | ▼ **1.4** (1.0 / 1.8) | 0.0 / 0.5 | 0.6 / 0.2 | 9:42, helped 1 / 8:02 | 7:32 / 8:33 |
| 16-first-day | ▼ **0.9** (0.0 / 1.7) | ▼ **0.6** (0.8 / 0.3) | 1.1 / 0.0 | 0.0 / 0.6 | 10:57 / 11:53, helped 2, 1 restart | 9:08 / 7:15 |
| **all** | **2.9** | **1.0** | 1.6 / 1.5 | — | | |

**Games that did not reach the end:**

- none: all 32 games reached the end. In 10 of them the lab had to put the players further, 16 times in all ("helped" in the table): without it these might not have ended. The lines do not say in which act.

**Outside the bar, and in which act they go down** (both games together):

- **09-top-down** alone too few, 0.4: `knocking` 1; with four too few, 0.3: `cloth` 2.
- **10-epiphany** alone too many, 3.8: `court` 6, `houses` 4; with four too few, 1.2: `court` 6, `houses` 5.
- **11-last-mile** alone too many, 7.3: `gold` 8, `run` 5, `wagons` 5, `chase` 1, `bed` 1; with four too few, 1.6: `wagons` 13, `run` 5, `bed` 1, `chase` 1.
- **12-quiet-floor** with four too few, 0.0: nobody goes down at all.
- **13-bus-loop** alone too many, 5.3: `tower` 5, `rain` 4, `queue` 3, `out` 3; with four too few, 1.4: `tower` 9.
- **14-office-hours** with four too few, 0.9: `store` 3, `learned` 2, `gun` 1.
- **15-open-gym** alone too few, 0.0: nobody goes down at all; with four too few, 1.4: `duel` 8, `officers` 1.
- **16-first-day** alone too few, 0.9: `wall` 2; with four too few, 0.6: `wall` 2, `hill` 2.

**Inside it:** 12-quiet-floor alone, 1.4: `dark` 2; 14-office-hours alone, 1.0: `learned` 1, `store` 1.

**The quick tests on 558fd3ea:** of the nine test files in which 21 tests failed on 28841ca6, 12 of 104 still fail, with the old walk none. All nine of `tests/sim/course.test.ts` (catching a lip, leaping from slab to slab, being pulled up by a neighbour or a friend, a tipping floor), one each of `boss-rules` (nets), `mission-tools` (the wounded are carried), `plays` (somebody on his shoulders). I have not looked into whether the walk is wrong or the tests press the keys for the old one. Every single one of the 21 is in the version of this file at acc2e67c.

**How:** `tools/lab/zz-acts.ts play <mission> <crew> <seed>` on a clean checkout of e0ef4115, one call for each game, four at a time, 20 minutes of play at most. Nothing in the checkout was changed. "Helped": how often the lab had to put them at the goal or begin the next act. Two games a cell: a single number can easily be off by one. On 28841ca6 no game stopped short once 13 with four, seed 2, was played without the 420 s limit of `curve.ts`.

<!-- /walk -->

## Take over
- `critique/09.md`: for the author of mission 9. Five changes with file and number.
- `critique/10.md`: for the author of mission 10. Five changes with file and number, and what to leave alone.

Nothing in the missions was touched.

## All changes, sorted by what a player gains
1. **10, the list:** Walt Hanley comes third instead of eighth. His silence is the end of the mission, and in six of six games his name fell there for the first time. Two lines swapped, no second longer.
2. **09, `cloth`:** the stairs fall with the third cloth instead of the second. One more shot with their engines, and the act is no longer. No cloth over the bridge, or the best scene of the evening has nobody in it.
3. **10, `houses` with four:** the captain goes in as soon as somebody is down. 22 falls and three restarts in three crews become 4 and none.
4. **10, `court`:** "His knee! Get behind him" is written and is never said. Say it after three seconds, and three strokes instead of four until he leans on his sword.
5. **09, `down`:** the guard's last round, 80 to 91 seconds without anything to do, becomes 54 to 63. Ten of them are a mistake: he stops 1.5 m from the window, the code wants 1.4.
6. **10, `wire` and `drag`:** the generator is already halfway out, and "That's all the candles" comes sooner. Half a minute less.
7. **10, `star`:** the arrow in her house points behind the banister. One crew lost 45 seconds there before the greatest moment.
8. **09, `ward` and `saws`:** two beds instead of three, the beam 6 seconds instead of 11.
9. **09, `drive`:** "I think that was thank you." belongs at the carts, right before the house falls. "Somebody drive. Slowly." not while we have to stand still.
10. **10, her kitchen:** three sentences in one tick, and one of them says what to do next.
11. **09, `lift`:** whoever is on four hears about the lift and never sees it. Close the flight from four to three.

## Tested
All on b6c51938, read every three seconds; nobody had to be pushed on.
- Mission 9: three whole evenings (alone with seeds 1 and 2, four with seed 3). Mission 10: six (the same three, four with seeds 5 and 6, two with seed 7).
- Built in a copy that is thrown away and played with the same seeds: 2, 3, 4, 5, 6, 7, 8, and 10 (only half right, see there). Of mission 9 two whole evenings alone and one with four up to the red floor; of mission 10 two alone, one with four and one with two to the end or nearly, the rest in part.
- Not tried: 1, 9, 11.
- The tests of the missions were not run with any of the changes.
- The lab's person does not dodge a sword and does not hear a hint. Read the numbers for 3 and 4 as before and after, not as what a person goes through.
No picture, no sound.

## Pictures, please
None.

## Needs from others
- Whoever owns the engine: `tests/needs/gestures.patch` is in the build and can go.
- `tests/needs/cart.patch` is for the owner of mission 4, if it is not in yet.

## Open
- The first critique of mission 4 is not on this branch.
- Mission 5 with four players, seed 3, calculates very slowly.
