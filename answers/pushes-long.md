# pushes-long

Pack cloud-inputs-1224-1715 (arba 1224-1145), city index 6c0f61d8, 4 players, seeds 1-12, code 9abe0eee01db46b477e5b184b9f5b4803ffde159. One change in tools/lab/zz-jostle.ts, not committed: level, 18000 -> 36000 (20 minutes).

| variant | mission | games | finished | cut at 20 min | lost | other | downs in 10 min | median downs a game | worst game (seed: downs) |
|---|---|---|---|---|---|---|---|---|---|
| before | 13 | 12 | 11 | 1 | 0 | 0 | 8.3 | 4.5 | 9: 34 |
| grace | 13 | 12 | 10 | 0 | 0 | 2 | 8.3 | 5 | 1: 33 |
| before | 16 | 12 | 12 | 0 | 0 | 0 | 4.8 | 3.5 | 7: 14 |
| grace | 16 | 12 | 11 | 0 | 0 | 1 | 6.5 | 5.5 | 5: 19 |

Seed by seed, downs of grace against before (whole game):

| mission | seeds compared | grace fewer | same | grace more |
|---|---|---|---|---|
| 13 | 12 | 4 | 1 | 7 |
| 16 | 12 | 3 | 0 | 9 |

crash / computing budget / other: [('grace', '13', 8, 'other'), ('grace', '13', 6, 'other'), ('grace', '16', 12, 'other')]

cut = still playing at 20:00. lost = not finished with five restarts or more (the ROW lines do not say how an act ended). other = not finished, under 20 minutes, fewer than five restarts. The three here (grace: 13 seeds 6 and 8, 16 seed 12) are these: their ROW lines run through the last act, so the lab most likely gave up on an earlier act (no news for 4 minutes, or over 12) and went on to the next. Seconds played come from the minutes in the ROW line, to about 3 s.

Lines: pushes-long-rows.txt (variant, mission, seed, end, seconds, downs); unchanged ROW lines: pushes-long-ROW.txt.
Seconds to look at: none, the ROW lines carry no times.
