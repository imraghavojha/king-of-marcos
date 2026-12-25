state: ready
step: the tool for "never more than two blows at one player at once" is here (**0e93449c**, order 1b below). The rule c238ac1e is unchanged and being counted; after the count perhaps `MOST` 3 -> 2 for mission 13, nothing else

## For the testers
**1. The count of the 10 m rule. Most urgent, tonight.**
- Branch **cloud/pressure-count**, commit **c238ac1e** = a06459f2 + 8ab49f87 (fc899829, mission 9's loop of deaths) + c238ac1e (the rule). Nothing else.
- The same games as for a06459f2: all 16 missions, all acts, same players, same seeds, same tool. Compare with **0a474031** and **a06459f2**.
- Wanted: downs of one player in ten minutes, falls included and also apart; games not finished; restarts; most blows at one player at once.
- Bar of the lead: four players 2 to 4.5 in at least 10 missions; alone inside 1 to 2.5 wherever it is now; no mission with fewer finished games than before; never more than two blows at one player at once (regular).
- If time is short: 13, 16, 02, 15 with four, then the same alone.

**1b. Blows at one player at once**, tool `tools/lab/zz-blows.ts`, commit **0e93449c** on cloud/pressure. It is not on the commits that are counted, so copy it into each checkout first (0a474031, a06459f2, c238ac1e):
- `git show 0e93449c:tools/lab/zz-blows.ts > tools/lab/zz-blows.ts`
- `node --experimental-strip-types --no-warnings tools/lab/zz-blows.ts <mission> <crew> <seed>`, for example `13 4 1`. One process for each game; the full one below took about two minutes here.
- **What counts as a blow:** one that is announced and means this player, until it lands or is dropped: an arm drawn back on foot or in the saddle, a shot or a throw being aimed, a machine, the blow or ride of a head of the army. Not a bolt already in the air. Shoves and grabs are printed apart. Wounds by the mission itself (its riders in 03, 04, 11 and 15) are not seen.
- **Bar:** no line with `!!`, that is never three from close by. "Of all kinds" may show 3, see the question below.
- Tried: 13 with four, seed 1, on c238ac1e. The same game as before (626 s, 20 downs). Most at one player **3 of all kinds, 2 from close by**; three at once for 7.7 s in 34 cases, never three from close by. On the other two commits only the first minute, to see that it runs. The heads were tried in a small arena, not in a mission. `acts` plays on regular only, so hard is not covered.

**2. Full test run** of cloud/pressure (743baaa7 is the rule there): `tests/sim` and `tests/missions` once, against the known red ones of cloud/next 41800018.
**3. Tick**, Mac or XPS: `node --experimental-strip-types --no-warnings tests/sim/tick-cost.ts 4 4` on a06459f2 and c238ac1e. Bar: not dearer. Here 1.92 ms against 1.93 ms on average, p95 2.42 against 2.45.

## Question for the lead
**Does a shot count for "never more than two blows at one player at once"?** The game allows two from close by **and** one shot or throw at the same time (`RULES` in `pressure.ts`: regular 2 + 1, hard 3 + 1). That was so on 0a474031 already; neither the balance step nor the 10 m rule changed it. If a shot counts, the bar is missed on every commit, and it needs a change of its own. My test for the rule had only men with swords in it, so it did not show this.

## Take over, only after the count
Two commits, in this order. Both go on to cloud/next 41800018 without a conflict (tried); mission 9's repair is there already.
1. **a06459f2**, the balance step.
2. **743baaa7**, the 10 m rule (the same change as c238ac1e). Files: `src/sim/` front, drive, fields, bosses/basis, README; `tests/sim/` drive, manner.

**The rule, in one place:** `holds()` in `front.ts`, asked by `front.ts` and by `drive.ts`.
- A place is taken by whoever is called out and within 10 m, or strikes, from wherever that is. He keeps it out to 12 m, so a push from 9.8 to 10.3 m does not take it.
- The heads of the army (`bosses/`) strike by a file of their own and were never counted. Now each holds a place while his blow is announced.
- `drive.ts` calls those who stand near first, then from further off, and sends from far only while fewer than three are with that player or on their way to him.
- `front.ts` sends from far exactly as many as before. That is 3 on regular and 5 on hard, but up to 8 when the crowd grows bold. **I did not cut that to three**, because it is how a crowd surges. Say so if you meant it strictly.
- Not touched: a third count in `bands.ts:187`, for bands with a plan. There a man far off still blocks.

**Proof:** `tests/sim` on c238ac1e: 867 tests, 866 passed. The one that failed was a new test of mine that counted wrongly; I put the test right, not the game, and ran only that file again (15 of 15). On cloud/pressure after the merge: `drive` 15 of 15, types clean, the rest is for the testers.

**Older tests I changed:**
- With the rule: `manner`, "no contingent is harmless": 16 fights instead of 4. The household failed it with 19.5 health lost (bar 25). Over 32 fights it is 57 with the rule and 58 without, but a single fight gives anything from 0 to 262.
- With a06459f2, as reported before: `courage` (sets the boldness itself), `manners` (men who are sent in do not count for how their contingent looks), `manner` (Orsola circles 1.6 times as much as any other, was 2).

## Three single games on c238ac1e, four players, seed 1
| Mission | downs: before / a06459f2 / now | downs in ten minutes now | arrive and strike: called by front.ts / sent by drive.ts | finished |
|---|---|---|---|---|
| 02 | 2 / 1 / **9** | 2.1 | 43 / 11 % | yes |
| 13 | 16 / 33 / **20** | **5.4** | 39 / 14 % | yes |
| 16 | 1 / 3 / **5** | 1.5 | 19 / 5 % | yes |

One game proves nothing. Not played: alone, two and three players, 15.

## What I expect the count to show (a guess from these games), downs in ten minutes
| | four players | alone |
|---|---|---|
| 02 | 1.5 to 2.5 | a little up, back to what it was before the step |
| 13 | 4 to 5.5, **probably over 4.5**: then `MOST` 3 -> 2 | the most likely to go over 2.5 |
| 15 | below 1, hardly changed: too few men near | unchanged |
| 16 | 1 to 2 | a little up |

**I do not expect 10 missions between 2 and 4.5.** After a06459f2 four reached 2 (01, 11, 13, 14). With the rule perhaps six or seven. In 03, 05, 08, 09, 10 and 15 there are too few men near, or archers decide; that is for the director and the acts.

## Needs from others
- **Level engine, no hurry:** where two floor panels only touch there is no ground in the line between them. Whoever falls exactly there falls through every storey. A hair of overlap in `groundHeight` would end it everywhere.
- If Physical bodies brings `jostle.ts`: call `pushed(g, p)` from `pressure.ts` for a hard body check.

## Pictures, please
None before the count.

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
