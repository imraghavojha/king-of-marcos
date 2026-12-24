state: ready
step: 2 of 3, balance in bulk, a round on build c18095e is playing. Step 1 is in `build`. Step 3, the suite on the new state, runs beside it
## Take over
- `tools/lab/balance.ts`, `tools/lab/balance-road.ts`, `tools/lab/balance-tell.ts`: `play`, `tell`, `ask`; `--people 1` plays only people
- `tests/run.mjs` (leaves out the copies of tests that lie with patches in `*/hooks/`), `tests/missions/top-down*.test.ts` and `tower.ts` (mission 9 in six files, so that they share the cores), `tests/missions/{b-game,c-signals,command,every,home-court,references}*`, `tests/sim/{nerve,specialists,fights}*`, `tests/stage/people-in-mission.test.ts`
- `tests/needs/halt.patch` and `picture.patch` are gone: both are solved in `build`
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
Each patch goes in with `git apply tests/needs/<name>.patch` and fits `build` c18095e. Each brings its test, or names the one that fails without it.
- **Mission 7** `wedge.patch`: a stray bullet from the hunting rifle takes a wedge out from 115 m, though the comment says a bullet does not. It halves the length of the mission.
- **src/sim/groups** `row.patch`: a man who was in panic when his group formed stands nowhere (NaN) once the others of his row have fallen.
- **Mission 9** `cloth.patch`: the second hanging cloth does not get its stones, because its counters are those of the players.
- **Mission 11** `arrow-11.patch`, **mission 12** `arrow-12.patch`: the goal mark leads into the wagons, and up stairs that do not connect.
- **Mission 12** `bench.patch`: the lamp on the bench is there twice.
- **SIGNALS.md** `signals.patch`: lines for missions 1, 4, 12, 14 and 16.
- `speaker.patch`, `speed.patch`: as before.
- **Sound**: `tools/audio/listen/signals.test.mjs` finds 240 signals of `life/` in missions 4, 12, 14, 15, 16 without a sound or a reason, and nine speakers without a voice: spearman, porter, penitent, bethann, imani, luis, ofelia, oven, phil.
- **Cloud pack**: it is older than the code. It lacks some sixty new sounds (`sig.lift.*`, `sig.keys.*`, `draw.light` and others), `assets/built/characters/people/`, and has the Kellam tower with 1842 panels in place of 1906.
- **package.json**: `"check:quick": "node tests/run.mjs --quick"`
## Open
- Everything in step 2 and 3 above.
