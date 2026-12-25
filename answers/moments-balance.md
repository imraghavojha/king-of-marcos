# moments-balance

Interim, 8 of 16 missions. First hit or finish missed in 08 (king, sparks, grid) and 01 (quiet); 'before' not yet compared, so no verdict on worse yet.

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
```

## Every kind of player who did not see a step (mission, seed, kind, step, percent)

- 13, seed 2, runs back, "street": "street" in sight for 13% of the 8.9 s, more than half is needed
- 13, seed 2, goes down, "street": after the fall in "street", "street" in sight for 29% of the 9.7 s, more than half is needed
- 13, seed 3, runs back, "street": "street" in sight for 38% of the 10.0 s, more than half is needed
- 13, seed 3, runs back, "comes": "comes" in sight for 10% of the 17.0 s, more than half is needed
- 04, seed 3, runs back, "look back": "look back" in sight for 48% of the 8.4 s, more than half is needed
- 06, seed 3, looks away, "shuts": "shuts" in sight for 48% of the 5.2 s, more than half is needed
- 06, seed 3, stops, "runs": "runs" in sight for 46% of the 6.4 s, more than half is needed
- 01, seed 1, runs back, "quiet": "quiet" in sight for 12% of the 9.0 s, more than half is needed
- 01, seed 2, runs back, "quiet": "quiet" in sight for 37% of the 9.0 s, more than half is needed
- 01, seed 2, shoots elsewhere, "quiet": "quiet" in sight for 23% of the 9.0 s, more than half is needed
- 01, seed 3, runs back, "slab": "slab" in sight for 35% of the 10.4 s, more than half is needed
- 01, seed 3, runs back, "wing": "wing" in sight for 18% of the 8.7 s, more than half is needed
- 01, seed 3, runs back, "quiet": "quiet" in sight for 28% of the 9.0 s, more than half is needed
- 01, seed 3, shoots elsewhere, "slab": "slab" in sight for 42% of the 10.4 s, more than half is needed
- 02, seed 1, runs back, "falls": "falls" in sight for 40% of the 4.4 s, more than half is needed
- 02, seed 2, runs back, "falls": "falls" in sight for 45% of the 4.4 s, more than half is needed

## Other lines of the reports

- 08 "death": not played to this step: second by shoots elsewhere (seed 3); fall by shoots elsewhere (seed 3); cut by shoots elsewhere (seed 3)
