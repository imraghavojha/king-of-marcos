# Housing & Residential Life (DHRL): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corner door | -558.45 | -2.79 | 258.21 | level with the foyer |
| Yard door | -598.63 | -7.32 | 287.92 | south side, to the stores |
| Roller door | -584.13 | -7.31 | 310.49 | open, a van backs up to it |
| Side door of the low hall | -585.4 | -7.31 | 306.28 |  |
| Yard | -588.02 | -7.31 | 302.54 | van, skip, bins |
| Street door of the little tower | -551.07 | -5.49 | 305.68 | half way between stores and terrace |
| Outer stair | -555.42 | -3.78 | 285.85 | to the terrace |

## Court

| Place | x | y | z | Note |
|---|---|---|---|---|
| Foyer | -563.84 | -2.77 | 264.6 | on the brass key let into the floor |
| Model of the hill | -565.21 | -2.77 | 264.92 |  |
| Court | -570.56 | -2.77 | 275.89 | the wall of keys, three storeys, 1,700 of them |
| Behind the counter | -574.36 | -2.77 | 278.11 | a door in the wall leads to the keepers' room |
| Tree of lost keys | -570.69 | -2.77 | 277.63 |  |
| Lower catwalk | -575.43 | 0.66 | 276.46 | before the keys |
| Upper catwalk | -575.43 | 4.09 | 276.46 | before the keys |
| Keepers' room | -577.15 | -2.77 | 281.59 | a safe |

## First floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall of assignments | -562.1 | -2.77 | 278.19 | a card for every bed on the hill; the drum of the room draw |
| Model room | -570.43 | -2.77 | 267.77 | a student's room, lit, for parents to see |
| Contracts | -580.81 | -2.77 | 270.01 |  |
| Class for wardens | -594.99 | -2.77 | 278.94 |  |
| Parcels | -592.93 | -2.77 | 284.28 | for those who had left |
| Inspectors | -589.04 | -2.77 | 290.96 | the shelf of forbidden things |
| Repairs desk | -582.8 | -2.77 | 288.15 |  |
| Staff kitchen | -573.16 | -2.77 | 287.64 | door to the terrace |
| Meeting room | -563.73 | -2.77 | 284.53 |  |

## Second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corner lounge | -565.36 | 0.66 | 266.56 | sees both streets |
| Night desk | -576.52 | 0.66 | 288.17 | somebody always answers |
| Office floor | -563.24 | 0.66 | 277.36 |  |
| Files | -593.31 | 0.66 | 275.43 |  |
| Repairs, the head | -593.3 | 0.66 | 270.37 |  |

## Third floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Board room | -566.57 | 4.09 | 266.55 | over the corner door |
| Map room | -563.18 | 4.09 | 273.91 | the hill on a wall |
| Plan library | -593.21 | 4.09 | 278.66 | every floor of every hall |
| Long room | -583.39 | 4.09 | 269.01 | mats, a piano |
| Director | -591.23 | 4.09 | 289.89 |  |

## Stores

| Place | x | y | z | Note |
|---|---|---|---|---|
| Mattress hall | -578.53 | -7.29 | 295.98 | racks to the roof, three aisles |
| Back aisle | -566.59 | -7.29 | 307.45 |  |
| Receiving | -581.59 | -7.29 | 289.37 |  |
| Lost property | -571.2 | -7.29 | 277.0 | bicycles, bears, trophies |
| Locksmith | -593.88 | -7.29 | 276.94 | blanks, two machines |
| Porters | -593.25 | -7.29 | 283.52 |  |
| Workshop | -590.17 | -7.29 | 269.67 |  |
| Linen | -581.36 | -7.29 | 269.09 |  |
| Old contracts | -571.85 | -7.29 | 269.0 | every year since the first hall |
| Menders | -563.49 | -7.29 | 271.94 |  |
| Boilers | -562.18 | -7.29 | 280.23 |  |
| Drivers | -591.1 | -7.29 | 289.46 |  |

## Roofs

| Place | x | y | z | Note |
|---|---|---|---|---|
| Terrace | -575.11 | -2.34 | 297.06 | tables on the roof of the low hall |
| Room of the little tower | -555.45 | -2.34 | 304.88 | over the street |
| Roof | -593.49 | 7.41 | 280.73 | flat, behind the tiles |
| Behind the lantern | -567.02 | 7.41 | 276.54 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`boiler` 2, `corridor` 46, `hall` 7, `hr1` 25, `hr2` 31, `hr3` 24, `lobby` 10, `offices` 14, `stair` 8, `stores` 26, `terrace` 2, `tree` 1, `walk` 10, `yard` 12

# The Housing Office (`c34856`)

The office that gives out the beds of the whole hill: a main block of three storeys over a basement of stores, a low hall of one storey at its side and a little tower
between them. It stands in a slope, so that the corner door is level with the first floor and the yard behind with the stores. It is the last week of December. Every hall
hands its keys in before the break, and here they hang. A few people are on duty for those who stayed; soldiers have found out that a list of all beds is useful.

`model.py` holds the outline, the parts and the measures; `frame.py` outer walls, floors, columns; `walls.py` inner walls, doors, both stairs; `roof.py` roofs, lantern, stair head,
tower stairs; `court.py` the court and the foyer; `rooms.py` the three office floors; `stores.py` the ground storey and the low hall; `yard.py` paving, yard, terrace, things on
walls and roofs; `places.py` lamps, soldiers, places, routes. Shared pieces come from `../west-kit`.

## Documented
- The outline with its cut corner, the height, the ground (`data/geo/buildings.json`, the survey's height map).
- From the public aerial picture: a flat roof behind a skirt of tiles, machines and a duct on it, the red roof of the low part, streets on two sides, a paved yard.

## Guessed
- Everything inside, all doors and windows, the storeys, the cream plaster, the arches, the corner portal, the name over it.
- The lantern over the court and the head of the east stair. They stand 1.4 m above the height in the survey.
- That the low part is a store. That the basement comes out level with the yard follows from the ground.
- The number of keys and their colours. The boards carry the names of the halls.

## What nobody else has
- **The court of keys**: three storeys under a glass lantern. One whole wall is keys, some 1,700 on fifteen boards, one board for every hall, a colour each, with catwalks and
  ladders before the upper two. Where a hook is bare, somebody stayed. Before it the counter KEYS AND ROOMS and a fir tree hung with keys nobody came back for.
- The foyer behind the corner door: a brass key 5 m long let into the floor, pointing at the counter, and a model of the hill.
- The hall of assignments: a card for every bed, and the brass drum from which room numbers are drawn.
- The model room, a student's room shown to parents, tidier than any on the hill.
- The inspectors' shelf NOT ALLOWED: what they carried out of rooms this year.
- The mattress hall: racks to the roof with every spare mattress, three aisles, a forklift. Mattresses are soft cover.
- Lost property, with a line of bears.

## Ways through
- From outside: the corner door (first floor), the yard door on the south side, the open roller door and a side door of the low hall, the street door of the little tower, the outer
  stair to the terrace.
- Up and down: the west stair from the stores to the third floor, the east stair from the stores to the roof, the little tower from the stores to the terrace. The terrace has a door
  into the staff kitchen, three steps down.
- The catwalks before the keys join the two sides of the court on the second and third floors.
- `walks.json` holds the routes. The model writes it, so it moves with the walls. What has only one way in is listed under "Tested" in STATUS.md.

## Sets and lamps
- `occupied`: sandbags at the corner door, in the court, in the yard and on the terrace, a map table in the hall of assignments, a radio in the board room, cots in the long room,
  boxes, a banner over the door, a standard at the street. About 10,000 triangles.
- Circuits: `lobby` (foyer and court), `tree`, `corridor`, `stair`, `offices`, `hr1`, `hr2`, `hr3` (rooms by floor), `stores`, `hall` (mattresses), `boiler`, `yard`, `terrace`,
  `walk`. For a power cut turn off all of them; the lantern still lets the moon into the court.

## For whoever changes it
- "52 panels still stand with the ground storey gone": the corner, the tower's landing and first-floor walls at the street rest in part on the ground there.
- Inside there are about 1,700 triangles left of 120,000. Whoever adds must take away; `../west-kit/weigh.py west-housing-office` shows where they are.
- A door on the lowest floor needs its pad to run through the thickness of the wall.
