state: ready
step: `landmark-joann` is complete (steps 1 to 4). Working on `landmark-joann-wing`, then `west-870` and `west-science-greenhouse`

## Take over
- `tools/city/heroes/landmark-joann/`, whole folder. Replaces the empty shell. Make `model.glb` with `python3 tools/city/heroes/landmark-joann/model.py`; it runs the other scripts in the folder.
  In: four storeys furnished, stairs, hall with bridges, court with the glass front, concrete bridge from the hill, roofs, annex, sheds, kiln yard, sculpture yard, far model, 166 lamps, `PLACES.md`, `NOTES.md`, the set `occupied`.

## Tested
- Compiled and staged: 3,072 panels, 52,926 triangles outside, 118,190 inside, 160 far (Ingram: 3,904 panels, 77,757 and 146,630).
- `science-kit/flood.ts` (the check behind `walk.sh`, with a box wide enough for the bridge) on the furnished model with the set: every named place is reached. With `--ways`, in eight parts, all eight finished: no named place hangs on a single door. (Two earlier `--ways` runs did not pass: one lost a part to lack of memory and I reported it as passed too early; its repeat found the annex behind a single door. The annex has a second door since.)
- Supports, with furniture and set: any one wall panel, column, partition or floor panel gone, nothing else falls. A whole wall of one storey gone, at most 53 panels fall, furniture included. A row of eight columns gone takes 25 to 39 down.
- Holes to the sky: `quad-kit/leaks.ts` counts every clear pane as a hole, so its long list says little here, as with Ingram. With the panes closed for the test, what is left outside the glass front of the hall is single rays at joints; one real sliver was found this way and closed. In the glass front about 4,400 rays of 1.1 million still pass, because the grid's clear panes are not in the mesh. I take that for the glass and not for gaps, but have not proved it pane by pane.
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
| Hall from the bridge, level 3 | -844.2, 22.9, 23.7 | -835.5, 20.8, 16.6 | Do the drying banners read, is it too dark? |
| Shields, level 2 | -829.4, 18.1, 5.8 | -816.8, 17.2, 11.1 |  |
| Scribe's desk | -845.3, 18.3, 6.6 | -846.8, 17.6, 4.8 | Can you read the notice about the cat? |
| Casts in ranks | -828.2, 22.9, 21.6 | -829.6, 22.3, 31.8 | People at first glance? |
| Forge | -829.2, 14.0, 21.1 | -828.7, 13.3, 29.7 | Orange and one white-blue light? |
| Darkroom | -871.4, 18.1, 30.9 | -856.3, 17.3, 29.0 | Red enough? |
| Painting studio | -820.1, 27.7, 22.8 | -828.3, 26.7, -7.9 |  |

## Needs from others
- Nothing that stops me. `mitte-roy` asks for `MITTE: 'MITTA'` in `content/names.ts`. The head of that file says buildings named after people keep their real names, so mine reads JOANN COLE MITTE. If you decide for MITTA, it is one constant, `TITLE` in `landmark-joann/outside.py`.
- `docs/CAMPUS.md`, line 143: the row for Joann Cole Mitte can change from `shell` when it goes in.
- For information: `cuts` lower the hill inside my outline. Beds close the edge along my east wall, except from model y -11 to 4, where the glass joint comes. Whoever builds the joint covers that strip.

## Open
- `landmark-joann-wing`, `west-870`, `west-science-greenhouse`.
- Height of the wing: the brief says 16 m. The survey's height comes only from a storey count, and in the 2024 aerial its shadow is about 1.6 m wide where the 9 m west block beside it casts about 2.9 m. That points to a shed of about 5 m. I build the tower as briefed, with one constant for the low version.
