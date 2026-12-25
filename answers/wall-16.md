# wall-16 (tester-c)

Commit 4fc72800 of cloud/mission-16. Pack: core and meshes `cloud-inputs-1224-1715`, arba and models `1224-1145`, audio `1224-1021`, army and vehicles `1224-0802`, blender `1223-1917`; index.json 6c0f61d8. Both parts in one folder.

## 1. Act `wall`
`ONLY=wall sh tools/lab/zz-wall.sh <crew> <seed>`, seeds 1 to 6, three at a time. All 12 reached the end of `wall` and were cut there.
`wallsum.py` stops with `KeyError: 'finished'` on these lines: an ONLY=wall game prints neither `finished` nor `downs`. The numbers below use its formulas in a copy of my own outside the repository. Downs in ten minutes = downs, per player, over the whole time of the act (in brackets: over time on foot, which is what wallsum's health a minute uses).

### Alone

| seed | wall | near | attacked | longest quiet (from) | health a minute | downs | downs in 10 min |
|---|---|---|---|---|---|---|---|
| 1 | 3:22 | 65% | 16.2% | 9 s (0:13) | 45 | 0 | 0.0 (0.0) |
| 2 | 3:27 | 68% | 22.5% | 10 s (2:08) | 74 | 2 | 5.8 (5.9) |
| 3 | 4:30 | 59% | 10.0% | 15 s (2:49) | 61 | 2 | 4.4 (4.5) |
| 4 | 2:56 | 68% | 9.2% | 9 s (0:13) | 46 | 1 | 3.4 (3.4) |
| 5 | 3:02 | 72% | 12.8% | 9 s (0:13) | 45 | 1 | 3.3 (3.3) |
| 6 | 2:51 | 71% | 12.5% | 7 s (0:15) | 8 | 0 | 0.0 (0.0) |
| **mean** | 3:21 | 67% | 13.8% | 5 of 6 at 10 s or less | 46 | 6 in all | 2.8 (2.9) |

Bar: near 60 % or more: met (67 %). Health a minute 40 to 80: met (46). Downs 1 to 3: met (2.8). Quiet 10 s in five of six: met (5).

### Four players

| seed | wall | near | attacked | longest quiet (from) | health a minute | downs | downs in 10 min |
|---|---|---|---|---|---|---|---|
| 1 | 3:33 | 68% | 12.6% | 9 s (0:13) | 48 | 7 | 4.9 (5.9) |
| 2 | 3:39 | 70% | 10.6% | 9 s (0:13) | 30 | 2 | 1.4 (1.4) |
| 3 | 3:02 | 63% | 4.2% | 9 s (0:13) | 25 | 2 | 1.6 (1.7) |
| 4 | 3:28 | 68% | 11.0% | 9 s (0:13) | 45 | 7 | 5.0 (5.7) |
| 5 | 2:58 | 59% | 8.3% | 9 s (0:13) | 33 | 2 | 1.7 (1.8) |
| 6 | 2:53 | 49% | 6.9% | 9 s (0:13) | 31 | 3 | 2.6 (2.8) |
| **mean** | 3:16 | 63% | 9.0% | 6 of 6 at 10 s or less | 35 | 23 in all | 2.9 (3.2) |

Bar: near 60 % or more: met (63 %). Health a minute: no bar with four (35). Downs 2 to 4: met (2.9). Quiet 10 s in five of six: met (6).

Few downs: 6 alone and 23 with four, so the true rate alone can be anything from half to twice as much. Alone, the mean health a minute is held down by seed 6 (8), and seed 2 sits at 74. With four, seed 6 has near 49 %.

### Seconds to look at (16, `wall`)
- alone seed 3, 2:49: 15 s of quiet, the one game over 10 s.
- alone seed 6: almost nothing happens to the player all act (8 health a minute, no down).
- four seeds 1 and 4: 7 downs each, against 2 to 3 in the other four.

## 2. moments 16
Running.
