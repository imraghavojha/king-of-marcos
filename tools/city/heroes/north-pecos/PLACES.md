# Pecos Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Pecos, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Front door | -119.14 | -21.58 | -173.66 | under the blue bay |
| Covered way | -112.49 | -21.58 | -173.79 | leads to Pedernales |
| Boat yard | -130.22 | -21.62 | -170.12 | cut into the bank |
| East door | -107.82 | -21.58 | -188.86 | steps down to the drive |
| Laboratory door | -132.86 | -21.58 | -191.79 | to the grass on the north |

## Pecos, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| River stair | -120.98 | -21.58 | -181.04 | open steps, the river of tile behind them |
| Boats | -128.79 | -21.58 | -177.55 | canoes on the wall |
| Map room | -131.28 | -21.58 | -183.33 | the valley on a table |
| Water laboratory | -132.36 | -21.58 | -189.24 | a year of bottles |
| Permits | -112.88 | -21.58 | -187.67 | counter |
| Drawing room | -130.11 | -17.68 | -176.21 | eight boards |
| Gauges | -132.66 | -17.68 | -189.17 | nine pens, nine creeks |
| Long table | -123.59 | -17.68 | -192.13 | over the hall |
| Director | -121.45 | -17.68 | -178.66 | over the front door |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`draw` 8, `fires` 1, `front` 6, `hall` 13, `lab` 2, `room` 21, `walk` 4, `work` 4

## Confirmed and guessed

Documented: outline with the porch to the south, eave height, flat roof, year (1959), two storeys. The brief gives the red-brown brick, the offices and the stair with open steps.

Guessed: every room, all windows and doors, and the use. The house is told as the office that measures the river. The names on signs are creeks and springs of the county; the levels, bottles, dates and curves are made up. The ground on the west lies 2 m above the floor in the survey, so a ditch and a yard are cut there and held by a wall of rough stone.

## What is here

- The one thing nobody else has: a river of blue tile. It fills the middle bay of both long fronts, runs down the wall behind the open stair and across the floor to the front door.
- The stair: planks on two steel strings with a landing on four posts, under a lantern of glass.
- Ground floor: boat room with canoes on the wall, a flat boat on its trailer and waders; map room with the valley on a table; water laboratory with a year of bottles; card files; permit counter; two offices.
- Upper floor: gallery, drawing room with eight boards, nine gauges that write on paper, the long table, the director, two offices and a common one.
- Ways in: front, porch, boat yard, east steps, laboratory door. Ways through: porch to laboratory door, boat yard to the east steps.
- Outside: court with bench and bikes, a covered way that meets the porch of Pedernales, a yard with three boats on a rack and a tank for testing meters, a flood staff in the grass.
- Set `occupied`: a war table with candles beside the stair, bedrolls, banners, a standard and sandbags in the court and at the east steps.

## Numbers

About 32,000 triangles outside and 47,600 inside. The compiler leaves no note.

Walked with the game's own movement: `quad-kit/walk.ts` with the 6 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut.
