# Lab of 01 and 13 for the second build, commit 01b867e1

What looks bad (parts 1 and 3 still running, this list grows):

- **13 with four players is too easy: 0.31 downs in ten minutes for each player** (goal 2 to 4.5). Seed 2 has none at all, seed 1 two, both of the same player.
- **Alone both are below the goal of 1 to 2.5: 01 has 0.77, 13 has 1.01, on the edge.** Two of the four games of each have no down at all.
- **13 alone: in 3 of 4 games the player got no nearer to the goal for two minutes and had to be put there by the tool.** In 01 the same once alone (seed 3) and once with four (seed 2).
- 01 with four has 1.99, at the lower edge of its goal. Almost all of it comes from one act, `armed`.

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
