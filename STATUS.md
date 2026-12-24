state: ready
step: mission 4, the new act "The road" can be played from "Out" to the lights. Tests, notes and the comparison in the lab come next.

## Take over
New files: `content/missions/04-new-year/road.ts` (the act), `src/client/stage/missions/04-road.ts` (its staging).

Hook lines, already in place and tried on this branch:

`content/missions/04-new-year/index.ts`
1. Import, after the line of life.ts: `import { camped, roadAct, roadAreas, roadProps, roadSetup } from './road.ts';`
2. Act "Out": `beats: [always(life, evening, leaving, camped)],` (the camp stands there before anybody comes out of the door)
3. After the act "Out", as the last entry of `acts`: `roadAct,`
4. `areas,` becomes `areas: { ...areas, ...roadAreas },`
5. In `setup`, after `...lifeSetup,`: `...roadSetup,`
6. In `props`, after `...lifeProps,`: `...roadProps,`

`src/client/stage/missions/04.ts`
7. Import: `import { road } from './04-road.ts';`
8. After `life(f);`: `road(f);`

**The end of the mission.** `evening.ts` needs no change to make it work. `away()` (evening.ts:883) stays the `done` of "Out". It ends the mission today only because no act follows, and with line 3 it ends the act instead. From then on `roadOver()` in road.ts is the end: everybody who came along is up on the road, and eleven seconds have passed. Two things for the owner:
- evening.ts:887 sends `stadium/encore`, the fireworks, at that moment. They now go up behind the players as they start to walk. If the walk should begin in silence, take the cue out there.
- The test "the evening reaches midnight and a way out with nobody lifting a hand" in `tests/missions/gladiator.test.ts` expects the mission to be complete four seconds after `away()`. With the new act its last line has to be `assert.ok(act() === 'The road' && said.includes('stadium/encore'));`. Until then it is the one that fails.

**Still open from the last job:** `build` has the ten situations as they were BEFORE the owner's notes. The corrected files are in every commit of this branch since 67101c3: `content/missions/04-new-year/life.ts`, `tests/missions/life-04.test.ts`, the part "Life" in NOTES.md, and four lines in section 04 of SIGNALS.md.

## Tested
By a player in a script, in the simulation: between the fires 3:20, round the south 3:55, round the north 3:50, with a golf cart 4:06, with the pickup 3:36, each with ten people. Not yet a test file, not yet the lab.

## Pictures, please
They come with the second `ready`.

## Needs from others
Nothing that blocks.

## Open
The route is out of the east door. Whoever comes out in the south (or with the truck) goes round on Stadium Drive, about 110 m more.
