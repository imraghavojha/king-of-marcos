# gladiator (mission 4), tester-e

Commit 1c23a4a4 (origin/cloud/mission-4), clean checkout, four processors. Pack: core and meshes cloud-inputs-1224-1715, arba and models 1224-1145, army and vehicles 1224-0802, audio 1224-1021 (as named in tools/cloud/inputs.json; not every part is unpacked by `setup.sh --no-check`). First 8 of sha256 of assets/built/city/buildings/index.json: 6c0f61d8. The acts command is in this commit, so nothing was taken from 993f1e0f.

## Table

| bar | result |
|---|---|
| every game alone under 13:00 | MET: 11:11 to 12:21 (8 games) |
| downs in ten minutes, alone, 1 to 2.5 | MET over all games: 1.06 (10 downs); single games 0.0 to 3.2 |
| downs in ten minutes, four, 2 to 4.5 | NOT MET: 0.12 (2 downs in 4 games) |
| no game with more than two downs on the road or in Out | MET: none on the road; most in Out is 2 (four players, seed 2) |
| nobody put at the goal, everybody finishes | MET: 12 of 12 finished, nobody put at the goal |
| seven of seven see every step | by the tool's verdict NOT MET in seed 3 (look back 6 of 7); 7 of 7 in seeds 1 and 2 |
| every step above 60 % | NOT MET: thousands (runs back, shoots elsewhere, all three seeds), look back (runs back, seed 3) |

So few downs prove little: with 10 downs alone the true value can be anything from half to twice as much. With four, 2 downs are far under the bar, but the exact value is not known.

## Games alone (seeds 1 to 8)

"Act s" columns are seconds in that act.

| seed | total | finished | put at goal | restarts | Below s | The bowl s | The tower s | Out s | The road s | downs | downs/10 min (per player) | downs Road | downs Out |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 11:32 | yes | 0 | 0 | 58 | 390 | 60 | 36 | 148 | 1 | 0.9 | 0 | 0 |
| 2 | 12:14 | yes | 0 | 0 | 79 | 412 | 60 | 33 | 151 | 1 | 0.8 | 0 | 0 |
| 3 | 11:58 | yes | 0 | 0 | 50 | 415 | 60 | 47 | 146 | 0 | 0.0 | 0 | 0 |
| 4 | 12:14 | yes | 0 | 1 | 76 | 411 | 60 | 37 | 149 | 2 | 1.6 | 0 | 0 |
| 5 | 11:41 | yes | 0 | 0 | 42 | 414 | 60 | 31 | 153 | 1 | 0.9 | 0 | 0 |
| 6 | 11:11 | yes | 0 | 0 | 45 | 380 | 60 | 36 | 150 | 1 | 0.9 | 0 | 0 |
| 7 | 11:14 | yes | 0 | 0 | 57 | 374 | 60 | 36 | 147 | 0 | 0.0 | 0 | 0 |
| 8 | 12:21 | yes | 0 | 1 | 76 | 394 | 60 | 37 | 173 | 4 | 3.2 | 0 | 0 |

All 8 games: 10 downs, 1.06 in ten minutes per player.

## Games with four (seeds 1 to 4)

| seed | total | finished | put at goal | restarts | Below s | The bowl s | The tower s | Out s | The road s | downs | downs/10 min (per player) | downs Road | downs Out |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 9:28 | yes | 0 | 0 | 28 | 286 | 67 | 35 | 152 | 0 | 0.0 | 0 | 0 |
| 2 | 11:25 | yes | 0 | 0 | 27 | 351 | 60 | 80 | 167 | 2 | 0.4 | 0 | 2 |
| 3 | 8:55 | yes | 0 | 0 | 24 | 272 | 60 | 31 | 147 | 0 | 0.0 | 0 | 0 |
| 4 | 10:53 | yes | 0 | 0 | 31 | 295 | 60 | 30 | 236 | 0 | 0.0 | 0 | 0 |

All 4 games: 2 downs, 0.12 in ten minutes per player.

## Every down

Time is from the start of the game. The player number is the lab's (0 is the only player when alone).

Alone:

| seed | act | time | player | position x, y, z |
|---|---|---|---|---|
| 1 | The bowl | 6:15 | 0 | 1312, -36, -210 |
| 2 | The bowl | 5:21 | 0 | 1311, -36, -202 |
| 4 | The bowl | 7:13 | 0 | 1305, -36, -190 |
| 4 | The bowl | 7:22 | 0 | 1304, -36, -201 |
| 5 | The bowl | 5:10 | 0 | 1302, -35, -179 |
| 6 | The bowl | 2:09 | 0 | 1291, -36, -189 |
| 8 | The bowl | 2:34 | 0 | 1296, -36, -193 |
| 8 | The bowl | 6:30 | 0 | 1311, -36, -177 |
| 8 | The bowl | 6:46 | 0 | 1309, -36, -177 |
| 8 | The bowl | 7:15 | 0 | 1279, -36, -198 |

Four players:

| seed | act | time | player | position x, y, z |
|---|---|---|---|---|
| 2 | Out | 7:44 | 3 | 1361, -35, -195 |
| 2 | Out | 7:54 | 2 | 1359, -36, -194 |

## Moments: percent of each step in sight, seed 1 / 2 / 3

| kind of player | midnight | mast | tips | thousands | tunnel | look back |
|---|---|---|---|---|---|---|
| plays along | 100 / 100 / 100 | 94 / 100 / 89 | 100 / 100 / 100 | 89 / 82 / 91 | 100 / 100 / 100 | 96 / 92 / 99 |
| looks away | 100 / 100 / 100 | 70 / 70 / 70 | 100 / 100 / 100 | 77 / 77 / 77 | 100 / 100 / 100 | 65 / 65 / 65 |
| stops | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 86 / 86 / 86 | 100 / 100 / 100 | 100 / 100 / 100 |
| runs back | 100 / 100 / 100 | 100 / 76 / 97 | 96 / 81 / 99 | 0 / 0 / 0 | 100 / 100 / 100 | 70 / 86 / 48 |
| shoots elsewhere | 100 / 100 / 100 | 100 / 97 / 100 | 100 / 100 / 100 | 0 / 20 / 4 | 100 / 100 / 100 | 100 / 100 / 100 |
| goes down | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 68 / 84 / 67 | 100 / 100 / 100 | 100 / 92 / 99 |
| stays behind | 100 / 100 / 100 | 94 / 100 / 89 | 100 / 100 / 100 | 89 / 82 / 93 | 100 / 100 / 100 | 96 / 92 / 99 |
| stays behind (2nd player) | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 81 / 81 / 81 | 100 / 100 / 100 | 100 / 100 / 100 |

Steps at or below 60 %:

| step | kind of player | seed | percent in sight | the tool counts it as |
|---|---|---|---|---|
| look back | runs back | 3 | 48 % | MISSED |
| thousands | runs back | 1 | 0 % | seen (refused to look; once is allowed) |
| thousands | runs back | 2 | 0 % | seen (refused to look; once is allowed) |
| thousands | runs back | 3 | 0 % | seen (refused to look; once is allowed) |
| thousands | shoots elsewhere | 1 | 0 % | seen (refused to look; once is allowed) |
| thousands | shoots elsewhere | 2 | 20 % | seen (refused to look; once is allowed) |
| thousands | shoots elsewhere | 3 | 4 % | seen (refused to look; once is allowed) |

The tool's own bar is six of seven, with runs back allowed to miss; by that bar all three seeds say "yes", and mast and tunnel (first hit and finish) are seen by 7 of 7.

## Seconds to look at (mission 04)

Whole games (act, seed, minute:second):
- The bowl, alone, seed 8, 6:30, 6:46: two downs, then the game restarts at 6:48; another down at 7:15.
- The bowl, alone, seed 4, 7:13 and 7:22: two downs, restart at 7:24.
- The bowl, alone, seed 8, 2:34: the earliest down in that game.
- Out, four, seed 2, 7:44 (player 3) and 7:54 (player 2): the only downs with four.
- The road, four, seed 4: quiet for 42 s, beginning at 10:02.

Moments:
- The tower, seed 3, runs back, step "look back": in sight for 48 % of 8.4 s. Tick 1673 of that moments run (0:55 from its start, not a whole-game time). Drawing: gladiator-raw/picture.svg.

## Left out, and why

- No game and no seed was left out or repeated for its result. No crash.
- One run was redone for a mistake of mine: `--out` with a relative path writes into the lab's temporary copy, so the first run of the 8 solo games left no file. The rerun gave the same times and the same table (gladiator-raw/acts-04-alone-run1.log). A four-player run started the same way was stopped after a few seconds and started again.
- The acts command gives no second or player for a down. gladiator-raw/zz-downs.ts (untracked in the checkout, nothing under tools/ changed) plays the same seeds again with the same player code. For all 12 games its length, down count and downs per act equal the acts output.
- Moments have no clock time except for the one failure the tool reports.
