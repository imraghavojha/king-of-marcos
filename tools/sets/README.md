# Matching the stage and the world

## What is drawn is solid

Nobody types a box. `build.mjs` asks the score of a mission what it draws where, in every act and under every signal, prop and pair of signals it asks about, fits boxes to the mesh and writes `content/missions/<mission>/set.json`. The simulation, the prediction, the map of the soldiers, shots, throws and the lens read that list as walls of one building (`src/shared/stage-set.ts`).

**You put something on a stage, moved it or took it away?**

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/build.mjs 02
```

For a long mission in parts, side by side: `--part=0/3`, `--part=1/3`, `--part=2/3`, then `--join`. `--dry` writes nothing. It prints what got a body, what had one, and what got none because it moves or goes with a car. If you forget, `tests/missions/sets` names the thing.

- What gives way is one list for all missions: `YIELDS` in [solid.mjs](solid.mjs), with the rule above it. A new model is in no list and is solid.
- Boxes from the mesh do not fit? `SHAPES` in the same file has shapes by hand (tents, animals).
- A drawing whose triangles mostly lie inside a narrower body of the engine is taken to have one. Where that is not enough, `own` beside the shape by hand names the keys that get theirs all the same (the wagons of 11).
- A whole game by the lab's player, comparing picture and bodies twice a second, and naming everybody who stands in something: `tools/sets/watch.mjs 02 --act=strip --until=40`.
- Does it hold? At every thing a player runs from four sides, a car drives at it and a shot is fired at it: `tools/sets/bump.mjs 02`, or `--only=batteries` with every step.
- A thing may also go when a moving piece of the stage begins (`piece:floor12` in `until`): the deck that comes down on a camp. What rides on such a piece has the body of the piece. What it leaves behind has a body from the second in which it comes to rest (`from` with the same name): the rows of seats that the scoreboard of mission 6 tears out.
- What the city draws past its own bodies gets one in [moored.mjs](moored.mjs): the tour boats at the hotel. It goes when a piece of the course takes the panel it hangs on. The city need not be made anew for it, and no panel gets another number. `tools/sets/hulls.mjs 05` swims through the water and names every place where a head or a chest is in something drawn; `--bare` does it without the set.

## The audit

Run from a complete game. The audit is offline and needs no speakers or GPU.

```sh
tools/heavy.sh node --experimental-strip-types tools/sets/scan.mjs 04 15 --pictures
tools/heavy.sh node --experimental-strip-types tools/sets/scan.mjs all --pictures
tools/heavy.sh node --experimental-strip-types tools/sets/city.mjs
node tools/sets/report.mjs
```

Open `reports/sets/index.md` for the ordered list and paired views and `reports/sets/04.json` for individual positions, names, cues by act and measured sizes. The pictures use model triangles in gold and collision volumes in blue, in the same projection. For the herd the diagram shows a torso probe. The first example of each kind has a picture. A mission number runs just that mission. Each run replaces the selected reports. `--entry` skips the walkable-ground pass for quick diagnosis.

## Reading the evidence

The first and twelfth ticks of each act are sampled from the game's initial save using the lab's act setup. The second sample also asks the score for every occupied 12 m cell of the navigation map, separately every 3 m vertically. This locates additional props gated by player distance. Each key and model is kept once per sample. It doesn't simulate walking all those routes. The `times` rows give requested act, tick, actual act, drawing count, body count and cells. When an act has already advanced the requested score is also asked with the current snapshot. Events later in an act need a recording.

- A **missing** candidate has no nearby matching solid. A **partial** candidate touches something but leaves a sizeable part of the mesh exposed. Samples come from triangle centres above the bottom 15 cm. The test uses a 7.5 cm margin. It can miss thin poles and openings, as well as an uncovered part of an otherwise solid mesh.
- **Bare** means that no collected triangle touches the body. The solid may actually be the backing for a building, terrain, effects or another renderer. The second pass checks for a nearby packed building surface and marks those candidates separately. Confirm a suspect in play before taking away collision.
- The sample includes the scores, ordinary props, moving course blocks and loose models, the stadium camp and scripted horses. The herd has 44 possible placements across the ground, even though only the nearest 36 show at once on High. Horse probes do not measure skin or limbs. Freshly fallen pieces, character animation, arbitrary effects, individual clothes, buried foundations, irregular ground, venue-specific code and what a camera actually sees need the clip meter and play.
- A hanging flag, loose shirt, cable, curtain, stalk or leaf can fold or give way. A stretched tent side, the pole that holds it up, a bench under a blanket or a cart carrying hay cannot. The ranking separates likely fabric for inspection and retains the rows.

## Keeping new problems out

```sh
tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tests/missions/set-solids.test.mjs tests/missions/set-gear-04.test.ts tests/missions/shelters-04.test.ts tests/missions/set-ways.test.mjs tests/missions/set-tables-08.test.ts
tools/heavy.sh node --experimental-strip-types tools/sets/scan.mjs all --check
```

The first check injects a clean object, missing body, missing mesh, misplaced box, partial body and new instance. It also checks every applicable camp piece. The second exits nonzero on a new mismatch or an unmodelled note. The list in `reviewed.json` is a record of existing findings, including unresolved ones. Remove resolved entries as they are fixed. Do not overwrite it just to pass a test. `report.mjs --write-review` is for preparing the initial inventory or inspecting a full rescan after deliberate changes.

## Can he walk to the mark?

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/ways.mjs 16
node tools/sets/way-report.mjs
```

Run one mission at a time. The full stage scan above includes this check, reusing the same loaded level. Open `reports/ways/occupied.md` for the short list of occupied destinations, `reports/ways/index.md` for all findings by mission and `reports/ways/16.json` for every outcome. Add `--strict` to the mission run to fail on any unresolved result. A report with no observations for a mission says pending. No ignored marks.

The footprint is a body of radius 0.31 m and height 1.66 m at the exact horizontal mark. It uses the movement support function and the game's step height. It does not move the destination onto an adjacent navigation cell. A route either goes straight or connects to the real Land grid, checking support and collision at most 16 cm apart on each used link. The grid can miss a narrow way. When a route crosses a newly blocked link, the search tries again without that link until it finds a checked route or runs out of paths. A closed door may open later, and a drive, ladder, jump or swim needs a different check.

The sweep follows the active objective, calling the beacon again with the player at each preceding result until the goal repeats, disappears or returns 32 different marks. It checks every area centre in the act regions that contain it, each region itself, and any other centres at mission entry. It also checks starts, declared patrol routes, scene placements, mapped film marks, people sent to named destinations, and sampled actors and their route endpoints. From means the previous mark in a chain or the act entry when no earlier mark is given. A named area is not a promise that the centre is the intended spot for feet. A person sitting at a desk, a perch, a region high above the ground or a target on a vehicle remains in the report for its author to explain.

This uses act starts with seed 1, one player and the first and twelfth ticks. Later branches, waves, hand-written movement between samples and campaigns with different choices still need play. A list of candidates is not proof of a blockage in a completed route.
