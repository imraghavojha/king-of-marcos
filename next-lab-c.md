# Lab of 01 and 13 for the second build, commit 01b867e1

What looks bad (part 3 still running):

- **13: whoever walks south along the street in the first act skips the queue and the tower, and so the whole big moment.** `out` begins as soon as somebody stands on the ground `road`, from any earlier act. Driver, runner and vandal with seed 1 stood there at 0:54, at (-565, 181), 160 m from the start and on foot, and got from `rain` straight to `out`. The lab calls these games finished. (Those three are one and the same game, see part 1.)
- **13 with four players is too easy: 0.31 downs in ten minutes for each player** (goal 2 to 4.5). Seed 2 has none at all, seed 1 two, both of the same player.
- **Alone both are low against the goal of 1 to 2.5: 01 has 0.77, 13 has 1.01, just on the edge.** Two of the four games of each have no down at all.
- **13 alone: in 3 of 4 games the player got no nearer to the goal for two minutes and had to be put there by the tool.** In 01 the same once alone (seed 3) and once with four (seed 2).
- **Strangers (no marker, only what they see) get lost in both.** 01: neither of the two gets to the end in 25 minutes, both are lost in `run`. 13: one of two gets to the end, after 23 minutes, both are lost in `rain` and in `tower`.
- 13, backtracker seed 2 did not run to its end: 300 s of computing for 350 s of play, all in `rain`. Every other game needs a third of a second or less for a second. It is being played again.
- 01 with four has 1.99, at the lower edge of its goal. Almost all of it comes from one act, `armed`.

## 1. Lab, --seeds 2

64 games in one share, 63 played, 1 stopped (13, backtracker 2). Without the 14 moment games:

| Mission | Games | To the end | Still going at 25 minutes | Stopped | Length, shortest and middle |
|---|---|---|---|---|---|
| 01 | 25 | **23** | 2 (stranger 1 and 2) | 0 | 7:11, 10:27 |
| 13 | 25 | **23** | 1 (stranger 1) | 1 (backtracker 2) | 5:59, 10:22 |

None finished by accident. Fewer different games than it looks: driver 1, runner 1 and vandal 1 walk exactly the same way in both missions, so do driver 2 and runner 2. That makes 22 different games in 01 and 21 played to the end or the limit in 13.

**Standstills and falls.** The rules `stuck`, `below ground`, `inside a wall`, `goal out of reach`, `nothing happens`, `death` and `slow` were not broken once in either mission. Longest quiet: 5.7 s in 01, 8.7 s in 13. What was found:

| Mission | What | Act | Place (x, y, z) | When | Who |
|---|---|---|---|---|---|
| 01 | stranger lost, 243 s without getting nearer, still 185 m to go | run | 3438, -33, -406 | 5:55 | stranger 1, stranger 2 too (227 m to go) |
| 01 | stranger lost, 81 s, still 115 m to go | armed | 3611, -33, -349 | 21:45 | stranger 2 |
| 01 | act does not begin: stands in `drive` for 2 s, `run` goes on | run | 3261, -31, -270 | 1:26 | trespasser 2 |
| 01 | a soldier walks on the spot for 10 s | truck | 3581, -31, -316 | 8:09 | trespasser 2 |
| 01 | two men in one place for 3 s | run | 3583, -31, -300 | 2:06 | pair 1 |
| 13 | stranger lost, 81 s, still 277 m to go, nothing drew him | rain | -364, -3, 110 | 4:25 | stranger 2, stranger 1 too (243 s, 273 m to go) |
| 13 | stranger lost, 243 s, still 160 m to go. At the goal no light, no look, no voice | tower | -574, 9, -144 | 14:05 | stranger 2, stranger 1 too (207 m to go) |
| 13 | stranger lost, 81 s, still 271 m to go | out | -530, 5, -28 | 22:15 | stranger 2 |
| 13 | two men in one place for 3 s | rain | -403, -3, -8 | 2:51 | jumper 1 |

Strangers found the way without help in 1 of 3 and 1 of 4 acts of 01 (`home`), in 1 of 4 and 2 of 5 acts of 13 (`queue`, `counted`).

## 2. Downs

`tools/lab/zz-acts.ts` of cloud/unrest-2 on 01b867e1. Each act: downs / health lost / minutes. "Helped": two minutes without getting nearer, then put at the goal.

| Mission | Players | Seed | Downs in ten minutes, each | Length | Who fell | Helped | Starts again |
|---|---|---|---|---|---|---|---|
| 01 | 1 | 1 | 0 | 8:38 | 0 | 0 | 0 |
| 01 | 1 | 2 | 2.09 | 9:35 | 2 | 0 | 0 |
| 01 | 1 | 3 | 0 | 9:39 | 0 | 1 | 0 |
| 01 | 1 | 4 | 0.92 | 10:53 | 1 | 0 | 0 |
| 01 | 4 | 1 | 2.12 | 11:47 | 4, 3, 2, 1 | 0 | 0 |
| 01 | 4 | 2 | 1.83 | 9:33 | 2, 2, 2, 1 | 1 | 0 |
| 13 | 1 | 1 | 0 | 9:21 | 0 | 1 | 0 |
| 13 | 1 | 2 | 2.33 | 12:54 | 3 | 1 | 1 |
| 13 | 1 | 3 | 0 | 8:10 | 0 | 0 | 0 |
| 13 | 1 | 4 | 1.11 | 9:01 | 1 | 1 | 0 |
| 13 | 4 | 1 | 0.59 | 8:29 | 0, 2, 0, 0 | 0 | 0 |
| 13 | 4 | 2 | 0 | 7:47 | 0, 0, 0, 0 | 0 | 0 |

All seeds together (downs added up, health and minutes for one game). All 12 games got to the end.

| Mission | Players | Downs in ten minutes, each | Goal | Length | Costs most health | Acts: downs / health lost / minutes |
|---|---|---|---|---|---|---|
| 01 | 1 | **0.77** | 1 to 2.5 | 9:41 | armed | home 0 / 0 / 1.3, run 0 / 4 / 1.5, armed 2 / 135 / 3.7, truck 1 / 34 / 1.5, drive 0 / 0 / 1.5, overpass 0 / 0 / 0.2 |
| 01 | 4 | **1.99** | 2 to 4.5 | 10:40 | armed | home 0 / 0 / 1.5, run 0 / 26 / 1.5, armed 12 / 842 / 4.8, truck 2 / 188 / 1.2, drive 2 / 190 / 1.4, overpass 1 / 2 / 0.2 |
| 13 | 1 | **1.01** | 1 to 2.5 | 9:51 | out | rain 0 / 0 / 0.8, queue 0 / 66 / 3.6, tower 2 / 56 / 2.5, out 2 / 71 / 2.9 |
| 13 | 4 | **0.31** | 2 to 4.5 | 8:08 | queue | rain 0 / 6 / 0.9, queue 0 / 324 / 3.7, tower 2 / 147 / 2.4, out 0 / 21 / 1.2 |
