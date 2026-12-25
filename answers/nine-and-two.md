# nine-and-two (bd50054f)

**09 alone holds (1.1 downs in ten minutes, 8 of 8 finish, no act over ten). With two players all 12 games finish, but only mission 12 holds: 13 puts somebody at the goal 5 times, and 08 does once and has more downs (3.0) than alone (1.7) or with four (1.8).**

09 rests on 10 downs, all in seeds 1 and 2; the other six games have none.

## Part 1: mission 09 alone, seeds 1 to 8

"before" 0a474031 and "ten metres" c238ac1e as in the order; "after" a06459f2 (the one with the loop) beside them. Alone, bd50054f plays by a06459f2's rule (no 10 m) plus the repair. "ten metres" also had the 10 m rule. The lab's player is the same in all four (no change in tools/lab/person.ts, curve.ts, acts.ts).

| | before | after (bug) | ten metres | now |
|---|---|---|---|---|
| downs in ten minutes | 0.32 (3) | 9.55 (102) | 0.23 (2) | **1.1 (10)** |
| finished | 8 of 8 | 7 of 8 | 8 of 8 | 8 of 8 |
| restarts | 0 | 94 | 0 | 2 |
| put at the goal | 1 | 2 | 1 | 2 |
| minutes | 10:26-13:01 | 10:34-25:00 | 9:58-12:26 | 10:31-15:52 |

Downs by act, all eight games together (in brackets: the most in one game):

| act | before | after | ten metres | now |
|---|---|---|---|---|
| roof | 0 | 2 (2) | 0 | 2 (2) |
| cloth | 2 (2) | 95 (92) | 2 (2) | 3 (2) |
| lift | 1 (1) | 1 (1) | 0 | 1 (1) |
| saws | 0 | 4 (4) | 0 | 4 (4) |
| other acts | 0 | 0 | 0 | 0 |

With 10 downs the true value can lie well off 1.1 either way, and 1.1 is just above the lower edge: one down fewer would read about 1.0. Next to "ten metres" (2 downs) too little to say more than "more".

Seconds to look at (09 alone, whole-game time):
- seed 1, 7:20: put at the goal in lift
- seed 1, 13:34: put at the goal in saws (4 downs in that act); the game takes 15:52
- seed 8, 6:34: 29 s of quiet in lift (longest of all)
- seed 2, act roof: 2 downs

## Part 2: two players, seeds 1 to 4

Alone and four are older counts under the rules bd50054f has for that crew, same packs, same lab player: alone = a06459f2 (no 10 m; 8 games; tester-g, -h, -e "after"), four = "ten metres" c238ac1e (10 m; 4 games; tester-s, -t, -u). Of src/ and content/, only drive.ts, front.ts (the 10 m) and mission 9's lean.ts differ between a06459f2 and bd50054f. Downs in ten minutes of one player; in brackets the number of downs.

| mission | alone | **two** | four | two between alone and four? | all finish | put at the goal (two) |
|---|---|---|---|---|---|---|
| 08 | 1.72 (14) | **3.00 (24)** | 1.84 (26) | **no: above both**, by 1.16 over four | 4 of 4 | **1:** seed 1 |
| 12 | 2.22 (18) | **0.43 (3)** | 0.42 (5) | yes, at the four end | 4 of 4 | nobody |
| 13 | 1.16 (8) | **1.49 (14)** | 2.45 (49) | yes | 4 of 4 | **5:** seeds 1 and 4 |

How little this proves: mission 12 with two is 3 downs, so anything from half to twice 0.43 or further. 4 games a mission; 08's 24 downs make "more than the others" likely, not certain.

For comparison, alone and four under the other rule: with the 10 m, alone 08 1.92, 12 0.59, 13 0.84; without it, four 08 1.59, 12 0.94, 13 2.98. 08 with two is above all of these.

| mission, two players | minutes | downs by act (four games together) | restarts | longest quiet |
|---|---|---|---|---|
| 08 | 9:12-11:06 | herald 13 (6.6 in ten minutes of the act), swords 7 (7.9), bridge 3, fall 1 | 6 | 16 s, wood, seed 3 |
| 12 | 7:11-9:57 | quiet 1, dark 1, door 1 | 0 | 46 s, door, seed 4 |
| 13 | 9:24-13:52 | out 7, tower 6, queue 1 | 4 | 30 s, out, seed 2 |

### Seconds to look at (two players, whole-game time)

- 08, seed 1, 9:05: put at the goal in herald (5 downs in that game, all in herald)
- 08, seed 4, act herald: 4 downs
- 12, seed 4, 4:00: 46 s of quiet in door
- 13, seed 1, 7:10: put at the goal in tower; 8:10: in out
- 13, seed 4, 6:59: put at the goal in tower; 12:02: in out; 13:02: in counted
- 13, seed 2, act out: 5 downs; 11:46: 30 s of quiet there

## Left out, and why

- Times of single downs, and falls apart from wounds: the counter gives downs per act only.
- No rules check: not ordered.
- No game was left out or repeated, and none crashed. A count's exit code 1 means a number is outside the counter's own bar.

Run on: packs core+meshes 1224-1715, arba+models 1224-1145, audio 1224-1021, army+vehicles 1224-0802; buildings index 6c0f61d8; 4 processors, default lanes, one count at a time. Raw: nine-and-two-{09-1,two}.{json,txt}.
