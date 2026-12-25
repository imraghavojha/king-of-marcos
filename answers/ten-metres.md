**With four, 1 of my 4 missions holds (11). Alone, 2 of the 3 that have a bar hold (10, 11); 12 is below it; 09 alone has no bar (neither "before" nor "after" was inside). No mission finishes fewer games than "before": 48 of 48 finished.**

"ten metres" is c238ac1e; "before" is 0a474031, "after" is a06459f2. Same inputs as those two (core+meshes cloud-inputs-1224-1715, arba+models 1224-1145, audio 1224-1021, army+vehicles 1224-0802; buildings index 6c0f61d8). Same games: seeds 1 to 8 alone, 1 to 4 with four, default lanes, one count at a time, 4 processors.

Bars: downs of one player in 10 minutes, with four 2 to 4.5, alone 1 to 2.5. My reading of "holds": inside the bar, and no fewer finished games than "before".

| mission, crew | downs, ten metres | bar |
|---|---|---|
| 09 alone | 0.23 (2 downs) | none |
| 09 four | 0.54 (9) | below |
| 10 alone | 2.19 (23) | holds |
| 10 four | 1.88 (34) | below (by 0.12) |
| 11 alone | 1.05 (7) | holds, at the lower edge: one down fewer would be 0.90 |
| 11 four | 2.90 (57) | holds |
| 12 alone | 0.59 (4) | below |
| 12 four | 0.42 (5) | below |

## All numbers

Downs in brackets are the number of downs in the row. "attack share" and "health/min" are pooled over the dangerous acts, the same list as in balance.md (09 roof, knocking, lean, cloth, lift; 10 houses, drag, court; 11 load, chase, run, wagons, ride, gold; 12 quiet, dark, door). The "before" and "after" columns are recounted from their raw files and agree with balance.md.

| mission | crew | downs in 10 min: before | after | ten metres | finished: before | after | ten metres | restarts: before | after | ten metres | put at goal: before | after | ten metres | minutes: before | after | ten metres | attack share: before | after | ten metres | health/min: before | after | ten metres | longest quiet: before | after | ten metres | act most downs: before | after | ten metres |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 09 | alone | 0.32 (3) | 9.55 (102) | 0.23 (2) | 8 of 8 | 7 of 8 | 8 of 8 | 0 | 94 | 0 | 1 | 2 | 1 | 11:36 (10:26-13:01) | 13:20 (10:34-25:00) | 11:04 (9:58-12:26) | 11% | 8% | 8% | 27 | 177 | 30 | 64 s, lift, seed 8, 7:06 | 29 s, lift, seed 8, 6:34 | 27 s, cloth, seed 6, 4:56 | cloth (2 of 3) | cloth (95 of 102) | cloth (2 of 2) |
| 09 | four | 0.13 (2) | 0.20 (3) | 0.54 (9) | 4 of 4 | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 0 | 0 | 9:48 (8:41-10:39) | 9:28 (8:41-10:09) | 10:25 (9:35-11:53) | 2% | 1% | 3% | 28 | 28 | 28 | 16 s, drive, seed 4, 9:03 | 16 s, drive, seed 4, 9:10 | 16 s, drive, seed 4, 11:14 | knocking, cloth (1 of 2) | cloth (2 of 3) | cloth (5 of 9) |
| 10 | alone | 2.20 (23) | 1.67 (17) | 2.19 (23) | 8 of 8 | 8 of 8 | 8 of 8 | 5 | 2 | 5 | 0 | 0 | 1 | 13:03 (11:46-14:43) | 12:42 (11:30-13:39) | 13:07 (11:43-15:20) | 4% | 5% | 4% | 108 | 95 | 104 | 37 s, star, seed 2, 10:02 | 31 s, star, seed 3, 8:45 | 79 s, star, seed 4, 11:15 | houses (12 of 23) | court (9 of 17) | houses (13 of 23) |
| 10 | four | 1.91 (37) | 1.62 (29) | 1.88 (34) | 4 of 4 | 4 of 4 | 4 of 4 | 2 | 1 | 1 | 0 | 0 | 0 | 12:06 (10:30-13:06) | 11:12 (10:33-11:29) | 11:17 (10:05-11:49) | 1% | 1% | 1% | 67 | 70 | 73 | 41 s, star, seed 3, 10:19 | 40 s, star, seed 2, 7:53 | 24 s, star, seed 3, 9:27 | court (28 of 37) | houses (17 of 29) | court (21 of 34) |
| 11 | alone | 1.41 (10) | 1.37 (10) | 1.05 (7) | 8 of 8 | 8 of 8 | 8 of 8 | 3 | 2 | 1 | 0 | 4 | 0 | 8:52 (7:33-10:34) | 9:09 (7:48-12:08) | 8:20 (7:32-9:53) | 9% | 9% | 9% | 24 | 25 | 23 | 33 s, wagons, seed 5, 5:48 | 47 s, wagons, seed 2, 6:28 | 36 s, wagons, seed 8, 6:11 | wagons (9 of 10) | wagons (10 of 10) | wagons (7 of 7) |
| 11 | four | 1.55 (33) | 2.04 (35) | 2.90 (57) | 4 of 4 | 4 of 4 | 4 of 4 | 2 | 3 | 3 | 0 | 1 | 2 | 13:19 (11:49-14:27) | 10:43 (8:05-13:51) | 12:18 (9:43-15:59) | 5% | 6% | 7% | 22 | 26 | 28 | 68 s, run, seed 1, 6:31 | 89 s, chase, seed 4, 7:05 | 110 s, run, seed 3, 5:09 | wagons (23 of 33) | wagons (19 of 35) | wagons (38 of 57) |
| 12 | alone | 2.11 (17) | 2.22 (18) | 0.59 (4) | 8 of 8 | 8 of 8 | 8 of 8 | 8 | 8 | 1 | 3 | 2 | 0 | 10:03 (7:25-15:10) | 10:06 (7:32-13:47) | 8:31 (7:09-10:04) | 6% | 7% | 7% | 28 | 32 | 18 | 49 s, door, seed 8, 6:23 | 49 s, door, seed 3, 5:23 | 45 s, door, seed 2, 4:15 | dark (15 of 17) | dark (17 of 18) | dark (3 of 4) |
| 12 | four | 0.82 (11) | 0.94 (13) | 0.42 (5) | 4 of 4 | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 2 | 0 | 8:24 (7:23-10:12) | 8:38 (6:54-11:51) | 7:29 (6:40-7:58) | 5% | 6% | 6% | 20 | 22 | 16 | 43 s, door, seed 4, 6:39 | 37 s, door, seed 2, 8:46 | 43 s, door, seed 1, 4:34 | dark (6 of 11) | dark (7 of 13) | quiet, dark (2 of 5) |

## One seed with more than ten downs in one act
11, four, seed 3, act wagons: 15 downs (25 in that game; put at the goal in wagons at 13:02; 1 restart).

| 11 four | downs in 10 min | finished | restarts | put at goal | minutes | attack share | health/min |
|---|---|---|---|---|---|---|---|
| with seed 3 | 2.90 (57) | 4 of 4 | 3 | 2 | 12:18 | 7% | 28 |
| without seed 3 | 2.41 (32) | 3 of 3 | 2 | 1 | 11:04 | 5% | 30 |

Inside the bar both ways. No other game of "ten metres" has more than ten in one act.

## Read with the table
- c238ac1e differs from a06459f2 by two changes, not one: the 10 m rule for the soldiers, and 8ab49f87 (mission 9, the torn edge). Mission 09's numbers carry both.
- Longest quiet over 60 s (the counter marks these): 11, four, seed 3, 110 s in run; 10, alone, seed 4, 79 s in star.
- So few games prove little. Where a row has about five downs or fewer (09 alone 2, 12 alone 4, 12 four 5), the true value can be anything from half to twice as much, or further off. 7 and 9 downs (11 alone, 09 four) are not much better.

## Seconds to look at (ten metres)
- 09, alone, seed 1, 7:20: put at the goal in lift
- 09, alone, seed 6, 4:56: 27 s of quiet in cloth
- 09, alone, seed 1, act cloth: 2 downs in this one act
- 09, four, seed 4, 11:14: 16 s of quiet in drive
- 09, four, seed 4, act lift: 3 downs in this one act
- 10, alone, seed 5, 4:54: put at the goal in houses
- 10, alone, seed 4, 11:15: 79 s of quiet in star
- 10, alone, seed 5, act houses: 5 downs in this one act
- 10, four, seed 3, 9:27: 24 s of quiet in star
- 10, four, seed 1, act court: 9 downs in this one act
- 11, alone, seed 8, 6:11: 36 s of quiet in wagons
- 11, alone, seed 4, act wagons: 2 downs in this one act
- 11, four, seed 2, 7:52: put at the goal in wagons
- 11, four, seed 3, 13:02: put at the goal in wagons
- 11, four, seed 3, 5:09: 110 s of quiet in run
- 11, four, seed 3, act wagons: 15 downs in this one act
- 12, alone, seed 2, 4:15: 45 s of quiet in door
- 12, alone, seed 8, act dark: 2 downs in this one act
- 12, four, seed 1, 4:34: 43 s of quiet in door
- 12, four, seed 3, act quiet: 1 downs in this one act

Games with restarts (the counter gives no time or act): 10 alone seeds 1, 3, 5 (two), 7; 10 four seed 4; 11 alone seed 4; 11 four seeds 1, 3, 4; 12 alone seed 8.

## Left out, and why
- Times of single downs: the counter gives downs per act only.
- Falls apart from wounds: the counter counts both together as downs.
- No game was left out or repeated, and none crashed. A count's exit code 1 means a number is outside its bar.

Raw: `ten-<mission>-<crew>.json` (every game, every act) and `.log` (the counter's tables) beside this file.
