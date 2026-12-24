# Taylor-Murphy History: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Taylor-Murphy

| Place | x | y | z | Note |
|---|---|---|---|---|
| Quad door | -242.03 | -9.9 | 6.81 | leads straight to the court |
| Court, south side | -245.46 | -9.9 | -6.45 | confirmed by photo; open to the sky |
| Court, by the fountain | -245.98 | -10.02 | -10.21 |  |
| Gallery above the court | -251.78 | -6.25 | -11.23 | stair in the west arcade |
| East door | -229.24 | -9.9 | -14.74 | to the History and Comal passage |
| West rooms | -256.59 | -9.9 | -10.98 |  |
| North room | -246.2 | -9.9 | -23.51 |  |
| South rooms, upper | -247.88 | -6.25 | 0.95 | windows on the Quad |

## Statues

| Place | x | y | z | Note |
|---|---|---|---|---|
| Bobcat, from the front | -213.39 | -11.59 | -12.97 | faces north, head turned east |

## Taylor-Murphy, rooms below

| Place | x | y | z | Note |
|---|---|---|---|---|
| The people against the king | -239.64 | -9.9 | -0.79 |  |
| School of 1901 | -248.41 | -9.9 | 0.01 |  |
| The river of 1921 | -246.58 | -9.9 | -20.43 | a flood on the floor |
| Voices | -232.3 | -9.9 | -3.21 | tape room |
| The dig | -235.87 | -9.9 | -24.73 |  |
| Printing shop | -257.27 | -9.9 | -21.78 |  |
| Common room | -255.0 | -9.9 | -14.12 |  |
| Three professors | -253.88 | -9.9 | 1.37 |  |

## Taylor-Murphy, rooms above

| Place | x | y | z | Note |
|---|---|---|---|---|
| Reading room, first bay | -232.78 | -6.25 | -0.83 | the four bays lie in one line |
| Reading room, last bay | -253.78 | -6.25 | 2.06 | the books nobody has written yet |
| Issue desk | -237.25 | -6.25 | -8.39 |  |
| Seminar | -237.71 | -6.25 | -13.17 |  |
| Cardboard castle | -236.26 | -6.25 | -24.67 |  |
| Photographs | -246.93 | -6.25 | -23.0 |  |
| Letters | -257.07 | -6.25 | -21.81 |  |
| Night quarters | -255.0 | -6.25 | -14.12 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`taylor0` 24, `taylor1` 25, `taylorcourt` 8

## Confirmed and guessed

- **Confirmed:** outline, roof hips and the opening over the court (lidar and aerial), front windows and balconies, arcade, tiled fountain, red doors, stair in the arcade.
- **Guessed:** the court's exact size (the photo and the map disagree), rooms round it, north and east doors.
- **Invented, December 2026:** everything that stands or hangs in a room, every name, year on a wall, lesson and letter. No outside source was used, nothing was copied, and books carry no titles.

## The house

`model.py` is the house and has not changed, but for the lamps (globes in the same places) and the rows of classroom chairs. `rooms.py` fills it, after the last panel of the house.

- **What nobody else has:** the reading room. The whole Quad side of the upper floor, 33 m in four bays that lie in one line, panelled in walnut. The years are let into the floor in brass, 1700 at the south-east end, so a reader walks forward in time.
- **The surprise:** its last bay. The shelves are full and every book is white: 2027, 2028, 2099. Under one lamp lies an open book, empty, with a pen and a note: YOUR TURN.
- **The three classrooms are three rooms now.** The trial of the king (day 41, he sent his crown). A class of 1901 with inkwells and slates. The flood of 1921 in paper on the floor, 17 m of river.
- Below: voices (tape room hung with quilts), the east hall with the object of the week, the dig, the printing shop, the common room, three professors in one room. Above: the issue desk, the seminar, the cardboard castle, photographs nobody can name, letters that never arrived, the night quarters.
- **Light:** opal globes in two rows below; upstairs one globe to a bay on the ridge, and a green lamp to every reader, every second one a real light. Circuits as before: `taylor0`, `taylor1`, `taylorcourt`.

## Ways, gaps, trees

- Doors, floors, stair and walls are where they were. `places.test.ts` stands in every doorway and on both sides of it.
- In the south-west corner the lawn stands up to 5 cm higher than the floor. Felt covers it, drawing only.
- The ends of the roof stood open to the sky above the wall. Boards close them, drawn on the room side only.
- `clear` keeps trees off the Quad steps, the court, the east and the north door.
- Two doorways of the old plan are half behind a cross wall (the opening from the arcade to the entrance passage, and the east door). They were so before, they can be passed, and they stay, because doors must not move.
