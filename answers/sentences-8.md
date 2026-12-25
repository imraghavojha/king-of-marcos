# sentences-8: mission 8 on 2b6d71fd of origin/cloud/next

Pack as in "tonight" (city index 6c0f61d8). Both commands of the order, one after the other, nothing left out. Bars: the order, and docs/TESTERS.md of this commit.

| what | result | bar | |
|---|---|---|---|
| every step of "death" and "fall", 6 of 7 in two of three seeds | all steps | all steps | ok |
| first hit and finish, missed by nobody | 3 misses, all "runs back" | 0 | **OUTSIDE** |
| finished, alone / four | 3 of 3 / 3 of 3 | all | ok |
| put at the goal | 0 / 0 | never | ok |
| downs in ten minutes, alone | 0.7 (2 downs; seeds 1, 1, 0) | 1 to 2.5 | **OUTSIDE (too few)** |
| downs in ten minutes, four | 2.3 (24 downs; seeds 6, 10, 8) | 2 to 4.5 | ok |
| minutes, alone / four | 8:43 to 9:47 / 8:09 to 9:18 | 10 to 14 | **OUTSIDE (all six games shorter)** |
| longest quiet, alone / four | 14 s (storm, seed 3, 1:39) / 16 s (wood, seed 3, 2:29) | 60 s at most | ok |

## Moments: how many of seven saw each step (seeds 1/2/3)
- **death:** king 6/7/7, first 7/6/7, second 7/7/6, fall 7/7/6, cut 7/6/5, rise 7/7/7, theirs 6/7/7
- **fall:** sparks 6/7/7, mast 7/7/7, trees 7/7/7, castle 7/7/7, grid 7/7/6, look back 7/7/7

First hit and finish that somebody missed (more than half in sight is needed):

| moment | step | seed | kind of player | in sight |
|---|---|---|---|---|
| death | king (first hit) | 1 | runs back | 18 % of 6.3 s |
| fall | sparks (first hit) | 1 | runs back | 48 % of 13.5 s |
| fall | grid (finish) | 3 | runs back | 49 % of 8.0 s |

In "death" seed 3, "shoots elsewhere" was not played to the steps second, fall and cut; the report does not call that a miss. This is why the finish "fall" reads 7/7/6.

## Downs by act
Alone, both downs are in "swords" (5.6 in ten minutes there). With four they are in battle (1.0), swords (9.4) and herald (5.4).

Three games for each crew: 2 downs alone can stand for a very different true value. Full output of both commands: sentences-8.raw.md.
