state: ready
step: Commons, steps 1 and 2 (structure, ways in, outside). Rooms are still bare; the inside follows next.
## Take over
`tools/city/heroes/landmark-commons/`: `model.py` (structure), `outside.py`, `pieces.py` (shared by all three buildings), `dress.py` (empty until step 3), `hero.json`, `ground.json`, `NOTES.md`. Build: `python3 tools/city/heroes/landmark-commons/model.py`, then `hero.ts build`.
`hero.json` was turned by half a turn: +y is now the real front, toward the Quad. The cuts lower the terrain inside the cellar only.
## Tested
- Compiles on this machine: 880 panels, 56,350 triangles outside, 14,640 inside, far 41. Note from the compiler: 230 panels stand with the ground storey gone. These are the floors on the rock under the hall and the partitions on them; the outer walls, posts, wings and roofs all come down.
- Walked with the game's movement (`science-kit/walk.sh --ways`) from the front lawn: all named places reached, each by at least two routes. Ways in: front arch, west door, east door, side door at ground level, two dock doors, dock person door, arcade door, fire stair. Four stairs inside.
- Collapse, with `Structure` from `city-load.ts`: any single wall or column brings down at most 11 other panels. The south row of posts takes 23 with it, both rows 57, the ground storey 275.
- Not tested: frame rate, the look in the game.
## Pictures, please
Noon and dusk, clear. World metres, camera -> target. Commons (c23587):
- north front: -135.3, -15.2, 96.0 -> -132.2, -13.4, 116.8
- north-east: -106.6, -15.8, 98.8 -> -127.4, -14.4, 122.1
- north-west: -164.2, -14.4, 105.3 -> -139.5, -13.9, 121.9
- the arch close: -131.2, -15.3, 106.5 -> -132.6, -14.0, 114.8
- yard, from the south: -124.2, -22.0, 184.3 -> -128.0, -18.4, 158.6
- south-east, fire stair and arcade: -92.9, -21.8, 163.5 -> -119.9, -18.4, 145.3
- hall inside, bare: -145.8, -14.4, 134.0 -> -129.2, -13.4, 123.4
## Needs from others
- `docs/CAMPUS.md`: the row for Commons can say "outside done, ways in and stairs done" (I do not touch that file).
## Open
Commons step 3 (inside) and 4 (set, lamps, places). Then Jones, then Education.
