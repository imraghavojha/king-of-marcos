# river-round-tank: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Yard | 323.7 | -21.97 | -293.26 | from the road |
| Foot of the round stair | 331.52 | -22.03 | -293.45 |  |
| West steps | 330.27 | -23.7 | -257.13 | over the courts |
| Hill side | 350.58 | -21.85 | -274.79 |  |

## Drum

| Place | x | y | z | Note |
|---|---|---|---|---|
| New half | 332.85 | -21.95 | -285.43 |  |
| Old half | 323.42 | -21.95 | -273.5 | it echoes |
| Under the scaffold | 333.39 | -21.95 | -272.67 |  |
| Upper deck | 331.04 | -16.05 | -270.74 | from both sides |
| Gangway | 332.71 | -16.05 | -276.99 |  |
| East landing | 333.45 | -19.0 | -288.68 |  |

## Valve house

| Place | x | y | z | Note |
|---|---|---|---|---|
| Valve house | 317.62 | -21.95 | -284.36 | two doors and the way into the drum |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lookout | 331.7 | -12.47 | -278.52 | sees courts, road, hill |
| Roof, valley side | 320.01 | -13.15 | -278.55 |  |
| Roof at the stair | 342.8 | -13.15 | -284.86 |  |
| Open plate | 332.75 | -13.14 | -264.39 | down the scaffold |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`fires` 1, `roof` 1, `valves` 1, `work` 7, `yard` 3

# The round water tank (`c23197`)

Twenty flat sides, as the survey draws it; side k looks out at 18 k degrees from +x. `model.py` shell, floor, columns, roof; `stairs.py` the
stair outside, the scaffold, the gangway; `inner.py` the painters and the old fittings; `outside.py` name, level board, valve house, slabs, roof
things; `army.py` the occupation and the places.

## Documented
- Outline of 20 corners, 30 m across; eave 8.82 m, ridge 9.64 m, so a very shallow cone; roof colour nearly white (`data/geo`).
- From the aerial picture: a dirt yard with a track in the north-east, a small thing at the south-west edge, trees all round, courts below.

## Guessed
- That it is a drinking-water tank of steel plates on columns. Its volume is reckoned from the size.
- That it was drained in December 2026 for a new coat. This is why one can go inside: a gate in the plate to the yard, a cut plate in the west,
  a door to the hill, one from the valve house.
- `TXSL` on the wall facing the courts, from `content/names.ts`. The painters' name is a plain phrase.

## Ways through
- Four ways in, three ways to the roof: the stair round the outside, the scaffold (its last flight comes out where one roof plate is off) and,
  from the east, two flights and a gangway to the same scaffold.
- The east half is new and white, the west half brown and green. So one always knows which way one looks.
- `walks.json` holds six routes; together they use every door and flight.

## Standing and falling
- Each roof plate rests on two plates of wall and two columns, or on four columns. One loss costs at most the deck of the scaffold; either
  ring of columns brings down the roof over it. The gangway and the scaffold fall with their posts.

## Sets and lamps
- `occupied`: three drums that use the echo, a beacon with wood on the lookout, watch posts at the rail, beds and a map in the new half.
- Circuits: `work valves yard roof fires`.

## To know
- The staging check says the height is 15.3 m. That is the mast and the standard on the roof.
- Rays to the sky go through the open roof plate, which is meant.
