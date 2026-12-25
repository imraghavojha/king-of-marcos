# old-player: missions 2, 3, 5, 6, 7 with the new and the old lab player

Commit bf8a41f2. new = as it is; old = only tools/lab/person.ts and players.ts from 93d394b2 (nothing else had to be taken; moments.ts no longer type-checks there, the games do not use it).
Pack cloud-inputs-1224-1715 (arba: cloud-inputs-1224-1145), city index 6c0f61d8. Games: zz-acts, 60 of 60 ran, no crash, none left out.
Goals: alone 1 to 2.5 downs in ten minutes, with four 2 to 4.5.

## Answer
1. The new player is not too good compared with the old one: in the same game the old player goes down less often, not more (alone 0.42 against 0.80, with four 0.12 against 0.34 per player in ten minutes), so the change of player explains none of the shortfall.
2. With either player the game stays under the goal, as the lab measures it: alone only missions 2 (1.24) and 7 (1.07 old, 1.77 new) reach 1, and with four no mission reaches 2.
3. How big the difference between the players really is cannot be said: alone it is 10 downs against 19, and with four 13 of the new player's 15 are in one game (mission 7, seed 2), without which it is 2 against 5.

## Table
Downs: all players, for each player in ten minutes; in brackets each game by seed. Health lost: per player per minute. Longest quiet: zz-acts' measure. Restarts: everybody down, back to the checkpoint.

| mission | crew | player | games | downs /10 min /player | downs (all) | health lost /min /player | length, mean | finished / cut | helped on | restarts | longest quiet (seed, act) | most downs (act: n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 02-toll-road | 1 | old | 4 | 0.00 (0.0, 0.0, 0.0, 0.0) | 0 | 10.9 | 11:32 | 4 / 0 | 0 | 0 | 31 s (s2, ines, from 2:12) | none |
| 02-toll-road | 1 | new | 4 | 1.24 (2.6, 0.0, 0.0, 2.2) | 6 | 18.0 | 12:08 | 4 / 0 | 3 | 2 | 33 s (s1, stall, from 7:57) | gate: 2 |
| 02-toll-road | 4 | old | 2 | 0.39 (0.2, 0.6) | 4 | 13.3 | 12:48 | 2 / 0 | 2 | 0 | 26 s (s2, motel, from 11:54) | batteries: 3 |
| 02-toll-road | 4 | new | 2 | 0.20 (0.4, 0.0) | 2 | 12.7 | 12:35 | 2 / 0 | 1 | 0 | 28 s (s2, ines, from 3:04) | batteries: 1 |
| 03-dine-in | 1 | old | 4 | 0.23 (1.0, 0.0, 0.0, 0.0) | 1 | 15.1 | 11:02 | 4 / 0 | 0 | 0 | 27 s (s4, among, from 1:08) | supper: 1 |
| 03-dine-in | 1 | new | 4 | 0.22 (0.0, 0.9, 0.0, 0.0) | 1 | 7.2 | 11:12 | 4 / 0 | 0 | 0 | 28 s (s1, home, from 11:12) | lane: 1 |
| 03-dine-in | 4 | old | 2 | 0.00 (0.0, 0.0) | 0 | 2.1 | 9:40 | 2 / 0 | 0 | 0 | 26 s (s2, among, from 1:08) | none |
| 03-dine-in | 4 | new | 2 | 0.00 (0.0, 0.0) | 0 | 4.8 | 10:10 | 2 / 0 | 0 | 0 | 28 s (s2, among, from 1:08) | none |
| 05-still-water | 1 | old | 4 | 0.44 (0.0, 0.8, 0.0, 0.9) | 2 | 6.6 | 11:19 | 4 / 0 | 0 | 0 | 72 s (s4, house, from 5:12) | lake: 2 |
| 05-still-water | 1 | new | 4 | 0.23 (0.0, 0.0, 0.9, 0.0) | 1 | 6.1 | 10:59 | 4 / 0 | 0 | 0 | 82 s (s3, house, from 5:21) | lake: 1 |
| 05-still-water | 4 | old | 2 | 0.15 (0.3, 0.0) | 1 | 1.2 | 8:29 | 2 / 0 | 0 | 0 | 47 s (s2, reeds, from 5:11) | ride: 1 |
| 05-still-water | 4 | new | 2 | 0.00 (0.0, 0.0) | 0 | 1.0 | 8:45 | 2 / 0 | 0 | 0 | 47 s (s2, reeds, from 4:51) | none |
| 06-home-court | 1 | old | 4 | 0.23 (0.9, 0.0, 0.0, 0.0) | 1 | 7.4 | 11:05 | 4 / 0 | 0 | 0 | 50 s (s3, star, from 11:33) | keys: 1 |
| 06-home-court | 1 | new | 4 | 0.23 (0.9, 0.0, 0.0, 0.0) | 1 | 8.6 | 10:43 | 4 / 0 | 0 | 0 | 28 s (s4, star, from 10:42) | keys: 1 |
| 06-home-court | 4 | old | 2 | 0.00 (0.0, 0.0) | 0 | 0.9 | 9:04 | 2 / 0 | 0 | 0 | 17 s (s2, ready, from 5:06) | none |
| 06-home-court | 4 | new | 2 | 0.00 (0.0, 0.0) | 0 | 2.2 | 9:38 | 2 / 0 | 0 | 0 | 30 s (s2, star, from 9:32) | none |
| 07-high-water | 1 | old | 4 | 1.07 (0.0, 0.8, 2.2, 1.8) | 6 | 15.3 | 14:00 | 4 / 0 | 3 | 1 | 63 s (s2, water, from 4:35) | dam: 5 |
| 07-high-water | 1 | new | 4 | 1.77 (1.5, 1.5, 1.7, 2.6) | 10 | 23.2 | 14:08 | 4 / 0 | 1 | 1 | 73 s (s3, drift, from 15:19) | dam: 4 |
| 07-high-water | 4 | old | 2 | 0.00 (0.0, 0.0) | 0 | 8.1 | 10:52 | 2 / 0 | 0 | 0 | 29 s (s1, lake, from 6:56) | none |
| 07-high-water | 4 | new | 2 | 1.20 (0.0, 2.0) | 13 | 14.9 | 13:33 | 2 / 0 | 3 | 0 | 63 s (s2, horse, from 10:47) | drift: 7 |

All missions together:

| crew | player | downs /10 min /player | downs (all) | health lost /min |
|---|---|---|---|---|
| 1 | old | 0.42 | 10 | 11.3 |
| 1 | new | 0.80 | 19 | 13.3 |
| 4 | old | 0.12 | 5 | 5.8 |
| 4 | new | 0.34 | 15 | 8.1 |

## Seconds to look at
All are the new player unless said. Times are minute:second of the game.

| mission | act | players, seed | time | what happens |
|---|---|---|---|---|
| 07-high-water | drift | 4, seed 2 | 13:24 to 14:41 | 7 downs in 77 s |
| 07-high-water | lake | 4, seed 2 | 9:03, 9:11, 9:19 | 3 downs in 16 s |
| 07-high-water | dam, then drum | 1, seed 3 | 7:02, 8:02, 8:08 | 3 downs; one help on and one restart in this game |
| 07-high-water, old player | dam | 1, seed 3 | 1:32, 1:55, 2:11 | 3 downs in 39 s |
| 02-toll-road | stall | 1, seed 1 | 8:23, 8:27 | 2 downs in 4 s |
| 02-toll-road | gate | 1, seed 4 | 8:47, 8:51 | 2 downs in 4 s |
| 05-still-water | house | 1, seed 3 | from 5:21 | 82 s quiet, the longest of all |
| 07-high-water | drift | 1, seed 3 | from 15:19 | 73 s quiet |
| 05-still-water, old player | house | 1, seed 4 | from 5:12 | 72 s quiet |

## What is left out or weak
- Two games with four and four alone for each mission and player: a count of 0 to 6 downs can stand for a very different true value. Single missions prove nothing about old against new.
- Only the lab's two players were compared. Whether a person finds these missions too easy is not measured.
- "Old" is the whole of the two files of 93d394b2, so it differs in more than dodging and leaving cover.
- All 60 games finished (20 minute limit never reached); "helped on" counts the times the lab moved the crew to the goal or skipped an act.
- After the first games had run, I added one field to the local zz-acts.ts (`at`, the seconds of the downs; output only). Four games of mission 2 were played again only to read those seconds; they gave the same downs, and the table uses the first run.

Raw lines: old-player.raw.jsonl (one for each game, field `player`).
