# High Water: how it is built

PLAN.md says what it is. This says where things are, what they are modelled on, and what breaks easily.

| File | What |
|---|---|
| `index.ts` | The five acts: rain, bed, dam, water, after |
| `places.ts` | Ground of the acts, marks, the dam, the line of the dry bed, the pool with the bridge. The bed was measured on the real ground |
| `bed.ts` | Three hundred men, ten companies: how they stand, march, start, press, slip, lose heart and run |
| `bands.ts` | Three groups with an idea: `bank`, `wedge`, `cloth` |
| `dam.ts` | Wedges, repair, the break, the wave, the quiet afterwards |
| `moment.ts` | The big moment: its six steps, what it is about from second to second, where the arrow points |
| `course.ts` | What moves in it: war wagon, standard, the five lengths of the bridge, the way the water takes |
| `lines.ts` | What they say |
| `map.py` | Draws plan.png, and those of 5 and 6 |
| `src/client/stage/missions/07.ts`, `river.ts` | Dam, pin, standard, bridge fires, torches, wave, what floats by, and their models |
| `src/client/stage/film/scenes/high-water.ts` | Opening and ending |
| `tests/missions/water.test.ts` | One test for each way through and each way to play it wrongly |

## What it is modelled on

| Scene | What makes it work | Here |
|---|---|---|
| The dam in The Two Towers ([war-films.md](../../../docs/references/war-films.md), 5) | A small cause, close. Then seven seconds of delay in one still picture: a jet, a second one, the middle. Then a face that understands, and only then the plain | One pin. 1.9 s in which nothing happens but water, then the first ranks look up and turn, 4.1 s until the wall goes, bays 0.6 s apart. It runs into things one knows: fires that go out in steam, the standard, the bridge |
| The crush in The King (the same, 4) | Lack of room is the enemy. 0.5 to 0.7 m from man to man. Nobody fences, whoever falls stays under | Files of six, 0.8 by 0.95 m. A death runs through them at 13 m/s, they press away from it up to 0.8 m, one in six within four metres goes down in the mud for 1.5 s |
| The flood in the capsized ship, Uncharted 3. Known to me only from [the summary of Eben Cook's talk at GDC 2012](https://gdcvault.com/play/1015453/Creating-the-Flood-Effects-in), not from the scene itself | Water that chases somebody down a corridor | The bed is the corridor. The front is a rubber band, never a clock: about 13 m behind whoever runs, 5.4 m/s at least, and after 74 m it wins |

The seconds and metres of the first two scenes come from war-films.md, where somebody else measured them. I have watched none of the three.

## The big moment, in seconds

Measured with a scripted player who runs where the arrow points: pin up to 24, gives 4.4, run about 14, swept about 9, bridge 6 to 8, lookback 8. Somebody who never moves is taken after about 2 s of `run` and gets the same picture from the water.

- **It waits.** Nothing begins before somebody stands in `foot` and looks at the pin. Two wedges out and nobody there: the dam stands all night.
- **It cannot be won or lost.** Health stays above 35, the wave takes everybody, on the bank as well. A front that waits is what makes it close.
- **The view.** `look()` moves what matters with the player: the dam for the first 1.8 s, the men in front of him, the standard, the next bend, the planks. All of the run has one name, all of the swim another, because the lab judges each name by itself.
- **The bridge.** Planks go behind him in the order he crosses them. The fourth length swings out into the pool and closes the gap to the ramp at 5.2 s. Jump early and fall short: the torn end of the ramp has the ranger's hand on it. Miss that as well: the river sets you on the bank after 0.7 s.

## Who falls apart without whom

| Group | Its idea | Without |
|---|---|---|
| A company in the bed, 30 | stands by its cloth | the bearer: most of them run to the narrows and climb over each other, one gets out every five seconds |
| `bank`: tall shield, two crossbows | stays on its bank opposite the player, steps out, shoots once, winds | the shield |
| `wedge`: one or two engineers, two with shields | puts a wedge back, 9 s of hammering, twice at most | the last hammer. Standing next to him also stops him |
| `cloth`: bearer and six | comes up the big stairs, sends three at a time | the bearer |

| Players | What is new |
|---|---|
| 1 | bolts from the west bank, one repair crew |
| 2 | bolts on both banks, a second crew from the other end of the road |
| 3 | three riders between the banks |
| 4 | a second cloth from the west camp |

Nobody ever has more health, and nothing needs two people at once.

## Rules that are easy to break

- The men in the bed are soldiers 0 to 299. `...column` must stay first in `setup`. Hook and stage count on it.
- They belong to `bed.ts` as long as they have pose 8, `steady` far in the future and `max` equal to `hp`. A man who is let go (`release`) belongs to the engine.
- `fleeX` is how far down the bed a man is who has left his file, `fleeZ` how far from its middle. Everything else is in counters. No variables in the files.
- `PACE` and `LANE` in bed.ts keep three hundred running men out of each other. With random numbers two of them always share a place somewhere. A sidestep (`round`) is for the picture only: stored, it adds up until all of them run in one line.
- A man whom the front has passed belongs to `release()` in dam.ts. bed.ts leaves him alone, or two rules pull at him.
- `passive` is not a mark of the water. Men on guard have it too.
- `bed`, `dam`, `water` and `after` share their ground. Only `bed` begins by walking.
- Whoever runs beyond x 572 gets an arrow along University Drive, round the arena.
- `down()` changes evenly along the bed. When its direction jumped from metre to metre, 300 running men cost 45 KB/s and trembled.
- `key.move` of a piece is along the axes of the map, not of the piece. `flow()` in course.ts translates.
- `water` and `after` have `enter: 'done'`. Nobody gets there by walking.
- The dam is solid while the prop `dam` is active. `settle()` from mission 6 does that for the host and for every screen.
- The water is the terrain's, see `src/client/world/terrain/MISSION7.md`. With a crest above 2 m the stage draws the front.
- The hero sets `span-1` to `span-3` and `ramps` are off. The old crossing would block the bed.
- Camps that can be seen from the start need an exact point, or the engine does not place them.
