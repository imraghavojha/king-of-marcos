# before-balance

| mission | crew (games) | goal for downs | downs/10 min: before | after | finished: before | after | restarts: before | after | put at goal: before | after | minutes a game: before | after | attacks, dangerous acts: before | after | health lost/min, dangerous acts: before | after | longest quiet: before | after | most downs: before | after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 05 | alone (8) | 0.8 to 1.5 | 0.00 (0 downs) | 0.00 (0 downs) | 8 of 8 | 8 of 8 | 0 | 0 | 0 | 0 | 11:28 (10:35 to 12:34) | 11:28 (10:35 to 12:34) | 2.8% | 2.8% | 8.3 | 8.3 | 58 s, ride | 58 s, ride | none | none |
| 05 | four (4) | 2 to 4.5 | 0.34 (5 downs) | 0.34 (5 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 9:15 (8:45 to 9:35) | 9:15 (8:45 to 9:35) | 3.2% | 3.1% | 12.3 | 12.4 | 29 s, reeds | 29 s, reeds | ride (5 of 5) | ride (5 of 5) |
| 06 | alone (8) | 0.8 to 1.5 | 0.12 (1 downs) | 0.00 (0 downs) | 8 of 8 | 8 of 8 | 0 | 0 | 0 | 1 (missing 1) | 10:47 (10:03 to 11:29) | 11:15 (10:08 to 13:10) | 8.2% | 9.2% | 14.2 | 17.0 | 25 s, ready | 116 s, missing | keys (1 of 1) | none |
| 06 | four (4) | 2 to 4.5 | 0.00 (0 downs) | 0.13 (2 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 9:17 (8:42 to 10:05) | 9:19 (9:04 to 9:52) | 3.3% | 3.5% | 5.2 | 5.1 | 41 s, star | 29 s, star | none | ready, board (1 of 2) |
| 07 | alone (8) | 1 to 2.5 | 1.68 (20 downs) | 2.02 (27 downs) | 8 of 8 | 8 of 8 | 5 | 9 | 1 (dam 1) | 4 (water 1, dam 2, drum 1) | 14:54 (12:18 to 18:36) | 16:41 (12:23 to 21:16) | 15.1% | 14.0% | 25.9 | 28.6 | 101 s, water | 67 s, water | dam (9 of 20) | dam (14 of 27) |
| 07 | four (4) | 2 to 4.5 | 0.40 (8 downs) | 0.45 (9 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 12:22 (10:51 to 14:18) | 12:35 (11:27 to 13:35) | 4.2% | 3.3% | 12.9 | 10.7 | 24 s, lake | 94 s, lake | lake (4 of 8) | drift (6 of 9) |
| 08 | alone (8) | 1 to 2.5 | 1.57 (12 downs) | 1.72 (14 downs) | 8 of 8 | 8 of 8 | 4 | 6 | 1 (swords 1) | 2 (page 2) | 9:33 (8:43 to 11:03) | 10:11 (8:52 to 11:19) | 14.9% | 13.8% | 36.6 | 39.4 | 16 s, wood | 26 s, bridge | swords (12 of 12) | swords (10 of 14) |
| 08 | four (4) | 2 to 4.5 | 2.17 (31 downs) | 1.59 (22 downs) | 4 of 4 | 4 of 4 | 1 | 1 | 0 | 0 | 8:56 (8:09 to 9:29) | 8:38 (8:21 to 9:01) | 12.7% | 11.6% | 34.8 | 28.7 | 16 s, wood | 16 s, wood | herald (15 of 31) | swords (10 of 22) |

- 05 alone: downs 0.00 outside 0.8 to 1.5 (before 0.00, was outside too).
- 05 four: downs 0.34 outside 2 to 4.5 (before 0.34, was outside too).
- 06 alone: downs 0.00 outside 0.8 to 1.5 (before 0.12, was outside too); put at the goal 1, before 0.
- 06 four: downs 0.13 outside 2 to 4.5 (before 0.00, was outside too).
- 07 alone: restarts 9, before 5; put at the goal 4, before 1.
- 07 four: downs 0.45 outside 2 to 4.5 (before 0.40, was outside too).
- 08 alone: restarts 6, before 4; put at the goal 2, before 1.
- 08 four: downs 1.59 outside 2 to 4.5 (before 2.17, was inside).

Before is commit 0a474031, after is a06459f2 (four commits on top of it; the three in between change only STATUS.md and docs). `npm run -s lab -- acts <m>` with the order's seeds, default lanes, one count at a time on 4 processors. Raw files: `before-` and `after-<mission>-<crew>.json` and `.log` here. Both checkouts used the same packs. Pack: core and meshes cloud-inputs-1224-1715, arba and models 1224-1145, army and vehicles 1224-0802, audio 1224-1021; buildings index 6c0f61d8.

Readings I took (the order does not define them):
- "Dangerous acts": acts losing 5 or more health a minute, alone or with four, in these before games. The same list is used for after: 05: lake, sky, house, reeds, ride, call; 06: yard, doors, keys, out, board, dark; 07: rain, bed, dam, drum, water, tide, lake, drift; 08: wardrobe, storm, wood, battle, swords, death, herald, fall, bridge.
- Goals as in the second order: missions 05 and 06 alone 0.8 to 1.5.
- Falls apart from wounds: the counter does not give it (a down carries no cause), so downs include both.
- Longest quiet leaves out the `end` rows, as the lab's own table does.

Games whose counted numbers are exactly the same before and after (every act row): 05 alone 8 of 8, 05 four 2 of 4, 06 alone 0 of 8, 06 four 0 of 4, 07 alone 0 of 8, 07 four 0 of 4, 08 alone 0 of 8, 08 four 0 of 4.

## Seconds to look at

- before: 05, ride, seed 6, 8:24 (alone): 58 s with no enemy near, no wound and nothing new
- before: 05, reeds, seed 4, 6:41 (four): 29 s with no enemy near, no wound and nothing new
- before: 06, ready, seed 5, 5:08 (alone): 25 s with no enemy near, no wound and nothing new
- before: 06, star, seed 2, 9:18 (four): 41 s with no enemy near, no wound and nothing new
- before: 07, water, seed 8, 4:31 (alone): 101 s with no enemy near, no wound and nothing new
- before: 07, dam, seed 3, 6:24 (alone): the player is put at the goal
- before: 07, lake, seed 4, 8:43 (four): 24 s with no enemy near, no wound and nothing new
- before: 08, wood, seed 6, 2:56 (alone): 16 s with no enemy near, no wound and nothing new
- before: 08, swords, seed 6, 6:08 (alone): the player is put at the goal
- before: 08, wood, seed 3, 2:29 (four): 16 s with no enemy near, no wound and nothing new
- after: 05, ride, seed 6, 8:24 (alone): 58 s with no enemy near, no wound and nothing new
- after: 05, reeds, seed 4, 6:41 (four): 29 s with no enemy near, no wound and nothing new
- after: 06, missing, seed 2, 4:32 (alone): 116 s with no enemy near, no wound and nothing new
- after: 06, missing, seed 2, 6:28 (alone): the player is put at the goal
- after: 06, star, seed 3, 8:40 (four): 29 s with no enemy near, no wound and nothing new
- after: 07, water, seed 3, 8:16 (alone): 67 s with no enemy near, no wound and nothing new
- after: 07, water, seed 1, 8:28 (alone): the player is put at the goal
- after: 07, dam, seed 5, 4:33 (alone): the player is put at the goal
- after: 07, dam, seed 7, 6:12 (alone): the player is put at the goal
- after: 07, drum, seed 7, 10:54 (alone): the player is put at the goal
- after: 07, lake, seed 1, 7:02 (four): 94 s with no enemy near, no wound and nothing new
- after: 08, bridge, seed 7, 9:30 (alone): 26 s with no enemy near, no wound and nothing new
- after: 08, page, seed 1, 10:24 (alone): the player is put at the goal
- after: 08, page, seed 5, 10:49 (alone): the player is put at the goal
- after: 08, wood, seed 3, 2:29 (four): 16 s with no enemy near, no wound and nothing new

## Left out, and how much this proves

No game is left out or repeated. Eight games alone and four with four players are few: where a row has about five downs or fewer in all, the true value can be anything from half to twice as much, or further with fewer. The downs have no minute:second in the raw file, so none are listed above.
