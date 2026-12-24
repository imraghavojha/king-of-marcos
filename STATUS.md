state: ready
step: north-music is finished; next is north-agriculture
## Take over
- `tools/city/heroes/north-music` (Music, c39312), needs `tools/city/heroes/north-kit`

Not yet: `north-agriculture`, `north-pecos`, `north-pedernales`, `north-trinity`, `north-sabinal`, `north-colorado` hold only survey data (`hero.json`, `ground.json`) and have no model.
## Tested
- `tools/cloud/setup.sh`: Ready after 99 s (types, tests/sim, lab 01 with 9 games), before any of my changes.
- `npx tsc --noEmit` and `tests/sim`: no failure.
- north-music: `stage.ts` builds 2,194 panels, 59,787 triangles near plus 670 glass, 133,054 inside, 112 far. The inside is over the 120,000 of HERO.md. One note left: `lobby.stair` still stands when the ground storey is gone.
- north-music: `quad-kit/walk.ts`, all 16 routes pass. `science-kit/walk.sh` reaches every place in PLACES.md with doors open and with doors shut. Repair shop, percussion and studio have one door only.
- Not tested: the look and the frame time in the game. I only saw my own software preview.
## Pictures, please
north-music, hour 16, clear sky, camera and target in world metres. Does it read as one building at speed, and is anything flickering or floating?
1. Court from the road: camera -155.4, -13.8, -119.0 · target -171.5, -14.8, -162.6
2. West wing and west door: camera -219.1, -12.8, -137.4 · target -191.2, -15.8, -159.1
3. Loading yard, east: camera -126.7, -16.8, -191.2 · target -147.4, -18.8, -196.7
4. Annex and north side: camera -228.5, -11.8, -215.3 · target -192.0, -15.8, -198.9
5. Recital hall from the back row, set `occupied` on: camera -173.5, -16.2, -171.8 · target -178.1, -17.3, -191.8
6. Choir room: camera -158.5, -16.5, -173.3 · target -151.0, -16.8, -185.6
## Needs from others
- `src/client/stage/campus.ts` loads `lights.json` and the probes of `hero.json` for `quad-*` and `old-main` only. Please add `north-*`, else these buildings are dark inside.
- A piano that sounds when it is hit: `Touch.impact(surface, position, energy)` in `src/client/audio/touch.ts` knows no single objects. `north-music/sounds.json` lists the panels that answer (`instrument`, world `center`, `half` size, `yaw`). Wanted: when `position` lies inside one of these boxes grown by 0.1 m, play that instrument too, louder with `energy`. The CC0 library in `tools/audio/music/sampler.py` has a piano and drums.
- `docs/CAMPUS.md`: the row of Music can go from **box** to `north-music`; inside and facade detail are guessed.
- `hero.json` has `clear` plots for the court, the doors and the yard of Music. If hand-placed plants stand in the court, they should go: the building brings its own oak.
## Open
- Agriculture, Pecos, Pedernales, Trinity, Sabinal, Colorado.
- Guessed in north-music: all rooms, windows, the staff on the wall. See its NOTES.md.
