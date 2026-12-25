# before-balance, missions 09 to 12: "before"

Commit 0a474031. Inputs: core+meshes cloud-inputs-1224-1715, arba+models 1224-1145, audio 1224-1021, army+vehicles 1224-0802, blender 1223-1917; buildings index 6c0f61d8.
`npm run -s lab -- acts <m> --seeds 1..8 --crews 1` and `--seeds 1..4 --crews 4`, default lanes (3), one count at a time, 4 processors. All four missions done.

| mission | crew | downs in 10 min (goal): before | downs in 10 min (goal): after | games finished: before | games finished: after | restarts: before | restarts: after | put at the goal: before | put at the goal: after | minutes of a game: mean (shortest-longest): before | minutes of a game: mean (shortest-longest): after | dangerous acts: somebody attacks: before | dangerous acts: somebody attacks: after | dangerous acts: health lost a minute: before | dangerous acts: health lost a minute: after | longest quiet: s, act, seed, clock: before | longest quiet: s, act, seed, clock: after | act with most downs: before | act with most downs: after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 09 | alone | 0.32 (1 to 2.5; 3 downs) |  | 8 of 8 |  | 0 |  | 1 |  | 11:36 (10:26-13:01) |  | 11% |  | 27 |  | 64 s, lift, seed 8, 7:06 |  | cloth (2 of 3) |  |
| 09 | four | 0.13 (2 to 4.5; 2 downs) |  | 4 of 4 |  | 0 |  | 0 |  | 9:48 (8:41-10:39) |  | 2% |  | 28 |  | 16 s, drive, seed 4, 9:03 |  | knocking, cloth (1 of 2) |  |
| 10 | alone | 2.20 (1 to 2.5; 23 downs) |  | 8 of 8 |  | 5 |  | 0 |  | 13:03 (11:46-14:43) |  | 4% |  | 108 |  | 37 s, star, seed 2, 10:02 |  | houses (12 of 23) |  |
| 10 | four | 1.91 (2 to 4.5; 37 downs) |  | 4 of 4 |  | 2 |  | 0 |  | 12:06 (10:30-13:06) |  | 1% |  | 67 |  | 41 s, star, seed 3, 10:19 |  | court (28 of 37) |  |
| 11 | alone | 1.41 (1 to 2.5; 10 downs) |  | 8 of 8 |  | 3 |  | 0 |  | 8:52 (7:33-10:34) |  | 9% |  | 24 |  | 33 s, wagons, seed 5, 5:48 |  | wagons (9 of 10) |  |
| 11 | four | 1.55 (2 to 4.5; 33 downs) |  | 4 of 4 |  | 2 |  | 0 |  | 13:19 (11:49-14:27) |  | 5% |  | 22 |  | 68 s, run, seed 1, 6:31 |  | wagons (23 of 33) |  |
| 12 | alone | 2.11 (1 to 2.5; 17 downs) |  | 8 of 8 |  | 8 |  | 3 |  | 10:03 (7:25-15:10) |  | 6% |  | 28 |  | 49 s, door, seed 8, 6:23 |  | dark (15 of 17) |  |
| 12 | four | 0.82 (2 to 4.5; 11 downs) |  | 4 of 4 |  | 0 |  | 0 |  | 8:24 (7:23-10:12) |  | 5% |  | 20 |  | 43 s, door, seed 4, 6:39 |  | dark (6 of 11) |  |


**Dangerous acts** (my reading, the order names none): acts in which, in the "before" games alone, somebody attacks at least 5% of the time or a player loses at least 5 health a minute. The same list counts for four and for "after". Attack share and health lost are pooled over these acts, per player.
Note on the counter: its attack share can read 0% in an act that hurts a lot (mission 10, court: 0% attacks, 250 to 312 health a minute), so read it with the health column.
- 09: roof, knocking, lean, cloth, lift
- 10: houses, drag, court
- 11: load, chase, run, wagons, ride, gold
- 12: quiet, dark, door

**So few games prove little.** Where a row has about five downs or fewer in all, the true value can be anything from half to twice as much, or further off. The downs of each row are in brackets.

## Seconds to look at
- 09, alone, seed 1, 7:20: put at the goal in lift
- 09, alone, seed 8, 7:06: 64 s of quiet in lift
- 09, alone, seed 1, act cloth: 2 downs in this one act (the counter gives no time for a down)
- 09, four, seed 4, act knocking: 1 downs in this one act (the counter gives no time for a down)
- 10, alone, seed 1, act houses: 4 downs in this one act (the counter gives no time for a down)
- 10, four, seed 1, act court: 13 downs in this one act (the counter gives no time for a down)
- 11, alone, seed 6, act wagons: 2 downs in this one act (the counter gives no time for a down)
- 11, four, seed 1, 6:31: 68 s of quiet in run
- 11, four, seed 3, act wagons: 8 downs in this one act (the counter gives no time for a down)
- 12, alone, seed 3, 10:11: put at the goal in dark
- 12, alone, seed 8, 8:42: put at the goal in dark
- 12, alone, seed 8, 9:42: put at the goal in fire
- 12, alone, seed 8, 6:23: 49 s of quiet in door
- 12, alone, seed 8, act dark: 6 downs in this one act (the counter gives no time for a down)
- 12, four, seed 4, act dark: 6 downs in this one act (the counter gives no time for a down)

## Left out, and why
- Times of single downs: the counter gives them per act only.
- "After" columns: waiting for the order with its commit.
- A count's exit code 1 means a number is outside the bar, not a crash.

Raw: `before-<mission>-<crew>.json` (every game, every act) and `.log` (the counter's own tables, per act) beside this file.
