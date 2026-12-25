state: handoff
step: nearer (15, 12, 09, three and four players only) is built and pushed. The count is open. Handover: `docs/handoff/nearer.md`

## Take over
Four commits on `cloud/nearer`, on origin/cloud/next with the two commits of pressure. The first one alone changes nothing; each mission needs only the first one.

| Commit | What | Files |
|---|---|---|
| 4b017c31 | Stairs next to the players, two lab tools | `content/missions/nearer.ts`, `tools/lab/zz-near.ts`, `tools/lab/zz-spots.ts` |
| 8e8d5eb6 | 15 Open Gym | `content/missions/15-open-gym/` reserve, index, blanco, stairs, NOTES |
| 7411085c | 12 Quiet Floor | `content/missions/12-quiet-floor/` reserve, ears, hold, NOTES |
| 4b54edaa | 09 Top Down, and a test for all three (needs 15 and 12 too) | `content/missions/09-top-down/` reserve, index, NOTES; `tests/missions/nearer.test.ts` |

**One and two players, seed 1, the whole game to the last number** (`zz-near.ts`, a sum over every man and player ten times a second), before and after:

| Mission | one player | two players |
|---|---|---|
| 15 | fb8b84d = fb8b84d | e73b657c = e73b657c |
| 12 | 8fb693ec = 8fb693ec | f032494b = f032494b |
| 09 | 13e67069 = 13e67069 | 479fee50 = 479fee50 |

**With four, seed 1, one game each: this proves nothing about downs, and it does not look like more of them.**

| Mission | downs of all four, before / after | finished |
|---|---|---|
| 15 | 1 / 1 | yes / yes |
| 12 | 9 / 2 | yes / yes |
| 09 | 2 / 0 | yes / yes |

With three all three finish as well. Blows from close by at one player at once (`zz-blows.ts`, four, seed 1): never more than two, in all three.
Types clean. The missions' own tests are green (15: six files, 12: four, 09: nine) and so is `nearer.test.ts`, except one that was red before: see below.

**What I think.** More men stand near, but they do not strike more: four guns shoot them first. In act `door` of 12, four seeds before and after: five near in
12 % of the danger before and 17 % after, harm 225 and 188, downs 1 and 2. I do not expect these missions to reach 2 downs by this step. Details: `docs/handoff/nearer.md`.
If the count says a mission has become easier, leave its commit out.

## For the testers
Before is d710c749, after is the last commit of this branch. Four players, seeds 1 to 8, whole games, regular. Please count for each act: downs, share of the dangerous time with
five near (10 m), blows from close by and how many hit. Bar for all: not one finished game fewer than before, never more than two blows from close by at one player.

| Mission | Acts that should change | What I expect with four |
|---|---|---|
| 15 | `officers` only | five near 5 to about 10 %. Downs about the same |
| 12 | `quiet` and `dark` after the bell, `door` | five near in `door` 12 to about 17 %. Downs about the same, more than half of them in `door` |
| 09 | `roof`, `knocking`, `cloth` | five near in `roof` 25 to about 40 %, in `cloth` hardly any. Downs about the same |

If a mission falls by more than 0.3 downs in ten minutes, it was a mistake: take its commit out. One and two players: one game each with seed 2, `zz-near.ts`, the sum has to be the same on both commits.

Also with them: `fire-12.test.ts` ("after the fire the way is open") and `quiet-hours.test.ts` ("the thief still gets to the overpass") are red, on d710c749 as well.

## Needs from others
- **Level engine, `runtime`/`acts.ts`, `send`:** it looks for the place in the plan only (x and z). In 09 and 12 the group may be set down on another floor than the one named. It holds for one and two as well,
  so a repair changes their games. For three and four these two missions go round it now.
- **Level engine or lead, more downs with four:** what stands in the way is not the distance any more. In `officers` of 15 six men were 1 to 6 m from two riders, and only two or three
  blows began before they were shot. `drive.ts` sends one man every 8 ticks, and the household is called two fewer at a time (`CALLED` in `front.ts`) and forms its wall first. Would it do harm if men who already stand within 6 m
  were called at once with three and four?
- No pictures needed.
