# Chautauqua and Gaillardia Halls (`c29639`)

Two student halls round one garden court, joined by a lobby block of two storeys. Chautauqua has six floors, Gaillardia seven. It is the last
week of December: closed for the break, a few people stayed, soldiers have taken some rooms.

`model.py` holds the four wings with their outer walls, floors and roofs; `ends.py` the corners, the towers and the far stairs; `rooms.py` the corridors
and student rooms; `commons.py` lounges, laundries, tower and corner rooms; `lobby.py` and `furnish.py` the lobby block; `outside.py` the court
and the doors; `places.py` places, tree-free areas and the routes. Shared pieces come from `../west-kit`, most of them from `dorm.py`.

## Documented
- The outline, the heights, the floors and the direction of the wings (`data/geo/buildings.json`), the ground (the survey's height map).
- From the brief: two wings round a garden court; buff brick over an arcade of red-brown brick, cream upper panels, red tiles; two stair towers with
  dark hip roofs and square louvres; the lobby pavilion as a dark glass bay in a white frame; the oval stone amphitheatre, red metal tables, the silver
  loop; the atrium with square cloth panels, the vault of honey-coloured wood between white ribs, the curved stair and the balcony with a bronze criss-cross
  rail, the pool room, the mail room with eleven columns of grey boxes; rooms with walk-in closets and orange-brown wooden blinds.

## Guessed
- The plan of every floor: a lounge in the middle of the long wings, a laundry in each hall, a common room in each tower, a glazed room in each corner.
- Which side of the pavilion holds what; the kitchen, the big room with the piano, the office, the store and the reading room over the balcony.
- The bays are 4.97 m wide, set by the outline, so doors do not come every 3.5 m: they stand about 5 m apart, or in pairs. Rooms are 4.97 by 4.4 m.
- The colours: grey-green along Chautauqua's corridors, terracotta along Gaillardia's, so that one knows in which hall one is.
- The place of the amphitheatre and of the loop in the court, the paths, the lamps and the beds.
- One louvre is missing on the court side of Gaillardia's tower, because the door to the roof stands there.

## What nobody else has
- The atrium: vault, curved stair with a Christmas tree in its curve, balcony all round, seen through glass from the street and from the court.
- The amphitheatre, 1.1 m deep, three tiers.
- Two flat roofs with parapets 1 m high, 20 and 23 m up, and a loft under each hip roof.

## Ways through
- Doors: the pavilion's street and court doors, a side door in the lobby block, a store door, a passage from street to court through the middle of each
  hall, a door to the court at the foot of each far stair, a tower door in each hall.
- Every upper floor has two stairs, one in the tower and one at the far end. The balcony joins both halls on the second floor.
- 86 student rooms open, most of them in pairs with a bath between them, so that they have two doors. With the shared rooms that is about one door in three.
- One way in only: both laundries, the rooms in the towers and the two roofs.
- `walks.json` holds sixteen routes. The model writes it, so it moves with the walls. All are walked with the game's movement.

## Sets and lamps
- `occupied`: the army in the court. A map table and a radio, crates, cots, sandbags, banners and standards. About 12,000 triangles, nearly all outdoors.
  The soldiers' rooms and the beds in the big room are part of the house.
- Circuits: `lobby`, `balcony`, `stairs`, `walk` (court and forecourt), `occupied`, and one for every floor of every wing: `n0` to `n5` and `e0` to `e5` for Chautauqua,
  `s0` to `s6` and `w0` to `w6` for Gaillardia. `lights.json` has the full list.

## For whoever changes it
- Rooms are opened by `OPEN` in `model.py`. A bay that cannot be entered has no inside faces; add it there, or it shows holes.
- `../west-kit/holes.ts dorm-chautauqua` finds missing faces from the routes, `../west-kit/reach.ts` says what can be reached and by how many ways, and
  `../west-kit/hung.py` finds posters over doors. Together they take under half a minute.
- The four `q.sweep` panels of the curved stair stand on their own when the ground storey goes. That is the stair.
- Windows show off-white blinds or wooden ones or nothing, never curtains (`../west-kit/panes.py`).
