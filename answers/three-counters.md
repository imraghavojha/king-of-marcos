# three-counters: mission 13, four players, seeds 1 to 3

Commit 6da7fa3f for all three. Pack as in "tonight" (city index 6c0f61d8). Nine games, none crashed.
Taken: zz-acts.ts from cloud/unrest-2 (unchanged), tools/zz-whole.ts from cloud/tester-tools, tools/lab/zz-jostle.ts from run/1224-184152-81664.
zz-jostle imports src/sim/jostle.ts, which is not in 6da7fa3f and does not load without newer exports of the game. I did not take it. I put a stub in its place with only the object `WITH` (its line 19). Nothing in 6da7fa3f calls it, so "before" plays this commit unchanged.

## The nine games
Per player = downs of the group / 4 / game minutes x 10. Only zz-acts prints a rate itself; for the other two I computed it.

| tool | seed | downs, group | downs /10 min /player | group /10 min | game minutes | ended | help | revivals | full restarts | downs in "tower" |
|---|---|---|---|---|---|---|---|---|---|---|
| zz-acts | 1 | 14 (4+2+4+4) | 2.19 | 8.8 | 16.0 | finished | 3 | not told | 1 | 13 |
| zz-acts | 2 | 6 (2+2+1+1) | 1.67 | 6.7 | 9.0 | finished | 1 | not told | 0 | 2 |
| zz-acts | 3 | 10 (1+4+2+3) | 2.35 | 9.4 | 10.7 | finished | 0 | not told | 0 | 9 |
| zz-whole | 1 | 69 | 4.93 | 19.7 | 35.0 | NOT finished (35 min cap), in "out" | none exists | not told | 1 | 66 |
| zz-whole | 2 | 2 | 0.71 | 2.9 | 7.0 | finished | none | not told | 0 | (not kept) |
| zz-whole | 3 | 7 | 1.68 | 6.7 | 10.4 | finished | none | not told | 0 | (not kept) |
| zz-jostle | 1 | 23 | 5.75 | 23.0 | 10.0 | cut at 10 min, in "tower" | none | 19 | 1 | 16 |
| zz-jostle | 2 | 16 | 4.00 | 16.0 | 10.0 | cut at 10 min, in "tower" | none | 12 | 1 | 13 |
| zz-jostle | 3 | 1 | 0.34 | 1.4 | 7.4 | finished | none | 1 | 0 | 0 |

All three seeds together (all downs / all time):

| tool | downs | per player /10 min | group /10 min |
|---|---|---|---|
| zz-acts | 30 | 2.10 | 8.4 |
| zz-whole | 78 | 3.72 (1.29 without seed 1) | 14.9 |
| zz-jostle | 40 | 3.65 | 14.6 |

The 0.3 that zz-acts is said to give does not come out on this commit: it gives 2.1. I do not know which state or seeds the 0.3 (or the 4.6) were measured on.

## The differences

| | zz-acts | zz-whole | zz-jostle ("before") |
|---|---|---|---|
| what is a down | `playerDowned` event: health reaches 0 (curve.ts:80; per act zz-acts.ts:83) | health goes from above 0 to 0 or less between two ticks (zz-whole.ts:21) | `playerDowned` event (balance.ts:151) |
| falls | counted if they take health to 0 (the pit does: src/sim/heave.ts:294) | same | same |
| knocked off his feet, health left | not counted | not counted | not counted |
| revived and down again | counted again | counted again | counted again (revivals apart, balance.ts:152) |
| one player or group | per player: sum / crew (zz-acts.ts:150), also each player's count | group total, no rate (zz-whole.ts:33) | group total, no rate (zz-jostle.ts:17, 19) |
| time runs from, to | tick 0 to mission complete, at most 20 min (curve.ts:68, 85, 139) or a CPU limit (curve.ts:69) | tick 0 to complete, at most 35 min or 20 min of real time (zz-whole.ts:9, 10, 24) | tick 0 to complete, **at most 10 min** (18000 ticks, zz-jostle.ts:17; balance.ts:115, 128) |
| time on the ground or dead | counts | counts | counts |
| helps on / gives up | after 2 min no nearer: moves the crew to the goal (curve.ts:93); after 3 min: next act (curve.ts:94-98) | never; stays until the cap | never moves anyone; after 5 lost tries, 4 min without news or 12 min in one act starts the next act in a new game (balance.ts:46, 183-185) |
| who plays | person.ts (curve.ts:61), told where a moment waits (curve.ts:70) and when he is put somewhere (curve.ts:74) | person.ts (zz-whole.ts:5), told of the moment (zz-whole.ts:11), not of being put somewhere | person.ts (balance.ts:118) plus the road driver (balance.ts:133); told neither; where the camera looks is not passed to the game |
| what "seed 1" is | game seed 1, players 1, 32, 63, 94 | the same as zz-acts | game seed 8, players 10, 11, 12, 13 (balance.ts:116, 118): **another game** |

players.ts plays in none of the three; person.ts only borrows two helpers from it.

## Recommendation
1. zz-acts comes nearest: it is the only one that counts per player and computes the rate itself over the whole game, with falls included.
2. If time lying on the ground counts as his play (the plainest reading, which I took for the table), zz-acts counts exactly that already, as long as several games are pooled as all downs / all player minutes and not as a mean of the games' rates.
3. If only time on his feet counts, the smallest change is one line, the `downs` of zz-acts.ts:150: divide all downs by the living-player samples it already keeps (the sum of `p` over the acts, one sample each 0.2 s) instead of by crew x seconds; on these three games that gives 2.23 instead of 2.10 (5.4 % of the time was on the ground).

## Weak points
- Three games for each tool: single games run from 0.34 to 5.75. Nothing here says which level mission 13 has, only why the tools differ.
- zz-acts and zz-whole play the same seeds but part ways. On seed 1 the help is the large difference (tower: 560 s and 13 downs against 1549 s and 66). On seed 3 no help was given; the likely cause is the missing "you were put there" notice, which I did not prove.
