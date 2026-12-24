state: ready
step: Commons done, Jones done (steps 1 to 4 each: structure, outside, inside, set `occupied`, lamps, places, notes). Education is next.
## Take over
`tools/city/heroes/landmark-commons/`: `model.py` (structure, places), `outside.py`, `dress.py` (inside and the army), `pieces.py` (shared by all three buildings), `hero.json`, `ground.json`, `lights.json`, `PLACES.md`, `NOTES.md`. Build: `python3 tools/city/heroes/landmark-commons/model.py`, then `hero.ts build`.
`hero.json` was turned by half a turn: +y is now the real front, toward the Quad. The cuts lower the terrain inside the cellar only.
`tools/city/heroes/landmark-jones/`: the same files, on `landmark-commons/pieces.py`. Its four cuts lower the terrain under the yard floor, the far end of the hall, the terrace and the upper deck; without them the hill stands on the terrace.
## Tested
Commons:
- Compiles on this machine: 1223 panels, 58,010 triangles outside, about 120,000 inside, far 41. Note from the compiler: 320 panels stand with the ground storey gone. These are the floors on the rock under the hall and what stands on them; the outer walls, posts, wings and roofs come down.
- Walked with the game's movement (`science-kit/walk.sh --ways`) from the front lawn with all furniture: every named place reached, each by at least two routes ("all good"). Also without the set `occupied`. With all doors left shut (`--shut`) nothing inside is reached: the way in is always a door, a player opens or breaks it.
- Collapse, with `Structure` from `city-load.ts`: any single wall or column brings down at most 9 other panels.
- After helpers moved from its `dress.py` to `pieces.py`: made again, same panels and triangles.
Jones:
- Compiles: 1363 panels, 58,439 triangles outside, 104,729 inside, far 12. Note from the compiler: 294 panels stand with the ground storey gone (floors on the earth and what stands on them).
- Walked with `--ways` from the lawn, with furniture, with and without `occupied`: every named place reached, each by at least two routes ("all good"). The last small changes (terrace tables, two work lights) were walked with the set only.
- Collapse: any single wall or column brings down at most 8 others; a row of columns brings down 22 to 57 others in the kitchen wing, 39 or 99 from the yard floor, 39 under the raised middle.
Both:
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
Jones (c39687), noon and dusk:
- along: -390.7, -3.2, 166.5 -> -408.8, -2.9, 138.2
- name: -426.6, -1.0, 104.6 -> -431.4, -2.7, 123.8
- end: -453.0, -1.9, 122.7 -> -432.8, -2.5, 129.3
- lawn: -380.2, -3.9, 149.5 -> -385.1, -2.9, 170.5
- yard: -351.0, -8.4, 207.7 -> -379.4, -5.5, 193.9
- road: -435.2, -1.2, 212.6 -> -414.6, -3.5, 189.2
- east: -445.2, -1.0, 167.0 -> -427.7, -2.2, 161.2
- roof: -413.7, 4.0, 195.2 -> -386.1, -0.5, 176.7
- terr: -414.3, -2.7, 125.2 -> -400.3, -3.2, 156.4
- wood: -397.3, -0.9, 136.0 -> -408.8, -2.9, 149.9
- low: -382.1, -3.7, 159.5 -> -397.5, -4.1, 157.1
Jones at night with `occupied`:
- spit: -407.9, -2.6, 145.1 -> -408.5, -3.1, 136.8
- wheel: -409.3, -2.7, 140.8 -> -405.6, -2.9, 141.6
- well: -433.0, -2.6, 144.5 -> -427.3, -2.7, 154.0
- taste: -365.4, -2.6, 189.7 -> -369.6, -3.2, 185.3
- tinker: -372.6, -6.9, 185.8 -> -378.8, -7.6, 191.3
- west3: -407.7, -2.6, 181.1 -> -397.1, -2.8, 184.5
- south3: -407.3, -2.6, 184.0 -> -408.0, -2.8, 192.3
- kit: -387.1, -2.6, 170.8 -> -379.7, -3.1, 185.9
- hall: -400.1, -2.6, 164.5 -> -422.5, -3.2, 146.4
- loft: -422.2, 0.5, 157.2 -> -420.8, -0.7, 168.7
## Needs from others
- `docs/CAMPUS.md`: the rows for Commons and Jones can say "done, inside and outside, set occupied" (I do not touch that file).
## Open
Education.
