state: ready
step: Commons done (steps 1 to 4: structure, outside, inside, set `occupied`, lamps, places). Jones: structure, floors, stairs, ways in and the outside are in (steps 1 and 2), its rooms are still bare. Education after it.
## Take over
`tools/city/heroes/landmark-commons/`: `model.py` (structure, places), `outside.py`, `dress.py` (inside and the army), `pieces.py` (shared by all three buildings), `hero.json`, `ground.json`, `lights.json`, `PLACES.md`, `NOTES.md`. Build: `python3 tools/city/heroes/landmark-commons/model.py`, then `hero.ts build`.
`hero.json` was turned by half a turn: +y is now the real front, toward the Quad. The cuts lower the terrain inside the cellar only.
## Tested
- Compiles on this machine: 1223 panels, 58,010 triangles outside, about 120,000 inside, far 41. Note from the compiler: 320 panels stand with the ground storey gone. These are the floors on the rock under the hall and what stands on them; the outer walls, posts, wings and roofs come down.
- Walked with the game's movement (`science-kit/walk.sh --ways`) from the front lawn with all furniture: every named place reached, each by at least two routes ("all good"). Also without the set `occupied`. With all doors left shut (`--shut`) nothing inside is reached: the way in is always a door, a player opens or breaks it.
- Collapse, with `Structure` from `city-load.ts`: any single wall or column brings down at most 9 other panels.
- `npx tsc --noEmit`: clean.
- Not tested: frame rate, the look in the game, the lamps at night.
## Pictures, please
Noon and dusk, clear. World metres, camera -> target. Commons (c23587):
- north front: -135.3, -15.2, 96.0 -> -132.2, -13.4, 116.8
- north-east: -106.6, -15.8, 98.8 -> -127.4, -14.4, 122.1
- north-west: -164.2, -14.4, 105.3 -> -139.5, -13.9, 121.9
- the arch close: -131.2, -15.3, 106.5 -> -132.6, -14.0, 114.8
- yard, from the south: -124.2, -22.0, 184.3 -> -128.0, -18.4, 158.6
- south-east, fire stair and arcade: -92.9, -21.8, 163.5 -> -119.9, -18.4, 145.3
Inside, at night with the set `occupied`:
- the laid table: -146.2, -14.4, 134.5 -> -129.1, -13.9, 123.9
- forge and tray horse: -123.3, -14.4, 121.3 -> -118.9, -15.2, 124.9
- servery: -128.1, -14.4, 134.0 -> -133.9, -14.8, 139.3
- kitchen: -126.9, -14.2, 141.9 -> -129.6, -15.2, 154.8
- receiving hall from the bridge: -130.0, -17.7, 149.1 -> -128.2, -21.4, 160.7
- map room: -133.7, -10.2, 116.4 -> -130.9, -11.2, 118.6
- long room: -137.7, -14.4, 135.8 -> -141.1, -15.0, 152.5
## Needs from others
- `docs/CAMPUS.md`: the row for Commons can say "done, inside and outside, set occupied" (I do not touch that file).
## Open
Jones, then Education.
