# trial-01-16 (commit 08238fc9)

- **Order 1 (moments 01): holds.** Every step is seen by 6 of 7 in two of three seeds, `wing` included (7/7/6). But `quiet`, the finish, is 6/5/6, and the lab's own line "nobody may miss the finish" says MISSED.
- **Order 2 (acts 01): does not hold.** All 12 games finish, but with four players somebody was put at the goal twice (before: 5 times). The acts counter checks no rules; a separate check (`npm run lab -- 01`) lists three broken ones.
- **Order 3 (16 `wall`): does not hold.** Alone: 5.2 downs in ten minutes (bar 1 to 3) and a quiet of 10 s or less in only 3 of 6 games. Four: 1.6 downs (bar 2 to 4). Near and health hold.
- **Order 4 (moments 16, `breach`), recounted on ea02b9baa: does not hold, by one miss of the finish.** Six of seven now see every step in every seed (`light` 7/6/6) and every step is under 5 % near the lens, but runs back misses the finish `turns` in seed 2 (38 % in sight). On 08238fc9 (below) it was 7/5/6 and `hand` 4/8/6 %.

Checkout: clean worktree of 08238fc9, one folder; packs cloud-inputs-1224-2101 (core, meshes, arba, audio; models from 1224-1145, army from 1224-0802); md5sum of buildings/index.json 1bb26d05 (sha256sum 95284147). Machine: 4 processors.

## Order 1: `moments 01 --draw --seeds 3`

Players (of 7) who saw the step, seeds 1/2/3:

| step | corner | front | slab | lot | wing | quiet |
|---|---|---|---|---|---|---|
| saw it | 7/7/7 | 7/7/7 | 7/7/6 | 7/7/7 | 7/7/6 | 6/5/6 |

`wing`, share of its time in sight (more than half is needed):

| player | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| runs back (before: 41 %) | 51 % | 99 % | **44 %** |
| shoots elsewhere (before: 46 %) | 65 % | 0 %, counted as allowed refusal | 66 % |

The step does not fail, so I did not trace it second by second.

All misses of `quiet` (share of its 9.0 s in sight): runs back 47 % / 22 % / 10 % (seeds 1/2/3), shoots elsewhere 39 % (seed 2).

Near the lens: under 5 % in every step.

## Order 2: `acts 01`, seeds 1-8 alone, seeds 1-4 with four

| | alone (8 games) | four (4 games) |
|---|---|---|
| finished | 8 of 8 | 4 of 4 |
| put at the goal | 0 | **2** (seeds 2 and 4) |
| minutes | 8:21 to 11:49 (501 to 709 s) | 7:52 to 8:17 (472 to 497 s) |
| downs, all games | 5 | 18 |
| downs in ten minutes (before: 0.7 / 2.0) | 0.6 (lab's bar 1 to 2.5) | 1.4 (lab's bar 2 to 4.5) |
| longest quiet | 38 s, `home`, seed 2 at 1:43 (also seed 7 at 1:41) | 42 s, `home`, seed 3 at 1:55 |

Five downs alone prove little: the true value can be half to twice as much.

| act | alone: length, longest quiet, downs/10 min | four: length, longest quiet, downs/10 min |
|---|---|---|
| home | 1:14-2:21, 38 s, 0.0 | 1:06-2:49, 42 s, 0.0 |
| run | 1:16-1:37, 29 s, 0.0 | 1:23-1:30, 22 s, 0.0 |
| armed | 2:07-4:39, 9 s, 1.6 | 1:35-3:19, 1 s, 2.1 |
| truck | 0:51-1:30, 9 s, 0.0 | 0:17-0:49, 6 s, 1.2 |
| drive | 1:23-2:37, 7 s, 0.7 | 1:27-1:47, 3 s, 3.1 |
| overpass | 0:06-0:25, 24 s, 0.0 | 0:06-0:07, 5 s, 0.0 |

### Where somebody hangs
Both times at the **end of `armed`**, not in `truck` as the lab's line says (the act changes in the same second). Replayed both games with positions.
A player **without** the cables reaches the truck (3622, -376); whoever holds them does not come within 9 m, so the act waits. The lab puts all
four at the goal when nobody has come closer than the best so far for two minutes.
- seed 2: player 2 is within 13 m of the truck from about 3:20 to 3:50, then walks off (40 to 100 m). Cables: player 1, later also 3; sampled, they come no nearer than 28 m (at 5:31). Put at the goal at 5:33.
- seed 4: a player without cables is at the truck from about 3:50 to 5:00, and again around 5:20. Cables: player 3 (up to 115 m away, at times with 5 to 10 health), later also player 1; sampled, they come no nearer than 18 m. Put at the goal at 5:50.

This is a bot's behaviour meeting the rule "a carrier within 9 m of the truck" (`content/missions/01-quiet-hours/index.ts`, `carried`). I do not say whether people would do the same.
Nobody was seen hanging on the apartment floors, landings or doorsteps in these two games; I did not trace the other ten.

### Rules (extra, not in the order's command)
`npm run lab -- 01 --budget 480` (the short check of docs/TESTERS.md; default seeds). 20 of up to 43 games ran in 506 s, 19 finished; **no time for 23**, so this check is half done.

| rule | act | when | what |
|---|---|---|---|
| stranger lost | run | 8:45, stranger 1 | 243 s without getting nearer, 198 m to go, at (3741, -38, -339) |
| stranger lost | armed | 23:20, stranger 1 | 243 s without getting nearer, 79 m to go, at (3574, -32, -346) |
| snapshot | overpass | 9:55, wanderer 1 | 40 KB/s for one player, 40 are allowed, at (2591, -25, -442) |

"Stranger" is a bot that does not look at the marker. Stranger 2 found the way in all 6 acts.

## Order 3: mission 16, act `wall`, seeds 1-6
Script: `tools/lab/zz-wall.sh` and `.ts` from origin/cloud/mission-16 (not in the commit), run as its own node command, one output file a game, 4 side by side.
`ONLY=wall` stops when the act ends, so all numbers are of this act alone, and its lines carry no "finished" and no whole-game downs; all 12 games left the act. `wallsum.py` needs those two fields, so I used the same sums without them. "Quiet 10 s" read as 10 s or less.

| seed | alone: length, near, hurt/min, downs (per 10 min), quiet | four: length, near, hurt/min, downs (per 10 min), quiet |
|---|---|---|
| 1 | 327 s, 71 %, 65, 4 (7.5), 10 s | 176 s, 64 %, 18, 1 (0.9), 9 s |
| 2 | 400 s, 76 %, 48, 4 (6.1), **20 s** | 183 s, 70 %, 25, 2 (1.7), 9 s |
| 3 | 424 s, 80 %, 73, 6 (8.7), 9 s | 183 s, 56 %, 29, 2 (1.7), 9 s |
| 4 | 256 s, 75 %, 41, 2 (4.8), **12 s** | 177 s, 66 %, 22, 1 (0.9), 9 s |
| 5 | 167 s, 52 %, 24, 0 (0.0), **13 s** | 288 s, 69 %, 29, 5 (2.7), 9 s |
| 6 | 279 s, 75 %, 34, 2 (4.4), 7 s | 209 s, 71 %, 24, 2 (1.5), 9 s |

| mean of six | alone | bar | four | bar |
|---|---|---|---|---|
| near | 71 % | about 60 % or more: holds | 66 % | holds |
| health a minute | 48 | 40 to 80: holds (seeds 5 and 6 below) | 25 | none given |
| downs in ten minutes | **5.2** (pooled 5.9; 18 downs) | 1 to 3: fails | **1.6** (pooled 1.7; 13 downs) | 2 to 4: fails |
| quiet of 10 s or less | **3 of 6** | 5 of 6: fails | 6 of 6 | holds |

With 18 and 13 downs the true values can easily be a third higher or lower.

## Order 4: `moments 16 --draw --seeds 3`, act `breach`

Players (of 7) who saw the step, seeds 1/2/3:

| light | goes | silence | meet | crush | hand | hold | turns | look |
|---|---|---|---|---|---|---|---|---|
| **7/5/6** | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 |

"Six of seven see every step" I read as in every seed: `light` fails in seed 2. Read as two of three seeds, the count would pass, but the lab's own verdict is still NO, because others than the impatient player miss it in seeds 2 and 3.

Misses of `light` (more than half of its time in sight is needed): shoots elsewhere 4 % (seed 2), goes down 50 % after the fall (seed 2), stays behind 44 % (seed 3).

Near the lens (share of a step's pictures, seeds 1/2/3): light 1/1/2, goes 0/0/0, silence 0/1/0, meet 2/0/2, crush 2/1/1, **hand 4/8/6**, hold 0/1/1, turns 0/1/0, look 3/5/2 %.
`hand`: the railing of house 5393 (quad-grounds), mostly panel 271, storey 0, met at (-317.8, -6.4, 43.4); worst for looks away (15 %) and goes down (13 %).
`look` reaches 5 % in seed 2 (rounded); the lab does not count it as over.

## Order 4 again, on ea02b9baa (this is the one that counts)

Fresh worktree of ea02b9baa, one folder, same packs, md5sum of buildings/index.json 1bb26d05. Same command: `moments 16 --draw --seeds 3`.

Players (of 7) who saw the step, seeds 1/2/3:

| light | goes | silence | meet | crush | hand | hold | turns | look |
|---|---|---|---|---|---|---|---|---|
| 7/6/6 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/**6**/7 | 7/7/7 |

| bar | result |
|---|---|
| six of seven see every step | holds, in every seed |
| nobody misses the first hit (`goes`) and the finish (`turns`) | **fails**: runs back, seed 2, `turns` 38 % of 9.1 s (more than half is needed); on 08238fc9 nobody missed it, seed 2 was 62 % |
| less than 5 % near the lens in every step | holds: light 1/1/1, goes 0/0/0, silence 0/1/0, meet 2/1/2, crush 1/1/3, hand 4/2/4, hold 1/1/1, turns 0/0/0, look 2/2/2 % |

The lab's own verdict is still NO, because others than the impatient player miss `light`: shoots elsewhere 4 % (seed 2) and stays behind 44 % (seed 3). `goes down` in seed 2 has 50 % in `light` and now counts as seen (before: 50 %, counted as a miss).

Seconds to look at (from the start of the lab's recording to where the miss ends): seed 2, 1:36, runs back, `turns`; seed 2, 0:24, shoots elsewhere, `light`; seed 3, 0:20, stays behind, `light`.
Three seeds are few: one miss decides the finish bar.

## Seconds to look at
Mission 01, act `run`; the time is where the lab's recording of the miss ends.
- seed 3, 0:55, runs back: `slab` only 38 % in sight
- seed 3, 1:21, runs back: `wing` only 44 %
- seed 2, 1:34, runs back: `quiet` only 22 %
- seed 1, 1:59, runs back: `quiet` only 47 %
- act `armed`, four players: seed 2, 3:40 to 5:33, and seed 4, 3:50 to 5:50: the act waits for whoever holds the cables
- act `home`: seed 3 (four) 1:55, seed 2 (alone) 1:43: 42 s and 38 s with nothing
- mission 16, `wall`, alone: seed 2, 1:38, 20 s of quiet; seed 5, 2:07, 13 s; seed 4, 1:38, 12 s
- mission 16, `wall`, alone: seed 3 has the most downs (6 in 7 minutes); the script does not say when they happen
- mission 16, `breach` (time from the start of the lab's recording to where the miss ends): seed 2, 0:13, goes down, `light` 50 %; seed 2, 0:24, shoots elsewhere, `light` 4 %; seed 3, 0:20, stays behind, `light` 44 %
- mission 16, `breach`, seed 2, 0:48, goes down: the railing hides what matters in `hand` (player near x -315)

## Left out
Nothing. Three seeds are few: one player more or less changes 6/5/6 to a pass or a fail of a seed.
