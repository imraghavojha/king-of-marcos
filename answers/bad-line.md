# Order "bad-line": b6448d47 on a bad connection, with somebody who comes late

**I found nothing that speaks against playing this build tomorrow, as long as nobody adds `?body=2` to the link.** Without it the new bodies are off (I searched `src/`, `server/` and `index.html` and found nothing that switches it on; I did not try it in a browser). With `?body=2` the bodies miss your bar (part 2). One thing in part 1 is worse than on the released build: **in mission 16 a player carried by a crowd is pulled more often and further.**

Both builds used the same inputs (same release names in tools/cloud/inputs.json, buildings index 6c0f61d8): cloud-inputs-1224-1715 (core, meshes), -1224-1145, -1224-1021, -1224-0802, -1223-1917. 4 processors, 15 GB.

## Part 1: the game

### Bar
| bar | new b6448d47 | released 6da7fa3f |
|---|---|---|
| nobody loses the room (53 evenings) | no status change, no game stopped | same |
| life cases, 8 x missions 01 04 07 13 16 | 39 good, 1 wrong: `07-high-water late`, third stands 13 m from the nearest friend (limit 12) | the same, word for word |
| soak, 30 min | ok: no failed join, memory 222 -> 225 MB, slowest mean tick 3.95 ms, 114 drops, 129 leaves, 26 restarts | not run |
| nothing in "wrong" (PICTURE) | NOT met | NOT met, about the same (below) |
| events not heard | 20 bolts, 11-last-mile ping 200 | the same 20 |
| inputs lost by the room | 36, 12-quiet-floor ping 80 | the same 36 |
| heard twice | 1, 05-still-water ping 200 hitch | the same 1 |

"Nobody stands still" has no count of its own in evening.ts; I claim nothing beyond the lines above.

### PICTURE, per 100 looks, new / released (16 games a column, tour 5)
| | ping 80 | ping 200 | 200 + hitch | tour |
|---|---|---|---|---|
| friend more than 0.5 m away | 1.69 / 1.65 | 4.92 / 4.99 | 8.57 / 8.47 | 3.80 / 3.80 |
| soldier near by in wrong place | 4.78 / 4.22 | 8.93 / 7.69 | 10.31 / 8.02 | 21.0 / 19.6 |
| soldier near by missing | 0.92 / 0.92 | 1.73 / 1.85 | 2.12 / 1.98 | 1.32 / 1.26 |
| soldier who is not there | 0.06 / 0.06 | 0.07 / 0.09 | 0.10 / 0.10 | 40.1 / 40.1 |
| vehicle more than 1 m away | 0.61 / 0.60 | 0.83 / 0.84 | 0.94 / 0.94 | 0 / 0 |
| walls differ | 0.16 / 0.18 | 0.24 / 0.29 | 0.26 / 0.20 | 0.19 / 0.18 |
| told differ | 0.74 / 0.78 | 1.26 / 1.30 | 1.43 / 1.39 | 0.70 / 0.64 |
| props differ | 0.70 / 0.72 | 1.01 / 1.08 | 1.40 / 1.38 | 1.87 / 2.01 |

The extra soldiers-in-the-wrong-place come mostly from mission 16 (below) at ping 200. At ping 80 they come from 14-office-hours (+4.6 points) and 04-new-year (+3.1), one game each, which I did not play again. The 40 of the tour is equal on both builds and comes with jumping from act to act.

### Lines that looked worse, played again with seeds 2 and 3 on both builds
**Mission 16, all nine pairs** (ping 80, 200, 200+hitch x seeds 1 2 3), new / released:

| | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| pulls >30 cm/min, ping 80 | 3.46 / 0.66 | 1.26 / 0.71 | 0.99 / 0.93 |
| ping 200 | 4.76 / 2.35 | 3.29 / 1.14 | 2.87 / 2.04 |
| 200 + hitch | 4.27 / 2.60 | 4.56 / 2.88 | 1.88 / 2.95 |
| soldiers wrong %, ping 80 | 7.3 / 7.8 | 14.8 / 8.0 | 9.6 / 5.1 |
| ping 200 | 30.7 / 15.2 | 14.0 / 15.3 | 22.8 / 14.4 |
| 200 + hitch | 44.8 / 17.1 | 25.5 / 17.5 | 19.5 / 14.0 |

Pulls are higher in 8 of 9 (mean 3.0 / 1.8), soldiers in 7 of 9 (mean 21 / 13). In seed 1 the difference in pulls is all "carried by a crowd": >30 cm 63 / 10 at ping 80, 74 / 31 at ping 200, worst 1.25 / 0.76 m. Mission 16 changed between the builds, so the games are not the same game twice; I only count.

**Mission 09, panels apart** (most panels different at one look): seed 1 gave 98 / 0 (ping 80) and 284 / 2 (ping 200). Seeds 2 and 3 gave 0-19 on both, and released has 220 itself in the hitch game of seed 1. So: it happens on both builds; I did not find the second.

### Sum table, new / released (ping 200 rows: plain and hitch together)

| mission | ping | runs | >5cm/min new / rel | >30cm/min new / rel | jumps new / rel | KB/s new / rel | top 5 s new / rel | not heard new / rel |
|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | 80 | 1 | 1.6 / 1.5 | 0.22 / 0.22 | 0 / 0 | 11.1 / 11.2 | 19.2 / 20.2 | 0 / 0 |
| 01-quiet-hours | 200 | 2 | 4.0 / 4.0 | 0.91 / 0.91 | 0 / 0 | 12.0 / 12.0 | 23.5 / 23.5 | 0 / 0 |
| 02-toll-road | 80 | 1 | 36.1 / 36.1 | 1.65 / 1.65 | 2 / 2 | 13.2 / 13.2 | 26.8 / 26.8 | 0 / 0 |
| 02-toll-road | 200 | 2 | 32.3 / 30.3 | 3.50 / 3.30 | 4 / 4 | 15.3 / 15.3 | 32.0 / 32.0 | 0 / 0 |
| 03-dine-in | 80 | 1 | 2.5 / 1.4 | 0.00 / 0.00 | 0 / 0 | 13.6 / 13.8 | 20.8 / 20.8 | 0 / 0 |
| 03-dine-in | 200 | 2 | 2.7 / 2.8 | 0.35 / 0.35 | 0 / 0 | 15.1 / 15.1 | 25.3 / 25.3 | 0 / 0 |
| 04-new-year | 80 | 1 | 45.2 / 82.1 | 2.91 / 4.83 | 0 / 0 | 9.7 / 9.8 | 14.9 / 15.5 | 0 / 0 |
| 04-new-year | 200 | 2 | 48.7 / 45.3 | 6.70 / 7.83 | 1 / 1 | 10.3 / 10.3 | 17.0 / 15.8 | 0 / 0 |
| 05-still-water | 80 | 1 | 11.1 / 9.3 | 0.49 / 0.38 | 0 / 0 | 8.2 / 8.1 | 12.2 / 12.2 | 0 / 0 |
| 05-still-water | 200 | 2 | 32.8 / 32.6 | 3.05 / 3.02 | 1 / 1 | 9.2 / 9.2 | 15.7 / 15.7 | 0 / 0 |
| 06-home-court | 80 | 1 | 1.6 / 1.6 | 0.00 / 0.00 | 0 / 0 | 9.0 / 9.0 | 14.8 / 14.8 | 0 / 0 |
| 06-home-court | 200 | 2 | 1.3 / 1.3 | 0.13 / 0.13 | 0 / 0 | 9.6 / 9.6 | 16.5 / 16.2 | 0 / 0 |
| 07-high-water | 80 | 1 | 7.0 / 7.2 | 0.33 / 0.66 | 0 / 0 | 16.8 / 16.9 | 28.2 / 28.2 | 0 / 0 |
| 07-high-water | 200 | 2 | 11.7 / 11.8 | 1.15 / 1.49 | 1 / 0 | 17.6 / 17.6 | 41.1 / 37.2 | 0 / 0 |
| 08-command-performance | 80 | 1 | 1.9 / 1.8 | 0.44 / 0.38 | 0 / 0 | 11.7 / 11.7 | 19.6 / 19.6 | 0 / 0 |
| 08-command-performance | 200 | 2 | 2.8 / 2.8 | 1.35 / 1.35 | 0 / 0 | 13.6 / 13.6 | 26.1 / 26.1 | 0 / 0 |
| 09-top-down | 80 | 1 | 2.1 / 7.7 | 0.27 / 0.27 | 0 / 0 | 11.6 / 11.5 | 15.1 / 14.9 | 0 / 0 |
| 09-top-down | 200 | 2 | 5.0 / 2.6 | 0.83 / 0.23 | 0 / 1 | 11.8 / 11.8 | 17.0 / 22.6 | 0 / 0 |
| 10-epiphany | 80 | 1 | 1.4 / 1.4 | 0.38 / 0.38 | 0 / 0 | 14.0 / 14.0 | 37.8 / 37.8 | 0 / 0 |
| 10-epiphany | 200 | 2 | 11.1 / 11.1 | 1.25 / 1.25 | 1 / 1 | 15.2 / 15.2 | 40.9 / 40.9 | 0 / 0 |
| 11-last-mile | 80 | 1 | 6.9 / 6.9 | 2.14 / 2.14 | 0 / 0 | 9.6 / 9.6 | 14.7 / 14.7 | 0 / 0 |
| 11-last-mile | 200 | 2 | 5.4 / 5.4 | 1.48 / 1.48 | 2 / 2 | 10.4 / 10.4 | 16.1 / 16.1 | 20 / 20 |
| 12-quiet-floor | 80 | 1 | 1.4 / 1.4 | 0.16 / 0.16 | 0 / 0 | 9.1 / 9.1 | 16.0 / 16.0 | 0 / 0 |
| 12-quiet-floor | 200 | 2 | 2.4 / 2.4 | 0.27 / 0.27 | 0 / 0 | 8.9 / 8.9 | 13.8 / 13.8 | 0 / 0 |
| 13-bus-loop | 80 | 1 | 1.1 / 1.1 | 0.16 / 0.16 | 0 / 0 | 12.0 / 12.0 | 16.7 / 16.7 | 0 / 0 |
| 13-bus-loop | 200 | 2 | 2.4 / 2.4 | 0.67 / 0.67 | 0 / 0 | 13.6 / 13.6 | 19.9 / 19.9 | 0 / 0 |
| 14-office-hours | 80 | 1 | 2.3 / 2.5 | 0.00 / 0.00 | 0 / 0 | 13.8 / 13.4 | 23.7 / 21.6 | 0 / 0 |
| 14-office-hours | 200 | 2 | 4.2 / 3.0 | 0.46 / 0.56 | 1 / 0 | 13.7 / 13.9 | 23.8 / 23.2 | 0 / 0 |
| 15-open-gym | 80 | 1 | 2.2 / 2.2 | 0.77 / 0.77 | 1 / 1 | 18.7 / 18.7 | 39.3 / 39.3 | 0 / 0 |
| 15-open-gym | 200 | 2 | 4.8 / 4.8 | 1.57 / 1.57 | 2 / 2 | 18.1 / 18.1 | 33.7 / 33.7 | 0 / 0 |
| 16-first-day | 80 | 1 | 17.2 / 9.2 | 3.46 / 0.66 | 0 / 0 | 22.9 / 22.8 | 38.3 / 38.3 | 0 / 0 |
| 16-first-day | 200 | 2 | 21.1 / 11.8 | 4.51 / 2.48 | 0 / 0 | 23.8 / 23.0 | 40.1 / 40.1 | 0 / 0 |

| mission | ping | runs | >5cm/min new / rel | >30cm/min new / rel | jumps new / rel | KB/s new / rel | top 5 s new / rel | not heard new / rel |
|---|---|---|---|---|---|---|---|---|
| 04-new-year (tour) | 200 | 1 | 2.8 / 2.8 | 0.37 / 0.55 | 0 / 0 | 12.4 / 12.6 | 23.3 / 24.1 | 0 / 0 |
| 06-home-court (tour) | 200 | 1 | 2.2 / 2.7 | 0.24 / 0.32 | 0 / 0 | 10.8 / 10.7 | 17.6 / 17.5 | 0 / 0 |
| 08-command-performance (tour) | 200 | 1 | 3.5 / 3.9 | 2.12 / 2.12 | 0 / 0 | 14.0 / 14.1 | 24.4 / 24.4 | 0 / 0 |
| 13-bus-loop (tour) | 200 | 1 | 0.6 / 0.6 | 0.18 / 0.18 | 0 / 0 | 12.7 / 12.7 | 18.7 / 18.7 | 0 / 0 |
| 16-first-day (tour) | 200 | 1 | 1.9 / 1.9 | 0.00 / 0.00 | 0 / 0 | 23.9 / 23.9 | 39.6 / 39.6 | 0 / 0 |

## Part 2: the bodies (`?body=2`), script answers/bodies.ts
04 `tower`, 13 `tower`, 16 `breach`, seeds 1 2, ping 200 (2 % lost) and 0 ms: 12 runs of 120 s. A room holds four, so three from the start and the fourth at 1:08. Bodies of all players and up to 12 soldiers on the machine of an early friend and of the late one, through the game's own Hook and ArmyBodies. Pushes and falls made as sim/army.ts makes them; downs with `hurt`; friends revived by themselves. Times below are the script's clock, which starts 3 s into the act.

| bar | ping 200 | 0 ms | met? |
|---|---|---|---|
| players: frames over 0.25 m from where the game has him, while he can act | 4.35 % | 3.64 % | no |
| same, the animation alone (second animator, no body) | 0.06 % | 0.08 % | |
| farthest | 5.2 m | 21.0 m | no |
| players: frames with a jump over 0.45 m in one picture | 0.48 % (largest 3.75 m) | 0.36 % (1.55 m) | no |
| same, the animation alone | 0.36 % (1.41 m) | 0.28 % (1.55 m) | |
| soldiers: frames over 0.25 m (body's own measure: never over 0.25) | 7.6 % (0.84 m) | 7.0 % (0.86 m) | no / yes |
| soldiers: jumps over 0.45 m | 0.29 % (4.32 m, a dead one) | 0.48 % (1.77 m) | no |
| values that are no number | 0 | 0 | yes |
| lies or stands frozen over 3 s while moved | 0 | 0 | yes |

The line makes little difference, so this is the body, not the line. Body "thrown away and made again": soldiers 19 times (13 and 16), players twice. The jump is the largest change of direction of any of 28 joints from one picture to the next (as check.ts), so hands and feet count. The soldier figures have no animation-alone column, so I cannot say how much of them is the clips.

**The clearest fault:** somebody who gets back up and is put elsewhere is drawn at the old place for about half a second or more (body "off" but still "getting up").

**The one who comes late** (players lying down when he arrives, early machine against late machine):
- 1 to 4 s after arriving, in most cases not the same: middle 0.4-0.6 m apart at the pelvis, worst 0.74 m; often one machine has him with the head at 0.8-1.2 m and the other flat at 0.36 m. The early one draws a body, the late one the clip.
- After 8 and 14 s most are the same (0-0.04 m), but two of the seven runs with somebody lying still differ by 0.6-0.7 m at 14 s (04 seed 2 ping 200, 13 seed 2 ping 0). In the other five runs (all four of mission 16, and 13 seed 1 ping 200) nobody was lying when the fourth came.
- Dead on arrival happened in only one run (players get up again after 2 s): 0.41 m apart. One case proves nothing.

The released build has an older version of the bodies. Two short runs of the same script on it (04 and 16, seed 1, 0 ms): nobody drawn over 2 m away; in 16 a body was thrown away and made again (4.8 m). Too few to compare.

## Seconds to look at
| mission, act, seed | time | what happens |
|---|---|---|
| 04 tower, 1, 0 ms, part 2, late machine | 1:10.3 | player 1 gets up from dead elsewhere, drawn 21 m away for 0.67 s, then "body lost, made again" |
| 16 breach, 1, 0 ms, part 2, early machine | 1:01.3 | player 2 revived and moved, drawn 5.4 m away for 0.48 s |
| 16 breach, 2, ping 200, part 2, early | 1:01.4 | same, 3.3 m for 0.50 s |
| 13 tower, 1, ping 200, part 2, early | 1:27.8 | a dead soldier's body jumps 4.3 m in one picture |
| 04 tower, 1, ping 200, part 2, late | 1:34.4 | player 0, standing, a joint jumps 1.7 m in one picture |
| 04 tower, 2, ping 200, part 2 | 1:10-1:22 | player 2 lies down; early and late machine show him differently |
| 16, breach, 1, ping 200 `--pulls`, part 1 | 1:02 into breach (248 s by that log) | friend 0 carried by a crowd, pulled 1.20 m |

## Left out, and why
- Part 2: no guns in hands, no vehicles, no scenes; soldiers who lie dead were not compared for the late one; only missions 04, 13, 16. No pictures, so nothing here says how it looks.
- Part 2 on the released build: only the two short runs above.
- Soak not run on the released build, since it passed.
- My part 1 list also picked up six folder entries that are no missions (SIGNALS.md, campaign, explore, index, titles, yard); left out of every number and of the raw files.
- **Runs that broke, all repeated:** the kernel killed three evenings (11-last-mile, all three lines) and one part 2 run (16 seed 2 ping 200) for lack of memory, with four evenings and two part 2 runs side by side. The first pass of part 2 crashed in 13 and 16 through a fault in my own script (a field missing in the stand-in game); all 12 were run again. The released build was therefore run three side by side.
- Pull and jump counts are from one game per line and seed. With numbers this small the true value can be half or twice as much.

Raw lines: answers/bad-line-raw/.
