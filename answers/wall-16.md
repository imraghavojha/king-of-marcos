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
`npm run -s lab -- moments 16 --seeds 3 --draw` (seeds 1, 2, 3, all seven kinds of player; `--draw` only changes how a failure is pictured). The tool plays one player, and two for "stays behind": there are no numbers with four for this part.

| step | seen by (of 7), seed 1 / 2 / 3 |
|---|---|
| light | 7 / 5 / 7 |
| goes (first hit) | 7 / 7 / 7 |
| silence, meet, crush, hold | 7 / 7 / 7 |
| hand | 7 / 7 / 6 |
| turns (finish) | 7 / 6 / 7 |
| look | 6 / 6 / 7 |

- Six of seven see every step: the tool says **yes** (it wants two of three seeds). In seed 2 alone, `light` is seen by only 5 of 7.
- Nobody misses the first hit and the finish: **NOT met**. `goes` 7/7/7, but `turns` is missed by "runs back" in seed 2 (in sight 38 % of 9.1 s).

### Seconds to look at (the tool gives no minute:second)
- seed 2, "shoots elsewhere": `light` in sight 4 % of 11.9 s.
- seed 2, "goes down": `light` in sight 49 % of 14.9 s after the fall.
- seed 2, "runs back": `turns` 38 % of 9.1 s, `look` 20 % of 9.0 s.
- seed 1, "runs back": `look` 13 % of 9.0 s.
- seed 3, "stays behind", second player: `hand` never larger than 22 % of the picture's height (a quarter is needed).

### Every step as printed
```
16-first-day, seed 1
plays along       saw it  light 75%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 99%, turns 85%, look 100%
looks away        saw it  light 63%, goes 77%, silence 64%, meet 64%, crush 100%, hand 100%, hold 95%, turns 78%, look 80%
stops             saw it  light 80%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 100%, turns 90%, look 100%
runs back         may miss  light 98%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 91%, turns 62%, look 13%
  runs back: "look" in sight for 13% of the 9.0 s, more than half is needed
shoots elsewhere  saw it  light 91%, goes 100%, silence 100%, meet 86%, crush 100%, hand 100%, hold 82%, turns 89%, look 64%
goes down         saw it  light 87%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 100%, turns 98%, look 80%
stays behind      saw it  light 96%, 2nd: light 93%, goes 100%, 2nd: goes 100%, silence 91%, 2nd: silence 100%, meet 98%, 2nd: meet 100%, crush 100%, 2nd: crush 100%, hand 100%, 2nd: hand 100%, hold 97%, 2nd: hold 100%, turns 92%, 2nd: turns 94%, look 100%, 2nd: look 100%

16-first-day, seed 2
plays along       saw it  light 93%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 99%, turns 98%, look 77%
looks away        saw it  light 63%, goes 78%, silence 64%, meet 64%, crush 100%, hand 100%, hold 95%, turns 77%, look 79%
stops             saw it  light 79%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 100%, turns 93%, look 100%
runs back         may miss  light 100%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 49%, turns 38%, look 20%   (refused to look at hold, one each time is allowed)
  runs back: "turns" in sight for 38% of the 9.1 s, more than half is needed
  runs back: "look" in sight for 20% of the 9.0 s, more than half is needed
shoots elsewhere  MISSED  light 4%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 64%, turns 93%, look 100%
  shoots elsewhere: "light" in sight for 4% of the 11.9 s, more than half is needed
goes down         MISSED  light 49%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 100%, turns 88%, look 100%
  goes down: after the fall in "light", "light" in sight for 49% of the 14.9 s, more than half is needed
stays behind      saw it  light 96%, 2nd: light 93%, goes 100%, 2nd: goes 100%, silence 100%, 2nd: silence 100%, meet 100%, 2nd: meet 100%, crush 100%, 2nd: crush 100%, hand 100%, 2nd: hand 100%, hold 99%, 2nd: hold 100%, turns 71%, 2nd: turns 95%, look 100%, 2nd: look 100%

16-first-day, seed 3
plays along       saw it  light 74%, goes 100%, silence 100%, meet 94%, crush 100%, hand 100%, hold 100%, turns 81%, look 89%
looks away        saw it  light 63%, goes 77%, silence 64%, meet 64%, crush 100%, hand 100%, hold 79%, turns 77%, look 79%
stops             saw it  light 80%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 98%, turns 77%, look 97%
runs back         saw it  light 52%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 55%, turns 65%, look 100%
shoots elsewhere  saw it  light 94%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 56%, turns 98%, look 96%
goes down         saw it  light 86%, goes 100%, silence 100%, meet 100%, crush 100%, hand 100%, hold 99%, turns 98%, look 100%
stays behind      MISSED  light 56%, 2nd: light 67%, goes 100%, 2nd: goes 100%, silence 100%, 2nd: silence 100%, meet 100%, 2nd: meet 100%, crush 100%, 2nd: crush 100%, hand 100%, 2nd: hand 100%, hold 100%, 2nd: hold 100%, turns 93%, 2nd: turns 94%, look 100%, 2nd: look 100%
  stays behind, second player: "hand" never larger than 22% of the picture's height, a quarter is needed

Seen by six of seven, only the impatient one (runs back) may miss it, in two of three seeds (1, 2, 3):
16-first-day: yes
  yes  light 7/5/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/6, hold 7/7/7, turns 7/6/7, look 6/6/7

First hit and finish, which nobody may miss:
16-first-day: goes 7/7/7; turns 7/6/7 MISSED by runs back (seed 2)
```

## Left out, and why
No game left out or repeated. The pictures under reports/ are not committed.
