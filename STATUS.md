state: ready
step: the page of order 2 is complete, with all 16 missions and why mission 8 became easier: `docs/handoff/pressure/four-players.md`. Nothing is built. The balance step a06459f2 is unchanged; the lead decides after reading the page

## Done
**fc899829**, mission 9's loop of deaths: on cloud/next since cd59b2e24, 101 of 101 there. This branch holds cloud/next d2286da2, because the repair was ordered on top of it.

## The balance step, waits for the lead
**a06459f2**, one commit, goes in by itself on 0a474031. **Counted: does almost nothing with four, see the page.**
Files: new `src/sim/drive.ts`, `tests/sim/drive.test.ts`; changed in `src/sim`: army, pressure, squad, walls, front, manner, chase, fields, cars, combat, bosses/basis, bosses/ride; tests: courage, manner, manners. Director, acts and population are untouched. The commit after it holds only README, STATUS, handover and measuring tools.

| The lead's sentence | How |
|---|---|
| 2, 3, 4, 5 at once | `drive.ts` fills up what is missing, with men within 24 m who are free. Men of a contingent could only be called from 9 to 16 m, so for more than half of the danger time in mission 13 nobody was called. Easy: one fewer |
| alone or behind | he gets one more than the others; never more than 2 blows at one player (unchanged) |
| from two sides | whoever is sent while all are on one side goes round first |
| 0.7 s after a hard push | `pushed()`: shove, horse, car, a boss's push or ride from 6 m/s, the throw off a boss. Once, not renewed. Blows already begun go on |
| whoever is down | blow, bolt or throw is dropped; none begins |
| warning of 0.7 s | no unit is shorter today. Shortest on regular: dog and penitent 0.83 s, climber and cavalry 0.90 s, shove and grab 0.87 s; on hard 0.77 s. Bosses not checked |

Unchanged: truce, duel, big moment, `rest`, men in a pose, plan or under orders, somebody weak during `fade`, and whoever runs away from them.
My reading: "hard push" means the player **was** pushed. His own kick gives no pause, or kicking again and again would protect him for good. Say so if you meant that too.

## Tested
- `tests/sim`: 862 passed, 0 failed, on this commit. Not run: `tests/missions` and the other folders.
- Three older tests I had to change, please look: `courage` (sets the boldness itself instead of waiting for it), `manners` (men who are sent in no longer count for how their contingent looks), `manner` (Orsola circles 1.6 times as much as any other, was 2: the Lantern Brothers now circle more, 0.22 to 0.31).
- `tick-cost.ts`, 4 players, 300 awake, this machine: mean 1.57 to 1.62 ms, p95 2.00 to 2.04 ms, measured shortly before the last small edits. The bar of 1.5 ms cannot be judged here, the base is above it as well.
- One game each, seed 1, before / after (same tool as step 1; one game proves nothing):

| Mission, players | strike at once | on their way in | from two sides | downs in ten minutes |
|---|---|---|---|---|
| 9, one | 0.27 / 0.38 | 0.02 / 0.02 | 1 / 1 % | 2.3 / **4.4** (2 restarts) |
| 13, one | 0.19 / 0.16 | 0.19 / 0.41 | 1 / 1 % | 0 / 0 |
| 13, four | 0.40 / 0.57 | 0.56 / 1.32 | 7 / 12 % | 2.5 / **5.0** (2 restarts, before 1) |
| 16, one | 0.13 / 0.11 | 0.31 / 0.46 | 1 / 0 % | 1.0 / 2.0 |
| 16, four | 0.28 / 0.51 | 0.67 / 1.37 | 4 / 14 % | 0.3 / 0.7 |

## What I expect the count to show
- Four players: clearly more attacks and downs, most missions still below 2. **Mission 13 with four may go over 4.5.**
- Alone: more men on their way in, but hardly more blows. In my tries on 13 and 16 most of those sent were shot on the way or left behind. Missions that had 0.0 alone may stay below 1.
- The 2, 3, 4, 5 are **not** reached most of the time: all places filled in 3 to 18 % of the danger time (before 0 to 9 %). They are lost to shots, or there are too few fighters near.
- Mission 9 alone: look at falls apart from wounds, I did not separate them.

## For the testers
**1. The balance step. Decides whether it goes in.**
- Before **0a474031** (being counted), after **a06459f2**. All 16 missions, all acts, one, two, three and four players, the same seeds as "before".
- Wanted: downs of one player in ten minutes of his play, falls included and also apart; attacks and longest quiet of each act; games not finished; restarts.
- Bar: alone 1 to 2.5 (missions 3, 5, 6: 0.8 to 1.5), four players 2 to 4.5. No more unfinished games than before.
- If time is short: first 13 with four, 9 alone, then 1 and 3 alone.

**2. Big moments**, both commits, all missions, three seeds: `npm run -s lab -- moments <nn> --draw`. Bar: none worse than before.
**3. Full test run** of a06459f2, with `tests/missions`, against the known red ones of 0a474031.
**4. Tick**, Mac or XPS: `node --experimental-strip-types --no-warnings tests/sim/tick-cost.ts 4 4`, both commits. Bar: p95 under 1.5 ms.

## Needs from others
- **Level engine, for later, no hurry:** where two floor panels only touch there is no ground in the line between them, not 2 mm wide. Whoever falls exactly there falls through every storey. In mission 9 nobody gets there any more; in the engine a hair of overlap in `groundHeight` would end it everywhere.
- If Physical bodies brings `jostle.ts`: call `pushed(g, p)` from `pressure.ts` for a hard body check.

## Pictures, please
None before the count.

## Next turn of the screw, when the lead has decided
Proposal: a man takes a place only within **10 m**. Reasons and doubts on the page.

## Step 1: how many press at once, before (0a474031, one game each, seed 1)

Time counted: at least one free man within 25 m of a player on his feet, no truce. "Strikes": winds up a blow or a shot. "On his way in": called out (`cast`), closer than 16 m and coming. Goal: 2, 3, 4, 5. Tool: `docs/handoff/pressure/zz-press.ts` (copy into `tools/lab/`), table with `press-table.py` beside it.

| Mission, players | danger s | strike at once | on their way in | free men near | somebody strikes | goal reached | enough men near | from two sides |
|---|---|---|---|---|---|---|---|---|
| 9, one | 174 | 0.27 | 0.02 | 3.1 | 24 % | 2 % | 89 % | 1 % |
| 9, four | 144 | 0.07 | 0.26 | 2.4 | 6 % | 0 % | 10 % | 1 % |
| 13, one | 172 | 0.19 | 0.19 | 2.8 | 18 % | 9 % | 69 % | 1 % |
| 13, four | 637 | 0.40 | 0.56 | 5.8 | 30 % | 7 % | 55 % | 7 % |
| 16, one | 214 | 0.13 | 0.31 | 4.3 | 12 % | 6 % | 88 % | 1 % |
| 16, four | 266 | 0.28 | 0.67 | 12.1 | 22 % | 7 % | 86 % | 4 % |

What holds back the nearest others while enough are near (share of the missing places):
- 9, one: 71 % wait for their turn, at 7 m on average. Nearly all in act `cloth`, 93 % of it `fade` or `rest`. It looks like shooters whom `spareTheWeak()` keeps from firing at somebody under 45 health.
- 13 and 16: 40 to 60 % are simply not called out: "coming" without `cast` or "no sight yet, comes". Then hurt (8 to 11 %), stands off (8 to 9 %), a pose of their own such as praying or a raised shield (up to 15 %).
- "Turn", the limit of two blows and one shot, hardly holds anybody outside mission 9. So the ceiling is not the reason. Too few are called out, too late, and nearly always from one side.
- With four players in mission 9 there are too few men near for five at once 90 % of the time. This step cannot change that.

One game each: good for the reasons, not for exact numbers.
