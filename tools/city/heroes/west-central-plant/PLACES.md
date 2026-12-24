# Central Plant: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Street door | -560.06 | 7.48 | -181.15 | level with the lobby |
| West door | -531.83 | 7.48 | -183.53 | leads to the catwalks over the hall |
| Door of the pump gallery | -545.63 | 3.73 | -231.3 | steps down, east side |
| East door | -524.06 | 3.73 | -248.84 |  |
| Yard | -499.07 | 3.42 | -251.63 | transformers, tanks and pipes inside a fence; the gate stands open to the south |
| Roller door | -508.88 | 3.73 | -252.05 | open, 4 m wide |
| Tunnel mouth | -511.33 | 0.25 | -256.16 | at the foot of a ramp, 3 m under the yard |
| Foot of the steel stair | -491.21 | 3.75 | -236.83 | to the crew's floor, the loft and the roof |
| Fuel house | -467.45 | 2.85 | -259.13 | a forklift, sand, tyres |
| Oil store | -470.92 | 2.85 | -261.13 |  |

## Front

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -553.31 | 7.5 | -187.98 | the red flywheel of the first engine; coloured lines lead into the plant |
| Behind the flywheel | -557.67 | 7.5 | -183.57 |  |
| Gallery | -553.88 | 11.25 | -187.41 | over the lobby |
| Drawing office | -544.65 | 7.5 | -180.81 |  |
| Chief's room | -547.45 | 7.5 | -175.71 | a safe |
| Classroom | -556.6 | 7.5 | -193.76 |  |
| Washroom | -560.82 | 7.5 | -190.06 |  |
| Control room | -550.55 | 11.25 | -187.21 | the wall of dials; its windows look over the whole hall |
| Laboratory | -552.04 | 11.25 | -174.76 |  |
| Archive | -542.66 | 11.25 | -178.84 | drawings of every pipe on the hill |
| Crew kitchen | -559.86 | 11.25 | -195.86 |  |
| Machine room of the computers | -561.24 | 11.25 | -188.78 |  |

## Plant

| Place | x | y | z | Note |
|---|---|---|---|---|
| Before the boilers | -526.69 | 3.75 | -206.65 | number 3 burns |
| Behind the boilers | -513.17 | 3.75 | -216.91 |  |
| Old boiler | -530.03 | 3.75 | -223.46 | bricked in, from 1909 |
| Chillers | -536.97 | 3.75 | -199.1 | four, between them the pipes of the hill |
| Catwalk, middle | -531.63 | 7.5 | -206.2 |  |
| Catwalk over the boilers | -518.16 | 7.5 | -211.43 |  |
| Feed pumps | -533.75 | 3.75 | -231.08 | the stair to the cellar |
| Pump gallery | -548.8 | 3.75 | -216.43 | under the cooling towers |
| Dry cell | -544.47 | 7.5 | -225.08 | a tower that stands still, its blades overhead |
| Water room | -550.44 | 3.75 | -180.64 | softeners, salt, the town's main |

## Rear

| Place | x | y | z | Note |
|---|---|---|---|---|
| Turbine | -515.65 | 3.75 | -231.46 |  |
| Under the crane | -510.32 | 3.75 | -240.26 | a motor in pieces |
| Workshop | -500.84 | 3.75 | -238.47 |  |
| Switch room | -497.95 | 3.75 | -227.17 | power for the hill |
| Store | -505.29 | 3.75 | -224.02 |  |
| Battery room | -508.95 | 3.75 | -221.17 |  |
| Catwalk of the generators | -504.89 | 7.5 | -229.26 |  |
| Lockers | -498.54 | 7.5 | -231.98 |  |
| Showers | -494.27 | 7.5 | -227.48 |  |
| Crew room | -502.88 | 7.5 | -224.46 |  |
| Bunks | -508.09 | 7.5 | -220.61 |  |
| Loft | -499.38 | 11.25 | -230.84 | spare parts, a spare blade |

## Below

| Place | x | y | z | Note |
|---|---|---|---|---|
| Pipe cellar | -532.47 | 0.25 | -229.25 |  |
| South tunnel | -521.24 | 0.25 | -245.43 | to the yard |
| North tunnel | -544.36 | 0.25 | -206.41 |  |
| Tunnel head | -557.44 | 0.25 | -192.62 | the front stair goes up from here |
| Barred tunnel | -553.02 | 0.25 | -186.56 | to Old Main; the grating is chained |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof | -532.46 | 15.15 | -203.08 |  |
| Roof of the rear hall | -514.27 | 15.15 | -237.12 | sees yard and road |
| Tower deck | -544.55 | 15.15 | -215.04 | between the fans |
| Lookout | -550.72 | 15.15 | -178.94 | a room of open windows under the tiled hat, over the street |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`boiler` 1, `control` 3, `crew` 6, `fuel` 2, `generators` 6, `hall` 13, `lobby` 5, `occupied` 1, `offices` 13, `stair` 4, `switch` 4, `tower` 1, `tunnel` 13, `walk` 8, `water` 5, `yard` 11

# The Central Plant (`c26880`) and its fuel house (`c31895`)

The plant that makes steam, hot water and cold water for the campus, 41 by 87 m, standing in a slope: its street door opens on the first floor, its yard behind lies
3.8 m lower. It is the last week of December. One boiler of four burns, half the lamps are on, two men have the shift, and soldiers hold the house, because whoever
has the boiler has the hill.

`model.py` holds the outline, the outer walls and roofs; `frame.py` floors, columns, stairs, roof houses; `walls.py` inner walls and doors; `towers.py` the cooling
towers and the roof; `machines.py` the machine hall; `front.py` lobby, offices, control room, water room; `rear.py` generators, workshop, crew; `below.py` cellar and
tunnels; `annex.py` the fuel house; `yard.py` paving, drive, yard, fence; `places.py` lamps, soldiers, places, routes. Shared pieces come from `../west-kit`,
machines among them from its new `works.py`.

## Documented
- The outline of both buildings, the heights, the ground (`data/geo/buildings.json`, the survey's height map).
- From the public aerial picture: orange tiles over the street front and dull red roofs behind; a row of four big round fans on a pale deck along the east side, the southern
  one dark; nine small vents, two flues, four pale skylights over the rear hall; a concrete walk along the west wall, a drive down the east side, a yard behind with
  containers and tanks; the low shed with a flat red roof beyond the rear road.
- From the brief: boilers, chillers, four fans, pipe racks, a control room with a wall of dials, a tunnel mouth.

## Guessed
- Everything inside, the number of boilers and chillers, all doors and windows, the storeys (3.75 m each, from the total height).
- The brick, the metal cladding of the towers, the two tiled roof houses.
- Where the tunnels run. Tunnel 1 goes from the yard under the house to the front stair; tunnel 2 points to Old Main and ends at a barred gate.
- The years: a first boiler of 1909, a turbine of 1951.

## What nobody else has
- **The lobby**: the red flywheel of the first engine, 4 m across, two storeys high under the gallery. Three coloured lines in the floor lead round it to a wall of glass
  with the machine hall behind it. Pipes climb the west wall and end in six dials with the names of the houses they keep warm.
- **The control room**: a wall of dials 12.5 m long, seven panels, three desks, and windows over the whole hall. Somebody has slept there since the break began.
- The machine hall with catwalks on three sides and across the middle, so that a fight has two levels everywhere.
- The dry cell: the southern cooling tower stands still. One walks in at the foot, climbs through it under the blades and comes out on the roof between the fans.
- The lookout under the tiled hat, a room of open windows over the street.

## Ways through
- From outside: the street door and the west door (first floor); the pump gallery's sunk door, the east door, a red door and an open roller door in the yard (plant floor);
  the tunnel mouth at the foot of a ramp; the steel stair in the yard to the crew's floor, the loft and the roof.
- Up and down inside: the front stair from the tunnel to the roof, the stair from the cellar to the feed pumps, three steel stairs to the catwalks, the dry cell.
- One way in only is listed under "Tested" in STATUS.md. `walks.json` holds the routes. The model writes it, so it moves with the walls.

## Sets and lamps
- `occupied`: sandbags at the doors, in both tunnels and on the roof, a map table in the control room, a radio and boxes in the lookout, cots, a banner on the tower, a
  standard at the street. About 15,000 triangles.
- Circuits: `hall`, `generators`, `boiler` (the glow of boiler 3), `lobby`, `control`, `offices`, `water`, `switch`, `crew`, `stair`, `tunnel`, `tower`, `fuel`, `yard`,
  `walk` (outside), `occupied`. For a power cut turn off all but `boiler` and `occupied`.

## For whoever changes it
- The front leans on the hill: "35 panels still stand with the ground storey gone" are walls of the first floor that rest in part on the paving at the street.
- Between the towers and the hall there are only the doors in `walls.py` (`wb0`, `wb1`); a new one needs a sill through the wall.
- A door on the plant floor needs its pad to run through the thickness of the wall, or the feet of whoever walks sink 4 cm and the lintel stops them.
- Outside there are about 21,000 triangles left of 60,000, inside about 7,000 of 120,000.
