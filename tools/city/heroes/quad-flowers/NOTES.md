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
