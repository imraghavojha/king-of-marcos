# pushes-2, 10-minute limit

Pack cloud-inputs-1224-1715 (arba 1224-1145), city index 6c0f61d8, 4 players, seeds 1-12, code 9abe0eee01db46b477e5b184b9f5b4803ffde159. Raw lines: pushes-2-rows.txt.
On this commit `mates` is 2 by default, so `touch` is the same setting as `all`.
Mission 13: `all` and `grace` gave the same downs on all 12 seeds; 9 of the 12 games are identical in every counter, so the 0.7 s of grace changed little there.
Checked: `touch` seed 1 is identical to `all` in both missions, so its other 22 games were not played. `heave` is identical to `all` in all 12 games of mission 13.

| variant | mission | games | downs in 10 min | median downs a game | finished | worst game (seed: downs) | downs of seeds 1-12 |
|---|---|---|---|---|---|---|---|
| before | 13 | 12 | 7.8 | 4.5 | 6/12 | 6: 21 | 0 18 5 14 2 21 5 4 14 1 1 0 |
| grace | 13 | 12 | 8.7 | 5 | 4/12 | 1: 24 | 24 2 14 10 2 4 0 15 3 18 6 1 |
| all | 13 | 12 | 8.7 | 5 | 4/12 | 1: 24 | 24 2 14 10 2 4 0 15 3 18 6 1 |
| touch | 13 | 1 | 24.0 | 24 | 0/1 | 1: 24 | 24 - - - - - - - - - - - |
| heave | 13 | 12 | 8.7 | 5 | 4/12 | 1: 24 | 24 2 14 10 2 4 0 15 3 18 6 1 |
| noshove | 13 | 12 | 6.6 | 4 | 6/12 | 1: 22 | 22 2 5 7 2 4 0 2 4 20 5 1 |
| nointo | 13 | 12 | 6.3 | 5.5 | 6/12 | 6: 15 | 0 6 6 10 2 15 5 14 10 1 1 0 |
| before | 16 | 12 | 5.0 | 3.5 | 7/12 | 7: 14 | 8 2 4 0 3 2 14 4 0 7 10 3 |
| grace | 16 | 12 | 7.0 | 5.5 | 4/12 | 5: 17 | 5 6 3 1 17 3 1 5 9 10 12 9 |
| all | 16 | 12 | 6.8 | 5.5 | 4/12 | 5: 15 | 5 6 3 1 15 3 1 5 9 10 12 9 |
| touch | 16 | 1 | 5.0 | 5 | 0/1 | 1: 5 | 5 - - - - - - - - - - - |
| heave | 16 | 12 | 7.1 | 5.5 | 4/12 | 5: 15 | 5 6 3 1 15 3 3 5 9 10 14 9 |
| noshove | 16 | 12 | 6.2 | 6.5 | 6/12 | 5: 11 | 8 10 3 2 11 7 6 3 0 9 5 8 |
| nointo | 16 | 12 | 4.3 | 2 | 7/12 | 5: 12 | 1 2 2 0 12 4 1 8 0 7 11 0 |

- bar, grace, mission 13: 8.7 against at most 9.8; finished 4 against 6: NOT met
- bar, all, mission 13: 8.7 against at most 9.8; finished 4 against 6: NOT met
- bar, heave, mission 13: 8.7 against at most 9.8; finished 4 against 6: NOT met
- bar, noshove, mission 13: 6.6 against at most 9.8; finished 6 against 6: met
- bar, nointo, mission 13: 6.3 against at most 9.8; finished 6 against 6: met
- bar, grace, mission 16: 7.0 against at most 6.2; finished 4 against 7: NOT met
- bar, all, mission 16: 6.8 against at most 6.2; finished 4 against 7: NOT met
- bar, heave, mission 16: 7.1 against at most 6.2; finished 4 against 7: NOT met
- bar, noshove, mission 16: 6.2 against at most 6.2; finished 6 against 7: NOT met
- bar, nointo, mission 16: 4.3 against at most 6.2; finished 7 against 7: met

crash/cut: none

Seconds to look at: none, the ROW lines carry no times.
