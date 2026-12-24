# Last Mile: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Five real streets as lines, marks, spare cars, the wagons |
| `wheel.ts` | Somebody at a wheel who is not a player: looks ahead along a street, slows down for corners |
| `bed.ts` | Men on a moving car: where they stand, how they shoot, strike, lose their grip and fall |
| `crew.ts` | The thieves: kerb, theft, flight, casks. Jumping across, cars that touch, the top speed, spare cars, the second truck |
| `riders.ts` | Riders beside a car, who board or reach for her. `street()`: which street a car is on |
| `ahead.ts` | What stands on the street, 124 m ahead of you, whichever street you take |
| `guest.ts` | Mrs. Ybarra, and where the goal is |
| `wall.ts` | The five wagons in chains, and which wagons are firewood |
| `src/client/stage/missions/11.ts`, `last-mile-kit.ts` | Everything that is seen of it |
| `tests/missions/last-mile.test.ts` | One test for each rule |

All memory is in saved counters: `on/<soldier>` stands on a car, `ride/<soldier>` rides beside one, `her` says where she is.

**Rules that are easy to break**
- Regions must stay small. The engine surveys every square metre of them, and a whole town takes minutes.
- `army.deck` must be set for everybody who stands on a car, or the car runs its own passengers over.
- The mission runs at the end of a tick, so whoever stands on a car is put there last. Anything that moves soldiers later than that breaks it.
- Every act has `enter: 'done'`. They share their streets.
- No car goes faster than 26 m/s (`TOP`). At 36 a wall takes a sedan in one hit.
- Cars do not know each other in the engine. `touch` does it here, for this mission only.
