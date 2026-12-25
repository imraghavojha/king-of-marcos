# The balance step, handover of 25 December (the Soldiers' session on cloud/pressure)

The older handover of the Soldiers is on `cloud/soldiers` (`docs/handoff/soldiers.md`). This branch has one order only: the balance step.

## Where it stands
- a06459f2, the balance step, is counted on all 16 missions: with four 0.99 to 1.06 downs in ten minutes, alone 1.30 to 1.19. Not more than chance. No big moment newly fails; 11 gave no summary. Unchanged since.
- fc899829, mission 9's loop of deaths, is repaired and on cloud/next since cd59b2e24. This branch has merged cloud/next d2286da2 for it.
- Why four players notice so little, and the proposal: `docs/handoff/pressure/four-players.md`. `STATUS.md` has everything for the others.

## Next
1. Wait for the lead's decision on the proposal (a man takes a place only within 10 m). Change nothing before.
2. If yes: `count()` in `drive.ts` and the sizes in `front.ts` (line 84 to 129) have to agree, or the far man still blocks the near one. Then own tests, `tests/sim`, one or two tries, and the testers count.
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
- Most of those sent die on the way, alone and with four: they start too far off. Going together or setting off unseen does not help, a short way does.
- A mission must not shut an edge while somebody hangs on it. And a game that restarts for ever in the lab is a person's trap only if the way there is likely: play it with `person.ts` and print where he stands.
- A game alone takes one to two minutes here, one with four about four.

## Tools (copy into `tools/lab/`)
- `docs/handoff/pressure/zz-press.ts play <mission> <crew> <seed>`, output to a file; `press-table.py '<files>'` makes the table.
- `docs/handoff/pressure/zz-dbg.ts <mission> <crew> <minutes>`: why nobody was sent, and what became of those who were.
- `docs/handoff/pressure/zz-four.ts <checkout> <mission> <crew> <seed>`: follows every man who is called out; tables with `four-table.py` and `four-way.py`. `zz-eight.ts <checkout> <seed>`: mission 8, who wounds whom in each act.

## Not proven
- Any effect over more than one game for each cell. Mission 13 with four and mission 9 alone went over the goal in that one game.
- Nobody has seen it in a picture. Bosses' warnings were not checked. Two and three players: only in the tests.
