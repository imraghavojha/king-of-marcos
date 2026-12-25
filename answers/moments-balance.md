# moments-balance

Interim, 4 of 16 missions (13, 16, 04, 06): no step fails, so none is worse than before in these four.

Commit a06459f2, `moments <m> --draw --seeds 3`, pack cloud-inputs (releases in tools/cloud/inputs.json of the commit: 1223-1917, 1224-0802, -1021, -1145, -1715), city index 6c0f61d8. 4 processors, one count at a time. Raw reports in moments-balance-raw/.

## Table (seeds 1/2/3, how many of seven saw it)

| mission | passes | steps |
|---|---|---|
| 13 | yes | street 7/5/6, comes 7/7/6, rams 7/7/7, across 7/7/7, taut 7/7/7, tips 7/7/7, falls 7/7/7, look back 7/7/7 |
| 16 | yes | light 7/7/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/7, hold 7/7/7, turns 7/7/7, look 7/7/7 |
| 04 | yes | midnight 7/7/7, mast 7/7/7, tips 7/7/7, thousands 7/7/7, tunnel 7/7/7, look back 7/7/6 |
| 06 | yes | brake 7/7/7, snaps 7/7/7, drops 7/7/7, runs 7/7/6, shuts 7/7/6, quiet 7/7/7 |

## First hit and finish

```
13-bus-loop: rams 7/7/7; falls 7/7/7
16-first-day: goes 7/7/7; turns 7/7/7
04-new-year: mast 7/7/7; tunnel 7/7/7
06-home-court: brake 7/7/7; snaps 7/7/7
```

## Every kind of player who did not see a step (mission, seed, kind, step, percent)

- 13, seed 2, runs back, "street": "street" in sight for 13% of the 8.9 s, more than half is needed
- 13, seed 2, goes down, "street": after the fall in "street", "street" in sight for 29% of the 9.7 s, more than half is needed
- 13, seed 3, runs back, "street": "street" in sight for 38% of the 10.0 s, more than half is needed
- 13, seed 3, runs back, "comes": "comes" in sight for 10% of the 17.0 s, more than half is needed
- 04, seed 3, runs back, "look back": "look back" in sight for 48% of the 8.4 s, more than half is needed
- 06, seed 3, looks away, "shuts": "shuts" in sight for 48% of the 5.2 s, more than half is needed
- 06, seed 3, stops, "runs": "runs" in sight for 46% of the 6.4 s, more than half is needed

## Other lines of the reports

none
