# East Chill Plant: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Car park side | 177.91 | -35.52 | -42.78 | thirteen bays |
| North stair, foot | 198.42 | -35.52 | -70.65 | up to the yard |
| South stair, foot | 157.08 | -35.52 | -15.15 |  |
| Yard, north | 180.31 | -30.67 | -68.43 |  |
| Between the towers | 174.12 | -30.67 | -60.45 | two steel stairs |
| Yard, south | 152.39 | -30.67 | -32.62 |  |

## Hall

| Place | x | y | z | Note |
|---|---|---|---|---|
| Workshop | 192.18 | -35.52 | -70.31 |  |
| Switch room | 183.68 | -35.52 | -65.92 |  |
| Control room | 186.44 | -35.52 | -64.61 | window to the hall |
| Machine hall, north | 182.9 | -35.52 | -58.52 |  |
| Machine hall, middle | 173.94 | -35.52 | -46.49 |  |
| Tubes of chiller three | 167.53 | -35.52 | -45.16 |  |
| Behind the last wall | 156.25 | -35.52 | -24.75 | way to the shed |
| Catwalk | 175.05 | -33.27 | -50.65 | two stairs, two hatches |
| Niche of the old tunnel | 161.72 | -35.52 | -42.13 |  |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Red roof, north | 189.27 | -30.72 | -68.74 | the table of the shift |
| Red roof, south | 156.7 | -30.72 | -23.67 |  |
| Deck of the wet tower | 179.9 | -26.47 | -71.23 |  |
| Deck of the dry tower | 165.56 | -26.47 | -51.98 |  |

## Towers and shed

| Place | x | y | z | Note |
|---|---|---|---|---|
| Wet tower | 174.48 | -30.67 | -72.65 | it rains |
| Dry tower | 162.59 | -30.67 | -56.69 | somebody has lived here |
| Pump shed | 147.57 | -30.65 | -26.48 |  |
| Cellar of the shed | 146.44 | -35.52 | -27.32 | joined to the hall |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`control` 1, `fires` 2, `front` 6, `hall` 7, `shed` 2, `shop` 2, `stores` 2, `switches` 1, `tower` 2, `tunnel` 1, `yard` 7

# East chill plant (`c28958`, `c36934`)

A machine hall 66 m long and 10 m wide, dug into the slope between the upper road and the car park. Its flat red roof lies level with the
yard behind, so the roof is a terrace. In the yard stand two cooling towers, a generator and a transformer; at the south end a small pump
shed stands over a cellar that is joined to the hall. Axes: x down to the car park, y north along the hall.

`model.py` holds the hall and the roof; `hall.py` the machines; `behind.py` yard, towers, mains, shed, stairs, cuts; `dressing.py` small
things; `army.py` the occupation and the places. Built on `river-kit`.

## Documented
- Both outlines, eaves, roof colours and the ground (2.5 m above the origin behind, 2.4 m below it in front): `data/geo`.
- The aerial picture shows the red roof with one white pipe along its whole length, four branches to two white cooling units of equal
  size behind the hall, a small white unit south of them, a pale kerb strip before the front, and trees over a car park.
- Louvres, cooling towers, pipes and noise are the brief's.

## Guessed
- The front of thirteen bays, all rooms and machines, the catwalk, the towers' insides, the cellar, the walled-up tunnel.
- The survey measures 3.5 m from the origin; the towers rise to 6.7 m and their fans to 7.6 m, as the aerial shadow suggests.
- The sign has no real person or brand on it: EAST CHILL PLANT is a plain description.

## What one finds
- North to south: workshop, switch room and control room side by side, four places for chillers (one runs, one waits, one lies open to its
  copper tubes, one is sold), pumps in a row, water treatment, stores.
- The north tower rains. In the dry south tower somebody has lived since the shutdown: bed, books, lantern, nine strokes on the wall.
- The niche behind bars is the head of a tunnel to the old college. It does not lead on.

## Ways through
- In: four rolling gates and five doors in front, the hatch stair from the roof, the cellar of the shed. Six ways up: stairs on both banks,
  the hatch stair, a chest under the second hatch, the stair in the shed, two steel stairs to the tower decks.
- Through the hall one goes on the floor along the pumps, over the catwalk, or outside along the front; over the roof there are three stiles
  across the white main, which one can also climb. From the road one walks straight onto the roof of the shed.
- `walks.json` holds thirteen routes.

## Standing and falling
- No single wall, post or slab brings down more than five others. The eleven columns of the hall bring down its roof; more rows in
  `falls.json`.

## Sets and lamps
- `occupied`: beds near the warm pipes, washing between the machines, a map in the control room, hay in the dry tower, three watch posts and
  a fire on the red roof, breastworks before the gates, banners.
- Circuits: `hall shop control switches stores tunnel tower shed front yard fires`.
