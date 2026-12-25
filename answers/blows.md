**Yes: c238ac1e has 2 lines with "!!" (mission 14, four players, seed 2), so the bar "never three from close by" is missed. 0a474031 has 1 in the same game. c238ac1e is higher than 0a474031 in several single games (below).**

# blows (tester-v): missions 09 to 16

`tools/lab/zz-blows.ts` of 0e93449c copied into clean checkouts of c238ac1e and 0a474031; nothing else changed. Same pack for both, index.json 6c0f61d8 (release names as in ten-metres.md). `zz-blows.ts <mission> <crew> <seed>`, one process a game, four side by side, 48 games on regular. Raw output: blows/<commit>-<mission>-<crew>-<seed>.txt.

"before" is 0a474031, "now" is c238ac1e. Close = most blows at one player at once from close by; all = of all kinds (shot and throw too); 3+ s = seconds with three or more of all kinds at one player; !! = lines with three from close by.

| mission | crew | seed | close: before | close: now | all: before | all: now | 3+ s: before | 3+ s: now | !!: before | !!: now |
|---|---|---|---|---|---|---|---|---|---|---|
| 09 | 4 | 1 | 1 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 09 | 4 | 2 | 1 | 1 | 2 | 1 | 0.0 | 0.0 | 0 | 0 |
| 09 | 1 | 1 | 2 | 1 | 2 | 1 | 0.0 | 0.0 | 0 | 0 |
| 10 | 4 | 1 | 1 | 1 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 10 | 4 | 2 | 1 | 1 | 1 | 1 | 0.0 | 0.0 | 0 | 0 |
| 10 | 1 | 1 | 2 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 11 | 4 | 1 | 2 | 2 | 3 | 3 | 0.6 | 0.0 | 0 | 0 |
| 11 | 4 | 2 | 2 | 1 | 3 | 2 | 1.7 | 0.0 | 0 | 0 |
| 11 | 1 | 1 | 1 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 12 | 4 | 1 | 1 | 2 | 2 | 3 | 0.0 | 0.3 | 0 | 0 |
| 12 | 4 | 2 | 1 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 12 | 1 | 1 | 1 | 1 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 13 | 4 | 1 | 2 | 2 | 3 | 3 | 2.0 | 7.7 | 0 | 0 |
| 13 | 4 | 2 | 1 | 2 | 2 | 3 | 0.0 | 1.7 | 0 | 0 |
| 13 | 1 | 1 | 1 | 1 | 2 | 1 | 0.0 | 0.0 | 0 | 0 |
| 14 | 4 | 1 | 2 | 2 | 3 | 3 | 0.9 | 3.5 | 0 | 0 |
| 14 | 4 | 2 | 3 | 3 | 3 | 3 | 1.1 | 3.7 | 1 | 2 |
| 14 | 1 | 1 | 2 | 1 | 3 | 2 | 1.2 | 0.0 | 0 | 0 |
| 15 | 4 | 1 | 2 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 15 | 4 | 2 | 2 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 15 | 1 | 1 | 1 | 1 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |
| 16 | 4 | 1 | 2 | 2 | 3 | 3 | 0.7 | 0.4 | 0 | 0 |
| 16 | 4 | 2 | 2 | 2 | 3 | 3 | 0.0 | 3.8 | 0 | 0 |
| 16 | 1 | 1 | 2 | 2 | 2 | 2 | 0.0 | 0.0 | 0 | 0 |

## Every "!!" (all in mission 14, act `learned`, four players, seed 2)
| commit | second (min:sec) | player | how long | which men (distance to the player) |
|---|---|---|---|---|
| c238ac1e | 563.1 (9:23) | 0 | 0.33 s | spearman #698 2.8 m, looter #724 4.5 m, looter #730 1.5 m |
| c238ac1e | 578.7 (9:38) | 3 | 0.10 s | manAtArms #701 1.2 m, looter #720 3.0 m, spearman #737 1.1 m |
| 0a474031 | 457.3 (7:37) | 0 | 0.47 s | porter #3001 1.3 m, looter #3004 4.7 m, levy #3005 0.8 m |

## Where c238ac1e is higher
- "!!": 14 four seed 2, 2 against 1.
- Most from close by: 09 four seed 1, 11 alone, 12 four seed 1: 2 against 1 (all within the bar).
- Most of all kinds: 12 four seed 1 and 13 four seed 2: 3 against 2.
- Seconds with 3+ of all kinds: 13 four (2.0 to 7.7; 0 to 1.7), 14 four (0.9 to 3.5; 1.1 to 3.7), 16 four seed 2 (0 to 3.8), 12 four seed 1 (0 to 0.3).
- Lower in places too: close 09 alone 2 to 1, 11 four seed 2 2 to 1; seconds 11 four (0.6 and 1.7 to 0), 14 alone (1.2 to 0), 16 four seed 1 (0.7 to 0.4).

## Left out and limits
No game left out or repeated. Hard was not played. Two seeds with four and one alone: the two commits play different games from the first changed decision on, and a case that lasts a tenth of a second can easily be in one game and not in the next, so a difference of one "!!" or of a few seconds does not show which commit is worse. c238ac1e also has the repair of mission 9's loop (fc899829), so mission 09 does not compare the rule alone. Shoves, grabs, bolts in the air and wounds by the mission itself are not counted by the tool.
