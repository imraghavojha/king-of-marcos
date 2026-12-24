state: working
step: rooms of quad-evans, quad-flowers, quad-centennial; Evans first (record of all panels and places taken before any change)
## Take over
`tools/city/heroes/landmark-supple/`, the whole folder: `model.py`, `rooms.py`, `fit.py`, `dress.py`, `outside.py`, `roof.py`, `occupied.py`, `places.py`, `lights.json`, `hero.json` (with two `cuts`), `ground.json`, `walks.json`, `falls.ts`, `NOTES.md`, `PLACES.md`. Run `python3 tools/city/heroes/landmark-supple/model.py` for `model.glb`. It needs `panes.py` beside it, and `curtains.ts` is a new check. `hero.json` now has `clear`, so run `tools/models/vegetation/settle.mjs` again.
In `build` are steps 1 to 3. New since then: the last rooms, the set `occupied`, notes, and your remarks:
- Brick: `brickTan#b49d8a` instead of `#b09a76`, 40 % more blue and a little pink. Soldier courses, stains and joints moved with it and keep their contrast. Worked out from your two colours, not seen in the game.
- Court: two trees stood before the gable, one in its own square of soil, one just south-west of the paving. Both go; the square now has low agaves. Two others step aside by about a metre (garden steps, court ramp). `clear` also covers the car park, back, street and aquarium doors. All other survey trees stay.
- Windows: no curtains any more. 71 windows get an off-white blind in about half the cases, 90 stay empty (lobby, doors, stairs, greenhouse). My own grey-yellow blinds are gone.
- Roof: laps of the sheets, 16 dried puddles, 9 patches, more dirt, and a worn track with rubber pads from door to door.
- Names: SUPPLE keeps its name, as it did. The university's name is nowhere on the building.
- Found on the way: a beam of the lobby stuck 4 cm out through the wall onto the roof. Fixed.
## Tested
- Setup: Ready in 116 s (types, sim tests, lab 01).
- Staged: 2601 panels, 59,262 triangles outside, 119,937 inside, 473 far, 228 lamps. Under the budget of 60k and 120k, and under Ingram, but there is almost no room left, inside or outside. One note is left: 61 panels stay when the ground storey is gone. They are paving and garden beds, and one cabinet on level 2, where the hill carries the floor.
- `science-kit/walk.sh`: all named places reached, with doors open, with doors shut, and without the set. Seven ways in, three stairs. With `--ways` five places have a single door: the end room behind the stair (levels 1 and 2), the brick fin (levels 2 and 3), the upper roof.
- `quad-kit/walk.ts` with the game's movement: all three routes in `walks.json`, from the street over each stair to the roof.
- `falls.ts`: one column takes at most 21 panels with it, furniture included, a stair landing 19. All columns of level 1: 174 fall, 55 of them floors. Take the whole set away: nothing falls.
- `npx tsc --noEmit`: clean.
- `curtains.ts` runs the glass shader's sums on the compiled panes, for every seed and seven directions: curtains 0.00 %. Looking along the wall at more than about 65 degrees, one seed in 256 still shows a sliver.
- Trees: worked out from `data/geo/trees.json` with the rules of `settle.mjs`. I could not run `settle.mjs` itself, its plants are not in the repo.
- Lab, mission 14, with `build` merged in and this building staged: 9 of 9 games were finished (runner with seeds 1 to 4, vandal 1 and 2, driver 1, 2 and 4), no rule broken. As always in the lab, a second player that knows the way ends the game after the first one's 15 seconds. The full set of games was not played.
- Ceilings, floors and walls looked through with rays: no gaps. Rooms looked at with a small renderer of my own (flat colours). That says nothing about materials, lamps or glow.
- Not tested: how it looks in the game (no GPU here).
## Pictures, please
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
- `docs/CAMPUS.md`: the row for Supple can say that it is right and can be entered.
- `landmark-kit`: `catalog.mjs` still lists `supple`. Take the line out, or building it again will write the old shell over this model.
- Mission 14: the set `occupied` and its places (PLACES.md) are there to be used. The mission does not switch the set on yet.
- Lab: before `build` was merged, the test player got stuck at a corner of the shed (-712.1, 9.1, 160.6) in the act `store` with seed 1. With `build` that no longer happens. Nothing to do.
- `material.ts`: the glass shader has no kind for offices, curtains come by chance for every authored building. Each of us now works round that in the own folder (`panes.py`, here and in `landmark-roy`). Better for all: let a name such as `glass#rrggbb@0.9` without a stated size mean blinds or nothing. The room behind an empty pane also still has a sofa and a picture on the wall.
## Open
Only what the pictures show.
