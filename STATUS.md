state: working
step: the lead's order of 23:10. 1 cars that drive through placed cars (Friday 17:00), 2 contact with people, 3 braking and slide. **Being rebuilt right now: slide and brakes come out and go back in last, as one commit. Do not take 9f3c136d, 02ff614a or 44ed0f53 any more**
## Take over
In this order; each is one commit, and every state in between is sound. All of it merges into cloud/next (848d9849) without a conflict.
1. **bee38550, dfa640e8: the car model of cloud/handling, switch OFF.** Nothing changes for players. `src/shared/{car,car-grid,car-specs,vehicle,types}.ts`, `src/sim/{vehicles,ram,truck,bed}.ts`, `src/client/vehicles/{car,impacts,trail,view}.ts`, `content/missions/yard/drive.ts`. Proof: `tests/sim/driving/today.test.ts`, recorded before the merge, same sums after it for all eight kinds.
2. **5cc77df9: the page** and its script `tests/sim/driving/both.ts`. Advice: the switch stays off for Sunday.
3. **9f3c136d: the slide after the handbrake lasts** 0.4 to 0.9 s instead of 0.2 to 0.3. `src/shared/vehicle.ts`. Drives without the handbrake: same sums as before.
4. **02ff614a: cars hit each other** (before: a player drove straight through every other car). `src/shared/vehicle.ts`, `src/sim/vehicles.ts`.
5. **fe234401: kerbs.** The body follows on its springs, 1.4 to 2.3 cm within one picture instead of 7 to 10; nobody hops in his seat. `src/client/vehicles/{api,car,index}.ts`. Seen only.
6. **6cee33a1: driver and passengers sway** outwards and forward. `src/client/vehicles/car.ts`. Seen only.
7. **dc23558c: dents on the side the blow came from.** `src/client/vehicles/impacts.ts`. Seen only.
8. **fd40cfb9, d8f59a59: the camera behind the car**, `src/client/vehicles/view.ts` and a patch. Does nothing until the patch is in (see Needs).
9. **44ed0f53: brakes and handbrake**, 9.7 to 10.8 m from 60 km/h instead of 3.6 to 10.4. `src/shared/vehicle.ts`. **The one to leave out if act times or evenings get worse**: it is last so that this is easy (`git revert 44ed0f53`).
Proof of 3 to 9: `tests/sim/driving/mended.test.ts`, one test or more for each.
## Tested
- Types clean. 418 of 418 in all test files that speak of vehicles, on this branch and merged with cloud/next 848d9849.
- Mission tests on 44ed0f53: quiet-hours 16, strip 13, toll-road 110, last-mile 27, wagons-11 23, life-01 17, life-11 21. None fails. Merged with cloud/next (the new chase): last-mile 35, wagons-11 24, life-11 21. None fails.
- Step 1 alone: six stretches of 90 s of real missions, old and new code, every number the same.
- Cars against cars, 240 tries at all angles and speeds: none ends inside the other (the dirt bike is, for up to four steps).
- **Not good: the line.** Mission 1, act drive, 80 ms, seeds 2 to 8, everything above against the code before: pulls over 5 cm a minute 15.0 instead of 13.3 (more with 6 of 7 seeds), over 30 cm 3.4 instead of 2.7 (more with 4 of 7). Chase of mission 11, one seed: 7.8 instead of 2.1, and 0.26 instead of 1.29. Seven seeds do not settle whether that is chance. One cause is known, see Needs, Level engine; it explains a pull of 0.37 m at a crash, not the whole difference.
- Not tested: whole games, hands on keys, how any of it looks.
## For the testers
1. `44ed0f53` against `44ed0f53~1` against `58c8c4ba`: whole games of missions 1, 2, 11 and 13, one and four players, seeds 1 to 3. Bar: act times within 10 % of 58c8c4ba, downs no more, nobody stuck in or against a car for longer than 10 s. If only 44ed0f53 misses it, leave that commit out. The lab's drivers brake from 5 m (see Needs), so with it they should roll some metres past the goal: apply that line first.
2. Evenings, `tests/net/evening.ts 01-quiet-hours --act drive --ping 80 --minutes 1` and `11-last-mile --act chase`, seeds 9 to 20, 44ed0f53 against 58c8c4ba. Bar: pulls over 30 cm no more than a tenth above. If missed, say so to the Level engine, not only here.
3. The full test run on the merged state.
## Pictures, please
The course in `content/missions/yard/drive.ts` runs with either car; the ordinary camera behind, the player sits beside the driver. Seconds are those of the mission, the film starts about 3 s later.
1. Today's cars: `EVERY=4 node tests/sim/film/station.mjs yard-drive today.mp4 '[[0,{}]]' 130`. Is it right to look at: 2 to 15 (dives when braking, rocks back once), 36 to 47 (handbrake: slides on and catches itself), 48 to 53 (kerb: wheels first, body after), 83 to 90 (**hits a saloon: it is pushed away, both dented where they met**), 15 to 35 (does the player beside the driver sway outwards, a moment late)? Second 115 on ("over") says nothing about today's cars, they stop at the wedge.
2. The same with `QUERY='&car=2'`, file `tyres.mp4`: beside the first it decides whether the switch is worth the work after Sunday.
## Needs from others
- **Owner of the camera, after Friday's lens:** `git apply src/client/vehicles/camera.patch` (`core/camera.ts`, `core/game.ts`). With keys alone the camera comes back behind the car, 15 degrees off at most instead of 164; a mouse that moves is never overruled. Fits cloud/next 848d9849, types clean, camera and lens tests 12 of 12.
- **Level engine, prediction:** when a driver hits another car, his machine replays his last steps with that car standing still, so he pays at the first touch (14.6 m/s) and again a step later (5.9), the host once. That is 0.37 m at the crash. Cure: in the replay, let the car he hit move on, on a copy for that replay only; `integrateVehicle` already hands out the push (`shove`). To know: `src/sim/{vehicles,ram,truck}.ts` changed, see Take over 1 and 4.
- **Lab, `tools/lab/players.ts:543`:** cars brake within 5 m of the goal. With 44ed0f53 it has to be `Math.max(5, speed * speed / 26)`.
- **Owner of the players:** the feet of a seated person turn a few centimetres with the seat when the trunk sways (`src/client/characters/players/index.ts`, `ride()`). Small.
- **Mission 2 or `src/sim/players.ts`:** a car on the door bar of the burger place takes the use key from it (from cloud/handling, still open).
## Open
- **A plank fence stops today's car dead from 53 km/h** (old behaviour, seen on the course at second 70). With tyres it costs 1 km/h. The next thing I would mend, but it changes what a fence is worth in missions, so not before Sunday without the lead.
- GTA column of the page: read in excerpts of a web search or guessed, line by line. No page could be opened here, nothing was counted in footage.
