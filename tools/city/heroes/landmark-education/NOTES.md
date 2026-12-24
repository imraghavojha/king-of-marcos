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
