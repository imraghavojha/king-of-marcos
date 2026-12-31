# Physics, driving, getting in and out

By the lead, who also wrote it: **developer tested, nothing here is independently approved.** Build `1c264abe2`, 31 December. Rules of contact: [CONTACT.md](../CONTACT.md). Numbers of the cars: [CAR.md](../../src/shared/CAR.md).

## What was wrong and what was changed

| What one saw | Cause | Now | Check that was red before |
|---|---|---|---|
| Soldiers, companions, horses and people of the stage in walls, vehicles and each other, jumps of metres | Each had its own collision rule or none | Rapier moves every body in the simulation; one place has the last word (`src/sim/authority.ts`) | `tests/contact`, counts in [evidence](../evidence/contact-2026-12-30.md) |
| Soldiers leapt 2 to 13 m beside the war wagon and the bus of mission 7 (found by the team of 3 7 11 15) | In the middle of a tick, for somebody without room to stand, the engine made a step of no time; whatever they touched gave them its rounding, or its whole way, divided by that | Room is looked for before anybody has a speed (`0b8499bf0`) | `tests/physics/bodies.test.ts`: 4.78 and 13.33 m before, under 0.3 now |
| A slab came down on soldiers and went through them; seconds later they stood 5 to 11 m away (2 and 6, found by the team of 2 6 10 14) | Falling pieces struck only players; whoever was stuck was put at the nearest free place, however far | It kills who is under it (`src/sim/falls-on.ts`). In sight nobody is put more than 0.6 m away (`src/sim/army.ts`) | `tests/sim/falls-on.test.ts`: 12 ticks inside, and 3.33 and 5.33 m before |
| Things between 0.42 and 0.9 m were neither step nor wall | Two heights that did not meet | One height for a step, everything above is a wall | `tests/physics/space.test.ts` |
| Cars turned on the spot, stopped dead, flew | They were boxes with a speed | Tyres, springs, weight on every car (`src/shared/car.ts`) | `tests/sim/driving/*` |
| A crash hurt several times, or somebody left it faster than he came | Paid per contact and per tick | Paid once for the whole of it | `src/client/vehicles/crash.test.ts` |
| He was beamed into the seat | There was no way to the door | He walks to the door he uses, that door opens, he climbs in; the bus by its steps, the horse by the stirrup | `tests/sim/boards.test.ts`, `players/boarding.test.ts` |
| Legs torn to 1 m while mounting | Stirrups and reins pulled feet and hands before he sat | They take him over as far as he sits | `army/mounts.test.ts` |
| Off the horse he and the horse were invisible | Lens between them, 0.48 m from his head | He gets off on the side he is seen from; the lens rises | `tests/core/drive-orbit.test.ts` |
| The horse went where its head pointed, the view stayed behind | Steered like a car | It goes where the rider looks, the view follows | the same |
| A ridden horse went through tables and benches | What it climbs was counted from its belly | From the road: 0.64 m for wheels and hooves | `tests/sim/driving/legs.test.ts` |
| At 83 km/h into the roadside the dirt bike burned and its rider stood beside it unhurt | Nothing asked how hard it had stopped | Who loses 25 km/h in one blow goes over the bars by the one rule for falls (`src/sim/bed.ts`), is hurt and lives | `tests/sim/driving/legs.test.ts`: at 12 and 20 m/s he used to stay on |
| On the boat the driver was a dark spot in an open hull | The lens stood above the roof, which was cut away for it | The lens rides under the roof | film only |

## Looked at in films by me

| Vehicle | Where | In | Drive | Out | Seen and still open |
|---|---|---|---|---|---|
| pickup | 1, 2, 11 | good | good | good | none seen |
| bus | 13 | good | not looked at again | not looked at again | |
| horse | 15 `field` | good | good | good | rode through horses that are only drawn (missions 3/7/11/15 have it); hurdles break like paper |
| glass boat | 7 `lake` | good | good, new lens | not with the new lens | looking down from the side the roof edge covers him |
| golf cart | 4 "The bowl" | good | good | good | camera: inside the pickup parked behind it for two seconds, and off the player when he gets out among soldiers |
| dirt bike | 11 `chase` | good | good; at 23 m/s the lens is 8.8 m away and the bike tiny (camera has it) | thrown off now, not filmed again | its wreck stays upright on its stand. Laid on its side it would be wider than its body in the simulation, and one would walk through it |
| sedan, suburban | 1, 3, 9 | – | – | – | not looked at |

## Open
1. On a line of 150 ms: a correction of up to 0.35 m when the walk to a door begins, one of 0.54 m when a car pushes somebody along slowly. With the owner of playing together.
2. A wrecked dirt bike stands. It needs a body that lies, in the simulation first (`outline` in `src/shared/vehicle.ts`), then in the picture.
3. Replays: the repair of `copy()` is not yet proved with new recordings of 7, 8 and 16.
4. Never tried: driving with a full car of friends, getting in while shot at, getting in on a slope or beside a wall, every vehicle in every mission where it stands.
5. No independent review of any of it.
