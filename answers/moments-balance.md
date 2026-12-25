# moments-balance

**One moment is slightly worse than before, none newly fails.** Mission 02's finish "falls" went from 7/6/7 to 6/6/7 (a player who runs back now misses it in two seeds, not one; it was already OUTSIDE before). 07 "run" and "lookback" lost one player in one seed and still pass. 06 "shuts" went from failing to passing. For 10, 13, 15 and 16 there is no "before" to compare with.

Commit a06459f2, `moments <m> --draw --seeds 3`, pack cloud-inputs (releases in tools/cloud/inputs.json of the commit: 1223-1917, 1224-0802, -1021, -1145, -1715), city index 6c0f61d8. 4 processors, one count at a time. Raw reports in moments-balance-raw/.

## Table (seeds 1/2/3, how many of seven saw it)

| mission | passes | steps |
|---|---|---|
| 13 | yes | street 7/5/6, comes 7/7/6, rams 7/7/7, across 7/7/7, taut 7/7/7, tips 7/7/7, falls 7/7/7, look back 7/7/7 |
| 16 | yes | light 7/7/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/7, hold 7/7/7, turns 7/7/7, look 7/7/7 |
| 04 | yes | midnight 7/7/7, mast 7/7/7, tips 7/7/7, thousands 7/7/7, tunnel 7/7/7, look back 7/7/6 |
| 06 | yes | brake 7/7/7, snaps 7/7/7, drops 7/7/7, runs 7/7/6, shuts 7/7/6, quiet 7/7/7 |
| 08 "death" | yes | king 6/7/7, first 7/6/7, second 7/7/6, fall 7/7/6, cut 7/6/5, rise 7/7/7, theirs 6/7/7 |
| 08 "fall" | yes | sparks 6/7/7, mast 7/7/7, trees 7/7/7, castle 7/7/7, grid 7/7/6, look back 7/7/7 |
| 09 | yes | splits 7/7/7, slides 7/7/7, hangs and falls 7/7/7 |
| 01 | yes | corner 7/7/7, front 7/7/7, slab 7/7/5, lot 7/7/7, wing 7/7/6, quiet 6/5/6 |
| 02 | yes | groans 7/7/7, gives 7/7/7, trestle 7/7/7, hangs 7/7/7, abyss 7/7/7, climb 7/7/7, slips 7/7/7, truck 7/7/7, hand 7/7/7, falls 6/6/7, look 7/7/7 |
| 03 | yes | seat 7/7/7, count 6/6/6, boy 6/5/6, knock 6/5/6, groan 7/7/7, roof 7/7/7, through 7/7/7, down 7/7/7, look back 7/7/7 |
| 05 | yes | listen 7/7/7, gives 7/7/7, slides 7/7/7, flood 7/7/7, out 7/7/7, below 7/7/7 |
| 07 | yes | pin 7/7/7, gives 7/7/7, run 7/7/6, swept 7/7/7, bridge 7/7/7, lookback 7/6/7 |
| 10 | yes | light 7/7/7, whistle 7/7/7, falls 7/6/7, bridge 7/7/7, sinks 7/7/7, planks 7/7/7, down 7/7/7 |
| 11 | | NO SUMMARY (see raw file) |
| 12 | yes | nods 7/7/7, line 7/7/7, beam 7/7/6, spark 6/7/7, far 7/7/7, banner 7/7/7, slide 7/7/7, smoke 7/7/7, rows 7/7/7, cane 7/7/7, sheet 7/7/7, bell 7/7/7, pages 7/6/7 |
| 14 | yes | hook 7/7/7, out 7/7/7, round 7/7/7, rope 7/7/7, street 7/7/6, in 7/6/7, quiet 7/7/7 |
| 15 | yes | saddles 7/7/7, go 7/7/7, corner 7/7/7, wall 7/7/7, pool 7/7/7, sun 7/7/7, grass 7/7/7, free 7/7/7 |

## First hit and finish

```
13-bus-loop: rams 7/7/7; falls 7/7/7
16-first-day: goes 7/7/7; turns 7/7/7
04-new-year: mast 7/7/7; tunnel 7/7/7
06-home-court: brake 7/7/7; snaps 7/7/7
08-command-performance, "death": king 6/7/7 MISSED by runs back (seed 1); fall 7/7/6
08-command-performance, "fall": sparks 6/7/7 MISSED by runs back (seed 1); grid 7/7/6 MISSED by runs back (seed 3)
09-top-down: slides 7/7/7
01-quiet-hours: corner 7/7/7; quiet 6/5/6 MISSED by runs back (seed 1), runs back (seed 2), shoots elsewhere (seed 2), runs back (seed 3)
02-toll-road: gives 7/7/7; falls 6/6/7 MISSED by runs back (seed 1), runs back (seed 2)
03-dine-in: count 6/6/6; down 7/7/7
05-still-water: gives 7/7/7; out 7/7/7
07-high-water: bridge 7/7/7
10-epiphany: whistle 7/7/7; planks 7/7/7
12-quiet-floor: beam 7/7/6 MISSED by runs back (seed 3); bell 7/7/7
14-office-hours: out 7/7/7; in 7/6/7 MISSED by runs back (seed 2)
15-open-gym: go 7/7/7; grass 7/7/7
```

## Every kind of player who did not see a step (mission, seed, kind, step, percent)

- 13, seed 2, runs back, "street": "street" in sight for 13% of the 8.9 s, more than half is needed
- 13, seed 2, goes down, "street": after the fall in "street", "street" in sight for 29% of the 9.7 s, more than half is needed
- 13, seed 3, runs back, "street": "street" in sight for 38% of the 10.0 s, more than half is needed
- 13, seed 3, runs back, "comes": "comes" in sight for 10% of the 17.0 s, more than half is needed
- 04, seed 3, runs back, "look back": "look back" in sight for 48% of the 8.4 s, more than half is needed
- 06, seed 3, looks away, "shuts": "shuts" in sight for 48% of the 5.2 s, more than half is needed
- 06, seed 3, stops, "runs": "runs" in sight for 46% of the 6.4 s, more than half is needed
- 08, seed 1, runs back, "king": "king" in sight for 18% of the 6.3 s, more than half is needed
- 08, seed 1, runs back, "theirs": "theirs" in sight for 38% of the 6.0 s, more than half is needed
- 08, seed 2, runs back, "first": "first" in sight for 33% of the 6.0 s, more than half is needed
- 08, seed 2, runs back, "cut": "cut" in sight for 39% of the 10.0 s, more than half is needed
- 08, seed 3, runs back, "cut": "cut" in sight for 44% of the 11.9 s, more than half is needed
- 08, seed 1, runs back, "sparks": "sparks" in sight for 48% of the 13.5 s, more than half is needed
- 08, seed 3, runs back, "grid": "grid" in sight for 49% of the 8.0 s, more than half is needed
- 01, seed 1, runs back, "quiet": "quiet" in sight for 12% of the 9.0 s, more than half is needed
- 01, seed 2, runs back, "quiet": "quiet" in sight for 37% of the 9.0 s, more than half is needed
- 01, seed 2, shoots elsewhere, "quiet": "quiet" in sight for 23% of the 9.0 s, more than half is needed
- 01, seed 3, runs back, "slab": "slab" in sight for 35% of the 10.4 s, more than half is needed
- 01, seed 3, runs back, "wing": "wing" in sight for 18% of the 8.7 s, more than half is needed
- 01, seed 3, runs back, "quiet": "quiet" in sight for 28% of the 9.0 s, more than half is needed
- 01, seed 3, shoots elsewhere, "slab": "slab" in sight for 42% of the 10.4 s, more than half is needed
- 02, seed 1, runs back, "falls": "falls" in sight for 40% of the 4.4 s, more than half is needed
- 02, seed 2, runs back, "falls": "falls" in sight for 45% of the 4.4 s, more than half is needed
- 03, seed 3, runs back, "terms": "terms" in sight for 49% of the 2.8 s, more than half is needed
- 07, seed 2, runs back, "lookback": "lookback" in sight for 29% of the 8.0 s, more than half is needed
- 07, seed 3, runs back, "run": "run" in sight for 49% of the 3.0 s, more than half is needed
- 10, seed 2, looks away, "falls": "falls" in sight for 49% of the 3.8 s, more than half is needed
- 12, seed 1, runs back, "spark": "spark" in sight for 43% of the 12.0 s, more than half is needed
- 12, seed 2, goes down, "pages": after the fall in "nods", "pages" in sight for 0% of the 9.0 s, more than half is needed
- 12, seed 3, runs back, "beam": "beam" in sight for 48% of the 12.0 s, more than half is needed
- 14, seed 2, runs back, "in": "in" in sight for 3% of the 5.6 s, more than half is needed
- 14, seed 3, runs back, "street": "street" in sight for 49% of the 4.6 s, more than half is needed

## Other lines of the reports

- 08 "death": not played to this step: second by shoots elsewhere (seed 3); fall by shoots elsewhere (seed 3); cut by shoots elsewhere (seed 3)
- 03: not played to this step: count by shoots elsewhere (seed 1, 2, 3); boy by shoots elsewhere (seed 1, 2, 3), looks away (seed 2); knock by shoots elsewhere (seed 1, 2, 3), looks away (seed 2)
- 11: 11-last-mile has no big moment yet: its course has no piece that moves.

## Worse than before? (side by side; "before" = 825dee30 from tester-i for 01-09, 0a474031 by me for 08 01 02 03 12 14)

| mission, step | before | after (a06459f2) | what it means |
|---|---|---|---|
| **02 falls (the finish)** | 7/6/7, runs back misses in seed 2 (38 %) | 6/6/7, runs back misses in seed 1 (40 %, was 67 %) and 2 (45 %) | **worse by one player in one seed**; still passes the step bar; as a finish it was OUTSIDE before and is now |
| 07 run | 7/7/7 (runs back seed 3: 51 %) | 7/7/6 (49 %) | one player lower in one seed, passes; 51 → 49 % is at the edge |
| 07 lookback | 7/7/7 (runs back seed 2: 57 %) | 7/6/7 (29 %) | one player lower in one seed, passes |
| 06 shuts | 7/6/6, **failed** (looks away 49 %, 50 %) | 7/7/6, passes | better |
| 06 drops, runs, quiet | 7/7/6, 7/6/7, 7/6/7 | 7/7/7, 7/7/6, 7/7/7 | better or moved to another seed |
| 14 quiet | 7/6/7 (runs back seed 2: 0 %) | 7/7/7 | better |
| 14 in (the finish) | 7/6/7, runs back seed 2 (26 %) | 7/6/7, same player (3 %) | same count, shorter sight; OUTSIDE before and after |
| 08 king, sparks, grid (first hits and finish) | the same report, line for line | | not new |
| 01 quiet (the finish) | the same report, line for line | | not new |
| 03, 12 | the same report, line for line | | not new |
| 04, 05, 09 | same step numbers | | not new |

## Missed first hits and finishes on a06459f2 (all OUTSIDE by the bar "missed by nobody")

08 king, sparks, grid; 01 quiet; 02 falls; 12 beam; 14 in. All but 02's seed 1 are as they were before.
03 count (the first hit) is 6/6/6: the one who did not see it shoots elsewhere and never played to that step. The report does not print MISSED for it and calls the mission "yes". Same on 0a474031.

## Seconds to look at

The moments report prints no clock, so there is no minute:second to give. To look at, by mission, seed, kind of player and step (length of the step's window):
- 02, seed 1, runs back, "falls" (4.4 s): in sight 40 % after, 67 % before. This is the one change for the worse.
- 07, seed 2, runs back, "lookback" (8.0 s): 29 % after, 57 % before.
- 02, seed 1, shoots elsewhere, "falls": 17 % after, 52 % before (counted as seen: refusing to look once is allowed).
- 14, seed 2, runs back, "in" (5.6 s): 3 % after, 26 % before.

## Left out, and limits

- 10, 13, 15, 16 have no "before" numbers (tester-i's list b had not arrived; no step fails there, so I did not replay them). A drop that still passes (like 13 street 7/5/6) could be new or old: not known.
- 11 has no big moment yet: "its course has no piece that moves".
- "Something within 1.5 m of the lens": neither commit's report prints it, so it is not counted.
- Three seeds of seven scripted players: a change of one player in one seed is a single game going differently, not a rate.
