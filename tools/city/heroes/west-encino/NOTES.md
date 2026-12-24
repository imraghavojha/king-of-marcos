# Encino Hall (`c21082`)

Classrooms and offices of three storeys between the bus loop and North Comanche Street, with a round bite out of the side that looks to
the lawn. Whoever sees one picture of it sees the bite: three storeys of glass on a curve, one stair climbing behind it, a paved round
court with an old oak in the middle.

`model.py` holds the shell, the floors, the sweeping stair and the walls between rooms; `rooms.py` the furniture, signs, lamps and the
occupation; `outside.py` the court, the ways in, the roof, the cuts and the cleared ground. Shared pieces are in `../west-kit/hill.py`.

## Documented
- Outline with 35 corners, eaves 13.3 m, highest point 13.9 m, flat roofs, the roof's red-brown colour (`data/geo/buildings.json`).
- The round bite: its corners lie on a circle of 15.45 m round (-24.3, 4.8). That circle is the court.
- The great oak near the middle of the circle (height 14.8 m) and the trees round it (`data/geo`). The bed is laid round it.
- About two dozen small white boxes on the roof, most of them over the middle (aerial picture). They are roof domes here.
- The name: *encino* is Spanish for live oak.

## Guessed
- Everything else. No photos: walls, windows, rooms, doors and numbers are what a campus building of this size and use has.
- Buff brick with a little pink (`#cfb395`, after McCoy next door) over a pale stone ground floor, red-brown brick under the upper windows, bronze frames, pale bands: the campus's own look.
- Two lecture halls of thirteen rows that climb from the ground floor to back doors on the second floor, with one runner up each aisle.
- The hall by the glass: bands of darker stone in the floor are the growth rings of the oak. They, the oak ribs and the bars of light overhead all run
  round or out from the middle of the court (`CX`, `CY` in `model.py`), so change them together.

## Ways through
- Bus loop, lobby, gallery, passage between the halls, service drive.
- Lawn, court, glass doors or the door in the round wall, lobby or gallery.
- Lawn door, back corridor, Comanche Street or the upper service door: the way to McCoy.
- Up: the sweeping stair (ground to third), two closed stairs, both lecture halls (ground to second). Only stair B goes on to the roof.
- `walks.json` holds twelve routes, all walked with the game's movement.

## Sets and lamps
- `occupied`: banners on the bus-loop front, the west end and the lawn end, sandbags at the doors and on the galleries, a map table and a
  radio behind the glass, crates, cots in 330, three roof posts with standards.
- Circuits: `encino0` to `encino2` by storey, `gallery`, `lecture`, `stairs`, `walk`, `court`, `occupied`.

## For whoever changes it
- Panes are single faces seen from outside, so from indoors one looks out. The leak test therefore lists every window; look only at spots
  that are not on a window.
- Everything between the glass and the lecture halls hangs in the outside mesh, because the court sees it before the rooms load.
- About 57,000 triangles outside without the set `occupied`, 19,000 in the set, 119,600 inside. The limit inside is 120,000: whatever comes in, something must go out.
- `clear` in hero.json keeps plants off the corner on Comanche Street, the bus-loop front, every door and the court. The great oak stands in a hole of the court's outline.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
- The stage counts 23 panels (seat counters, two glass rails) that stay when the whole ground storey is taken away.
