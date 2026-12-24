state: working
step: `build` merged. New: south-admissions, then south-chill-plant, then the rooms of quad-academic, quad-nueces, quad-brazos. The test that nothing moves in the three quad buildings stands before the first change to them.
## Take over
`tools/city/heroes/landmark-commons/`: `model.py` (structure, places), `outside.py`, `dress.py` (inside and the army), `pieces.py` (shared by all three buildings), `hero.json`, `ground.json`, `lights.json`, `PLACES.md`, `NOTES.md`. Build: `python3 tools/city/heroes/landmark-commons/model.py`, then `hero.ts build`.
`hero.json` of Commons was turned by half a turn: +y is now the real front, toward the Quad.
`tools/city/heroes/landmark-jones/` and `tools/city/heroes/landmark-education/`: the same files, on `landmark-commons/pieces.py`.
`cuts` in all three `hero.json` are written by `model.py`. They now hold many small squares: the terrain grid is 2 m wide, and a cut that ends at the wall leaves earth sloping into the room. Take the new cuts together with the new models, not one without the other.
`clear` in all three `hero.json` is written by `model.py` too (`P.clear`): paving, steps, decks and 2.5 m before each door. Planting beds are left out.
## Changed after the first pictures
- Commons: the travertine texture is gone. Plain soft stone with thin, uneven joints, faint streaks and more dirt below the balcony and the sills, the render lighter. Jones's lower storey has the same stone.
- One of the two banner lamps before the arch lost its banner: it hung in front of the arch.
- `glass` is now only on windows and doors. The shader draws a furnished room with curtains behind every `glass` face, so it also stood in food-counter guards, skylights, bottles, a showcase and the one-way mirrors.
- Education: my six young trees on the south slope are gone, the survey has its own there. Survey trees in the way by `trees.json`: one in Education's paving, one in Jones's terrace; both are covered by `clear`. Jones's old oak in the gap between two decks stays.
- Names: Commons, Jones and Education carry their real names, only the university's is altered.
## Tested
All with furniture, staged with `stage.ts`:

| | Panels | Outside | Inside | Far |
|---|---|---|---|---|
| Commons | 1278 | 59,042 | 119,652 | 539 |
| Jones | 1409 | 59,983 | 105,177 | 425 |
| Education | 1797 | 32,700 | 119,564 | 342 |

- Walked with the game's movement (`science-kit/walk.sh --ways`), once with and once without the set `occupied`: "all good" for all three, every named place reached by at least two routes. Starts: Commons 0,-32,4; Jones -20,3,0.3; Education -4,30,-3.5.
- Collapse, with `Structure` from `city-load.ts`. Education with furniture: any single wall or column brings down at most 39 others (the tall pier; everything else at most 11), a row of five columns on the lowest level 265. Commons: at most 8 for one, 68 to 102 for a row of columns in the wing, 23 for a row of posts in the hall. Jones: at most 8 for one, 39 to 57 for a row.
- The collapse figures were measured before the last round. Since then no wall, column or floor changed; six standing trees at Education went.
- Slots in the floor at doorways: found and closed with thresholds. Left over: four in Commons and one in Jones, not at a walking door (windows of the gallery, the loft's own stairs).
- Earth above floors, measured with the client's own `cutGround`: it had stood up to 4.5 m high in rooms of Education, 4 m in the cellar of Commons, 2 m in the yard floor of Jones. Now every room is free but for slivers at a wall; outdoors some paving edges have up to 0.3 m of earth on them, one corner of Education's west porch 1.35 m.
- `npx tsc --noEmit` clean, `tests/sim` 300 of 300. `tools/city/buildings/hero.test.ts` cannot run here, with or without this work: it reads `example/model.glb`, which is not in this checkout.
- Not tested: frame rate, the look in the game, the lamps at night, mission scripts in these buildings. My own previews are plain renderings without the game's materials.
## Pictures, please
Noon and dusk, clear. World metres, camera -> target. Commons (c23587):
- north front: -139.5, -14.4, 96.0 -> -131.9, -15.2, 118.8
- north-east: -110.5, -16.6, 106.4 -> -115.7, -14.9, 119.4
- north-west: -157.7, -14.2, 114.7 -> -149.4, -14.9, 123.4
- the arch close: -138.7, -14.7, 103.4 -> -132.5, -15.8, 114.8
- yard, from the south: -124.2, -22.0, 184.3 -> -128.0, -18.4, 158.6
- south-east, fire stair and arcade: -97.8, -22.4, 151.1 -> -118.2, -19.4, 143.0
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
- low: -387.7, -3.8, 159.0 -> -397.5, -3.9, 157.0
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
The new planting beds, day:
- Commons west: -156.9, -17.4, 154.8 -> -145.3, -18.4, 151.1
- Commons wests: -148.9, -17.4, 167.8 -> -145.9, -18.4, 147.1
- Jones bank: -407.2, 0.0, 119.3 -> -417.3, -4.0, 118.8
- Jones lawnw: -340.8, -5.5, 181.9 -> -352.8, -5.0, 169.6
Education (c23402), noon and dusk, all four sides and the roofs:
- south: -13.6, -28.6, 169.6 -> -22.4, -22.1, 147.1
- sw: 1.2, -29.4, 166.6 -> -14.7, -24.1, 144.0
- recess: -4.5, -28.9, 151.6 -> -15.0, -26.6, 142.0
- d: 33.6, -31.1, 141.5 -> -2.0, -26.1, 134.0
- west: 33.9, -28.1, 116.7 -> 15.1, -25.1, 119.4
- north: -10.7, -17.4, 96.1 -> -13.9, -20.1, 107.5
- bikes: -18.2, -19.2, 105.9 -> 3.4, -20.5, 101.9
- ne: -49.9, -18.8, 110.6 -> -35.7, -20.1, 124.8
- east: -66.8, -23.7, 147.4 -> -49.8, -22.1, 138.9
- roof: 5.9, -8.1, 118.8 -> -29.7, -14.1, 138.0
- roofd: 14.9, -19.1, 132.1 -> -6.7, -19.1, 129.7
- bed: 39.9, -31.1, 172.4 -> 47.0, -32.9, 165.4
Education inside, by day without the set:
- class: -24.5, -28.1, 146.4 -> -33.8, -28.7, 137.6
- mirror: -28.0, -28.1, 135.8 -> -38.1, -28.5, 143.3
- play: -44.4, -28.1, 137.1 -> -49.0, -28.8, 147.9
- corr: -6.7, -28.1, 129.5 -> -36.4, -28.3, 133.8
- arch: -27.6, -23.7, 117.5 -> -28.6, -24.3, 110.6
- clinic: -2.7, -23.7, 126.9 -> 4.0, -24.3, 120.0
- lounge: -3.4, -19.2, 121.5 -> 11.5, -19.9, 122.5
- common: -9.4, -19.2, 146.0 -> -17.4, -20.0, 139.3
- lib: -21.3, -14.9, 133.4 -> -39.2, -15.5, 142.4
- kids: -46.3, -14.9, 138.4 -> -49.5, -15.7, 148.0
- stack: -23.9, -14.9, 147.9 -> -25.7, -15.2, 135.4
Education at night with `occupied`:
- dark: -42.0, -28.1, 140.4 -> -35.1, -28.7, 142.9
- inter: -13.3, -23.7, 128.4 -> -21.6, -24.3, 123.3
- watch: -23.9, -23.7, 129.3 -> -19.7, -24.3, 123.9
- print: -51.5, -23.7, 138.2 -> -40.5, -24.5, 147.7
- lect: 14.3, -23.7, 116.9 -> -3.2, -22.1, 112.0
- court: -4.2, -19.2, 117.2 -> 12.8, -23.9, 110.7
- hall: -14.6, -19.2, 108.2 -> -7.3, -19.9, 118.6
- cage: -22.7, -19.2, 119.8 -> -28.1, -20.1, 114.6
## Needs from others
- **Curtains, `src/client/world/buildings/material.ts`, `makeGlass`.** There is no kind for offices, and a building's author cannot choose one: the kind comes from the number of the panel. My panes now carry the mark `!1` (`glass#93a4ad!1`), which today changes nothing. **Until these two edits are in, the red and blue curtains stay.**
  1. `const kind = third.toConst(),` becomes `const office = sized.oneMinus().mul(step(0.5, vInfo.z)).toConst(), kind = third.toConst(),`
  2. in the same statement `cloth = step(0.42, kind).mul(shop.oneMinus())` becomes `cloth = step(0.42, kind).mul(shop.oneMinus()).mul(office.oneMinus())`

  Marked panes then have off-white blinds (about 6 in 10) or nothing. No other building uses the mark, so none changes; any other hero can use it. `tsc` is clean with it; the shader itself was not run, there is no graphics chip here.
- `docs/CAMPUS.md`: rows Commons, Jones Dining and Education can say "done, inside and outside, set occupied" (I do not touch that file).
- Whoever owns `cutGround` in `src/shared/city-load.ts` or Ingram: the 2 m grid leaves earth inside other cut rooms too. Measured in Ingram: 1.4 to 5.7 % of the cut area lies above the floor, at worst 5.57 m. `P.dig` and `P.beds` in `landmark-commons/pieces.py` solve it from the building's side.
## Open
Nothing left to build. Worth a look in the game: the pictures above, frame rate in Education's lecture hall and library, the corner of the west porch.
