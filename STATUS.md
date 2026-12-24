state: ready
step: 2 of 4, structure and outside of `landmark-joann` are in; working on step 3, the rooms

## Take over
- `tools/city/heroes/landmark-joann/` (`model.py`, which runs `outside.py`, `yard.py` and `places.py`; `ground.json`, `hero.json` with two ground cuts, `PLACES.md`). Replaces the empty shell. Make `model.glb` with `python3 tools/city/heroes/landmark-joann/model.py`.
  In: all storeys, four stairs, the hall with its bridges, the court with the glass front, the concrete bridge from the hill, roofs with pipes and plant as in the 2024 aerial, the annex, three sheds, kiln yard, sculpture yard, a far model. Not in yet: furniture, most lamps, the set.

## Tested
- Types and `tests/sim` before the start (`tools/cloud/setup.sh`: Ready in 92 s).
- Compiled and staged: 2,684 panels, 37,658 triangles outside, 41,889 inside, 160 far.
- `science-kit/flood.ts` (the check behind `walk.sh`, with a box wide enough for the bridge): every named place is reached. With `--ways`, the first run lost one of its three parts to lack of memory and I reported it as passed too early. Run again complete in eight parts, it found one place behind a single door, the annex. The annex has a second door now; the `--ways` run on the furnished model is still to come.
- Supports: with any one wall of any storey gone, at most 50 panels fall. With a row of columns gone, the floor over it falls (18 to 42 panels). Measured on step 1; the outside pieces came later.
- I looked at the shapes in a plain viewer of my own (flat colours, no game). That says nothing about materials, light or trees.

## For `mitte-roy`: the glass joint
My east side ends exactly on the surveyed line, model (44.976, 19.755) to (45.38, -22.54). It has two openings, one over the other, each 3.0 m wide and 3.0 m high, without doors:

| | north jamb (x, z) | middle (x, z) | south jamb (x, z) | floor y | top y |
|---|---|---|---|---|---|
| level 2 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 16.50 | 19.50 |
| level 3 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 21.30 | 24.30 |

World metres. The long corridor of each floor runs straight at them. The wall is 0.4 m thick and lies on my side of the line. The hill stands about 1.3 to 1.7 m above my lowest floor there, so nothing of mine is under the joint except wall.

## Pictures, please
Of `landmark-joann`, 10:00, clear. World metres.

| View | Camera | Target | Question |
|---|---|---|---|
| Court from the slope | -851.1, 15.9, 54.4 | -847.6, 19.3, 27.0 | Is the brick pale enough, does the glass show the hall? |
| Bridge toward the glass | -834.5, 18.5, 51.2 | -847.6, 20.3, 27.0 | Does the bridge meet the city's path at the hill end? |
| Under the bridge | -851.1, 14.0, 34.4 | -849.0, 14.8, 23.7 | Shaded, but not black? |
| Yard, north-east side | -783.9, 13.7, 2.4 | -819.5, 18.3, -9.9 | Do my paving strips fight with the city's service road? |
| Kiln yard | -849.6, 13.8, -75.6 | -846.4, 16.3, -52.5 | Is the city's yard wall there, and does anything stand in it? |
| Sculpture yard | -859.2, 13.9, -52.4 | -880.0, 13.9, -30.4 | Trees through the sculptures? |
| South side from the path | -891.2, 13.9, 22.5 | -862.2, 19.3, 17.0 | Calm enough? |
| Roofs from the main roof | -848.1, 34.2, -8.6 | -855.0, 21.3, -37.7 | |

## Needs from others
Nothing. For information: `cuts` lower the hill inside my outline. Beds close the edge along my east wall, except from model y -11 to 4, where the glass joint comes. Whoever builds the joint covers that strip.

## Open
Steps 2 to 4 of the main building, then `landmark-joann-wing`, `west-870`, `west-science-greenhouse`.
