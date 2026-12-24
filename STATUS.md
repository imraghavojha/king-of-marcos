state: done
step: your notes from the first pictures: name MITTE, paler brick, no curtains, trees out of the way, roof, the blue wall; `build` is merged; all four folders are ready to take in

## Take over
- `tools/city/heroes/landmark-joann/`, whole folder. Replaces the empty shell. Make `model.glb` with `python3 tools/city/heroes/landmark-joann/model.py`; it runs the other scripts in the folder.
  In: four storeys furnished, stairs, hall with bridges, court with the glass front, concrete bridge from the hill, roofs, annex, sheds, kiln yard, sculpture yard, far model, 166 lamps, `PLACES.md`, `NOTES.md`, the set `occupied`.
- `tools/city/heroes/landmark-joann-wing/`, whole folder. Tower of 16 m, four storeys, one stair, hoist loft. Set `occupied`: the pigeon post, roll of arms, great banner, a plank bridge from level 3 to the low roof of the west block. 206 panels, 3,656 triangles outside, 10,976 inside, 34 far.
- `tools/city/heroes/west-870/` (c36234), new. Equipment house, two rooms, four doors, pallets up to the roof. Set `occupied`: four bicycles that make the light. 65 panels, 3,969 outside, 4,050 inside, 10 far.
- `tools/city/heroes/west-science-greenhouse/` (c20641), new. Three glass bays stepping down the slope beside a head house of five rooms, five ways in. Set `occupied`: the last tomato, beds under the bananas, helmets as flower pots, a still. 357 panels, 26,726 outside (the plants count here, one sees them through the glass), 10,101 inside, 66 far.
- The last three use `common.py` and `things.py` in `landmark-joann/`, so take that folder with them. Each is made with `python3 tools/city/heroes/<folder>/model.py`.

## Your notes from the pictures
- **Name:** MITTE on wall and sign, in the notes too.
- **Brick:** `brickTan#d0b9a2@0.22`, low walls `brickTan#c8b19a@0.3`, exactly the twin's strings. The wing has the same. The head house of the greenhouse was too yellow as well and is now `brickTan#c8ae96@0.35`.
- **The dark blue wall in the kiln yard is not on the main block.** It is the old shell of `landmark-joann-wing`, which stands at the right edge of that picture: `landmark-kit/campus.mjs`, line 265, gives it one plain box of `paint#4c5457`, 4.9 m wide, over its whole height. My wing has brick, windows and a door there. **Taking `landmark-joann-wing/` in removes the blue wall.** I drew all walls of the main block again from that camera: brick everywhere.
- **Curtains:** the shader has no kind for offices; it draws lots for every pane. I use what `mitte-roy` found (`panes.py`: a pane states its size and place, so the curtains start outside it). Checked on the compiled panes of all four buildings with the shader's own rule, 200 seeds and five angles: blinds in off-white 52 %, nothing 48 %, curtains 0.2 to 0.3 %, only when one looks along the wall at 69 degrees.
- **Greenhouse and skylights:** their panes were drawn as glass, and glass in the game shows a painted room. Nobody could have seen the plants. The panes are open now: frames, algae along the lower edge, a few sheets white with lime.
- **Trees:** `clear` in all four `hero.json`. With the rule of `settle.mjs` on `data/geo/trees.json`: the tree at (65.9, -31.7), at the hill end of the bridge where the paths meet, goes; the one at (55.3, -25.7), whose crown hung over the deck, steps back 2.4 m; one in the sculpture yard, one at the greenhouse and a few others move a little. The big plane beside the walk at (37.6, -39.6) stays. The plants that `place.py` adds itself are not on this machine, so I could not see which one came through the deck; whatever stands there is now inside the outline.
- **Roof:** pipes on old timbers over rubber mats, laps every 2.4 m, flashing and dirt along every parapet, 18 drains with puddle marks and leaves, patches, walking pads to the units, a thin pipe along the parapets, rolls of membrane, a tar kettle, and three folding chairs over the court where the sign painters take their break. The red is a little brighter, as in the aerial.
- **The hall from far off** (from a note by `mitte-roy`): the game draws rooms only within 20 m of the camera. 60 pieces that one sees through the glass front from further away are now part of the outside.

## Tested
- Compiled and staged: `landmark-joann` has 3,070 panels, 59,533 triangles outside, 116,450 inside, 160 far (Ingram: 3,904 panels, 77,757 and 146,630). All four models come out the same, byte for byte, when made twice.
- **The seam with `landmark-roy`** (`build` merged into this branch, both staged together, `quad-kit/walk.ts` for both, the game's own movement): 25 of 25 routes pass with Roy as in `build`, 27 of 27 with Roy's newest version (`cloud/mitte-roy`, 802333e), both repeated with the model as it is now. Before the change Roy's route "street, long outside stair, south walk, forecourt" stopped at my bridge, as you wrote. My folder has a `walks.json` of its own now, ten routes.
  What changed: the white rails stop 3 m before the hill end on both sides, and one low step runs along each edge there, because the deck lies up to 0.4 m above the ground. The openings of the joint have not moved.
- **Doors, a correction:** the flood check opens every door, but in the game a closed door is a panel that has to be broken. My status did not say so. Six pairs stand open in `landmark-joann` now: bridge, court, footpath, sculpture yard, kiln yard, south block. The others are shut, as in Ingram.
- `science-kit/flood.ts` (the check behind `walk.sh`, with a box wide enough for the bridge) on the furnished model with the set: every named place is reached. With `--ways`, in eight parts, all eight finished, repeated on the version as it is now: no named place hangs on a single door. (Two earlier `--ways` runs did not pass: one lost a part to lack of memory and I reported it as passed too early; its repeat found the annex behind a single door. The annex has a second door since.)
- **Supports of `landmark-joann`, a correction.** I wrote that nothing else falls when any one panel goes. That was wrong: my script had been started without the option for single panels and printed 0 without measuring. Measured now, with furniture and set:
  - One wall panel gone: at most 4 others fall. One partition gone: fewer than 3. One floor panel: at most 8, the bridges of the hall that hang on it included. One column of the frame: at most 5.
  - One post of a stair landing gone: the landing, its flight and everything of that stair above it, up to 20 pieces. The stair is the one from `science-kit/lab.py`, which I may not change.
  - One round column of the concrete bridge gone: its two spans with rails and bicycles, up to 14 pieces.
  - A whole wall of one storey gone: at most 53. A row of columns gone: up to 54.
- Holes to the sky: `quad-kit/leaks.ts` counts every clear pane as a hole, so its long list says little here, as with Ingram. With the panes closed for the test, what is left outside the glass front of the hall is single rays at joints; one real sliver was found this way and closed. In the glass front about 4,400 rays of 1.1 million still pass, because the grid's clear panes are not in the mesh. I take that for the glass and not for gaps, but have not proved it pane by pane.
- The other three, staged with their sets, `--ways` on: every named place reached and none hangs on a single door. Wing 8 buildings and 830,140 standing places (before the last change, which moved no panel; the plain walk was repeated after it), `west-870` 53,276, greenhouse 68,256. The plain walk of all three was repeated after the changes to windows and glass and passes.
- Supports of the other three: in the wing one lost trestle leg drops the plank bridge (16 set panels), no wall takes more than 20 with it. In the greenhouse one lost post takes 5 pieces of frame, a whole row of posts 13, which is the roof of that bay, and the panes on them. In `west-870` the whole back wall gone drops the roof.
- `npx tsc --noEmit` clean, `tests/sim` 300 of 300 pass, with `build` merged. No mission was played: the lab was not run with these buildings.
- I looked at the shapes in a plain viewer of my own (flat colours, no game). That says nothing about materials, light or trees.

## For `mitte-roy`: the glass joint
My east side ends exactly on the surveyed line, model (44.976, 19.755) to (45.38, -22.54). It has two openings, one over the other, each 3.0 m wide and 3.0 m high, without doors:

| | north jamb (x, z) | middle (x, z) | south jamb (x, z) | floor y | top y |
|---|---|---|---|---|---|
| level 2 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 16.50 | 19.50 |
| level 3 | -817.00, 28.22 | -818.15, 29.18 | -819.31, 30.13 | 21.30 | 24.30 |

World metres. The long corridor of each floor runs straight at them. The wall is 0.4 m thick and lies on my side of the line. The hill stands about 1.3 to 1.7 m above my lowest floor there, so nothing of mine is under the joint except wall.

## Pictures, please
You have judged court, bridge, kiln yard and roof; these are for what changed since. `landmark-joann`, 10:00, clear. World metres.

| View | Camera | Target | Question |
|---|---|---|---|
| Bridge from the hill | -825.6, 18.9, 62.0 | -840.9, 20.3, 24.2 | Is the tree gone from the deck, does one see banners and stairs in the hall from here? |
| Court with the plane tree | -860.0, 17.3, 43.5 | -843.7, 20.3, 23.9 | Does the big plane stand well beside the walk? Is the brick right now? |
| Kiln yard, with the new wing | -849.6, 13.8, -75.6 | -846.4, 16.3, -52.5 | Brick instead of the blue wall at the right edge? |
| Windows of the yard side | -793.9, 13.9, -10.0 | -816.5, 22.3, -4.6 | Off-white blinds or nothing, no curtains? |
| Main roof | -845.6, 34.2, -5.5 | -832.9, 32.3, 29.3 | Pipes on timbers, seams, marks: enough, or too much? |
| Painters' break on the main roof | -832.1, 34.3, 28.6 | -836.0, 32.9, 35.6 |  |
| Low roof with skylights | -851.7, 23.0, -12.1 | -853.2, 21.3, -41.8 | Does one see down into the studios? |

Still open from the first list:

| View | Camera | Target | Question |
|---|---|---|---|
| Yard, north-east side | -783.9, 13.7, 2.4 | -819.5, 18.3, -9.9 | Do my paving strips fight with the city's service road? |
| Sculpture yard | -859.2, 13.9, -52.4 | -880.0, 13.9, -30.4 | Trees through the sculptures? |
| South side from the path | -891.2, 13.9, 22.5 | -862.2, 19.3, 17.0 | Calm enough? |
| Hall from the bridge, level 3 | -844.2, 22.9, 23.7 | -835.5, 20.8, 16.6 | Do the drying banners read, is it too dark? |
| Shields, level 2 | -829.4, 18.1, 5.8 | -816.8, 17.2, 11.1 |  |
| Scribe's desk | -845.3, 18.3, 6.6 | -846.8, 17.6, 4.8 | Can you read the notice about the cat? |
| Casts in ranks | -828.2, 22.9, 21.6 | -829.6, 22.3, 31.8 | People at first glance? |
| Forge | -829.2, 14.0, 21.1 | -828.7, 13.3, 29.7 | Orange and one white-blue light? |
| Darkroom | -871.4, 18.1, 30.9 | -856.3, 17.3, 29.0 | Red enough? |
| Painting studio | -820.1, 27.7, 22.8 | -828.3, 26.7, -7.9 |  |
| Pigeon post, wing level 4 | -859.6, 26.3, -60.6 | -857.1, 25.6, -61.9 | Do the birds read as birds? |
| Wing and plank bridge from the yard | -846.0, 14.0, -62.0 | -855.5, 20.0, -56.0 | |

The small buildings and the wing, same hour and weather:

| View | Camera | Target | Question |
|---|---|---|---|
| Glass bays from the slope | -734.5, 10.1, 215.0 | -729.1, 10.1, 196.1 | Does one see the green from outside? |
| Head house from the south-east | -713.5, 11.1, 177.7 | -729.4, 9.6, 194.1 | Do the south steps meet the path? |
| Warm house, first bay | -734.4, 9.2, 203.4 | -733.3, 8.9, 198.7 | Wet, warm and full enough? |
| The last tomato | -726.5, 9.2, 197.4 | -728.9, 8.7, 197.8 | Can you read the sign? |
| Desert and beans, third bay | -720.7, 9.3, 195.9 | -725.5, 9.1, 193.0 |  |
| Growth room | -729.0, 9.9, 186.5 | -733.4, 9.3, 187.1 | Violet, but not blinding? |
| Equipment house, front | -787.2, 13.9, 0.0 | -775.2, 13.7, -0.6 | Is anything of the city in the way? The aerial shows a parked truck here |
| Pallets to the roof | -775.1, 14.3, -11.9 | -774.5, 13.7, -2.7 |  |
| Four bicycles | -776.0, 14.0, 0.2 | -771.9, 13.3, 1.0 |  |

## Needs from others
- `src/client/world/buildings/material.ts`: a real kind for offices, so that `panes.py` can go; `mitte-roy` describes it exactly in its status.
- Please take Roy's newest version along with this one. In the version on `build` one white rail of the long stair still stands on my deck (building 60, -31); one can walk round it, and the newer version has left it out.
- `docs/CAMPUS.md`, line 143: the row for Joann Cole Mitte can change from `shell` when it goes in.
- For information: `cuts` lower the hill inside my outline. Beds close the edge along my east wall, except from model y -11 to 4, where the glass joint comes. Whoever builds the joint covers that strip.

## Open
- Height of the wing: the brief says 16 m. The survey's height comes only from a storey count, and in the 2024 aerial its shadow is about 1.6 m wide where the 9 m west block beside it casts about 2.9 m. That points to a shed of about 5 m. I built the tower as briefed; `HIGH = False` in its `model.py` builds the shed instead, and NOTES.md says what to change in `hero.json` with it.
- `west-870`: the 2024 aerial shows bare gravel and a parked truck on the surveyed outline, and a small brown roof about 10 m further west. I followed the survey. If the building should go there, only `origin` in its `hero.json` moves, then its `ground.json` and `cuts` have to be made again.
- With a set hidden, the loading door of the wing (level 3) opens onto a drop of 9 m.
- In the wing, `west-870` and the greenhouse all outside doors are shut and have to be broken. If they should stand open too, tell me which.
- Left from the old shell and no longer used: `site.json` and `counts.json` in `landmark-joann/` and `landmark-joann-wing/`.
