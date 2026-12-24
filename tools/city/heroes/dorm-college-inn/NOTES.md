# The College Inn (`c20975`)

A student hall of nine floors and a basement, 46.5 by 18 m, standing in the slope: from the street one goes down to its lobby, from the lane behind one walks
straight into the basement. On its sign the name differs by one letter (THE COLLAGE INN, `content/names.ts`). It is the last week of December: closed for the
break, a few people stayed, soldiers have taken some rooms.

`model.py` holds the slab with its balconies, crest and roof; `inside.py` rooms, corridors, stairs and the balcony stairs; `lobby.py` the basement and the lobby;
`outside.py` the sunken entrance, terrace, forecourt and lane; `places.py` places, tree-free areas and routes. Shared pieces come from `../west-kit`.

## Documented
- The outline, the height, the number of floors (`data/geo/buildings.json`), the ground (the survey's height map).
- From the brief: upright strips of orange-tan brick and recessed white balconies with pale green glass; a white top edge with small square crenels; the entrance
  down a brick-walled stair under a white box sign; lime green sofas and white columns in the lobby; that one can climb from balcony to balcony.
- From the brief for every hall: corridors 1.8 m wide, doors every 3.5 m on both sides, fire doors, red exit signs, the furniture and the state of the rooms.

## Guessed
- **The steel stairs between the balconies.** Mission ladders are the only climbable ones, so the way up had to be something one can walk. A flight joins two
  neighbouring balconies on every floor, painted green like a later fire escape. One has to pass through two rooms on each floor to reach the next flight.
- The plan of every floor, the lounge in the middle, both inner stairs, the lifts; the lobby two storeys high, its gallery and stair, the painted sun on its wall.
- What fills the basement: bicycles, trunks, bedding, reception, office, television corner, kitchen, laundry, games room, bins.
- The terrace round the west end and the back with its green tables, brick grill and string of lights; the wall and the stair down to the lane.
- The lift machines on the roof.

## What nobody else has
- The way up the front, nine flights in the open, in full view of the street, ending on the roof. A shorter one climbs the back to the fifth floor.
- The heap of left luggage in the lobby, and a wall of keys behind the reception.
- The roof: the highest ground on this hill, with a white parapet of crenels 1.1 m high.

## Ways through
- Doors: the sunken front door, the west door on the first floor, the door by the bins on the lane, and the foot of each balcony stair.
- Two inner stairs from the basement to the roof, two balcony stairs. The lifts do not run.
- 62 of about 185 student rooms open, all but a few in pairs with a door between them.
- One way in only: the first-floor office, room 401, and the lounges, whose opening is 2.8 m wide.
- `walks.json` holds fifteen routes. The model writes it, so it moves with the walls. All are walked with the game's movement.

## Sets and lamps
- `occupied`: sandbags at the entrance, on the gallery and on the roof, a map table, crates and cots. About 14,800 triangles.
- Circuits: `base` and `c0` for the basement, `c1` to `c9` for the floors, `lobby`, `stairs`, `walk` (outside), `occupied`. `lights.json` has the full list.

## For whoever changes it
- Rooms are opened by `OPEN` in `model.py`, joined by `JOIN`. A bay that cannot be entered has no inside faces; add it there, or it shows holes.
- The hill: a cut lowers only the corners of the game's 2 m grid, so earth used to slope into the basement from every wall. `earthworks` in `../west-kit/hill.py`
  now cuts exactly as far as the floors need, for every building on this kit. `../west-kit/earth.ts dorm-college-inn` tells whether earth stands above a floor.
- "14 panels still stand with the ground storey gone": the middle bay over the entrance rests in part on the roof of the sign, which counts as ground.
- Outside there are about 6,000 triangles left of 60,000, inside about 20,000 of 120,000.
