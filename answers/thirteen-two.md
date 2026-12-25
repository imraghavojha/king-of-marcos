# thirteen-two (51d5f44c2)

**Holds: somebody is put at the goal in tower or out in one game of six (seed 5); all 6 finish.**

Two players, seeds 1 to 6, `npm run -s lab -- acts 13 --seeds 1,2,3,4,5,6 --crews 2`. Downs in ten minutes 1.7; 8:15 to 11:11 minutes. On bd50054f it was 5 times in 4 games. Not the same test player: it changed between the two commits (docs/TESTERS.md, point 7), so part of the gain may be the player.

## The two times that are left: one hold-up in tower, counted twice

The counter lists "tower 7:02" and "out 8:02". Both happen **in tower**. The second is not a move: 60 s after the first it began the next act for them, which is why it reads "out". Nothing held them up in `out`. p0 is the first player, p1 the second.

| act, time | who | what held them up |
|---|---|---|
| tower, 7:02 | both moved to the goal | p0 had just gone down at (-599, 14, -8), 11 m flat from the goal at the stair's foot, walls between (the lab's route finder still found a way); p1 stood at (-609, 14, -10), 5 m from it, waiting. |
| tower, 8:02 | both, next act begun | Goal up the stair (-609, 17.7, -8). p1 (hp 10) was at its foot, (-607, 15.7, -3), and after the first move never got above height 16.8; p0 (hp 45) was 35 m away flat at (-624, 15.6, -39), walking. Neither down, route found for both, no straight line (walls or floor between). |

How it came to 7:02: at 5:03 p0 was on the stair at height 22 and climbing (goal at 24.9), p1 still on the ground. Then p1 was down (5:04 to 5:26), then both (p0 5:56, p1 6:14) and the game was restored (6:16). Both walked back to the foot. The counter's two-minute clock runs on the flat distance and on goal spots it has not seen before, so climbing the same steps again did not restart it: it had last restarted at 5:03.

**For the author:** the thing to look at is the stair of the tower after a restore, and why p1 hops at its foot (7:05 to 8:02, heights 14 to 16). For the counter, not the mission: the second entry follows from the first, because after a move to the goal nobody can come 3 m nearer to it.

## Left out, and why

- Who shot p0 down: the question was what held them up.
- No rules check, not ordered. No game left out or repeated, none crashed.

Run on: packs core 1224-2228, meshes, arba, audio 1224-2101, models 1224-2211, army and vehicles 1224-0802; buildings index 95284147; 4 processors, default lanes. Raw: thirteen-two.{json,txt}; second by second, seed 5: thirteen-two-s5-trace.txt (first column of numbers is the counter's second, G the game's clock, which goes back at the restore), made with thirteen-two-zz-q13.ts.txt. The trace replays the same game: it ends at 639 s with the same two moves at 422 and 482.
