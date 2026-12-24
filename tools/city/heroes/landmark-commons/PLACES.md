# Commons Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| front door | -132.7 | -16.05 | 114.12 | red doors deep in the big arch, six steps up from the lawn |
| west door | -153.86 | -16.05 | 122.82 | red door of the small west wing |
| east door | -115.69 | -16.05 | 117.77 | red door of the small east wing |
| side door | -143.61 | -19.35 | 153.14 | at ground level on the west side, into the mezzanine |
| dock | -127.12 | -22.65 | 162.12 | two roll-up doors over the yard |
| dock person door | -124.15 | -22.65 | 161.68 |  |
| arcade door | -117.64 | -22.65 | 142.83 | under the glass gallery |
| fire stair | -114.58 | -16.05 | 146.42 | steel stair from the yard to the gallery |

## Main floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| great hall | -133.37 | -16.05 | 126.05 | open timber roof, two rows of posts |
| great hall west | -145.74 | -16.05 | 127.88 |  |
| great hall east | -118.43 | -16.05 | 123.84 |  |
| foyer | -132.24 | -16.05 | 117.29 |  |
| cloakroom | -139.79 | -16.05 | 117.5 |  |
| long room | -141.36 | -16.05 | 140.37 | second dining room |
| long room south | -138.28 | -16.05 | 161.15 |  |
| servery | -131.76 | -16.05 | 136.93 | counters |
| passage | -129.69 | -16.05 | 140.67 | between the two back stairs |
| kitchen | -127.83 | -16.05 | 150.5 |  |
| kitchen south | -128.24 | -16.05 | 160.67 |  |
| dish room | -119.89 | -16.05 | 134.47 | end of the dish belt |
| bakery | -119.58 | -16.05 | 154.34 |  |
| chef's office | -119.41 | -16.05 | 143.19 |  |
| gallery north | -116.33 | -16.05 | 134.65 | glass gallery over the arcade |
| gallery south | -112.81 | -16.05 | 158.39 |  |
| west wing | -152.31 | -16.05 | 124.41 | manager's office |
| east wing | -109.28 | -16.05 | 118.04 | staff room |

## Upstairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| minstrel gallery | -131.64 | -11.75 | 121.35 | looks down into the hall |
| map room | -133.07 | -11.75 | 118.53 |  |
| small dining room | -136.03 | -11.75 | 118.36 |  |
| balcony | -132.65 | -11.75 | 114.52 | three bays over the front door |

## Cellar

| Place | x | y | z | Note |
|---|---|---|---|---|
| receiving hall | -128.83 | -22.65 | 156.72 | two floors high |
| boiler | -140.77 | -22.65 | 144.33 |  |
| dry store | -138.72 | -22.65 | 158.18 |  |
| cold stores | -119.03 | -22.65 | 154.66 |  |
| mezzanine west | -138.72 | -19.35 | 158.18 | lockers and laundry |
| steel bridge | -129.94 | -19.35 | 149.2 | across the receiving hall |
| mezzanine east | -119.43 | -19.35 | 155.33 | over the cold stores |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`cellar` 19, `cold` 3, `dining` 9, `gallery` 3, `hall` 11, `kitchen` 25, `occupied` 6, `office` 4, `outside` 6, `servery` 5, `upstairs` 5, `walk` 4, `workshop` 4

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
