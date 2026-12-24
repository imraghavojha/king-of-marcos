state: ready
step: 1 and 2 of 4 done (structure and ways in; the outside); 3 of 4 in work (inside, floor by floor)
## Take over
`tools/city/heroes/landmark-supple/`: `model.py`, `rooms.py`, `outside.py`, `roof.py`, `lights.json`, `places.py`, `hero.json` (now with two `cuts`), `ground.json`, `walks.json`, `falls.ts`, `NOTES.md`, `PLACES.md`. Run `python3 tools/city/heroes/landmark-supple/model.py` for `model.glb`. It is enterable, but the rooms are still empty.
## Tested
- Setup: Ready in 116 s (types, sim tests, lab 01).
- Staged: 2183 panels, 45300 triangles outside, 40700 inside, 473 far. One note is left, about paving and garden beds that rightly stay when the ground storey is gone.
- `science-kit/walk.sh`: all named places reached, with doors open and with doors shut. Seven ways in, three stairs. With `--ways` four places have a single door: the brick fin (levels 2 and 3), a store behind the end stair, the upper roof. Every other room has two or more.
- `quad-kit/walk.ts` with the game's movement: all three routes in `walks.json`, from the street over each stair to the roof.
- `falls.ts`: no single wall takes more than its own neighbours with it (at most 10 panels for one column, 19 for a stair landing). All columns of level 1: 96 panels fall, 55 of them floors.
- Looked at from all sides with a small renderer of my own (flat colours, sun and shadow, the cut ground): no holes, no floating parts. That says nothing about materials or light.
- Not tested: how it looks in the game (no GPU here), a mission in it.
## Pictures, please
Day 24 December, all at eye level, field of view 65, clear weather unless it says otherwise. Camera, then target, in world metres.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| 1 court | -762.8, 16.4, 113.7 | -749.6, 18.1, 135.0 | 15 | Does the gable read as steep brick with one pointed window? Is the porch dark enough? |
| 2 porch | -751.7, 16.0, 128.3 | -750.5, 17.6, 136.2 | 15 | Name legible, brick scale right, soldier courses too strong or too weak? |
| 3 garden, west end | -794.1, 15.3, 127.4 | -769.2, 16.1, 146.0 | 11 | Are the windows deep and dark? Do beds and grass meet without gaps? |
| 4 car park | -784.8, 11.6, 191.7 | -760.5, 16.1, 163.9 | 11 | Does the long front look like brick, or flat? |
| 5 car park door | -769.9, 11.1, 179.4 | -774.4, 12.1, 173.0 | 11 | Bare crape myrtles, planter, triangular hole |
| 6 back path | -694.5, 9.9, 159.3 | -720.7, 14.1, 146.0 | 9 | Low red roof and steps; does the mission's shed still fit against the long blank wall? |
| 7 street end | -698.3, 12.4, 112.4 | -714.2, 16.1, 127.9 | 17, rain | Stains, drain pipes, wall lamp |
| 8 roof, from the air | -721.7, 31.1, 153.2 | -751.4, 23.1, 143.4 | 12 | Red roof, ducts, dome: colour against the aerial |
## Needs from others
Nothing yet.
## Open
Steps 2 to 4.
