# tonight: 8646000b, the build for tonight

Pack: releases of tools/cloud/inputs.json (newest cloud-inputs-1224-1715), city index 6c0f61d8. zz-acts as before, with a few output-only fields added locally (times of downs, help and restarts, standing still).
"Stood still": a lab player within 2 m for over 20 s while nothing was a reason: no attacker or awake man within 25 m, no shot or hurt of their own in 5 s, no moment or truce, not in a vehicle, carrying, dragging, reviving or in a stunt. "Twice as long": the act against the median of the mission's other games (alone and with four together), and at least 20 s more.
Part 1 is 09, 14, 16; part 2 is the rest. A mission with fewer than 6 games in the table is not finished yet.

| mission | crew | games | downs /10 min /player | downs game by game (seed 1..) | length game by game | finished / not | helped on | restarts | most downs (act: n) | longest quiet (seed, act, from) | goal |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | 1 | 2 | 0.00 | 0 · 0 | 7:22 · 8:37 | 2 / 0 | 0 | 0 | none | 34 s (s1, home, 0:40) | below |
| 09-top-down | 1 | 4 | 0.00 | 0 · 0 · 0 · 0 | 11:02 · 10:43 · 11:05 · 12:41 | 4 / 0 | 0 | 0 | none | 34 s (s4, door, 2:47) | below |
| 09-top-down | 4 | 2 | 0.25 | 1+0+0+0 · 0+0+0+1 | 10:31 · 9:36 | 2 / 0 | 0 | 0 | cloth: 2 | 16 s (s1, drive, 9:44) | below |
| 14-office-hours | 1 | 4 | 2.67 | 0 · 3 · 6 · 3 | 7:48 · 10:06 · 13:10 · 13:50 | 4 / 0 | 4 | 2 | gun: 5 | 9 s (s4, gun, 10:12) | above |
| 14-office-hours | 4 | 2 | 0.94 | 0+0+1+1 · 0+1+2+1 | 7:20 · 8:39 | 2 / 0 | 0 | 0 | learned: 5 | 6 s (s1, learned, 4:53) | below |
| 16-first-day | 1 | 4 | 0.95 | 1 · 0 · 3 · 0 | 10:03 · 11:31 · 9:39 · 10:43 | 4 / 0 | 1 | 1 | breach: 3 | 29 s (s2, hill, 8:38) | below |
| 16-first-day | 4 | 2 | 0.94 | 0+0+1+0 · 3+0+2+1 | 9:10 · 9:27 | 2 / 0 | 0 | 0 | quad: 4 | 24 s (s1, hill, 6:48) | below |

## Stood still for more than 20 s without a reason
| mission | crew, seed | player | from | seconds | act | at x,z | a friend fired or was hurt meanwhile |
|---|---|---|---|---|---|---|---|
| 09-top-down | 1, s4 | 1 | 2:29 | 33 | door | 144, 57 | no |
| 16-first-day | 1, s2 | 1 | 9:39 | 21 | king | 9, -12 | no |
| 16-first-day | 4, s1 | 3 | 7:44 | 22 | king | 8, -12 | no |

## Acts that took twice as long in one game
| mission | crew, seed | act | from | this game | median of the other games | helped on in this act |
|---|---|---|---|---|---|---|
| 09-top-down | 1, s4 | door | 1:54 | 2:04 | 0:31 | no |
| 14-office-hours | 1, s4 | store | 2:32 | 5:12 | 2:00 | 6:44, 7:44 |
| 14-office-hours | 1, s4 | gun | 7:45 | 4:29 | 1:49 | no |

## Part 1 in short (all 18 games, 19:03 Central)
- All 18 games finished, none crashed. "Finished" includes help: the lab puts the crew at the goal after 2 minutes without getting nearer. That happened 4 times in 14 alone and once in 16 alone, never with four.
- Alone: 09 below the goal (0 downs in 4 games), 14 above (2.67), 16 below (0.95). With four all three below (0.25, 0.94, 0.94).
- So few games: 12 downs alone in 14 can stand for a true value of about half to twice as much.

## Seconds to look at, part 1
| mission | act | players, seed | time | what happens |
|---|---|---|---|---|
| 09-top-down | door | 1, s4 | 2:29 to 3:02 | the player stands still 33 s with nothing around; the act takes 2:04 against 0:31 |
| 14-office-hours | store | 1, s4 | 2:32 to 7:44 | the act takes 5:12 against 2:00; helped on at 6:44 and 7:44 |
| 14-office-hours | gun | 1, s4 | 7:45 to 12:13 | 4:29 against 1:49; 3 downs (9:04, 9:16, 11:33), restart at 9:18 |
| 16-first-day | king | 1, s2 | 9:39, 21 s | still, nothing around |
| 16-first-day | king | 4, s1, player 3 | 7:44, 22 s | still, nothing around |
