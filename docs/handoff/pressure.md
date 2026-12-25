# The balance step, handover of 25 December (the Soldiers' session on cloud/pressure)

The older handover of the Soldiers is on `cloud/soldiers` (`docs/handoff/soldiers.md`). This branch has one order only: the balance step.

## Where it stands
- a06459f2, the balance step, was counted on all 16 missions: with four 0.99 to 1.06 downs in ten minutes, alone 1.30 to 1.19. Not more than chance.
- The lead said yes to the 10 m rule. It is built: c238ac1e on `cloud/pressure-count` (for the count, on a06459f2 and mission 9's repair only), 743baaa7 on this branch, on cloud/next 41800018.
- The testers count c238ac1e. The bar is in `STATUS.md`. Nothing goes into the build before.

## Next
1. Wait for the count. If 13 with four is over 4.5: `MOST` in `drive.ts` from 3 to 2, only if the lead says so, on both branches.
2. Nothing else on this step. Missions with too few men near are for the director and the acts.

## How it works
- `holds()` in `front.ts` says who has a place: called out and within 10 m (kept out to 12, `army.place`), or striking. `army.blow`: a head of the army strikes until then.
- `drive.ts`, `driveTick()`: every 8 ticks after `frontTick()`. Counts who holds a place, sends one more man if too few: first one who stands near, else one from afar. `cast` is the old mark for "called out", `sent` says that this file did it. `round` and `bearing`: he goes round first.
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

- A test over four fights is a coin toss: one fight with the household costs 0 to 262 health.
- Whoever stands in a wall of shields is called out but not on his way; a few men (`squad.ts`) go in together. Neither is bound by "at most three from afar".

## Tools (copy into `tools/lab/`)
- `docs/handoff/pressure/zz-press.ts play <mission> <crew> <seed>`, output to a file; `press-table.py '<files>'` makes the table.
- `docs/handoff/pressure/zz-dbg.ts <mission> <crew> <minutes>`: why nobody was sent, and what became of those who were.
- `docs/handoff/pressure/zz-four.ts <checkout> <mission> <crew> <seed>`: follows every man who is called out; tables with `four-table.py` and `four-way.py`. `zz-eight.ts <checkout> <seed>`: mission 8, who wounds whom in each act.

- `tools/lab/zz-blows.ts <mission> <crew> <seed>`: blows on their way to one player at once, who and when. Regular allows two from close by and one shot, so 3 is within `RULES`.

## Not proven
- Any effect over more than one game for each cell. Mission 13 with four and mission 9 alone went over the goal in that one game.
- Nobody has seen it in a picture. Bosses' warnings were not checked. Two and three players: only in the tests.
