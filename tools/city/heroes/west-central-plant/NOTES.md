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
