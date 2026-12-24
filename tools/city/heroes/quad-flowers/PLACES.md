# Flowers Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Flowers

| Place | x | y | z | Note |
|---|---|---|---|---|
| Entrance lobby, under the arch | -137.15 | -7.9 | 26.8 | from the Quad steps |
| Main corridor, east | -107.21 | -7.9 | 30.17 | 2.7 wide |
| Main corridor, west | -166.77 | -7.9 | 37.49 |  |
| Classroom 110 | -108.62 | -7.9 | 26.92 |  |
| Lower corridor, west door | -176.69 | -11.9 | 38.71 | level with the walk outside |
| Lower corridor, middle | -139.97 | -11.9 | 34.2 |  |
| Reading room, east half | -124.08 | -15.7 | 56.93 | guess; three open arches to the Bobcat Trail |
| Reading room, west half | -145.91 | -15.7 | 59.61 |  |
| Main stair, foot | -135.29 | -11.9 | 34.53 |  |
| West stair, foot | -171.72 | -11.9 | 39.0 |  |
| Upper corridor | -136.99 | -3.1 | 33.83 |  |
| Flight to the reading room | -132.11 | -11.9 | 43.21 |  |

## Statues

| Place | x | y | z | Note |
|---|---|---|---|---|
| Student statue, brick circle | -143.08 | -8.68 | 6.94 |  |

## Flowers, rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Poets' room, fireplace | -135.33 | -7.9 | 41.59 | main floor, behind the stair |
| Hand press | -136.12 | -11.9 | 27.78 | lowest floor; the sheets on the lines are wet |
| House of dictionaries | -113.2 | -3.1 | 27.38 | the surprise, behind a door marked BOOK REPAIR |
| The open line | -172.52 | -7.9 | 33.26 | coffee bar with a small stage |
| The stage | -97.74 | -7.9 | 26.09 | a playhouse front in a classroom |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`flowers0` 35, `flowers1` 59, `flowers2` 37, `walk` 1

## Confirmed and guessed

- **Confirmed:** outline, all roof slopes (lidar), the arched entrance bay, broad steps, ribbon windows at the foot, low arcaded wing on the south.
- **Corrected:** the reference photo filed as Centennial's front shows this building.
- **Guessed:** all rooms and stairs, the reading room in the wing, south arch count, doors at the ends.

## Rooms (second round)

Everything that was there kept its number, name, place, size and opening; `../quad-evans/places.test.ts` compares the model with `before.json`.
`rooms.py` only adds, at the end of the panel list, with the furniture of `../quad-evans/stock.py`.

- **Wing:** ten double stacks marked A - C to LOST, ladders, green lamps on the six old reading tables.
- **Lowest floor, print (ink black, cream):** **the hand press**, with type cases, imposing stone and wet sheets on lines; bindery, student paper, zines, writing center, card catalogues, returned books in a heap, grammar, a dictionary on slips.
- **Main floor, what was written (wine red):** pages fly up from a wooden book through the two-storey lobby. **The poets' room with the fire** behind the main stair. Playhouse front, epic with a ship, Texas letters, office, rare books, Gothic, children's books, sound library, other worlds, detective fiction, typewriters, THE OPEN LINE, two professors with a line on the floor.
- **Top floor, where it is being written (bottle green):** tower of dictionaries, **the surprise: behind the door marked BOOK REPAIR somebody lives in a house built of dictionaries**; storyboards, assistants, the novel on washing lines, orchids, a review with three heaps, copyists, seminar, radio plays, dead letters, and one room with a single chair.
- All rooms, names of lecturers, headlines and verses are invented and written for this building.

Checks: `../quad-evans/check.sh quad-flowers -1.6,-27,3.6` after `model.py`.

### Found in the structure and left as it is

- The middle bay has no side walls on the river side, x -8.1 and 6.7, y 2.5 to 8.2, on both upper floors. From the roof of the wing one looks and walks in. Cloth hangs there now, which stops nobody.
- The roof of the wing runs through the back of the poets' room, from 1.8 m over the floor down to 0.3 m. The chimney stands in front of it.
- The west steps lead to a window. The door is 3.6 m north of them, with a sill of about 0.2 m; a walking player stops there and must hop. That way is in `through.json`, with the door broken; `walks.json` ends at the foot of the sill.
- Slabs meet at x -0.7. Exactly on such a joint `groundHeight` finds no floor and a player set down there falls through. The places are off the joint by some millimetres.
