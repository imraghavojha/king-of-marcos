state: working
step: tools/cloud/look.mjs takes pictures of the real game here, 12 to 25 s each; next Colorado, richer
## Take over
- `tools/cloud/look.mjs` and its section in `tools/cloud/README.md` (also one rule there: look yourself before asking for pictures)
- `tools/city/heroes/north-music` (Music, c39312), needs `tools/city/heroes/north-kit`
- `tools/city/heroes/north-agriculture` (Agriculture with yard shed and pavilion, c37363 c32794 c32205), needs `north-kit` too
- `tools/city/heroes/north-pecos` (Pecos, c34424), needs `north-kit`
- `tools/city/heroes/north-pedernales` (Pedernales, c29462), needs `north-kit`
- `tools/city/heroes/north-trinity` (Trinity, c27783), needs `north-kit`
- `tools/city/heroes/north-sabinal` (Sabinal, c33133), needs `north-kit`
- `tools/city/heroes/north-colorado` (Colorado, c23851), needs `north-kit`

## Tested
- `tools/cloud/look.mjs`: 960x600 at tier low, 4 cores, SwiftShader. Game runs after 8 to 10 s; first picture 20 to 25 s, later ones 12 to 18 s. Tried by day, at dusk, at night, in rain, with and without a set, with and without `--stage`. Old Main comes out as it should (gables, red roofs, turrets, brick court). Not tried: wall textures and plants, the pack `looks` is not published yet; walls are plain until then.
- north-pecos, the stop at 0.68, -12.75, 0.08: the rail in front is panel 317 of building 534, the *generated* Pedernales next door. It only stands there when `north-pedernales` is not staged. Reproduced by staging Pecos alone; with `north-pedernales` staged the rail is gone and all 6 routes pass. `origin/build` (ed2a0a7) holds only north-music, north-agriculture and north-pecos: Pedernales, Trinity, Sabinal and Colorado are missing there, so that Colorado is the generated house too. Taking over the folders named above solves both.
- `tools/cloud/setup.sh`: Ready after 99 s (types, tests/sim, lab 01 with 9 games), before any of my changes.
- At the end, with all seven in place: `npx tsc --noEmit` clean, `tests/sim` 291 of 291 pass, `quad-kit/walk.ts` passes all 60 routes.
- north-music: `stage.ts` builds 2,194 panels, 59,787 triangles near plus 670 glass, 133,054 inside, 112 far. The inside is over the 120,000 of HERO.md. One note left: `lobby.stair` still stands when the ground storey is gone.
- north-music: `quad-kit/walk.ts`, all 16 routes pass. `science-kit/walk.sh` reaches every place in PLACES.md with doors open and with doors shut. Repair shop, percussion and studio have one door only.
- north-agriculture: `stage.ts` builds 1,726 panels, 57,622 triangles near plus 1,057 glass, 108,563 inside, 156 far. One note left: the two loft stairs still stand when the ground storey is gone.
- north-agriculture: `quad-kit/walk.ts`, all 15 routes pass. `science-kit/walk.sh` reaches every place in PLACES.md with doors open and with doors shut. The seed bank and the cold store have one way in only.
- north-pecos: `stage.ts` builds 503 panels, 31,786 triangles near plus 442 glass, 47,478 inside, 26 far. No note.
- north-pecos: `quad-kit/walk.ts`, all 6 routes pass (walked again with north-pedernales in place). `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-pedernales: `stage.ts` builds 420 panels, 29,177 triangles near plus 336 glass, 54,089 inside, 74 far. No note.
- north-pedernales: `quad-kit/walk.ts`, all 7 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-trinity: `stage.ts` builds 433 panels, 36,798 triangles near plus 168 glass, 44,849 inside, 154 far. No note.
- north-trinity: `quad-kit/walk.ts`, all 5 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-sabinal: `stage.ts` builds 573 panels, 39,273 triangles near plus 166 glass, 42,308 inside, 120 far. No note.
- north-sabinal: `quad-kit/walk.ts`, all 6 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-colorado: `stage.ts` builds 380 panels, 33,784 triangles near plus 128 glass, 50,758 inside, 84 far. No note.
- north-colorado: `quad-kit/walk.ts`, all 5 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- Not tested: the look and the frame time in the game. I only saw my own software preview.
## Pictures, please
north-music, hour 16, clear sky, camera and target in world metres. Does it read as one building at speed, and is anything flickering or floating?
1. Court from the road: camera -155.4, -13.8, -119.0 · target -171.5, -14.8, -162.6
2. West wing and west door: camera -219.1, -12.8, -137.4 · target -191.2, -15.8, -159.1
3. Loading yard, east: camera -126.7, -16.8, -191.2 · target -147.4, -18.8, -196.7
4. Annex and north side: camera -228.5, -11.8, -215.3 · target -192.0, -15.8, -198.9
5. Recital hall from the back row, set `occupied` on: camera -173.5, -16.2, -171.8 · target -178.1, -17.3, -191.8
6. Choir room: camera -158.5, -16.5, -173.3 · target -151.0, -16.8, -185.6

north-agriculture, hour 16, clear sky, set `occupied` on; picture 5 once more at hour 21. Do the glass roofs sort well, and is the pink light too strong?
1. Street side and entrance: camera -52.5, -19.7, -178.6 · target -20.2, -24.7, -164.1
2. Glasshouses from below: camera 35.5, -24.7, -205.7 · target 27.8, -26.7, -165.3
3. Yard with chute, tractor and siege cart: camera -24.0, -22.3, -140.7 · target 3.5, -24.2, -143.5
4. Sale pavilion, open side: camera 79.1, -26.7, -163.3 · target 68.9, -28.7, -143.1
5. Seedling house under its lamps: camera 16.7, -24.0, -158.8 · target 10.0, -25.7, -173.0
6. Machine hall from a roll door: camera 15.3, -22.7, -142.7 · target 25.6, -24.5, -146.6

north-pecos, hour 16, clear sky; picture 5 with set `occupied` on. Does the blue bay read at speed, and do the open steps sort well against the tiles?
1. Court and blue bay: camera -125.4, -16.8, -160.5 · target -119.8, -18.8, -176.2
2. Covered way and east steps: camera -97.4, -15.8, -168.1 · target -116.4, -18.8, -179.0
3. North side with the flood staff: camera -104.4, -15.8, -206.5 · target -121.1, -18.8, -190.3
4. Boat yard: camera -124.5, -18.4, -167.9 · target -132.3, -20.8, -172.2
5. River stair: camera -116.3, -20.0, -181.3 · target -123.4, -18.8, -187.1
6. Gauges: camera -128.2, -16.0, -185.7 · target -135.9, -17.0, -189.7

north-pedernales, hour 16, clear sky; picture 5 once more at hour 21. Do the 218 clocks flicker, and do the lit dials on the roof glow too much?
1. Terrace with sundial: camera -99.4, -19.1, -144.1 · target -107.1, -20.1, -152.6
2. East steps and the clock on the ridge: camera -92.9, -16.7, -177.5 · target -109.6, -19.2, -161.2
3. Rolling door and bell cart: camera -122.4, -17.7, -132.6 · target -117.8, -19.9, -148.0
4. Porch, with the covered way of Pecos in front: camera -111.1, -19.3, -180.4 · target -112.2, -19.7, -169.9
5. Hall of clocks: camera -107.8, -19.7, -158.6 · target -116.7, -19.9, -162.7
6. South room with the town dial: camera -114.2, -19.8, -148.0 · target -110.2, -20.1, -155.0

north-trinity, hour 14, clear sky, set `occupied` off for 5 and 6. Do the skylights throw stripes on the floor and on the serpent, or does the roof stay dark? Picture 5 is the one that matters.
1. Lane to the east with the float door: camera -77.9, -20.2, -208.3 · target -77.1, -21.0, -198.1
2. Covered yard in the notch: camera -113.0, -17.8, -214.2 · target -96.2, -20.8, -206.7
3. Dock with the trailer: camera -81.1, -19.4, -156.3 · target -76.3, -21.3, -174.1
4. West side: camera -100.5, -18.8, -169.3 · target -92.2, -21.2, -184.3
5. Parade hall from the north: camera -86.4, -20.8, -203.4 · target -83.3, -20.8, -181.9
6. Row of giants: camera -78.2, -20.9, -181.0 · target -87.8, -20.9, -177.5

north-sabinal, hour 10, clear sky, set `occupied` off for 5 and 6. Is the printed page on the web of paper legible as a page, and does the red roof sit right beside Trinity's dark one?
1. Terrace and corner from the south-east: camera -24.9, -22.1, -192.5 · target -44.2, -24.3, -193.0
2. Post office from the north-east: camera -52.1, -22.7, -237.9 · target -58.9, -24.0, -224.9
3. Loading drive: camera -32.3, -22.7, -213.2 · target -41.4, -24.2, -208.8
4. Under the pergola: camera -45.2, -22.7, -180.9 · target -42.6, -24.3, -191.4
5. Press hall with the web overhead: camera -47.3, -23.8, -194.2 · target -55.7, -23.3, -198.4
6. Brass boxes: camera -52.2, -23.8, -220.4 · target -61.3, -24.3, -213.9

north-colorado, hour 16, clear sky, set `occupied` off for 5, on for 6. Do the gaps between the shelves stay dark, and can the years on their ends be read at 2 m?
1. Porch in the notch: camera -6.5, -24.5, -213.0 · target -16.3, -25.9, -205.1
2. Reader's door from the north-west: camera -7.7, -22.5, -230.7 · target -15.2, -25.7, -219.3
3. Yard on the east: camera -23.0, -23.5, -185.5 · target -20.5, -25.9, -196.1
4. Stone books and porch: camera -11.0, -25.5, -200.0 · target -12.8, -27.1, -204.2
5. Cross aisle of the rolling shelves: camera -22.0, -25.6, -215.2 · target -31.6, -26.3, -211.8
6. Reading room as a court: camera -12.4, -25.5, -212.7 · target -20.1, -26.5, -218.0
## Needs from others
- `src/client/stage/campus.ts` loads `lights.json` and the probes of `hero.json` for `quad-*` and `old-main` only. Please add `north-*`, else these buildings are dark inside.
- A piano that sounds when it is hit: `Touch.impact(surface, position, energy)` in `src/client/audio/touch.ts` knows no single objects. `north-music/sounds.json` lists the panels that answer (`instrument`, world `center`, `half` size, `yaw`). Wanted: when `position` lies inside one of these boxes grown by 0.1 m, play that instrument too, louder with `energy`. The CC0 library in `tools/audio/music/sampler.py` has a piano and drums.
- `docs/CAMPUS.md`: the row of Music can go from **box** to `north-music`; inside and facade detail are guessed.
- `docs/CAMPUS.md`: the rows of Agriculture, its yard shed and its pavilion can go from **box** to `north-agriculture` (one folder for the three).
- `docs/CAMPUS.md`: the row of Pecos can go from **box** to `north-pecos`.
- `docs/CAMPUS.md`: the row of Pedernales can go from **box** to `north-pedernales`.
- `docs/CAMPUS.md`: the row of Trinity can go from **box** to `north-trinity`.
- `docs/CAMPUS.md`: the row of Sabinal can go from **box** to `north-sabinal`.
- `docs/CAMPUS.md`: the row of Colorado can go from **box** to `north-colorado`.
- `hero.json` has `clear` plots for the court, the doors and the yard of Music. If hand-placed plants stand in the court, they should go: the building brings its own oak.
## Open
- Guessed in north-music: all rooms, windows, the staff on the wall. See its NOTES.md.
- Guessed in north-agriculture: all rooms, the levels of the glasshouses, the pavilion as a sale ring. See its NOTES.md.
- Guessed in north-pecos: all rooms and windows, the use as a river office, the river of tile. See its NOTES.md.
- Guessed in north-pedernales: all rooms and windows, the use as a clock house, the clock on the ridge. See its NOTES.md.
- Guessed in north-trinity: the hipped shape of the roof, twelve skylights in two rows of six, all rooms, the use as a parade workshop. See its NOTES.md.
- Guessed in north-sabinal: hips and valleys of the roof, eaves of 1.3 m, all rooms, windows and doors. See its NOTES.md.
- Guessed in north-colorado: hips and valleys of the roof, eaves of 1.1 m, the grey part as a porch, all rooms, windows and doors. See its NOTES.md.
