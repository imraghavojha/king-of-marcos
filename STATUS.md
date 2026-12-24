state: ready
step: finished; doorsteps and green room wall at Evans, every route passes with the ordinary walk.ts on the merged build
## Take over
**New since your last merge (24 December):** `quad-evans/`, and `walks.json` with a new `through.json` in `quad-evans/`, `quad-flowers/`, `quad-centennial/`. Only the model of Evans has changed.
- Evans, kiosk: a doorstep outside each of the two outer doors, a landing level with the sill and one tread.
- Evans, green room: the slanted wall is closed, brick outside like the rest. The room now has one way in, its door from the lobby of the lecture hall.
- Routes: mine only passed because my own check broke all doors first and let the player hop. I should have said so. `walks.json` now holds only what a walking player can do with every shut door shut. The ways through a shut door are in `through.json`; in the game such a door has to be broken first. `quad-evans/check.sh` walks both files.
- `quad-evans/places.test.ts` measures the ground with the building's own cuts only. After the merge it failed at three points of mission 16 beside Centennial, because the index in `assets/built` now holds the diggings of other buildings.

**`tools/city/heroes/quad-centennial/`**, the whole folder, with `quad-evans/stock.py` and `landmark-supple/panes.py`. `quad-flowers/rooms.py` was tidied in the same step, its model is byte for byte the same.
- 14 rooms and corridors on the one floor that can be entered. Behind the lobby's three shut doors lay one empty hall of 50 by 20 m; light walls of my own divide it now. West the past: the school of 1903 with iron desks, uniforms, the museum of the college with the town under glass, the bell and the tip of the tower. East the health professions: ward, remedies, history, iron lung.
- What nobody else has: the same student room in 1911, 1957 and 1985, side by side behind ropes. The surprise: at the end of the ward, behind a drawn curtain, the patients play cards, and the skeleton is winning.
- Outside only colour changed: brick `#cdb39f` instead of `#cbb592`, base and trim to match. Windows: off-white blinds in about half, never curtains.
- Trees: the tall one in front of the steps goes, two step aside.

**`tools/city/heroes/quad-flowers/`**, the whole folder, with `quad-evans/stock.py` and `landmark-supple/panes.py` (both used by `model.py`; `panes.py` has changed, Supple's model stays byte for byte the same).
- 45 rooms, halls and corridors. The wing: ten double stacks of books. Lowest floor print, main floor what was written, top floor where it is being written, each with its own colours. What nobody else has: the poets' room with the fire, and the hand press. The surprise: behind the door marked BOOK REPAIR somebody lives in a house built of dictionaries.
- Outside only the cheeks of the front steps changed colour, `#b39d8b` instead of `#b99d72`. The walls are cream stucco, not brick, I left them.
- Trees: three at the east front step aside by 1.6 to 2 m.

**`tools/city/heroes/quad-evans/`**, the whole folder. Run `python3 tools/city/heroes/quad-evans/model.py` for `model.glb`. It needs `landmark-supple/panes.py`. `hero.json` has `clear` now, for all three buildings, so run `tools/models/vegetation/settle.mjs` again.
- 50 rooms and corridors, each somebody's. What nobody else has: the mock parliament, tally 31 to 31, the casting vote missing. The surprise: a door marked STORE on the second floor opens on a painted rock shelter. Also the store of casts of skulls, and behind the snack kiosk, in the tall block that stood empty, the hall with everything the town has pawned.
- Outside only colour changed: brick `#c6ae9a` instead of `#c6af8a`, soffits to match. Windows: off-white blinds in about half, never curtains.
- Trees: four step aside by 1.2 to 2 m (covered entry, south front). The others stay.
- The end of `quad-evans/NOTES.md` lists what I found in the structure and left alone.

**`tools/city/heroes/landmark-supple/`**: `build` at ed2a0a7 holds Supple as it was before your first remarks (84268ec). Brick, roof, windows without curtains, `clear` and names came later (d863589, 1c2a2a6). If they are in `build` by now, there is nothing to do. New since then: `curtains.ts` and `falls.ts` also take another building.
## Tested
After merging `build`, all four buildings staged together:
- **Ordinary `quad-kit/walk.ts`, doors shut, no hop: 26 of 26.** Evans 10, Flowers 7, Centennial 6, Supple 3.
- `through.json`, doors broken: 13 of 13. Evans 8 (two of them bent and with a hop, stage to debate store), Flowers 2 (one with a hop, west door), Centennial 3.
- `places.test.ts` 9 of 9; with two faults put in on purpose it fails twice, as it should.
- Structure of Evans, 1408 old panels taken away one by one: the same as before but for one, the east wall of the green room (`NE.e1.0.0`). Without it one old panel less falls, because the new wall helps to carry the roof.
- Evans: 2077 panels, 20,891 triangles outside, 119,652 inside, 132 far. Curtains 0.00 % in all three.
- Lab: mission 12 finishes with seeds 1 to 3 (before the merge only with 2), mission 16 with seeds 1 to 4.
- Flood walk in Evans as before: kiosk, pawn store and debate store are out of its reach, the game's own movement gets there. One way in: green room, debate (third floor), hall front; so it was before.
- `npx tsc --noEmit`: one error, not in my folders: `tests/missions/c-pilot.ts` imports `soundSources` from mission 12's `places.ts`, which does not export it. It is the same on `build`.

Before that merge:

Centennial:
- `places.test.ts`: 9 of 9 for all three buildings, run again at the end. No old panel, place, circuit, set or standing spot has moved. Triangles outside the same per panel, but for one modelled blind left to the glass.
- **Structure the same in all three buildings:** each old wall, partition, column, floor and roof was taken away by itself in the old and in the new model (1408 in Evans, 1216 in Flowers, 1461 in Centennial). The same old panels fall every time, and every old panel rests on the same ones as before. My first walls in Centennial failed this: they reached the slab, counted as its supports, and upper floors fell that had stood before. They end 0.4 m lower now, the eye does not see it.
- Staged: 1874 panels, 28,378 triangles outside, 45,337 inside, 165 far.
- `quad-evans/check.sh quad-centennial -13.35,-41.8,2.6`: curtains 0.00 %; with doors open the flood walk reaches every room and place; with doors shut only the lobby, because its three doors are shut and must be broken, as before. No room has only one way in (`--ways`). Routes: see above.
- Lab, all three buildings staged, against the same seeds with the three old models: **mission 12** ends the same with both (seed 2 finishes, seeds 1 and 3 stop at "Get past the column"; the test player's limit, not the buildings'). **Mission 16**, about 110 seeds each: 104 of 110 runs finish with the new models, 107 of 109 with the old ones. After the first seeds looked worse I took 50 fresh ones for each: 48 against 49 finish, no clear difference. A small one is not ruled out. The mission's walking map is the same outside my three buildings, square by square; inside, furniture takes 1258 of 94,714 squares and cuts nothing off. The mission deals its crowd over those squares, so the same seed now plays differently. Most of the lost runs, old and new, end at the steps of Alkek, see "Needs from others".

Flowers:
- 3 of 3 in `places.test.ts`: no old panel, place, circuit or standing spot has moved. Triangles outside the same per panel, but for modelled blinds that are now left to the glass.
- Staged: 1753 panels, 29,917 triangles outside, 118,599 inside, 178 far.
- `quad-evans/check.sh quad-flowers -1.6,-27,3.6`: curtains 0.00 %; the flood walk reaches every room and place, doors open and shut; no room has only one way in (`--ways`). Routes: see above.
- `falls.ts`: the same few old floor panels as before take the most with them (27 before, 35 now, the difference is furniture).

Evans:
- **Nothing moved:** `node --test tools/city/heroes/quad-evans/places.test.ts` compares every old panel of all three buildings (number, name, kind, place, size, opening, set), every place, circuit and set, and all standing spots, those of mission 16 included, with the record taken before I began: 9 of 9.
- Triangles outside are the same per panel as before, but for the chapel's three banners (fewer rows) and 3 faces that close a slit over the kiosk, and ceilings that are now cut where two rooms with different colours meet.
- Inside under the budget of 120,000, with nothing to spare.
- `quad-evans/check.sh quad-evans 11.6,18,-0.3 chapel`: curtains 0.00 %. The flood walk reaches every room but kiosk, pawn store and debate store, with doors open, shut and without the set; with doors shut the green room is also cut off. Kiosk and debate store were out of its reach in the old model too. Routes: see above.
- Not tested: how it looks in the game (no GPU here), for all three buildings.
## Pictures, please
Centennial, 24 December, eye level, field of view 75, clear weather.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| C1 front | -128.4, -2.9, 11.8 | -115.2, 1.8, -12.0 | 12 | Brick brownish with a little pink? Steps free of trees? |
| C2 lobby | -118.4, -1.5, -12.2 | -116.4, -2.0, -21.9 | 12 | Does the high bicycle read at once? |
| C3 school of 1903 | -125.4, -1.5, -23.1 | -120.6, -2.2, -31.5 | 16 | Iron desks, stove glowing |
| C4 uniforms | -115.1, -1.5, -24.1 | -116.2, -2.0, -33.0 | 16 | Uniforms on stands, or people? Nobody should shoot at them by mistake |
| C5 museum | -110.5, -1.5, -18.2 | -98.1, -2.0, -20.6 | 12 | Is the middle too bare? |
| C6 three rooms | -104.1, -1.5, -26.1 | -105.1, -2.2, -34.4 | 19 | 1957: too pink? |
| C7 ward | -94.9, -1.5, -20.8 | -81.2, -2.0, -22.5 | 12 | Beds and curtains: does one want to look behind the last one? |
| C8 card game | -80.5, -1.5, -24.8 | -77.6, -2.2, -22.2 | 19 | Is the skeleton funny by lamplight? |
| C9 iron lung | -77.4, -1.5, -37.2 | -82.0, -2.2, -32.7 | 12 | Does it read as a machine for breathing? |
| C10 remedies | -91.1, -1.5, -35.7 | -96.3, -2.0, -30.4 | 16 | Shelves full of jars |

Flowers, 24 December, eye level, field of view 75, clear weather.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| F1 front | -149.4, -7.3, 6.6 | -137.8, -4.3, 21.3 | 12 | Do trees and brick look right at the steps? |
| F2 lobby | -137.7, -6.2, 22.3 | -136.5, -4.7, 32.3 | 12 | Pages flying up: a flock, or litter? |
| F3 poets' room | -132.8, -6.2, 36.3 | -135.1, -6.7, 43.6 | 19 | Does the fire light the room? Is the cloth beside it believable? |
| F4 hand press | -130.5, -10.2, 30.9 | -136.2, -10.9, 28.2 | 12 | Does the press read at once? |
| F5 wing | -114.2, -14.1, 51.1 | -127.4, -14.6, 46.3 | 16 | Thousands of books, or stripes? |
| F6 book repair | -108.7, -1.4, 28.0 | -113.9, -1.9, 24.8 | 19 | The house of dictionaries, lamp burning inside |
| F7 the open line | -165.6, -6.2, 34.8 | -177.4, -6.5, 33.0 | 19 | String lights and stage: warm enough? |
| F8 main corridor | -127.1, -6.2, 32.6 | -97.3, -6.6, 28.9 | 12 | Too bare or too full? |
| F9 the hole | -155.2, -3.3, 65.8 | -137.5, -3.3, 46.5 | 12 | The missing wall of the middle bay, see Open |

Evans, 24 December, eye level, field of view 70, clear weather.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| E1 forecourt | -279.6, -7.7, 19.5 | -261.5, -5.3, 49.4 | 12 | Brick brownish with a little pink, no yellow? Windows without curtains? |
| E2 kiosk | -223.2, -8.5, 79.7 | -239.0, -8.1, 67.6 | 16 | Kiosk with the pawn store behind it: does one see that it goes on? Doorsteps right? |
| E3 pawn store | -237.7, -8.3, 69.8 | -250.7, -8.1, 70.7 | 16 | Too full, or right for a pawnshop? |
| E4 dig | -280.1, -7.8, 69.0 | -282.9, -9.5, 75.4 | 11 | Does the trench read as a dig indoors? |
| E5 store of casts | -303.5, -3.0, 60.0 | -310.4, -3.7, 53.3 | 16 | Nine skulls: skulls, or eggs? |
| E6 rock shelter | -294.4, -3.1, 71.4 | -292.9, -3.9, 82.8 | 12 | Fire light on the painted rock |
| E7 parliament | -284.9, 1.5, 63.6 | -282.7, 0.5, 80.4 | 11 | Two sides and the speaker; the tally legible? |
| E8 corridor, 3rd floor | -255.6, 1.3, 56.4 | -302.2, 0.7, 62.5 | 12 | Lamps in a rhythm, too bare or too full? |
| E9 green room | -221.1, -7.9, 34.4 | -232.1, -8.3, 35.0 | 17 | The new slanted wall behind the two stage flats: does it belong? |

Supple, second round, still open:

Day 24 December, all at eye level, field of view 65, clear weather unless it says otherwise. Camera, then target, in world metres.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| 1 court | -762.8, 16.4, 113.7 | -749.6, 18.1, 135.0 | 15 | Is the gable free now? Brick: brownish tan with a little pink? |
| 3 garden, west end | -794.1, 15.3, 127.4 | -769.2, 16.1, 146.0 | 11 | Blinds off-white or nothing, no curtains? Brick in the shade right? |
| 4 car park | -784.8, 11.6, 191.7 | -760.5, 16.1, 163.9 | 11 | The same on the long front in the sun |
| 5 car park door | -769.9, 11.1, 179.4 | -774.4, 12.1, 173.0 | 11 | Bare crape myrtles, planter, triangular hole |
| 7 street end | -698.3, 12.4, 112.4 | -714.2, 16.1, 127.9 | 17, rain | Still to come, in the rain: stains, drain pipes, wall lamp |
| 8 roof, from the air | -721.7, 31.1, 153.2 | -751.4, 23.1, 143.4 | 12 | Laps, puddles, patches and track: used, or painted on? |
| 9 lobby | -754.3, 16.0, 140.2 | -746.8, 18.5, 140.5 | 15 | The whale over two storeys: does it read, or is it lost against the rafters? |
| 10 still, set on | -749.3, 16.1, 152.0 | -746.2, 15.7, 148.4 | 19 | Orange fire and blue flames: right strength? |
| 11 surgeons, set on | -759.9, 20.3, 162.1 | -757.8, 19.3, 164.7 | 19 | White-blue enough beside the other rooms? Leeches visible in their jars? |
| 12 falconer, set on | -762.1, 24.5, 142.3 | -764.0, 23.9, 144.1 | 17 | Hooded falcons: birds, or toys? |
| 13 aquarium hall | -717.5, 11.8, 154.0 | -719.5, 11.5, 161.0 | 19 | Green light from the tanks, is it strong enough to light the hall? |
| 14 corridor, level 2 | -772.1, 16.0, 160.5 | -751.4, 15.8, 157.5 | 12 | Too bare or too full? Orange and wood against the green of level 3 |
| 15 court, set on | -752.9, 16.1, 119.3 | -750.4, 18.6, 136.2 | 17 | Do the lobby and the whale show through the pointed window? |

Numbers 2 and 6 are settled and left out.
For "set on" switch on the hero set `occupied`.
## Needs from others
- **Alkek, front steps (mission 16):** under the steps, about -370, -3.7, 35 to 40, is a closed hollow 2 m deep. Whoever gets in, through a broken step for one, cannot get out: the test player stayed there for good in seeds 27, 35, 67 and 100, and in seeds 59 and 91 with the old Quad buildings. Soldiers also walk on the spot on the steps above it (-369.5, -1.7, 36 to 43). A solid block under the steps would cure it. Not my folder.
- `quad-kit/walk.ts` and the game: exactly on the joint between two slabs `groundHeight` finds no floor. At x -0.7 in Flowers' lobby a player standing on the joint falls through. It is a line without width, so rare, but nobody should be set down on it. An overlap of a millimetre in the lookup would cure it for all buildings.
`docs/CAMPUS.md`: the row for Supple can say that it is right and can be entered.
- `landmark-kit`: `catalog.mjs` still lists `supple`. Take the line out, or building it again will write the old shell over this model.
- Mission 14: the set `occupied` and its places (PLACES.md) are there to be used. The mission does not switch the set on yet.
- Lab: before `build` was merged, the test player got stuck at a corner of the shed (-712.1, 9.1, 160.6) in the act `store` with seed 1. With `build` that no longer happens. Nothing to do.
- `tests/missions/c-pilot.ts` (on `build`): the import of `soundSources` finds nothing, see Tested.
- `material.ts`: the glass shader has no kind for offices, curtains come by chance for every authored building. Each of us now works round that in the own folder (`panes.py`, here and in `landmark-roy`). Better for all: let a name such as `glass#rrggbb@0.9` without a stated size mean blinds or nothing. The room behind an empty pane also still has a sofa and a picture on the wall.
## Open
- Flowers, middle bay, river side: on both upper floors the side walls are missing (x -8.1 and 6.7, y 2.5 to 8.2), from the roof of the wing one walks in. I hung cloth there, because structure and outside stay. May I build the two walls, or is the way in wanted?
- Flowers, west door: the steps lead to a window, the door is 3.6 m beside them with a sill to hop over. May I move the steps?
- Evans, west door: the stoop `pad.6` alone carries the second floor of the west wing. One explosive there brings 124 old panels down (197 with the furniture).
- Centennial: only the ground floor of the north block can be reached; there is no way up. That floor is furnished. May I cut the floor above for a stair, or does it stay at one floor?
