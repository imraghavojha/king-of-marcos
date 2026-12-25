state: working
step: **the table of the sixteen missions stands on 993f1e0f (everybody to the end, 192 of 192), and so do the ten changes from the balance in bulk, each with its number (docs/BALANCE.md).** Two seeds of people are in now, the other players are still playing
**MISSING IN BUILD 993f1e0f, please take:** `tests/run.mjs` with `tests/order.mjs` (without it a test that hangs goes on for ever and holds a core), `tests/stage/stage.test.ts` without the eleven dead ones, `docs/BALANCE.md`, and in `tests/needs` **`bus` (mission 8 cannot end when the bus stands off the bank)**, **`wallside` and `stair` (mission 13 can stand still for ever on the garage, with friends often)**, `steps`, `awnings`, `old-main` (its test has not run since the 24th), `campaign`, `row` and `speed`: the exact list is under "Take over".
## The downs with the old walk
Commit e0ef4115, `LAB_GAIT=1`, one call of `zz-acts.ts play` for each game, seeds 1 and 2, clean checkout with `setup.sh --no-check`. The switch was checked first, through the same `level.ts` the games load: a sprint of 7.65 m/s with it, 6.00 without. The lines as they came are in `acts-old-walk.jsonl`. Downs are per player in ten minutes: the mean of both seeds in bold, then seed 1 / seed 2. Two seeds are few: where they differ by one down or more, so does the truth.

| mission | downs alone | with four | minutes, alone · four | not to the end | helped on by the lab | restarts |
|---|---|---|---|---|---|---|
| 09-top-down | **0.41** (0.83 / 0.00) | **0.84** (0.30 / 1.37) | 12.0 / 10.7 · 8.3 / 9.1 | none | 0, 0, 0, 0 | 0, 0, 0, 0 |
| 10-epiphany | **0.93** (0.93 / 0.93) | **1.36** (1.82 / 0.90) | 10.7 / 10.7 · 9.6 / 11.1 | none | 0, 0, 0, 1 | 0, 0, 0, 0 |
| 11-last-mile | **4.60** (4.53 / 4.66) | **2.50** (3.49 / 1.52) | 8.8 / 12.9 · 10.7 / 11.5 | none | 0, 3, 0, 0 | 2, 2, 0, 1 |
| 12-quiet-floor | **1.74** (2.24 / 1.24) | **1.22** (2.44 / 0.00) | 4.5 / 8.1 · 6.2 / 4.8 | none | 0, 0, 0, 0 | 0, 0, 0, 0 |
| 13-bus-loop | **3.71** (6.49 / 0.93) | **0.55** (0.82 / 0.29) | 9.3 / 10.7 · 9.1 / 8.6 | none | 1, 2, 0, 0 | 1, 0, 0, 0 |
| 14-office-hours | **2.48** (0.00 / 4.96) | **1.15** (1.08 / 1.22) | 6.9 / 10.1 · 6.9 / 6.2 | none | 0, 2, 0, 0 | 0, 2, 0, 0 |
| 15-open-gym | **3.62** (5.19 / 2.05) | **1.09** (0.74 / 1.44) | 9.6 / 9.7 · 6.8 / 8.7 | none | 1, 1, 0, 0 | 2, 1, 0, 0 |
| 16-first-day | **1.29** (1.57 / 1.02) | **2.54** (3.15 / 1.93) | 12.8 / 9.8 · 11.1 / 9.1 | none | 2, 1, 0, 0 | 0, 0, 1, 1 |

The last two columns are seed 1 and 2 alone, then seed 1 and 2 with four. "Helped on": after two minutes without getting nearer the lab puts the players at the goal.
## Take over
Merged with `build` 993f1e0f. New or changed against it, and nothing else:
- `tests/run.mjs`, `tests/order.mjs`, `tests/quick.txt`; `tests/reverse.mjs` goes. A test that does not finish is ended with everything it has started
- `tests/sim/crew.test.ts`: a warning need not wait for the 90 ticks
- `tests/missions/home-court.test.ts`: the film's dress gets a real group. `src/client/characters/motion/motion.test.ts`: a line that only imports types is no import
- `tests/stage/stage.test.ts`: the eleven skipped ones, see below
- `tools/lab/balance-road.ts`: a driver who does not turn round for an arrow that jumps, and does not take a detour to a place he can see. `tools/lab/balance-table.ts` new, `balance.ts` and `balance-tell.ts`: which box on the ground was taken
- `docs/BALANCE.md`, `acts-old-walk.jsonl`
- `tests/needs/`: `awnings`, `bus`, `campaign`, `old-main`, `stair`, `steps` and `wallside` new, `row` and `speed` made again. All others that lay there loose go: `arrow-11`, `arrow-12`, `arrow-tool`, `bench`, `speaker`, `cloth`, `signals`
## Patches
Every one applies to 993f1e0f with `git apply tests/needs/<name>.patch`.
| patch | for | what it mends | shown by |
|---|---|---|---|
| **`bus`** | `content/missions/08-command-performance/show.ts` | **The mission cannot end** when the bus stands off the bank: three are aboard, the last finds no way nearer than 10.1 m, 8.5 are asked, and goes round the pond for ever, while the marker shows only the bus. Now the distance grows each time he had to be helped | the lab's own game (pacifist, seed 1, on e1cccb2a) played again from its recording: without it six minutes and no end, with it over within half a minute. No test of its own: I could not set the same place up by hand. `command.test.ts` passes 37 of 37 with it |
| **`wallside`** | `content/missions/13-bus-loop/places.ts` | **`tower` can stand still for ever.** Whoever comes along the short side reaches the wall 3 m before the place that begins the big moment, is pulled against it by the marker behind it, jumps over, climbs up again. The place now begins 4 m earlier | one game of the balance (four players, easy, seed 2): without it nothing after 7 minutes, with it over in 224 s. `home-13`, `life-13`, `turn-13`: 59 of 59 with it |
| `steps` | `content/missions/05-still-water/walk.ts` | Whoever swims beside the steps of the boardwalk is shown their upper end too early, and swims against their side for ever | `still-water.test.ts`: 81 of 82, with it 82 |
| `awnings` | `src/client/core/awnings.test.ts` | Outside your machine it cannot pass: it wants the shops on the Square from their `.glb`, which are not in the repository. Now the 1023 ordinary awnings are always compared, the shops where their models are, and otherwise the test says why not | here 3 of 4, with it 4, and one skipped with its reason |
| `old-main` | `tools/city/heroes/old-main/places.test.ts` | The test that keeps mission 16 from falling through Old Main has not run since 24 December: it asks the mission for a list (`UP`) that is gone, and stops before its first test. The six points of the way up now stand in the test | 0 of 5, with it 5 |
| **`stair`** | `content/missions/13-bus-loop/crowd.ts` | **With friends hardly anybody gets up the garage.** The marker for all follows the first living player only: while he fights below, whoever is already on the stair is shown its foot and comes down again. Now it follows the one who is furthest up | three games of the balance (four regular, three easy, four hard) with `wallside` alone: not over after 24 minutes, 57, 8 and 53 downs. With `stair` too: over in 584, 250 and 444 s, 17, 3 and 17 downs. A fourth got slower, 613 s for 420, so the crowd there is a matter of its own. `home-13`, `life-13`, `turn-13`: 59 of 59 with both |
| `campaign` | `content/missions/campaign.ts` | The stadium is never freed: mission 4 no longer sends `stadium/encore`. `road/end` takes its place | `c-game`: 1 of 2, with it 2 |
| `row` | `src/sim/groups/ground.ts` | Who was in panic when his group formed stands nowhere (NaN) once the others of his row have fallen | brings its test, which fails without it |
| `speed` | `src/shared/course.ts`, `height.ts` | Same results, less computing for every man and step | `course.test.ts` passes 30 of 30 with it; the gain was measured earlier, not again today |

No longer needed, mended by their authors in 993f1e0f: `arrow-motel` (the marker that sprang in 2), `person` (the lab's player who looked away), `lookout` (13), `gatemen` (14), `cloth` (9), `signals`. Dropped before that: `gestures`, `gantry`, `bench`, `arrow-tool`, `speaker`, `arrow-11`, `arrow-12`. The folders `arrow/`, `net/` and `speed/` belong to others and were not touched.
## From the coordinator's list
- `stage.test.ts:70` and `:180` pass on b62c332c, so do `acts`, `fifth` and `mission-tools` in `tests/sim`: nothing to mend any more
- The eleven skipped tests in `stage.test.ts`: no mission is a chain any more, so they could never run again. One was moved to today's mission 6 (whoever is carried hangs from the one who carries). Ten are gone with the scenes they stood in: roll call, keys, the old thermos, the glass boat, the bell rope, the two old sets, the latch of mission 11. Two of the ten were the same test twice
- `src/client/stage/index.ts:294` opens a boot for `f.cargo`, which nobody sets any more: a dead line
## The quick check, and what it does not see
`node tests/run.mjs --quick`: 162 files, 1095 checks and the types in 58 to 62 s on the four slow cores here (2.1 GHz). It had grown to two minutes. The limit for a file is three seconds now instead of eight, the short files of the simulation share processes (one that fails there runs again alone, and only that counts), 151 files wait for the full run.

**What it catches, measured and not guessed:** sixteen random faults, one at a time (a comparison turned round, an "and" made an "or", a number changed). In `src/sim` and `src/shared` it saw 4 of 8. **In the missions it saw 0 of 8.** So it is no proof for whoever works on a mission: run `node tests/run.mjs <mission's files>` as well. Those slow tests saw 2 of the same eight (in 2 the men who chase, in 9 the stones). Six went through everything: 2 `fare.ts:118`, 3 `keys.ts:177` and `soaped.ts:28`, 8 `fight.ts:166`, 9 `index.ts:120`, 13 `life.ts:204`. They look like small things, waiting times and who says something when. Whether a player would notice I did not check. The brief's "catches most breakage" holds for things that do not start any more, not for this.

Tried and dropped: keeping the ground of a mission between two games of the same test file. 16 % less on `toll-road`, for a helper that has to know the inside of `land.ts`.
## Needs from others
- **Sound**: five of the 22 tests of `tools/audio/listen/signals.test.mjs` fail, and I mended none of them, they are right. 208 signals the authors have written down have no sound and no reason why not (38 of them in mission 3, 26 in 2); 114 places really send one the ear does not know; two names in the tables are sent by nobody any more; the script for the voices lacks lines (a whole speaker, harold, among them); the siege tower of 13 is looked for in a timetable that no longer has it. The test prints every name
- **Mission 14, its author**: `way-14.test.ts`, "along before the muzzle", fails with seed 2 of three: 34 health lost, 25 allowed. It is not the gun. One lantern man of `gun/street` survives the ball and hits the player twice for 17 while the test keeps him standing still (at 1042 and 1096). Either nobody there may live through it, or the test must let him walk away. I left the limit alone
- **Mission 7, its author**: `water.test.ts`, "the ramp goes, and nobody who hangs from it goes under the river with it", fails since the new walk (with the old one it passes). Whoever catches the edge 7 s after the ramp starts is pulled up, but `lookback` has begun by then instead of `bridge`: the river no longer carries him over, and he is left standing on the sinking ramp, 5 m before the bank. The test is right, I left it as it is
- **Mission 2, its author**, small: in `strip` the marker for a truck coming off the bridge changes between the grass (2484, -366) and the sign (2357, -370), 127 m apart, each time it crosses x 2492 or height -28 (`down()` in `index.ts`). The other markers there remember where one was (`way/bay`, `way/off`), this one does not. A truck that turns there sees it go to and fro. That three games of mine drove in a circle there was my driver's fault, and is mended
- **Test lab**, `raising()` in `src/lab/adapter.ts`: it does not know the arm of a boss, so `numbers` calls 64 of 79 hits in mission 10 untold. The pilgrim captain raises his arm for 48 ticks before each of them. My table counts a boss as not known
- **Worth a look, nothing shown**: the marker follows the first living player in other places too: 13 `index.ts:35`, 15 `index.ts:38` and `home.ts:15`, 7 `pins.ts:145`. With friends in two places it may lead one of them back as on the stair of 13
- **The campus, its author**: two tests of the halls find the ground elsewhere than on the 23rd, when it was written down. `quad-evans`: under the flights of mission 16 at (-104, 4) 12 cm lower. `quad-academic`: one point of mission 16 that stood at -9.56 is at -8.71. Nobody stands in anything because of it. I did not write new numbers in: that is for whoever moved the ground. The ground here was built in this container
- **Only on your machine**: `tools/city/buildings/hero.test.ts` and one test of `strip-kit/access.test.mjs` need `example/model.glb` and `strip-burger/model.glb`, which are not in the repository. I could not run them
- **package.json**: `"check:quick": "node tests/run.mjs --quick"`
## Open
- The balance in bulk is playing; then the ten changes, and the whole suite once more
