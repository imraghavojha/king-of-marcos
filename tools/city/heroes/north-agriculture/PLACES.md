# Agriculture Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Agriculture, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Street door | -28.82 | -25.24 | -165.83 | steps up from the west |
| Stair house | -0.19 | -29.44 | -182.72 | lowest door on the street side |
| Yard | 3.8 | -25.34 | -148.85 | between the wing and the machine hall |
| Cattle chute | -5.15 | -25.34 | -139.54 | holding pen, round tub, race, squeeze |
| Shed | -13.09 | -25.34 | -136.25 | six open bays against the bank |
| Stock barn | 4.01 | -25.34 | -132.25 | east end of the shed |
| Pavilion, upper door | 61.39 | -29.09 | -130.53 | from the hillside |
| Pavilion, truck ramp | 87.59 | -30.89 | -130.48 |  |

## Agriculture, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Entrance hall | -26.17 | -25.24 | -161.02 |  |
| Seed bank | -10.86 | -25.24 | -164.42 | wall of jars |
| Lecture room | -52.36 | -25.24 | -146.62 | wall of cattle brands |
| Club room | -21.81 | -25.24 | -149.82 | saddles and a trophy case |
| Seedling house | 13.68 | -25.94 | -164.15 | pink lamps |
| Warm house | 23.8 | -27.29 | -169.83 | round basin |
| Kitchen garden | 34.37 | -28.59 | -171.03 | lowest of the three |
| Machine hall | 22.77 | -25.24 | -142.51 | tractor under repair |
| Cold store | 31.32 | -25.24 | -154.84 | white room behind plastic strips |
| Hay loft | 35.1 | -21.74 | -146.61 | two stairs, wheel of a town well |
| Sale ring | 68.82 | -30.59 | -139.9 | rows of planks on the uphill side |
| Covered way | 52.75 | -30.59 | -158.13 | from the lower lobby |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`cold` 2, `corridor` 14, `front` 4, `glass` 6, `grow` 6, `hall` 9, `lab` 9, `lecture` 12, `pavilion` 9, `store` 4, `walk` 15, `work` 11, `yard` 12

## Confirmed and guessed

Documented: three outlines, heights, year (1972) and use come from the survey. The aerial of 2024 shows the long wing under one red-brown roof, three glass roofs in steps at its north-west corner, a tall hall with a long skylight beside them, a lean-to and a small barn round a paved yard, and the flat roof of the pavilion down the slope with a covered way to it. The brief asks for the shed roof, the glasshouses, the tractor, the seed trays, the cold store and the cattle chute.

Guessed: every room, all windows and doors, the levels of the glasshouses (they follow the hill), the use of the pavilion as a sale and show ring, all lettering, the brands on the lecture room wall (made up).

## What is here

- The one thing nobody else has: three glasshouses that step down the hill with a potting walk beside them, the first under magenta lamps. At night it is the pink window of the campus.
- The wing: seed bank with a wall of jars, soils lab with cut profiles, herbarium, food lab, club room with saddles, lecture room with a wall of cattle brands.
- The machine hall: a tractor with its engine open under a hoist, drill, discs, welding corner, benches; below a hay loft the cold store, the parts store and the seed store; on the loft the wheel of a town well.
- The yard: holding pen, round tub, curved race, squeeze and loading ramp; six open bays with feed, hay, calves' and sheep's pens and iron; a stock barn dug into the bank.
- The pavilion: a ring with rows of planks up to the hillside door, an auctioneer's box, pens, show tables.
- Ways in: street door, stair house, two yard doors, link, lecture room, hall (two roll doors and two small ones), last glasshouse, lower lobby, pavilion on four sides. Ways through: street to yard, street down through the glasshouses to the grass, yard through the hall and the walk to the pavilion.
- Set `occupied`: the glasshouses are the army's kitchen garden (table, pot, herbs drying, barrels), the green tractor in the yard has a siege cart behind it, straw men stand in the sale ring, sandbags and banners at the doors.

## Numbers

About 58,600 triangles outside and 108,700 inside. The compiler leaves one note: the two loft stairs still stand when the ground storey is gone, because they rest on the ground.

Walked with the game's own movement: `quad-kit/walk.ts` with the 15 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut. The seed bank and the cold store have one way in only.
