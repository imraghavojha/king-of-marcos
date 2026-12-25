# before-balance and after-balance, missions 09 to 12

Before: commit 0a474031. After: commit a06459f2 (three commits of STATUS and handover notes, then the one change; its src/ part also adds src/sim/drive.ts, which army.ts imports). Same inputs for both: core+meshes cloud-inputs-1224-1715, arba+models 1224-1145, audio 1224-1021, army+vehicles 1224-0802, blender 1223-1917; buildings index 6c0f61d8. Counter, content and inputs.json are identical in both.
`npm run -s lab -- acts <m> --seeds 1..8 --crews 1` and `--seeds 1..4 --crews 4`, default lanes (3), one count at a time, 4 processors, one clean folder for each commit. All four missions done, before and after.

Goals, downs of one player in 10 minutes: alone 1 to 2.5, with four 2 to 4.5.

| mission | crew | downs in 10 min: before | downs in 10 min: after | games finished: before | games finished: after | restarts: before | restarts: after | put at the goal: before | put at the goal: after | minutes of a game: mean (shortest-longest): before | minutes of a game: mean (shortest-longest): after | dangerous acts: somebody attacks: before | dangerous acts: somebody attacks: after | dangerous acts: health lost a minute: before | dangerous acts: health lost a minute: after | longest quiet: s, act, seed, clock: before | longest quiet: s, act, seed, clock: after | act with most downs: before | act with most downs: after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 09 | alone | 0.32 (3 downs) | 9.55 (102 downs) | 8 of 8 | 7 of 8 | 0 | 94 | 1 | 2 | 11:36 (10:26-13:01) | 13:20 (10:34-25:00) | 11% | 8% | 27 | 177 | 64 s, lift, seed 8, 7:06 | 29 s, lift, seed 8, 6:34 | cloth (2 of 3) | cloth (95 of 102) |
| 09 | four | 0.13 (2 downs) | 0.20 (3 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 9:48 (8:41-10:39) | 9:28 (8:41-10:09) | 2% | 1% | 28 | 28 | 16 s, drive, seed 4, 9:03 | 16 s, drive, seed 4, 9:10 | knocking, cloth (1 of 2) | cloth (2 of 3) |
| 10 | alone | 2.20 (23 downs) | 1.67 (17 downs) | 8 of 8 | 8 of 8 | 5 | 2 | 0 | 0 | 13:03 (11:46-14:43) | 12:42 (11:30-13:39) | 4% | 5% | 108 | 95 | 37 s, star, seed 2, 10:02 | 31 s, star, seed 3, 8:45 | houses (12 of 23) | court (9 of 17) |
| 10 | four | 1.91 (37 downs) | 1.62 (29 downs) | 4 of 4 | 4 of 4 | 2 | 1 | 0 | 0 | 12:06 (10:30-13:06) | 11:12 (10:33-11:29) | 1% | 1% | 67 | 70 | 41 s, star, seed 3, 10:19 | 40 s, star, seed 2, 7:53 | court (28 of 37) | houses (17 of 29) |
| 11 | alone | 1.41 (10 downs) | 1.37 (10 downs) | 8 of 8 | 8 of 8 | 3 | 2 | 0 | 4 | 8:52 (7:33-10:34) | 9:09 (7:48-12:08) | 9% | 9% | 24 | 25 | 33 s, wagons, seed 5, 5:48 | 47 s, wagons, seed 2, 6:28 | wagons (9 of 10) | wagons (10 of 10) |
| 11 | four | 1.55 (33 downs) | 2.04 (35 downs) | 4 of 4 | 4 of 4 | 2 | 3 | 0 | 1 | 13:19 (11:49-14:27) | 10:43 (8:05-13:51) | 5% | 6% | 22 | 26 | 68 s, run, seed 1, 6:31 | 89 s, chase, seed 4, 7:05 | wagons (23 of 33) | wagons (19 of 35) |
| 12 | alone | 2.11 (17 downs) | 2.22 (18 downs) | 8 of 8 | 8 of 8 | 8 | 8 | 3 | 2 | 10:03 (7:25-15:10) | 10:06 (7:32-13:47) | 6% | 7% | 28 | 32 | 49 s, door, seed 8, 6:23 | 49 s, door, seed 3, 5:23 | dark (15 of 17) | dark (17 of 18) |
| 12 | four | 0.82 (11 downs) | 0.94 (13 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 2 | 8:24 (7:23-10:12) | 8:38 (6:54-11:51) | 5% | 6% | 20 | 22 | 43 s, door, seed 4, 6:39 | 37 s, door, seed 2, 8:46 | dark (6 of 11) | dark (7 of 13) |

**Rows that are outside their goal, finish fewer games, or have more restarts or more "put at the goal" after**
- 09, alone: outside its goal of 1 to 2.5: 0.32 -> 9.55 (above), was outside before; finishes fewer games: 8 -> 7 of 8; more restarts: 0 -> 94; more put at the goal: 1 -> 2; ONE GAME carries the number: seed 3 has 92 of 102 downs and 92 of 94 restarts (not finished); the other 7 games together have 1.22 (given for reading only, the table counts all games)
- 09, four: outside its goal of 2 to 4.5: 0.13 -> 0.20 (below), was outside before
- 10, four: outside its goal of 2 to 4.5: 1.91 -> 1.62 (below), was outside before
- 11, alone: more put at the goal: 0 -> 4
- 11, four: more restarts: 2 -> 3; more put at the goal: 0 -> 1
- 12, four: outside its goal of 2 to 4.5: 0.82 -> 0.94 (below), was outside before; more put at the goal: 0 -> 2

**Falls apart from wounds:** the counter does not give them; its downs count both together.

**Dangerous acts** (my reading, the order names none): acts in which, in the "before" games alone, somebody attacks at least 5% of the time or a player loses at least 5 health a minute. The same list counts for both crews and for "after". Attack share and health lost are pooled over these acts, per player. The attack share can read 0% in an act that hurts a lot (mission 10, court, before), so read it with the health column.
- 09: roof, knocking, lean, cloth, lift
- 10: houses, drag, court
- 11: load, chase, run, wagons, ride, gold
- 12: quiet, dark, door

**So few games prove little.** Where a row has about five downs or fewer in all, the true value can be anything from half to twice as much, or further off. The downs of each row are in brackets.

## Seconds to look at, after
- after, 09, alone, seed 1, 7:20: put at the goal in lift
- after, 09, alone, seed 1, 13:34: put at the goal in saws
- after, 09, alone, seed 3: NOT finished after 25:00, last act cloth
- after, 09, alone, seed 3, act cloth: 92 downs in this one act (the counter gives no time for a down)
- after, 09, four, seed 1, act cloth: 2 downs in this one act (the counter gives no time for a down)
- after, 10, alone, seed 1, act court: 4 downs in this one act (the counter gives no time for a down)
- after, 10, four, seed 4, act houses: 9 downs in this one act (the counter gives no time for a down)
- after, 11, alone, seed 2, 7:21: put at the goal in wagons
- after, 11, alone, seed 5, 7:22: put at the goal in wagons
- after, 11, alone, seed 5, 9:28: put at the goal in wagons
- after, 11, alone, seed 5, 10:28: put at the goal in bed
- after, 11, alone, seed 2, 6:28: 47 s of quiet in wagons
- after, 11, alone, seed 2, act wagons: 3 downs in this one act (the counter gives no time for a down)
- after, 11, four, seed 3, 7:32: put at the goal in wagons
- after, 11, four, seed 4, 7:05: 89 s of quiet in chase
- after, 11, four, seed 4, act wagons: 8 downs in this one act (the counter gives no time for a down)
- after, 12, alone, seed 4, 7:49: put at the goal in dark
- after, 12, alone, seed 4, 8:49: put at the goal in fire
- after, 12, alone, seed 3, 5:23: 49 s of quiet in door
- after, 12, alone, seed 5, act dark: 8 downs in this one act (the counter gives no time for a down)
- after, 12, four, seed 2, 6:24: put at the goal in dark
- after, 12, four, seed 2, 7:24: put at the goal in fire
- after, 12, four, seed 2, act dark: 5 downs in this one act (the counter gives no time for a down)

## Seconds to look at, before
- before, 09, alone, seed 1, 7:20: put at the goal in lift
- before, 09, alone, seed 8, 7:06: 64 s of quiet in lift
- before, 09, alone, seed 1, act cloth: 2 downs in this one act (the counter gives no time for a down)
- before, 09, four, seed 4, act knocking: 1 downs in this one act (the counter gives no time for a down)
- before, 10, alone, seed 1, act houses: 4 downs in this one act (the counter gives no time for a down)
- before, 10, four, seed 1, act court: 13 downs in this one act (the counter gives no time for a down)
- before, 11, alone, seed 6, act wagons: 2 downs in this one act (the counter gives no time for a down)
- before, 11, four, seed 1, 6:31: 68 s of quiet in run
- before, 11, four, seed 3, act wagons: 8 downs in this one act (the counter gives no time for a down)
- before, 12, alone, seed 3, 10:11: put at the goal in dark
- before, 12, alone, seed 8, 8:42: put at the goal in dark
- before, 12, alone, seed 8, 9:42: put at the goal in fire
- before, 12, alone, seed 8, 6:23: 49 s of quiet in door
- before, 12, alone, seed 8, act dark: 6 downs in this one act (the counter gives no time for a down)
- before, 12, four, seed 4, act dark: 6 downs in this one act (the counter gives no time for a down)

## Left out, and why
- Times of single downs: the counter gives them per act only.
- Falls apart from wounds: not in the counter.
- A count's exit code 1 means a number is outside its bar, not a crash.

Raw: `before-` and `after-<mission>-<crew>.json` (every game, every act) and `.log` (the counter's own tables, per act) beside this file.
