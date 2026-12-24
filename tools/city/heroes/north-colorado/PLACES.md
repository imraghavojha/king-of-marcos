# Colorado: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Colorado, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Porch | -15.57 | -27.18 | -204.71 | under the grey roof |
| Reader's door | -12.37 | -27.18 | -217.94 |  |
| Yard | -21.67 | -27.18 | -194.12 | concrete, deliveries |
| Map room door | -24.77 | -27.18 | -228.38 |  |

## Colorado, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Front hall | -20.07 | -27.18 | -203.04 | the exchange of the tube post, card drawers, four cases |
| Rolling shelves, first aisle | -32.51 | -27.18 | -220.71 | three banks, each open at another place |
| Rolling shelves, second aisle | -25.82 | -27.18 | -216.9 |  |
| Rolling shelves, third aisle | -26.86 | -27.18 | -210.22 |  |
| Reading room | -17.52 | -27.18 | -215.72 |  |
| Maps and repairs | -22.24 | -27.18 | -222.71 |  |
| Receiving | -25.42 | -27.18 | -198.49 | film readers, pallets |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`fires` 1, `front` 6, `hall` 10, `room` 6, `stack` 11, `walk` 4, `work` 5

## Confirmed and guessed

Documented: outline, eave (4.3 m), ridge (5.4 m), year (1970), one storey, the hill against the south side. The aerial of 2024 shows a red roof that looks like metal, a lower grey part and a concrete yard on the east; the grey part is modelled as the roof of the porch in the notch.

Guessed: hips and valleys of the roof, its eaves of 1.1 m, all windows and doors, every room and what stands in it. The archive in rolling shelves comes from the brief. The two west walls lie up to 0.2 m askew in the survey and are straight here. Dates, files, exhibits and notices are made up, and so is the tube post.

## What is here

- The one thing nobody else has: a tube post. The exchange in the front hall is an oak case like an organ, with thirteen brass mouths, their names on a sloping board and pigeon holes of waiting capsules. Eleven lines leave it like a fan under the ceiling, go through the walls and end at a station with a mouth, a name and a wire basket: one for each bank of shelves, maps, readers, whispers, the dean, the kitchen, lost things, sorting. Some lengths are open cages with a capsule stuck in them. The last two go to the blower in receiving, "The lungs". Every length hangs on the piece of ceiling above it and falls with it.
- The archive: three banks of twelve shelves on rails, each turned with a hand wheel and marked with its years. A bank has one open aisle, each at another place, so the way through the archive is a zigzag between 1899 and 2014.
- Front hall: a river of tile in the floor from its spring to the sea, a table for request slips, a wall of card drawers with one left open, four cases with things nobody claimed.
- Reading room: three long tables with green lamps, two oak book cases, a globe, a sofa and a rug, papers on poles. Maps and repairs: washed sheets drying on lines, a relief of the valley, a rose of the winds in the floor that points to the real north, chests of flat drawers, a torn sheet on the table, a copying press, map rolls.
- Receiving: pallets of boxes, a sorting bench, three readers for film with a lit page, a trolley with the post of three weeks, the blower.
- Outer walls have oak panels inside, below the windows and between them; inner walls keep their blue paint.
- Ways in: porch, reader's door to the north, map room door to the west, two doors from the yard. Ways through: porch to the west door by the shelves, yard to the reader's door.
- Outside: a bench of three stone books, old cabinets waiting for the scrap dealer, bins, bikes, a board with things found in books.
- Set `occupied`: the reading room is a court with a high desk, a barricade of archive boxes and bedrolls in receiving, sandbags, banners, a standard.

## Numbers

About 34,000 triangles outside and 81,400 inside. The compiler leaves no note.

Walked with the game's own movement: `quad-kit/walk.ts` with the 5 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut.
