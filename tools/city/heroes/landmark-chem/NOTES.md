# Chemistry (c23509): notes

Built by `model.py` (shell), which runs `rooms.py` (stairs, lecture hall, walls), `dress.py` (laboratories), `outside.py` (ground, court, roof), `furnish.py` (all other rooms, corridors), `occupy.py` (the army) and `places.py` (silhouette, places). `parts.py` holds what the Student Health Center and Hines use too.

## Sure

- Outline, orientation, eaves, top and ground: city survey and lidar. The bar bends round a corner; the Quad lies 4.4 m above State Street and 8.4 m above the dock.
- From the description of photographs in the brief: thin grey-buff brick with sharp corners, two upper floors on tall square piers over a deep walk, glass wall behind it, one deep recess per bay over both floors with a white sloping sill between and a small white shade on top, the blank name tower at the joint, the passage beside it, the pale name wall with ivy, metal cafe tables, dark red roof with a plant deck of pale ducts and fans.

## Guessed

- Every room. No plan was used. Two levels lie under the Quad's level because the ground falls that far: street level (1) and dock (0).
- State Street side: street door, dock, nitrogen tank in a cage. North-east door at the end of the walk.
- The link over the passage and the stair inside the name tower. Exhaust stacks give the surveyed top of 18.96.
- The name on the wall differs by one letter: CHYMISTRY.

## For the missions

- Ways in: three lobby doors, passage door, tower door, north-east door, State Street door, court door, dock roll door and side door. Ways up: west stair (dock to roof), tower stair (lobby level to roof), lobby stair (one floor). Two routes across every floor; the balance room and the locker room have one door on purpose.
- Set `occupied`: the alchemist's furnace and copper still on the floor of the lecture hall, a drawn circle with candles, breastworks in the lobby, spears, banners, fire baskets, powder kegs on the dock, a map table in the lounge. Lamps of this set are on circuit `occupied`. Mission setup has to hide it where the army is not there.
- Circuits: `walk`, `lobby`, `hall`, `dock`, `level1` to `level4`, `stairs`, `roof`, `occupied`.
- Gas bottles are panels of their own with 60 health (`gas.*`); positions are in PLACES.md, and so are the showers. That they explode, and that water runs, needs the simulation.

## Checks

`falls.ts` (what falls), `leaks.ts` (sky seen from indoors), `ground.ts` (grass in rooms, trenches outside) and `look.ts` (quick pictures) take a slug and serve the other two buildings as well. `cuts` in hero.json are written by `parts.carve`: the height field has a node every 2 m, so nodes outside the wall must go down too; beds cover what that opens.
- One wall or column costs at most 24 floors, roofs and walls (a corner column on level 3); the seven piers together 42, the columns of the street level 76.
- The compiler still lists about 146 panels as standing with the ground storey gone: slabs, doors and furniture of the lobby level, which rests on the hill itself.
- `leaks.ts`: 14 of 125,000 rays, a slit of 2 cm at the head of the west stair.
- Centennial's block "N" goes through our west end (x -42 to -18). Until it is cut back, the rooms west of x -22 are partly filled.
