state: working
step: the downs with the old walk, 15 of 32 games. Then the table of the sixteen missions, then the balance in bulk
**MISSING IN BUILD b62c332c, please take:** `tests/run.mjs` with `tests/order.mjs` (it replaces `tests/reverse.mjs`; without it a test that hangs goes on for ever and holds a core), `tests/net/server.test.ts`, `tests/sim/gait.test.ts`, and the tests and patches under "Take over". Everything else that was on the coordinator's list is in `build` by now.
## The downs with the old walk
Commit e0ef4115, `LAB_GAIT=1`, one call of `zz-acts.ts play` for each game, seeds 1 and 2, clean checkout with `setup.sh --no-check`. The switch was checked first, through the same `level.ts` the games load: a sprint of 7.65 m/s with it, 6.00 without. The lines as they came are in `acts-old-walk.jsonl`. Downs are per player in ten minutes: the mean of both seeds in bold, then seed 1 / seed 2. Two seeds are few: where they differ by one down or more, so does the truth.

| mission | downs alone | with four | minutes, alone · four | not to the end | helped on by the lab | restarts |
|---|---|---|---|---|---|---|
| 09-top-down | **0.41** (0.83 / 0.00) | **0.84** (0.30 / 1.37) | 12.0 / 10.7 · 8.3 / 9.1 | none | 0, 0, 0, 0 | 0, 0, 0, 0 |
| 10-epiphany | **0.93** (0.93 / 0.93) | **1.36** (1.82 / 0.90) | 10.7 / 10.7 · 9.6 / 11.1 | none | 0, 0, 0, 1 | 0, 0, 0, 0 |
| 12-quiet-floor | **1.74** (2.24 / 1.24) | **1.22** (2.44 / 0.00) | 4.5 / 8.1 · 6.2 / 4.8 | none | 0, 0, 0, 0 | 0, 0, 0, 0 |

The last two columns are seed 1 and 2 alone, then seed 1 and 2 with four. "Helped on": after two minutes without getting nearer the lab puts the players at the goal.
## Take over
- `tools/lab/balance.ts`, `tools/lab/balance-road.ts`, `tools/lab/balance-tell.ts`: `play`, `tell`, `ask`; `--people 1` plays only people
- `tests/run.mjs` (leaves out the copies of tests that lie with patches in `*/hooks/`), `tests/missions/top-down*.test.ts` and `tower.ts` (mission 9 in six files, so that they share the cores), `tests/missions/{b-game,c-signals,command,every,home-court,references}*`, `tests/sim/{nerve,specialists,fights}*`, `tests/stage/people-in-mission.test.ts`
- `tests/needs/halt.patch`, `picture.patch` and `wedge.patch` are gone: all three are solved in `build`. The test for the bullet and the wedge is in `tests/missions/water.test.ts`
- `tests/order.mjs` in place of `tests/reverse.mjs`: `run.mjs` shares a long file among the cores, a part of its tests for each, so nobody has to cut a file up. `tests/sim/gait.test.ts` (new)
## How to use the mains
- `render.mains(false, [x, z], 80)` switches the lamps whose head hangs within 80 m off, light and glass, in the next frame. Without a radius it is 100 m. `render.mains(false)` switches all off, `render.mains(true)` all on, and both forget what was said about single places.
- Where circles overlap the last word counts. A circle that covers an older one replaces it, so flickering in one place costs nothing. Up to 16 circles that do not cover each other.
- **Going back to a checkpoint is not leaving the level.** `Streets` hears nothing of it (that would need a line in `terrain/index.ts`, not one of the three files), so whoever switches lamps begins its `reset` with `render.mains(true)` and says again what is off.
## Tested
- `tests/render/mains.test.ts` on the real ground with the real lamps: circles, several at once, the last word, lamps that come into reach later, a new level, by day, no work in 100 frames without a change, glass and light ask for the same place.
- The shader itself, compiled and drawn in Chromium without a graphics chip, WebGL and WebGPU: 256 lamps, six settings, the glass gave the same answer as `render.powered` for every one.
## Pictures, please
- Any night mission with `__render.render.mains(false, [x, z], 60)` in the console: the lamps go dark together with their light, and nothing else on the street changes.
## Needs from others
Each patch goes in with `git apply tests/needs/<name>.patch` and fits `build` 30f4a17d. Each brings its test, or names the one that fails without it.
- **Missions 4, 11, 13, 14, 16** `gestures.patch`, please first: men who pray, drink, tie their laces or tend something never get up again. `cast.ts` in mission 10, which these use, gives them those movements since 894f210a, and only `gestures(c)` in every tick lets anybody out of one. One line in each `life.ts`. Missions 1 and 15 have it by now. Tests in `life-04` and `life-13` fail without it.
- **content/missions/campaign.ts** `campaign.patch`: the stadium is never freed any more. Mission 4 does not send `stadium/encore` since the road home, and nobody told the campaign. `road/end` takes its place.
- **src/sim/groups** `row.patch`: a man who was in panic when his group formed stands nowhere (NaN) once the others of his row have fallen.
- **Mission 9** `cloth.patch`: the second hanging cloth does not get its stones, because its counters are those of the players.
- **Missions 11 and 12**: `tests/needs/arrow/11.patch` and `12.patch` solve what my two patches solved, and better. Mine are gone.
- **Mission 12** `bench.patch`: the lamp on the bench is there twice.
- **SIGNALS.md** `signals.patch`: lines for missions 1, 2, 4, 12, 14 and 16.
- **src/sim/height.ts** `speed.patch`: as before. `speaker.patch` is gone, solved in `build`.
- **Sound**: three tests of `tools/audio/listen/signals.test.mjs` fail: prisoner and rider have no voice, a few lines of mission 4 and 13 are not known to the script that makes the voices, and the ear does not know the road in mission 4 and `home/box`.
- **tools/lab/arrow.ts** `arrow-tool.patch`: `tsc` fails, because `World.dive` is called `under` now. It also means the tool did not look under water.
- **package.json**: `"check:quick": "node tests/run.mjs --quick"`
## Open
- Everything in step 2 and 3 above.
