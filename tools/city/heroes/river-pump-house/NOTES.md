# Pump house and river sheds (`c27453 c64517 c30686 c31189`)

`model.py` house, pit, roofs; `hall.py` pumps, loft, workshop; `sheds.py` tunnel, tool shed, canoe shed, boathouse; `outside.py` cuts and the
yard of slabs; `army.py` the occupation and the places. x runs south-east along the house, y north to the river road.

## Documented
- Four outlines, the ground, eave 3.39 m and ridge 6.34 m of the pump house with its gabled roof of brown shingles (`data/geo`).
- From the aerial picture: the wing to the south, pale slabs west and north of the house, the road in front, trees all round.
- That it is a pump house: the brief and the map.

## Guessed
- The three sheds have no use in the survey and no measured height. `c31189` became the tool shed, `c30686` a shed for canoes and rings, open to
  the road, `c64517` a boathouse.
- The thick walls of field stone, boards in the gables, the pit with its pumps, the marks of the floods and every year on a sign.
- The tunnel from the pit to the tool shed is invented. It gives the pit a third way out.

## Ways through
- House: doors north, west, south, east (workshop) and a roller door to the yard. Two stairs into the pit, two into the loft, a bridge over the
  pit, a walk all round it. Pit, tunnel, cellar, tool shed: a way below the yard.
- Sheds: three doors in the tool shed; canoe shed open on one long side with a door at each end; boathouse two gates and two doors.
- `walks.json` holds ten routes.

## Ground
- Pit, tunnel and cellar lie 3.4 m under the ground. The game's terrain is a net of 2 m, so the cut spreads two metres past them; the slabs of the
  yard lie over that and must stay. Before each low door lies a landing (`flat=0.03` in `thresholds`).

## Standing and falling
- One lost piece brings down at most one other. Rows in `falls.json`: the posts of the loft, those of the canoe shed, two walls of the house.

## Sets and lamps
- `occupied`: the army fetches its water here. Butts, a map in the workshop, beds in the loft and the canoe shed, two rafts by the boathouse.
- Circuits: `hall workshop loft pit sheds fires`.
