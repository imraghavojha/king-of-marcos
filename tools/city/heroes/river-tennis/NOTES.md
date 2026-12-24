# Tennis hall, changing rooms and eight courts (`c25480 c28277 c31488 c20962`)

The hall stands square to its own axes (x to Aquarena Springs Drive, y to the car park); the courts and the changing rooms lie askew to it
by 15 degrees and have frames of their own: `CF` (u along the short side of a court, v up the row) and `KZ`.

`model.py` hall, frames, floors with painted courts; `hall.py` rooms, gallery, high walk, nets, benches; `changing.py` the brick house with
the red roof; `courts.py` courts, fences, shelters, score, steps, paths, lamps, cuts; `army.py` the occupation and the places.

## Documented
- Four outlines, eaves, ridge, roof colours (pale gable, red flat roof, blue-grey shelters) and the ground (`data/geo`).
- From the aerial picture: place, number and direction of the eight courts, their pale surrounds, the dark cloth on the fences between
  them, the two terraces, the path from the car park past the shelters, the ridge running north to south.
- Purple courts, green screens, nets, a scoreboard and ball machines are the brief's.

## Guessed
- Everything inside. Two indoor courts of true size fit the outline exactly beside a strip of two storeys.
- The court surfaces are drawn to the real measures (23.77 by 10.97 m). Fence gates, steps and lamp posts were placed where the ground allows.
- `BOBCADS` is the name chosen in `content/names.ts`. The other words are plain ones.

## Ways through
- Hall: ten doors and gates on four sides. Up: two stairs in the strip, the long stair in the south, which leads to the high walk between the
  courts, from there to the north gallery and the cafe. Through the strip one goes along five rooms or beside the courts.
- Changing rooms: four doors, a passage right through, two steel stairs to the roof with a view of all courts.
- Courts: 23 gates; every enclosure has at least three. The bank in the west is held by a low wall one can climb over.
- `walks.json` holds fourteen routes.

## Standing and falling
- One lost post or wall brings down at most the tent standing on it. Rows that bring down the roof, the gallery or the high walk are in
  `falls.json`.

## Sets and lamps
- `occupied`: a tournament. Striped pavilions on two courts, straw men on indoor court one, butts on court eight, a judge's seat on the
  stand, swords in racks, a map in the lobby, beds on the gallery.
- Circuits: `courts lobby rooms gallery changing doors`, `courts out` for the masts and shelters, `fires`.

## Checks
- Walked, flooded, collapse and leaks as in STATUS.md. The flood test is limited to 14 m round the houses, so the three southern courts are
  proved by walks b1, b2, b4 and b5 only.
