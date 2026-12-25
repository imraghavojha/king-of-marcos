Fails so far: part 1 (mission 13): four players, seed 4, somebody put at the goal in `out` at 8:51; alone, `out` quiet 17 s (bar 15 s) in seeds 3 and 6. All 12 games finished. Part 2 (mission 14, `in` 7 of 7) holds. Parts 3 and 4 are still running.

# after-repairs-13-15, commit 848d9849a

City index 95284147; packs of tools/cloud/inputs.json in that commit (cloud-inputs-1223-1917, -1224-0802, -1224-2101, -1224-2211, -1224-2228). 4 processors, one count at a time.

## Part 1: mission 13, whole games (bar: fails)

| crew | seed | finished | minutes | downs | restarts | put at goal | longest quiet in `out` (bar 15 s) |
|---|---|---|---|---|---|---|---|
| alone | 1 | yes | 8:09 | 0 | 0 | nobody | 14.8 s at 7:00 |
| alone | 2 | yes | 8:01 | 0 | 0 | nobody | 9.4 s at 6:16 |
| alone | 3 | yes | 7:57 | 0 | 0 | nobody | 17.2 s at 5:56 **over** |
| alone | 4 | yes | 7:46 | 0 | 0 | nobody | 10.6 s at 6:15 |
| alone | 5 | yes | 8:05 | 0 | 0 | nobody | 14.6 s at 6:36 |
| alone | 6 | yes | 8:28 | 0 | 0 | nobody | 17.4 s at 6:50 **over** |
| alone | 7 | yes | 9:12 | 0 | 0 | nobody | 7.6 s at 7:20 |
| alone | 8 | yes | 7:51 | 1 | 0 | nobody | 11.0 s at 6:43 |
| four | 1 | yes | 7:58 | 0 | 0 | nobody | 8.8 s at 6:26 |
| four | 2 | yes | 8:08 | 2 | 0 | nobody | 11.6 s at 6:36 |
| four | 3 | yes | 7:45 | 2 | 0 | nobody | 12.4 s at 6:07 |
| four | 4 | yes | 9:58 | 13 | 0 | tower 7:51, out 8:51 | 0.0 s at 0:00 |

Alone: 8 of 8 finished, nobody put at the goal, 0.2 downs in ten minutes (1 down; bar 1 to 2.5, report only). `out` quiet is over 15 s in seeds 3 and 6.
Four: 4 of 4 finished, put at the goal in `tower` and in `out` (both seed 4), `out` quiet at most 12.4 s, 1.3 downs in ten minutes (17 downs; bar 2 to 4.5, report only).
Seed 4 with four had 13 downs in the one act `tower` (299 s): with that game 1.3 downs in ten minutes (17), without it 0.4 (4). Its `out` lasted 66 s with no quiet at all.
With 1 and 17 downs the rates prove little.

## Part 2: mission 14, moments --draw, seeds 3 (bar: holds)

`in` was seen by 7 of 7 in seeds 1, 2 and 3 (first hit and finish too: `out` and `in` 7/7/7). The known miss is there: seed 3, `runs back` has `street` in sight for 50% of 4.6 s. Seeds 1, 2, 3 otherwise: hook, out, round, rope, quiet 7/7/7, street 7/7/6.
Also from the lab, report only: something within 1.5 m of the lens is over its limit in 1 of 7 steps (`quiet`: 6%, 6%, 4% blocked; a parapet of house 37).

## Seconds to look at

| mission, act | game | minute:second | what happens |
|---|---|---|---|
| 13 `out` | four, seed 4 | 8:51 | got no further for two minutes and was put at the goal (breaks the bar) |
| 13 `tower` | four, seed 4 | 7:51 | got no further for two minutes and was put at the goal; 13 downs in this act |
| 13 `out` | alone, seed 6 | 6:50 | 17.4 s quiet (breaks the bar) |
| 13 `out` | alone, seed 3 | 5:56 | 17.2 s quiet (breaks the bar) |
