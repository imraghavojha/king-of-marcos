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
