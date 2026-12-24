state: ready
step: downs on the new walk (28841ca6), missions 9 to 16, 8 of 8 played. The critiques of 9 and 10 are finished.

<!-- walk -->
# Downs on the new walk, 28841ca6, missions 9 to 16
8 of 8 played. The bar: downs for each player in ten minutes, alone 1 to 2.5, with four 2 to 4.5. ▼ under it, ▲ over it. Bold: both games together, behind it seed 1 / seed 2.

| mission | downs per ten minutes alone | minutes | with four | minutes |
|---|---|---|---|---|
| 09-top-down | ▼ **0.4** (0.9 / 0.0) | 11:34, 1 restarts / 10:52 | ▼ **0.4** (0.3 / 0.5) | 9:28 / 9:32 |
| 10-epiphany | ▼ **0.8** (0.8 / 0.9) | 12:57 / 10:48 | ▼ **1.1** (1.2 / 1.1) | 10:44 / 16:36, helped 4 |
| 11-last-mile | ▲ **5.2** (5.4 / 5.0) | 9:13, 2 restarts / 12:06, helped 2, 1 restarts | **2.8** (1.7 / 3.7) | 13:02, 1 restarts / 15:42, helped 1, 1 restarts |
| 12-quiet-floor | ▼ **0.0** (0.0 / 0.0) | 8:19 / 7:03 | ▼ **0.2** (0.0 / 0.5) | 6:14 / 5:18 |
| 13-bus-loop | ▲ **2.6** (1.6 / 3.3) | 12:08, helped 1, 1 restarts / 15:04, helped 3, 1 restarts | **3.8** (4.3 / 3.5) | 10:59, helped 1, 1 restarts / 18:47, helped 4, 1 restarts |
| 14-office-hours | **2.0** (2.8 / 0.9) | 14:10, helped 2, 1 restarts / 10:42, helped 2 | ▼ **0.6** (1.1 / 0.0) | 8:44 / 6:54 |
| 15-open-gym | ▼ **0.0** (0.0 / 0.0) | 8:04 / 8:51 | ▼ **0.5** (0.3 / 0.6) | 7:52 / 7:48 |
| 16-first-day | **1.1** (2.2 / 0.0) | 13:41, helped 1, 1 restarts / 12:57 | ▼ **0.0** (0.0 / 0.0) | 9:13, helped 1 / 7:47 |
| **all played** | **1.6** | | **1.5** | |

**Outside the bar, and in which act they go down** (both games together):

- **09-top-down** alone too few, 0.4: `cloth` 1; with four too few, 0.4: `cloth` 2, `lift` 1.
- **10-epiphany** alone too few, 0.8: `court` 2; with four too few, 1.1: `houses` 9, `court` 3.
- **11-last-mile** alone too many, 5.2: `run` 7, `bed` 3, `gold` 1.
- **12-quiet-floor** alone too few, 0.0: nobody goes down at all; with four too few, 0.2: `dark` 1.
- **13-bus-loop** alone too many, 2.6: `tower` 3, `out` 2, `rain` 1, `queue` 1.
- **14-office-hours** with four too few, 0.6: `learned` 4.
- **15-open-gym** alone too few, 0.0: nobody goes down at all; with four too few, 0.5: `duel` 3.
- **16-first-day** with four too few, 0.0: nobody goes down at all.

**Inside it:** 11-last-mile with four, 2.8: `run` 20, `wagons` 11, `gold` 1; 13-bus-loop with four, 3.8: `tower` 27, `out` 12, `queue` 6; 14-office-hours alone, 2.0: `store` 3, `learned` 2; 16-first-day alone, 1.1: `king` 2, `quad` 1.

**How firm it is:** 13 alone is over the bar by less than one down in 27 minutes. 16 alone is inside it only through seed 1; in seed 2 nobody goes down. 11 with four is inside it only as a mean: 1.7 and 3.7. North-halls played the same seeds on the older ec0bb15b: 11 of 16 cells fall on the same side of the bar. The other five: 11 with four (1.4 there, 2.8 here), 13 alone (0.0 and 2.6), 14 alone (2.6 and 2.0), 14 with four (3.9 and 0.6), 16 alone (0.0 and 1.1). Missions 11, 13, 14 and 16 and some of the engine were changed between the two commits, so this does not say how much is the change and how much is chance.

**Before it goes live: `setup.sh` ends with NOT READY, 21 of 800 quick tests fail on this commit, and only with the new walk.** The nine files with the failures, 104 tests, same checkout: with the new walk 83 pass, with the old one (`LAB_GAIT=1 node --import ./tools/lab/gait.ts --test …`) all 104. I have not looked into whether the walk is wrong or the tests press the keys for the old one. Both are possible.

**On the newest state of the branch, 558fd3ea, 12 of the 21 are left** (the same nine files: 92 of 104 pass): all nine of `course`, one of `boss-rules` (nets), one of `mission-tools` (the wounded), one of `plays` (somebody on his shoulders). The nine others are mended there. The table of downs above is of 28841ca6; the walk was changed again after it ("The walk, final", 0aec911a), and I have not played that.

What failed on 28841ca6:

- **Look at these first, a player does them. `tests/sim/course.test.ts` (9):** whoever jumps short hangs and does not get up again; whoever steps off the edge still stands on it instead of hanging; the leap from lip to lip, the jump from a sinking slab to a rising one, and being pulled up by a neighbour or a friend do not happen in the test; on the tipping floor not all three men fall.
- **`water-and-traps` (2):** whoever walks forward out of the theatre trap does not reach the stage (mission 8); he does not get through the open side of a damaged deck.
- **`plays` (2):** the door that is leaned on ends as `worse` instead of `after`; with somebody on his shoulders a friend beside him no longer means fewer blows. **`boss-rules` (2):** he still has control in the net when a hand is raised against him; whoever walks away from the first blow is not far enough from the second. **`chase` (1):** the pursuers stay 2.6 m behind him instead of more than 5. **`mission-tools` (1):** the wounded person is not carried far enough.
- **Missed by a little (4):** `squad` 59.5 health lost where 60 is asked, and 1.0 sides where more than 1 is asked; `drag` 5.98 m where 6 is asked; `herd` 49 ticks standing still where fewer than 40 are asked.

**How:** `npm run lab -- curve <nn> --crews 1,4 --seeds 2` on a clean checkout of 28841ca6, the new walk on. That command plays four players only once, whatever `--seeds` says (`curve.ts`, "together once"), so seed 2 with four comes from the same `play()`, called by a script outside the repository. Nothing in the checkout was changed. "Helped": how often the lab had to put them at the goal or begin the next act. Two games a cell: a single number can easily be off by one. 13 with four, seed 2, was cut off at 17:20 by the 420 s of computing time that `curve.ts` allows a game (19 downs until then); the number in the table is the same game played to its end without that limit.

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
