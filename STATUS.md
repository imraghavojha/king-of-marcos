state: working
step: the cars of Saturday on tonight's state: merged and tested, the games of mission 11 are still playing

**cloud/cars-merged** = cloud/second-step (b10202b8) + cloud/cars-saturday (d0f387bd) + two commits. `cars.on` stays off.

## Commits, in order

1. The 13 commits of cloud/cars-saturday, b853c336 to d0f387bd, unchanged.
2. 96d8e6c6 the merge. **Two places** in `src/client/vehicles/car.ts` met, not one:
   - `bottom()`: exactly the line of the order.
   - The line `this.steer = ...; this.engine = ...` beside the new sway. Taken: tonight's engine (a held car that moves has one) and all of the cars' new lines above it. The two do not contradict each other.
   - Checked line by line: every line that either side had added to this file is still there, except the two old forms of `bottom()` and the cars' copy of the old engine line.
3. 07d9a6bb mission 11, `back()` in `into.ts` also deletes `car.chassis`. It is right: the course held the truck meanwhile, so what the tyres remember is from before the garage. `content/missions/yard/drive.ts` does the same. With the switch off no car has one, and nothing changes.
4. 07ebdcbd `held-evening.patch`, went on without a conflict. In its message only the last line is changed.

**Left out: `line-evening.patch`.** It does not go on. Only `tests/sim/driving/today.test.ts` conflicts, the table `TODAY` (lines 10 to 17, all eight kinds): the patch has the sums of cars-evening, four a car, here stand those of Saturday, six a car. `predict.ts`, `vehicle.ts`, `sim/vehicles.ts` and `blow.test.ts` merge without a conflict; how they play together was not tested. So a driver still pays twice for a crash on the line, and `tests/net/blow.test.ts` is not here.

Also not in, as ordered: 398e456a, e186a89b, `line-saturday.patch`, any switch.

## Tests, on 4 with everything above in

| | |
|---|---|
| `npx tsc --noEmit` | clean |
| `tests/sim/driving` (with `meet-1..4`) | 60 of 60 |
| `src/client/vehicles` and `tests/net/car-exact.test.ts` | 25 of 25 |
| Mission 11: `keeps-11`, `life-11`, `wagons-11` | 49 of 49 |
| Mission 11: `last-mile` | 41 of 41 |
| The four in `tests/sim` that the cars changed: `fifth`, `mission-tools`, `simulation`, `specialists` | 80 of 80 |

None skipped. No other tests were run, those of missions 1, 2 and 13 neither.

**Red: nothing.** `today.test.ts` is not red here: 8 of 8 on cars-saturday alone, on cars-evening alone and on this branch, with Node 22, 24 and 25 on Linux x86. No new sums were taken, none are needed.
Why it may be red elsewhere, a guess: the sums hold every last bit, and `Math.sin` and its like may differ in the last bit between processors. Tried: with `Math.sin` off by its last bit once in a while, exactly all eight are red. If it was seen on the Mac, that is probably it, and sums taken there would be red here. Not tried on a Mac.
