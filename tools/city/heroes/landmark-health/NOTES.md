# Student Health Center (c33813): notes

Built by `model.py` (shell, roof, dormer), which runs `rooms.py` (stairs, walls), `dress.py` (ground floor), `furnish.py` (upstairs, colours, floors, guide lines), `outside.py` (drive, beds, ambulance bay, roofs), `occupy.py` (two sets) and `places.py` (silhouette, places). General pieces come from `../landmark-chem/parts.py`. No outside source, no pictures.

## Sure

- Outline, orientation, eaves 4.5 m, ridge 11.9 m, ground: city survey and lidar.
- From the brief: hipped dark grey roof with a dormer in the middle of the south side, flat red roofs to the east, pale brick and stone, a covered drive with round columns before the dormer, automatic doors; inside a waiting room with rows of chairs and a fish tank, a counter behind glass, a long corridor of treatment rooms, a pharmacy with a roller shutter, an x-ray room with a heavy door, a small laboratory, an ambulance bay.

## Guessed

- The plan of every room. The dormer is a half-round vault over the waiting hall. The whole second storey lies under the hip and is wood, carpet and lamps, where the ground floor is white, teal and linoleum.
- Doors: front, back (West Sessom Drive), east, west, ambulance (two), course room, gym, pharmacy delivery.
- The ambulance bay stands in the open notch of the outline in the south-east.
- The name on the wall differs by one letter: STUDENT HEARTH CENTER.

## For the missions

- Ways in: nine doors, eight of them free when the barricade stands. Ways up: west and east stair, and from outside the yellow chest, the cab, the box of the ambulance, the bay roof, the flat roof. The flat roof over the covered drive looks at the whole loop.
- Two long corridors (north and south) run the length of the house and are joined at the lobby, the nurses, the passage by the toilets, the plaster room and Emergency. The gallery upstairs joins both stairs; the rooms behind it are joined among themselves.
- Painted lines on the floor of the south corridor: red to Emergency, blue to the X-ray, green to the pharmacy.
- Pharmacy: the shutter breaks; without noise it is the side door from the south corridor or the delivery door under the covered drive.
- X-ray: concrete walls and a steel sliding door, the safest room of the house.
- Set `barricade`: three beds, a mattress on its side and two chests behind the front door. Four places in the ward are empty because the beds stand there. Hide the set when the way is free.
- Set `occupied`: ram, shields and fires on the drive, banners on the pylons and in Emergency, a surgeon's plank table, spears, powder in the ambulance bay. Its fires are on the circuit `occupied`.
- Circuits: `walk`, `hall`, `corridor`, `rooms`, `pharmacy`, `level0`, `upstairs`, `stairs`, `candles`, `roof`, `occupied`. `candles` can burn when everything else is off.
- Gas bottles in Emergency are panels of their own (`gas.*`), as in Chemistry.

## Checks

- One wall or column costs at most 13 floors, roofs and walls (a corridor column). The 34 columns of the ground floor together 128, the 17 along the south corridor 83, the six round columns the outer strip of the covered drive.
- With the ground storey gone, 13 panels of the glass front still stand: they rest on the ground slab.
- Rooms with one door: the two rest rooms, cleaner, plaster room, treatment 7, reception, and by the walk test the ward (its two doors lead to the same corridor).
- `ground.ts`: no grass in rooms; behind the north-east corner a hollow of 0.36 m under the bed, 6 spots.
- A door needs the ground outside at least as high as its sill less 2 cm, or the game's movement takes the sill for a wall.
