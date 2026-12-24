state: ready
step: 2 of 3, balance in bulk, a round on build 38c5015f is playing. Step 1 is in `build`. Step 3, the suite on the new state, runs beside it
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
Each patch goes in with `git apply tests/needs/<name>.patch` and fits `build` 38c5015f. Each brings its test, or names the one that fails without it.
- **Missions 1, 4, 11, 13, 14, 15, 16** `gestures.patch`, please first: men who pray, drink, tie their laces or tend something never get up again. `cast.ts` in mission 10, which these seven use, gives them those movements since 894f210a, and only `gestures(c)` in every tick lets anybody out of one. One line in each `life.ts`. Seven tests in `life-01`, `life-04`, `life-13` and `life-15` fail without it.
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
