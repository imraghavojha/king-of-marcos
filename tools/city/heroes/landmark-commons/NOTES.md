# Commons Hall: what is known and what is guessed

Local axes: x east along the front, y north to the Quad, z up from 19.35 m below datum. `hero.json` was turned by half a turn so that y is the front.

Known: outline, eaves (7 m), ridge (12.9 m), ground on all sides (survey); the red flat roof over the kitchen, its silver ducts, the white strip along the east side, the roof shapes (public aerial picture, looked at, not stored); the front with its arch, red doors, balcony, lattice, grilles, steps, lanterns and banners (the brief).

Guessed: everything inside; the arcade and fire stair on the east side; the dock and its canopy; the number of windows on the west, south and east. The hill falls 7 m from the lawn to the yard, so a cellar that opens at yard level is likely, its rooms are invented.

## Inside

Main floor: great hall (tables under the ridge, small tables in the aisles, fireplace), servery with a hot line and a salad island, kitchen, dish room with the belt from the hatch in the hall to the washer, bakery, chef's office, long room with booths and a coffee bar, glass gallery. Upstairs: minstrel gallery, map room, small dining room, balcony. Below: receiving hall two floors high, boilers, dry store, three cold stores; between them lockers, laundry, spare furniture and switchgear. Quiet places: bakery, glass gallery, mezzanine east, dry store. The floors read apart by their colour: red tile and dark wood, carpet and brass, grey concrete.

## The army (`occupied`)

The officers' mess: nine tables laid as one, a high seat at the west end, the king's cloth on four trusses and on the balcony. In the east end an armourer: forge, anvil, cold work lights and the thing no other building has, **a horse of planks wearing armour riveted from the dining hall's own steel trays**, finished on one side only. The war map upstairs, colanders turned into helmets on the mezzanine, casks and hay in the cellar. Circuit `occupied` (forge, fires, flicker) and `workshop` (white-blue).

## The cellar and the hill

The cut of the cellar and the grid corners beside it are written to `hero.json` by `P.dig` in `pieces.py`. The planting beds along the west wall (`P.beds`) cover the hollow; without them earth lies in the boiler room and the dry store.

## Lamps

Circuits: outside, walk, hall, servery, dining, gallery, kitchen, office, upstairs, cellar, cold, occupied, workshop.

## Rules worth keeping

A way out must not depend on a trolley: every room was walked with its furniture (`walk.sh landmark-commons 4,34,2.6 --ways`). Everything that stands on a table names that table as its support. `glass` stands only on windows and doors: the shader draws a furnished room behind every such face. Window panes carry `!1`, the mark for "office" (`PANE` in `pieces.py`). Stone is plain `concrete` with joints from `P.courses` and streaks from `P.drips`, not `ashlar`, which looks like travertine in the game. `P.clear` keeps survey plants off paving, steps and doors.
