# Education Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| forecourt door | -16.97 | -29.7 | 145.29 | under the overhang, beside the pier |
| west porch | 14.29 | -29.7 | 121.08 | glass doors |
| garden door | 12.13 | -29.7 | 133.41 | steps down to the garden |
| outside stair door | -16.54 | -25.3 | 139.88 | from the stair along the wall |
| stage door | 13.19 | -25.3 | 112.04 | level with the hill in the west |
| east door | -52.06 | -25.3 | 136.01 | end of the long corridor |
| main entrance | -12.49 | -20.9 | 108.47 | from the lawn and the bicycles |
| north passage | -36.14 | -18.9 | 100.67 | side door of the link |
| terrace door | -12.04 | -20.9 | 130.44 | from the flat roof of the low wing |
| balcony door | 14.49 | -25.3 | 121.05 | over the west porch |

## Lowest level

| Place | x | y | z | Note |
|---|---|---|---|---|
| porch hall | 10.4 | -29.7 | 122.14 |  |
| long corridor low | -6.74 | -29.7 | 129.37 |  |
| model classroom | -30.08 | -29.7 | 142.64 | tiny chairs, letters, a tent |
| behind the mirror | -40.25 | -29.7 | 143.6 | sees the classroom |
| play room | -46.91 | -29.7 | 145.07 |  |
| workshop | 11.62 | -29.7 | 130.56 |  |
| music room | -1.74 | -29.7 | 132.49 |  |
| forecourt lobby | -20.49 | -29.7 | 143.28 |  |

## First level

| Place | x | y | z | Note |
|---|---|---|---|---|
| long corridor | -26.54 | -25.3 | 132.23 | seventy metres without daylight |
| lecture hall platform | 11.73 | -25.3 | 113.87 |  |
| interview room | -17.33 | -25.3 | 124.63 | the one-way mirror |
| watching room | -23.07 | -25.3 | 125.46 | the dark side of the glass |
| classroom | -24.15 | -25.3 | 141.78 |  |
| print shop | -44.93 | -25.3 | 144.78 |  |

## Lawn level

| Place | x | y | z | Note |
|---|---|---|---|---|
| entrance hall | -9.9 | -20.9 | 114.47 |  |
| lecture hall top | -4.45 | -20.9 | 117.22 |  |
| hall of tables | -24.11 | -20.9 | 121.06 |  |
| lounge | 4.46 | -20.9 | 123.0 |  |
| offices | -27.23 | -20.9 | 141.42 |  |
| terrace on the low wing | 3.63 | -20.9 | 131.2 |  |

## Top level and roofs

| Place | x | y | z | Note |
|---|---|---|---|---|
| curriculum library | -29.17 | -16.5 | 142.0 |  |
| reading room west | -13.33 | -16.5 | 139.72 |  |
| roof of the upper block | -25.78 | -12.1 | 137.47 |  |
| roof over the lawn wing | 1.06 | -16.5 | 113.39 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`archive` 6, `candles` 4, `children` 18, `corridor` 17, `corridor low` 18, `first` 18, `interview` 4, `lawn` 3, `lawn hall` 16, `lecture` 8, `library` 24, `lounge` 3, `low` 3, `observers` 2, `occupied` 3, `offices` 23, `outside` 10, `stairs` 8, `studio` 2, `tables` 6, `walk` 4, `wood shop` 4, `workshop` 11

# Education: what is known and what is guessed

Local axes: x along the long side, y downhill toward the road, z up from the origin in `hero.json`.

Known: outline, ground on all sides, height of 16 m (survey); a closed, pale buff brick block with sharp edges, narrow dark ribbons of windows under wide blank walls, blocks shifted against each other, one hanging out over a recess on a tall square pier with an outside stair along the wall; lawn and fifty bicycles uphill, a road round a round flower bed and young bare trees downhill; the model classroom, curriculum library, room with a one-way mirror, long corridors without daylight and lecture hall (the brief).

Guessed: where the rooms lie, the west porch with its balcony, the steel stairs over the roofs, the red roof, the colours inside, all wall texts, the garden and stage doors. The hill needs four levels at 4.4 m: the lowest opens to the road side, the third to the lawn.

## Inside

Each level has its own colours. Lowest: warm yellow, teal and orange, coloured lines on the floor, for small children: model classroom with tent, letters and tiny chairs, the dark room behind its mirror, play room, workshop, music. First level: grey-green and slate, the seventy-metre corridor, interview room with the second one-way mirror, archive, studio, clinic, print shop, bottom of the lecture hall. Lawn level: oak and orange carpet, entrance hall, hall of tables, lounge, offices, terrace. Top: green and brown, the library with stacks under skylights, picture books, reading room, a passage of old books. Quiet places: archive, reading room west, music room, terrace.

## The army (`occupied`)

A prison. The thing no other building has: **a gate and cages welded together out of bicycles**, the ones missing from the racks. The gate stands across the entrance hall, two cages in the hall of tables. The one-way mirror is used: a chair with straps under a laboratory lamp, and a clerk with candle, list and stool behind the glass. The court sits in the lecture hall. The print shop is the workshop where the bars are made: forge, half a bicycle on the anvil, a heap of wheels. Circuits `occupied` (fires), `candles` and `workshop` (white-blue).

## The ground

The building stands up to 4 m deep in the hill. The game lowers whole corners of a 2 m grid, so earth slopes into a room from the first corner outside a cut. `P.dig` in `landmark-commons/pieces.py` works out which further corners may go down because floor, paving or planting covers them, and writes all cuts to `hero.json`; do not edit the cuts there. `P.beds` lays stepped planting beds along the uphill walls, which cover the hollow. Without them earth lies in the classrooms.

## Rules worth keeping

One wall or column may go: at most 39 other panels follow, that many only with the tall square pier. A row of columns may not. Bookcases are drawn with spines only, tops of books on the low shelves. Check: `walk.sh landmark-education -4,30,-3.5 --ways`, also with `--without occupied`. The young bare trees on the south slope belong to the survey, not to this model.
