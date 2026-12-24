# Evans Liberal Arts: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Occupation: set `chapel`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Before the altar | -227.93 | -9.64 | 51.66 | candles, three banners; circuit `chapel` |

## Evans, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Covered entry | -263.21 | -9.64 | 39.54 | north, on the Quad |
| Lobby | -261.38 | -9.64 | 50.4 |  |
| Ground corridor | -278.35 | -9.64 | 59.48 | 2.8 wide |
| South door | -257.98 | -9.64 | 81.72 |  |
| Lecture hall, middle aisle | -240.38 | -9.64 | 49.05 | guess; 30 x 20, stage at the east end |
| Lecture hall, stage | -224.48 | -8.74 | 51.1 |  |
| Lecture hall lobby | -234.51 | -9.64 | 40.01 | north and east doors |
| Backstage | -219.09 | -9.64 | 49.89 |  |
| Classroom 101 | -282.5 | -9.64 | 66.28 |  |
| Classroom 103 | -266.89 | -9.64 | 62.22 |  |

## Evans, upper floors and stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| Second-floor corridor, west door | -327.92 | -4.74 | 65.99 |  |
| Second-floor corridor, east end | -256.53 | -4.74 | 56.62 |  |
| Classroom 201 | -304.44 | -4.74 | 68.15 |  |
| Third-floor corridor | -272.4 | -0.34 | 58.7 |  |
| Third floor, west | -316.08 | -0.34 | 71.69 |  |
| Main stair, foot | -272.88 | -9.64 | 57.35 |  |
| Second stair, foot | -286.66 | -9.64 | 59.16 |  |

## Evans, rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Pawn store behind the kiosk | -247.41 | -9.64 | 71.56 | the hall nobody expects; from the kiosk one step up |
| Teaching dig | -285.1 | -9.64 | 74.09 | trench frame, finds, buckets |
| Store of casts | -308.37 | -4.74 | 54.34 | nine skulls in a row and an empty stand |
| Painted rock shelter | -294.08 | -4.74 | 74.05 | the surprise, behind a door marked STORE |
| Mock parliament | -283.71 | -0.34 | 73.9 | two sides, speaker, tally 31 to 31 |
| Green room | -225.09 | -9.64 | 33.33 | make-up tables; behind the lecture hall lobby |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`chapel` 3, `evans0` 56, `evans1` 66, `evans2` 66, `lecture` 8, `walk` 2

## Confirmed and guessed

- **Confirmed:** outline, block heights (lidar), covered entry, blank stepped east masses, ribbon windows, kiosk position.
- **Guessed:** mural pattern, all rooms and stairs, the lecture hall, exact window count, the west door on the second floor.

## Sets

`chapel`: altar, candles, banners and mats on the lecture hall stage.

## Rooms (second round)

Everything that was there kept its number, name, place, size, opening and set; `places.test.ts` compares the model with `before.json`.
`rooms.py` only adds, at the end of the panel list. `stock.py` holds the furniture for Evans, Flowers and Centennial.

- **Ground:** teaching dig, politics classroom, map room, finds, placard store, two lecturers' offices, lobby with voting booths.
- **Second floor, anthropology:** looms, **store of casts** (nine skulls in a row and an empty stand), plaster workshop, bone lab, language lab, masks, hearths.
  **The surprise:** the door marked STORE opens on a painted rock shelter.
- **Third floor, political science:** crisis room, moot court, ballot archive, radio, students' office.
  **What nobody else has:** the **mock parliament**, tally 31 to 31, the casting vote missing.
- **Kiosk:** PAWN & GO takes pawns. Behind it, in the tall block that stood empty, is the hall with everything the town has pawned.
- **Colours:** each floor has its own skirting, dado and painted line. All rooms, names of lecturers and uses are invented.
- **Two holes closed, only with faces on walls that existed:** the riser between kiosk and pawn store, and the slit between the kiosk's roof and the wall over it.

Checks: `quad-evans/check.sh quad-evans 11.6,18,-0.3 chapel` after `model.py`.

### Found in the structure: two things mended, the others left as they are

- The kiosk's two outer doors have a sill 0.27 to 0.35 m over the pavement. **Added on 24 December 2026:** a doorstep outside each, a landing level with the sill and one tread (`pad.*` at the end of the panel list).
- The door from the lecture hall's stage into the debate store is 1.5 m high above the stage. One must go bent, and jump on the way back.
- The low block at the north-east (green room) had no wall on its slanted side. **Added on 24 December 2026:** the wall, brick outside like the rest (`NE.e0.0.0`, `NE.e0.0.1`, at the end of the panel list). The room now has one way in, its door from the lobby of the lecture hall. The two stage flats lean before the wall.
- The stoop at the west door (`pad.6`) alone carries the second floor of the west wing. When it goes, that floor comes down.
- Two doors on each upper floor, at x -7.8 and 1.2, open against a cross wall.
- Routes: `walks.json` holds what a walking player can do with every shut door shut, for `quad-kit/walk.ts`. `through.json` holds the ways that lead through a shut door, which has to be broken first; `check.sh` walks both.
