# Furniture and room props

Developer tested from `db2609d4e` through `09f2f8768` on `t3/furniture-what-looks-solid-is-solid`. Merge the series together. The first commits include red tests and a browser fix for shared tile bytes.

## Faults and repairs

In 01 run, seed 1, ticks 58–74 the player stood in the red chair at (3517.15, −25.36, −295.42). The cupboard near (3523.16, −25.36, −293.01) at tick 195 belonged to a partition and escaped the floor-only fix. Club ticks 573 from armed and 267 from drive exposed a dining chair.

`src/shared/room.ts` attaches boxes to the panels that draw the pieces. A single box would close the space over seats and worktops. Generated houses share placement with the renderer. Both graphics paths move furniture clear of doors or leave a generated group out when it cannot fit. `src/sim/structures.ts` adds the library and student centre scenery in 12 and 13. Moved Teo in 02, the ballroom leader in 13 and the clubhouse runners in 01.

## Evidence under `reports/furniture/`

[Repeat the audit](../../tools/furniture/README.md). Build `09f2f8768`, `inventory.jsonl`, 1,210 buildings in campaign tiles, 84,493 candidate volumes including separate parts. No unmatched hulls detected. See 91 reserved seats below. `red`, `marks-red`, `doors` reproduce failures. `test-09f2f8768.log` has 41 passes including 25,771 open door crossings and 605 local approaches, with 52 posed marks counted separately. Types passed. The separate facade suite lacks `data/geo/buildings.json`.

Silent films and keys under `king-of-marcos-play/` during development. `furn1/0002` and `0007–0012` show the chair stopping a run, the route past the stools and turns at the cabinet without the old obstruction. `furn3/0002` from 4 s shows the camera inside stock. Only the pallet was solid. `furn3fix/0002–0003` repeats the orders with its load attached. `furn12fix/0003–0005` covers the library desk and café stools.

01 run warm medians, five sessions, `before` and `after-final`. Decoding 45 tiles went from 35.30 to 43.41 ms, session construction from 2217 to 1895 ms and ticks 41–220 from 3.95 to 3.70 ms each. Four alternating pairs on an intermediate build gave 6.35 to 7.41 ms per tick before timeout. Busy Mac, no speedup established.

## Open

Lead next to allow seated spectators and gesturing diners to retain their seats in `authority.ts`. Until then `reserveSeats` leaves 90 theatre chairs in 08 and one pub chair in 10 without new boxes. Camera owner to review 03 supper `furn3fix/0002` tick 130 (lens 0.31 m), `0003` tick 271 (helmet across view) and 12 quiet `furn12fix/0003` around tick 530 (desk sign). Mesh detection is heuristic. Irregular shapes, scripts, limbs, corpses, end-to-end routes and multiplayer need independent play.
