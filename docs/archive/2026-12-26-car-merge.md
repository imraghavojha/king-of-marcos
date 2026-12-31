state: ready
step: the cars of Saturday joined with tonight's state, tested; one of the two patches is in, the other left out; to be counted before it goes in

**cloud/cars-merged** = cloud/second-step (b10202b8) + cloud/cars-saturday (d0f387bd) + two commits. `cars.on` stays off.

## Commits, in order

1. The 13 commits of cloud/cars-saturday, b853c336 to d0f387bd, unchanged.
2. 96d8e6c6 the merge. **Two places** in `src/client/vehicles/car.ts` met, not one:
   - `bottom()`: exactly the line of the order.
   - The line `this.steer = ...; this.engine = ...` beside the new sway. Taken: tonight's engine (a held car that moves has one) and all of the cars' new lines above it. The two do not contradict each other.
   - Checked line by line: every line that either side had added to this file is still there, except the two old forms of `bottom()`, and nothing that either had taken out is back.
3. 07d9a6bb mission 11, `back()` in `into.ts` also deletes `car.chassis`. It is right: the course held the truck meanwhile, so what the tyres remember is from before the garage. `content/missions/yard/drive.ts` does the same. With the switch off no car has one, and nothing changes.
4. 07ebdcbd `held-evening.patch`, went on without a conflict. In its message only the last line is changed.
5. Mission 9, the drive (`content/missions/09-top-down/drive.ts`, nothing else): the man who kneels at the van comes from at most 10 m.

## Cured: `drive/lena` in mission 9 though nobody was to get out

The mission picks the man who kneels at the van by a number made of the tick and the van's place; with the new brakes the van is there 3 ticks and 5 mm different, so it picked one 16.0 m away instead of 11.6 m, and he arrived 2.6 s later. The van then stood longer than the 500 ticks after which the lab's player takes any car for stuck: he really got out, by his own key, without a blow, and the mission rightly sent the part for that.

- Tried with 32 of the men it can pick, near to far: up to 12.7 m all 28 pass, from 13.5 m on all 4 fail. b10202b8 picks from the same 17 m, so it was green by luck.
- Now it picks among those within 10 m, and from the old 17 m only if nobody stands there. The test, the lab's player and the cars are untouched; no other mission is changed.

**Left out: `line-evening.patch`.** It does not go on. Only `tests/sim/driving/today.test.ts` conflicts, the table `TODAY` (lines 11 to 18, all eight kinds): the patch has the sums of cars-evening, four a car, here stand those of Saturday, six a car. `predict.ts`, `vehicle.ts`, `sim/vehicles.ts` and `blow.test.ts` merge without a conflict; how they play together was not tested. So a driver still pays twice for a crash on the line, and `tests/net/blow.test.ts` is not here.

Also not in, as ordered: 398e456a, e186a89b, `line-saturday.patch`, any switch.

## Tests, on 5 with everything above in (the four in `tests/sim`: on 4)

| | |
|---|---|
| `npx tsc --noEmit` | clean |
| `tests/sim/driving` (with `meet-1..4`) | 60 of 60 |
| `src/client/vehicles` and `tests/net/car-exact.test.ts` | 25 of 25 |
| Mission 11: `keeps-11`, `life-11`, `wagons-11` | 49 of 49 |
| Mission 11: `last-mile` | 41 of 41 |
| Mission 9: `top-down-way` | 33 of 33 (32 before) |
| Mission 9: the other eight `top-down*` | 68 of 68 |
| The four in `tests/sim` that the cars changed: `fifth`, `mission-tools`, `simulation`, `specialists` | 80 of 80 |

None skipped. No other tests were run, those of missions 1, 2 and 13 neither.

**Red: nothing.** `today.test.ts` is not red here: 8 of 8 on cars-saturday alone, on cars-evening alone and on this branch, with Node 22, 24 and 25 on Linux x86. No new sums were taken, none are needed.
Why it may be red elsewhere, a guess: the sums hold every last bit, and `Math.sin` and its like may differ in the last bit between processors. Tried: with `Math.sin` off by its last bit once in a while, exactly all eight are red. If it was seen on the Mac, that is probably it, and sums taken there would be red here. Not tried on a Mac.

## Whole games, `npm run lab -- acts`, on 4

| | finished | minutes | downs in ten minutes | put at the goal | restarts |
|---|---|---|---|---|---|
| 11, alone, seeds 1, 2 | 2 of 2 | 9:32, 10:22 | 2.0 (bar 1 to 2.5) | 0 | 0 |
| 11, four, seeds 1, 2 | 2 of 2 | 10:17, 12:45 | 2.3 (bar 2 to 4.5) | 0 | one in each |
| 01, alone, seed 1 | 1 of 1 | 10:37 (act `drive` 2:51) | 0.9 (bar 1 to 2.5: too few) | 0 | 0 |

They show only that the games finish. second-step alone was not played beside them, so nothing here says better or worse. The lab ends 01 with code 1 because of the downs, one game.

## To be counted before it may go in

1. This branch against cloud/second-step (b10202b8): missions 1, 2, 11, 13, whole games, one and four players, seeds 1 to 3. The lead's bar: finished games not fewer, downs inside the goals, act times at most 10 % longer. If one fails, the brakes and the slide stay out (cars.md, 4.1).
2. In mission 1 the act `drive` above all, with four players, once with and once without the marker's patch (below).
3. Nobody has seen or driven it. By eye on the Mac: car 11 in the garage while the course holds it (engine, wheels on the ground, how people sit) and the moment it is given back.

## Needs from others

- **The lead, mission 1:** held-evening makes the bus and the wreck in the road solid, and the marker still leads through them. `git apply src/shared/cars-mission-1.patch` (`content/missions/01-quiet-hours/drive.ts`) cures it and fits this branch (`--check` only). The cars' owner measured `drive` with four players at 90 s with it, 180 s and more without. It was not in the order, so it is not applied. Advice: take both or neither.
- **The lead or the cars' owner:** `line-evening.patch` needs its sums for Saturday's brakes. As far as its name and its three lines in `today.test.ts` say, `line-saturday.patch` is that version; it was forbidden here and not tried.
- **Whoever saw eight red in `today.test.ts`:** on which machine, which commit? Please do not take new sums because of it.
