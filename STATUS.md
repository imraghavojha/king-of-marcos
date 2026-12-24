state: ready
step: 1 of 4, structure of `landmark-joann` is in; working on step 2, the outside

## Take over
- `tools/city/heroes/landmark-joann/` (`model.py`, `places.py`, `ground.json`, `hero.json` with a ground cut, `PLACES.md`). Replaces the empty shell. Make `model.glb` with `python3 tools/city/heroes/landmark-joann/model.py`.
  What is in: outer walls, windows, the glass front over four storeys, all floors, four stairs, rooms with doors, roofs with skylights and parapets. Not in yet: the bridge from the slope, yard, furniture, lamps, the set.

## Tested
- Types and `tests/sim` before the start (`tools/cloud/setup.sh`: Ready in 92 s).
- Compiled and staged: 2,497 panels, 14,948 triangles outside, 41,433 inside.
- `science-kit/walk.sh landmark-joann -41,-3.5,0.2 --ways`: every named place reached, and none of them hangs on a single door.
- Supports: with any one wall of any storey gone, at most 50 of 2,497 panels fall. With a row of columns gone, the floor over it falls (18 to 42 panels).

## For `mitte-roy`: the glass joint
My east side ends exactly on the surveyed line, model (44.976, 19.755) to (45.38, -22.54). It has two openings, one over the other, each 3.0 m wide and 3.0 m high, without doors:

| | north jamb (x, z) | middle (x, z) | south jamb (x, z) | floor y | top y |
|---|---|---|---|---|---|
| level 2 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 16.50 | 19.50 |
| level 3 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 21.30 | 24.30 |

World metres. The long corridor of each floor runs straight at them. The wall is 0.4 m thick and lies on my side of the line. The hill stands about 1.3 to 1.7 m above my lowest floor there, so nothing of mine is under the joint except wall.

## Pictures, please
None yet, they come with step 2.

## Needs from others
Nothing.

## Open
Steps 2 to 4 of the main building, then `landmark-joann-wing`, `west-870`, `west-science-greenhouse`.
