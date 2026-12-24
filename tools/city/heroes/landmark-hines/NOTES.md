# Hines Academic Center (c27566): notes

Built by `model.py` (shell, forecourt roof, terrace, stair house), which runs `rooms.py` (stairs, walls, columns, railings), `dress.py` (street floor, the mural), `furnish.py` (lowest and upper floor, corridors), `outside.py` (beds, forecourt, sunken stair, terrace, roofs), `occupy.py` (the set) and `places.py` (silhouette, places). General pieces come from `../landmark-chem` and `../landmark-health`. No outside source, no pictures. The mural is drawn here.

## Sure

- Outline, orientation, eaves 11.8 m, the ground from -18.3 to -25.4, the lower wing in the west, the tower in the north: city survey, lidar and aerial photo.
- From the brief: buff brick, bronze windows in regular bays, flat red roofs, a canopy over the door on Old Main's side; an academic centre of the sixties, renovated: study tables, a computer room, a hall with a mural, a terrazzo stair; the army has billeted its drummers and trumpeters here.

## Guessed

- The plan of every room, and the floors: -2.3, 2.2 and 6.7 m above the origin, roofs at 6.7 and 11.2 m.
- The glass foyer with the folded concrete roof, the terrace in the south-east with the coffee hut, the sunken stair from the street above, the open top storey of the tower.
- The name on the wall differs by one letter: HINDS ACADEMIC CENTER.

## Telling the floors apart

Lowest floor: ochre doors, black skirting, pipes under the ceiling, concrete. Street floor: walnut, terrazzo, white ribs. Upper floor: white and blue carpet. Every room has a painted band of its own.

## For the missions

- Ways in: front doors, street stair door, west door (street floor); back door, east door (lowest floor); three doors from the terrace. Ways up: east stair (all floors and the roof), tower stair (to the lookout and the low roof), the stair along the mural (street to upper floor), the cellar stair beside it.
- Across each floor: the long corridor, and beside it the rooms, which are joined among themselves on both sides. On the upper floor the gallery over the hall and the low roof outside do the same.
- From the terrace onto the roof over the foyer: chest, coffee hut, cooling unit, wall. The heights fit the movement code (at most 1.65 m a pull); the climb was not played.
- The tower lookout is open on all sides and looks over the west of the campus: a post for a trumpeter, or for a player who wants to know.
- The hot water tank `gas.water` stands in the boiler room as a panel of its own, like the bottles in Chemistry.
- Set `occupied`: shields and fires on the forecourt and at the north and east side, banners at the street stair and in the hall, five field drums in the foyer, a great drum on the terrace and one in the band room, horn racks, nine straw beds (cellar hall, band room, upper passage), breastworks on the low roof. Nothing falls when it is hidden.
- Circuits: `walk`, `foyer`, `hall`, `corridor`, `stairs`, `rooms`, `library`, `computers`, `commons`, `drums`, `level0`, `level2`, `roof`, `occupied`.

## Checks

- Every named place can be walked to, with and without the set. Only one way: archive, both offices, copies, kitchen, and the high roof (stair house).
- One wall or column costs at most 4 floors, roofs and walls. The 42 columns of the lowest floor together 73, the 38 of the street floor 47, the 10 of the upper floor 8, the four posts of the folded roof 6.
- With the ground storey gone 92 panels still stand: beds, ramps, steps, and the glass front with its fins, which rest on solid ground; eight wall panels beside the paved doors too.
- `ground.ts`: no grass in rooms. What it still lists as open outside are strips under garden walls and stairs, and up to half a metre at the outer edges of the beds.
- `leaks.ts`: sky is seen only from the open places (doors outside, terrace, lookout, roofs).
