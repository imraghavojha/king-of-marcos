state: working
step: the downs with the old walk are done (below). The table of all sixteen missions stands for b62c332c (old walk): docs/BALANCE.md. **It is being played again on e1cccb2a, the first players' build with the new walk**, then the balance in bulk on the same build
**MISSING IN BUILD e1cccb2a, please take:** `tests/run.mjs` with `tests/order.mjs` (without it a test that hangs goes on for ever and holds a core), five tests that follow today's game, `tests/stage/stage.test.ts` without the eleven dead ones, `docs/BALANCE.md`, and in `tests/needs` the new `lookout`, `gatemen`, `campaign` and above all **`arrow-motel` (mission 2: the marker springs to and fro ten times a second on the way to the motel, every player sees it)**, **`bus` (mission 8 cannot end when the bus stands off the bank)** and **`person`: without it the lab of today's build reports big moments as missed that everybody sees**: the exact list is under "Take over".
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
Merged with `build` e1cccb2a. New or changed against it, and nothing else:
- `tests/run.mjs`, `tests/order.mjs`; `tests/reverse.mjs` goes. A test that does not finish is ended with everything it has started
- `tests/sim/crew.test.ts`: a warning need not wait for the 90 ticks
- `tests/missions/fire-12.test.ts`, `home-court.test.ts`, `water.test.ts`, `tower.ts`, `src/client/characters/motion/motion.test.ts`: each follows something that was changed on purpose, no value was made softer
- `tools/lab/balance-road.ts`: a driver who does not turn round for an arrow that jumps
- `tests/needs/`: `person`, `arrow-motel`, `bus`, `campaign`, `gatemen`, `lookout` new, `signals`, `row` and `speed` made again; `arrow-11`, `arrow-12`, `arrow-tool`, `bench`, `speaker` deleted
- `tests/stage/stage.test.ts`: the eleven skipped ones, see below
- `acts-old-walk.jsonl`
- `tools/lab/balance-table.ts` (new), `docs/BALANCE.md` (being filled for e1cccb2a, whole for b62c332c)
## Patches
Every one applies to e1cccb2a with `git apply tests/needs/<name>.patch`. All were tried without and with it on b62c332c, except where it says so. On e1cccb2a: `row`, `campaign`, `signals`, `lookout` and `person` fail without theirs and pass with it, `all.test` passes 32 of 32 with all of them together.
| patch | for | what it mends | shown by |
|---|---|---|---|
| **`person`** | `tools/lab/person.ts` | **The measuring tool itself.** Since today the lab's person takes the mouse back when he has moved backwards for 25 ticks, also while he hangs from a hook or slides. So the lab says that the big moment is missed by whoever plays along. 14 without it: `out` 22 %, `round` 20 %, `street` 21 % in sight, three seeds of three; with it 83 to 100 %. Nothing is wrong with mission 14 | `fire-12.test.ts`, "killed the blind man", fails on e1cccb2a without it and passes with it |
| **`arrow-motel`** | `content/missions/02-toll-road/index.ts` | **The marker springs to and fro, up to ten times a second**, between two goals 90 m apart, for everybody who comes out from under the new bridge on the way to the motel. A pair stayed there for four minutes. Whoever is out once is not called back any more | brings its test: the arrow turns round 210 times in 40 s without it, once at most with it |
| **`bus`** | `content/missions/08-command-performance/show.ts` | **The mission cannot end** when the bus stands off the bank: three are aboard, the last finds no way nearer than 10.1 m, 8.5 are asked, and goes round the pond for ever, while the marker shows only the bus. Now the distance grows each time he had to be helped | the lab's own game (pacifist, seed 1) played again from its recording: without it six minutes and no end, with it over within half a minute. No test of its own: I could not set the same place up by hand. `command.test.ts` passes 37 of 37 with it |
| `lookout` | `content/missions/13-bus-loop/life.ts` | The arrows on the queue come every 17 s now, but the lookout still counts to 48 from the fourth on: the fifth flight comes **without a warning**, and after the last he warns of nothing | `life-13`: 28 of 29, with it 29 |
| `gatemen` | `content/missions/14-office-hours/index.ts`, `places.ts` | The men at the gate stand 22 m outside the region of their act | `all.test`, mission 14 fails, with it passes |
| `campaign` | `content/missions/campaign.ts` | The stadium is never freed: mission 4 no longer sends `stadium/encore`. `road/end` takes its place | `c-game`: 1 of 2, with it 2 |
| `row` | `src/sim/groups/ground.ts` | Who was in panic when his group formed stands nowhere (NaN) once the others of his row have fallen | brings its test, which fails without it |
| `signals` | `content/missions/SIGNALS.md` | The lines that are missing, now with `lantern` (3), `mason/hangs` and `mason/up` (9) | `c-signals`: 9 of 16, with it 16 |
| `cloth` | `content/missions/09-top-down/cloth.ts` | The second hanging cloth does not get its stones: `cloth/0` to `2` are also the counters of the players | read in the code, no test of its own yet |
| `speed` | `src/shared/course.ts`, `height.ts` | Same results, less computing for every man and step | measured earlier, not again today |

Dropped, one line each: `gestures`, the engine calls `gestures()` itself since b6dfec0d. `gantry`, the gantry in 8 was rebuilt and 37 of 37 pass without it. `bench`, the one lamp of the new bench is there once. `arrow-tool`, `speaker`, `arrow-11`, `arrow-12`: taken over or solved better. The folders `arrow/`, `net/` and `speed/` belong to others and were not touched.
## From the coordinator's list
- `stage.test.ts:70` and `:180` pass on b62c332c, so do `acts`, `fifth` and `mission-tools` in `tests/sim`: nothing to mend any more
- The eleven skipped tests in `stage.test.ts`: no mission is a chain any more, so they could never run again. One was moved to today's mission 6 (whoever is carried hangs from the one who carries). Ten are gone with the scenes they stood in: roll call, keys, the old thermos, the glass boat, the bell rope, the two old sets, the latch of mission 11. Two of the ten were the same test twice
- `src/client/stage/index.ts:294` opens a boot for `f.cargo`, which nobody sets any more: a dead line
## Needs from others
- **`src/client/characters/physical/body.ts`**: since 30f4a17d one body in "many soldiers die, slow" never comes to rest. The new force on a trunk that is still up (`if (truth.dead && sits > 0.3)`) never ends; with the old file it passes. Setting a time limit on it alone was not enough
- **Sound**: three tests of `tools/audio/listen/signals.test.mjs` fail on names the ear does not know yet (missions 1, 3, 4, 11)
- **Mission 7, its author**: `water.test.ts`, "the ramp goes, and nobody who hangs from it goes under the river with it", fails since the new walk (with the old one it passes). Whoever catches the edge 7 s after the ramp starts is pulled up, but `lookback` has begun by then instead of `bridge`: the river no longer carries him over, and he is left standing on the sinking ramp, 5 m before the bank. The test is right, I left it as it is
- **package.json**: `"check:quick": "node tests/run.mjs --quick"`
## Open
- The table of the sixteen missions, balance in bulk with `docs/BALANCE.md`, the whole suite once more
