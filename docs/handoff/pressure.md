# The balance step, handover of 25 December (the Soldiers' session on cloud/pressure)

The older handover of the Soldiers is on `cloud/soldiers` (`docs/handoff/soldiers.md`). This branch has one order only: the balance step.

## Where it stands
Built in a06459f2 on base 0a474031, waits for the testers' count. Everything for others is in `STATUS.md`: what it does, what was measured, the orders for the testers, what to turn next. Merge nothing into this branch before the count is over.

## Next
1. The count comes as a message. Compare with the bars in STATUS.md, "For the testers".
2. Clean by 10:00 Central on 25 December: it goes into the noon trial. Otherwise the day after.
3. At most one or two turns of the same screw, each counted. Mission 4 may add a change of its own only after that.

## How it works
- `drive.ts`, `driveTick()`: every 8 ticks after `frontTick()`. Counts who strikes or comes, sends one more man if too few. `cast` is the old mark for "called out", `sent` says that this file did it. `round` and `bearing`: he goes round first.
- He gives up after 270 ticks without a blow (`tired`). If the player runs away from him he is no longer `sent`, and `chase.ts` decides.
- Two to twelve men are a squad (`squad.ts`). `squad.short` makes them go in after 4.5 s instead of 9, and a player who moves on no longer resets that.
- `pushed()` and `guard.still` in `pressure.ts`: the 0.7 s.

## Learnt
- One by one against a squad makes the fight easier: damage 46 instead of 60 and more. Hence `short`.
- A shield wall counted as "called out" while it only stood there. One player against 16 shields was not struck at once in 20 s.
- `calledFrom()` in `manner.ts` was the main brake for contingents. In their first five seconds, and for five after half are down, they still do what is theirs (`MOMENT`).
- Alone, most of those sent die on the way. More of them does not help; when they go would.
- A game alone takes one to two minutes here, one with four about four.

## Tools (copy into `tools/lab/`)
- `docs/handoff/pressure/zz-press.ts play <mission> <crew> <seed>`, output to a file; `press-table.py '<files>'` makes the table.
- `docs/handoff/pressure/zz-dbg.ts <mission> <crew> <minutes>`: why nobody was sent, and what became of those who were.

## Not proven
- Any effect over more than one game for each cell. Mission 13 with four and mission 9 alone went over the goal in that one game.
- Nobody has seen it in a picture. Bosses' warnings were not checked. Two and three players: only in the tests.
