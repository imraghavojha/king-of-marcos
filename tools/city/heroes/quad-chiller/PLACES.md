# Centennial Chiller: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Yard gate, door | -127.71 | -16.47 | -97.28 | ramp from the road |
| West gate, door | -133.53 | -15.97 | -92.09 | beside the plant, level |
| South door | -122.47 | -14.37 | -82.24 | alley to Centennial Hall |

## Chiller: machine hall

| Place | x | y | z | Note |
|---|---|---|---|---|
| Between the machines | -128.35 | -15.97 | -86.91 | loud; no way to hear steps |
| Pumps | -127.78 | -15.97 | -90.52 |  |
| Under the stair | -123.92 | -15.97 | -88.7 |  |
| Catwalk | -127.38 | -13.07 | -91.33 | over the big door |
| South landing | -123.0 | -14.37 | -83.98 | down to the machines, up to the towers |

## Chiller: tower deck

| Place | x | y | z | Note |
|---|---|---|---|---|
| Stair, head | -124.13 | -10.57 | -91.14 |  |
| Hoist opening, door | -126.58 | -10.57 | -91.38 | drop of 5.4 m into the yard |
| Tower door, inside | -130.01 | -10.41 | -87.1 | under the fan of tower 1 |
| Between the towers, door | -128.1 | -10.57 | -87.15 |  |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Larder | -126.35 | -15.97 | -88.79 | hams on the catwalk, casks |
| Archers | -127.19 | -10.57 | -91.4 | mantlet at the hoist opening |
| Yard fire | -126.97 | -15.97 | -94.35 | brazier, water cart |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 8, `occupied` 2, `walk` 3

## Notes

**Documented.** The outline (10.5 by 9.6 m), the height (9.2 m), the flat roof and the place beside Centennial Hall come from the survey (`data/geo/buildings.json`, c62091, a height with confidence 0.68). The aerial shows a round fan on the west part of the roof. The brief gives louvred walls, two cooling towers with fans, thick pipes, a fenced yard and a catwalk.

**Guessed.** Everything else; no photo was at hand. The aerial shows one round shape, the brief asks for two towers, so there are two. They stand on a deck over the machine hall, because the outline is too small for towers beside it and 9.2 m is too high for one hall. The yard lies outside the surveyed outline, on open ground towards the road.

**What nobody else has.** Tower 1 is open for repair: you can walk in under its fan and look up at the sky between the blades. A panel of the louvres is out under the hoist, so you can jump 5.4 m into the yard.

**Levels** (building axes, x east, y north, z over the origin at -15.47 m): machine floor and yard -0.5, south landing 1.1, catwalk 2.4, tower deck 4.9, top of the louvres 9.2.

**Ways in:** big door and stair-bay door from the yard, which has a ramp to the road and a gate on the west; south door from the alley. **Ways through:** yard, machines, west stair, catwalk, stair bay, towers, hoist opening; alley, landing, machines, yard.

**Colours of the pipes:** blue is cold water, green goes to the towers. Two mains cross the alley to Centennial Hall at 3.75 m; they end at the line of its wall in the survey.

**The slope.** The ground rises 1.6 m from the yard to the alley. The south door opens at 1.1 onto a strip at its sill. The ramp runs from the yard down to the road side, 1.1 m.

**Set `occupied`:** the larder of the army in the cold hall: hams under the catwalk, casks, a butcher's table; a mantlet and arrows at the hoist opening; a cart of water casks and a brazier in the yard; two banners, a standard, three sandbag walls.

**Sound, for whoever does it:** loud and even inside, softer on the deck; no steps can be heard between the machines.

**Check note.** The stager says that `st.up1` still stands with the ground storey gone: it lies on the south landing, a slab on the ground.

**View.** `clear` in hero.json keeps an opening of 20 degrees free from the road in the north (35 m out) to the big door, and 8 m more on both sides for the crowns.
