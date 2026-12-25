state: working
step: 3. the five changes; the page is done: docs/handoff/cars/page.md. **Today a car drives straight through every other car a mission has placed**; that is mended first
## Take over
1. **The car model of cloud/handling, switch OFF** (two commits: `Cars: a recorded drive...`, `Cars with tyres from cloud/handling...`). Nothing changes for players. Files: `src/shared/{car,car-grid,car-specs,vehicle,types}.ts`, `src/sim/{vehicles,ram,truck,bed}.ts`, `src/client/vehicles/{car,impacts,trail,view}.ts`, `content/missions/yard/drive.ts` with its line in `content/missions/index.ts`, tests. Proof: `tests/sim/driving/today.test.ts` was recorded before the merge and is the same after it, for all eight kinds.
2. **The page** `docs/handoff/cars/page.md`, and the script behind it, `tests/sim/driving/both.ts`. Advice: the switch stays off for Sunday, five changes go into today's cars.
## Tested
- Types clean.
- All 40 test files in tests/sim, tests/net and src/client/vehicles that speak of vehicles: 401 of 401 pass, switch off (43 s).
- Six stretches of 90 s of the real missions (01 drive, 02 strip and out, 11 load, chase, wagons; two players of the lab, seed 3), played on the code before and after: every number of every car, player and soldier in every step the same.
## Pictures, please
## Needs from others
- **Level engine, to know:** `src/sim/vehicles.ts`, `ram.ts`, `truck.ts` changed as described on cloud/handling; with the switch off nothing changes (see Tested).
## Open
