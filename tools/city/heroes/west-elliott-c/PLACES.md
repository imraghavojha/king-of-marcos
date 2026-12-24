# Elliott Hall Building C: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Terrace | -521.21 | 1.56 | 94.23 | thirteen steps up to Elliott B, a cooking place, a long table |
| Patio | -508.91 | 1.56 | 114.14 | ten steps down to Elliott A |
| South door | -502.71 | 1.56 | 97.27 |  |
| North door | -527.19 | 1.56 | 111.67 |  |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Common room | -512.08 | 1.58 | 109.74 | open to the roof |
| The hearth | -513.31 | 1.58 | 103.51 | round fire under a copper hood |
| Kitchen | -506.08 | 1.58 | 105.75 | two islands, eight hobs |
| Workshop | -525.78 | 1.58 | 104.0 |  |
| Piano corner | -521.59 | 1.58 | 114.87 | behind the stair |
| Men | -511.12 | 1.58 | 97.58 |  |
| Women | -507.58 | 1.58 | 95.5 |  |
| Coffee bar | -513.62 | 1.58 | 99.05 | under the gallery |

## Upper floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Gallery | -512.34 | 4.83 | 100.62 | two flights reach it |
| Uphill gallery | -518.95 | 4.83 | 97.66 | over the terrace door, sees Elliott B's steps |
| Loft | -523.0 | 4.83 | 103.4 | bean bags and shelves |
| Council room | -506.93 | 4.83 | 105.09 |  |
| House office | -510.44 | 4.83 | 98.34 |  |
| Window seat | -525.29 | 4.83 | 110.55 | the whole north gable |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`elliottC0` 13, `elliottC1` 7, `hall` 13, `hearth` 1, `kitchen` 5, `occupied` 1, `terrace` 4, `walk` 5

# Elliott Hall C (`c38358`)

The low common house between the two long halls of 1963, renovated in 2025. Eight corners, one shallow gable, and inside one tall room
round a hanging copper hood. Offices left the ground floor; students cook here now.

`model.py` holds the shell, the roof frames, the floors and the stairs; `rooms.py` the rooms and their furniture; `outside.py` the
terrace, the patio, the doors and the occupation. Shared pieces come from `../west-kit`.

## Documented
- The outline with its eight corners, 21.6 by 26.3 m, eaves 6.4 m, ridge 8.55 m, gable, two storeys, the pale red roof
  (`data/geo/buildings.json`). The direction of the ridge is on the aerial picture.
- Built in 1963, renovated in 2025: new windows, a small lounge, a kitchen (the brief).
- The footway south of the house and the one beside Elliott A (`data/geo/roads.json`). The heights are the survey's.

## Guessed
- Everything inside: that the lounge is open to the roof, the gallery, the hearth, the workshop, the offices upstairs. No photos.
- Buff brick, charcoal frames and glass gables. The two terraces.
- The three framed pictures over the coffee bar with 1963, 1988 and 2025: the middle year is invented.

## What nobody else has
- The hearth: a round stone seat with a fire under a copper hood whose pipe goes up through the roof, seen from every door.
- The common kitchen: two islands, eight hobs, pans on hooks, a counter 5.4 m long.
- Timber roof frames with steel ties, in plain sight.

## Ways through
- Four outer doors, one on every side. West: level with the landing of Elliott A's ten steps. East: a terrace dug into the hill, at the
  foot of Elliott B's thirteen steps, with a path of its own round the corner to the south walk.
- Two stairs: an open oak flight in the lounge up to the south gallery, a closed stair in the north wing up to the loft. The gallery joins
  them over the terrace door, so the upper floor is a ring.
- The kitchen opens to the lounge and to the south passage; the workshop to the lounge and to the north passage; the piano corner to the
  lounge and to the north passage. Council room and house office have a door each and one between them. The lavatories have one door.
- `walks.json` holds eleven routes, all walked with the game's movement.

## Sets and lamps
- `occupied`: the army's mess. Kettles and a serving table in the lounge, cots in the workshop, a map table and a radio on the north
  gallery, sandbags at two gallery rails and at two doors, crates, two banners, two standards.
- Circuits: `hall`, `hearth`, `kitchen`, `elliottC0`, `elliottC1`, `terrace`, `occupied`.

## For whoever changes it
- The roof rests on the outer walls, on the glass and brick above them, and on six timber frames that rest on the walls. The rooms
  upstairs carry nothing but their own ceiling.
- The ground lies up to 0.6 m above the terrace, so `hero.json` cuts it there and under the whole house.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
