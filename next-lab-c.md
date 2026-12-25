# Lab of 01 and 13 for the second build, commit 01b867e1

What looks bad, the worst first:

- **13: whoever walks south along the street in the first act skips the queue and the tower, and so the whole big moment.** `out` begins as soon as somebody stands on the ground `road`, from any earlier act. Driver, runner and vandal with seed 1 stood there at 0:54, at (-565, 181), 160 m from the start and on foot, and got from `rain` straight to `out`. The lab calls these games finished. (Those three are one and the same game, see part 1.)
- **13 with four players is too easy: 0.31 downs in ten minutes for each player** (goal 2 to 4.5). Seed 2 has none at all, seed 1 two, both of the same player.
- **Alone both are low against the goal of 1 to 2.5: 01 has 0.77, 13 has 1.01, just on the edge.** Two of the four games of each have no down at all.
- **13 alone: the player catches the edge of the garage at (-609, 23, -46) in all four games when he wants down to the bus in `out`, and hangs there: 4, 65, 12 and 119 s at a time.** In seed 4 the bus drives off without him and is at Tower Hall when he is shot off the wall, in seed 2 he loses 84 health there. The straight way to the bus leads over it. It is the edge `lip` in `content/missions/13-bus-loop/bridge.ts:92` with a reach of 2.4 m, and whoever falls past it without crouching catches it by himself (`grab` in `src/shared/stunts.ts`). This is partly the tool's player: he pushes away from the wall and does not know that crouch lets go, a person can. The lab has no rule for it.
- **13: the big moment fails at `falls` by the tool's rule** (only the impatient one may miss it), and just passes by six of seven in two of three seeds. Whoever looks away sees 46% of its 5.2 s in seed 1, whoever shoots elsewhere 41% in seed 2. 01 passes everything.
- **Strangers (no marker, only what they see) get lost in both.** 01: neither of the two gets to the end in 25 minutes, both are lost in `run`. 13: one of two gets to the end, after 23 minutes, both are lost in `rain` and in `tower`.
- 01 with four has 1.99, at the lower edge of its goal. 12 of its 17 downs come from one act, `armed`.
- 13, backtracker seed 2 never ends, in four tries of four: a fault of the tool, not of the mission. From 1:53 he crouches at (-537, 7.5, 26) in `rain`, his bot finds no way from there, though his legs get out in one try.

Good: all 45 lab games without the strangers and the stopped one got to the end, and so did all 12 of part 2. In the lab nobody fell through the ground, got stuck in a wall or waited longer than 3 s after going down.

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

**What the lab does not notice.** 42 of the lab's games (all but the strangers and the driver, who walks like the runner) and the 12 of part 2 were played a second time with a watch on every player: longer than 3 s on a wall or edge, longer than 30 s in one place on foot. The second games were as long as the first ones to the second.

| Mission | Who | Act | Place | From | How long |
|---|---|---|---|---|---|
| 13 | part 2, alone, seed 4 | out | garage's edge, -609, 23, -46 | 6:41 | 7 s, then 119 s in one go, until he is shot off (100 health lost). The bus has left meanwhile |
| 13 | part 2, alone, seed 2 | out | the same | 6:57 | 4 s, then 65 s, health 88 to 16 |
| 13 | part 2, alone, seeds 1 and 3 | out | the same | 6:56, 6:43 | 4 s, and 4 and 12 s |
| 13 | part 2, four players, seeds 1 and 2 | tower, out | the same | 5:57 to 7:30 | nine times, 3 to 7 s |
| 13 | wanderer 2 | out | the same | 8:46 | 3 s |
| 13 | backtracker 2 | rain | -537, 7.5, 26 | 1:53 | to the end, 337 s, crouching. No trap: his legs get out of there in one try. The tool finds no way from this place |
| 13 | pair 1, pair 2 | out | the second player, -635, 10, -95 | 8:04, 7:05 | 48 and 42 s |
| 13 | pair 1 | tower | -596, 14, -69 | 3:26 | 32 s |
| 13 | trespasser 1 | tower | -579, 12, -108 | 5:03 | 35 s |
| 01 | jumper 2 | run | 3514, -25, -292 | 1:27 | 94 s, jumping on the spot, in his three minutes of misbehaviour |
| 01 | trespasser 2 | run | 3620, -33, -375 | 3:10 | 30 s |
| 01 | part 2, four players, seed 2, the fourth | home | 3518, -25, -287 | 0:00 | 30 s |

The sitters sit because that is what they do, they are left out.

Strangers found the way without help in 1 of 3 and 1 of 4 acts of 01 (`home`), in 1 of 4 and 2 of 5 acts of 13 (`queue`, `counted`).

## 2. Downs

`tools/lab/zz-acts.ts` of cloud/unrest-2 on 01b867e1. Each act: downs / health lost / minutes. "Helped": two minutes without getting nearer, then put at the goal. Only 13 seed 4 is a real standstill (the hang at the garage). In 13 seeds 1 and 2 it is a false alarm: he sat in the bus or followed it, and its goal always runs ahead of him. In 01 seed 3 he had been at the truck, fought up to 35 m away from it and came back. In 01 with four, seed 2, they fought for two minutes in `armed` around (3545, -32, -358) without getting nearer to the truck, 5:25 to 7:25, and were put there. The down of 13 seed 4 came while he hung there.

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

## 3. Big moments

`npm run lab -- moments 01 --draw --seeds 3`, the same with 13. All seven habits, seeds 1, 2, 3, 42 games, every step was reached in all of them. A step counts as seen with more than half of it in sight.

By the order's rule (six of seven in two of three seeds) every step of both missions passes. The tool is stricter, only `runs back` (the impatient one) may miss a step, and by that rule **13 fails at `falls`**: in seed 1 the one who missed it is `looks away`.

### 01

| Step | Seen by, seed 1 / 2 / 3 | Six of seven in two of three seeds | The tool's stricter rule | Who missed it: in sight (seed) |
|---|---|---|---|---|
| corner | 7 / 7 / 7 | yes | yes | - |
| front | 6 / 7 / 7 | yes | yes | stays behind 34% of 7.0 s (1) |
| slab | 7 / 7 / 5 | yes | yes | runs back 39% of 10.4 s (3), shoots elsewhere 42% of 10.4 s (3) |
| lot | 7 / 7 / 7 | yes | yes | - |
| wing | 7 / 7 / 7 | yes | yes | - |
| quiet | 6 / 6 / 6 | yes | yes | runs back 13% of 9.0 s (1), runs back 6% of 9.0 s (2), runs back 13% of 9.0 s (3) |

### 13

| Step | Seen by, seed 1 / 2 / 3 | Six of seven in two of three seeds | The tool's stricter rule | Who missed it: in sight (seed) |
|---|---|---|---|---|
| street | 6 / 5 / 7 | yes | yes | runs back 27% of 8.5 s (1), runs back 11% of 9.1 s (2), shoots elsewhere 21% of 5.2 s (2) |
| comes | 7 / 7 / 7 | yes | yes | - |
| rams | 7 / 7 / 7 | yes | yes | - |
| across | 7 / 7 / 6 | yes | yes | plays along 44% of 70.5 s (3) |
| taut | 7 / 7 / 7 | yes | yes | - |
| tips | 7 / 7 / 7 | yes | yes | - |
| falls | 6 / 5 / 7 | yes | **no** | looks away 46% of 5.2 s (1), runs back 39% of 5.2 s (2), shoots elsewhere 41% of 5.2 s (2) |
| look back | 7 / 7 / 7 | yes | yes | - |

- `falls` is the thinnest of all. Whoever looks away was 0.2 s short in seed 1 and had 54% in seed 2, whoever stops had 58% in seed 1. It lasts 5.2 s.
- `across` in 13, seed 3: even the one who plays along saw only 44%. The step waits for the player and took 16 to 80 s, 70 s here.
- `quiet` in 01 is missed by `runs back` in every seed (6 to 13%). That is allowed by both rules.
