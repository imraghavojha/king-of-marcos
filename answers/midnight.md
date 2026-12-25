# midnight (tester-n)

## Does it hold

1. **Mission 8, ae9fe53a against abaac3e0: holds.** abaac3e0 is not clearly worse (21 downs against 22, mean length 10:27 against 10:02, both finished 8 of 8), but its act `bridge` ran longer than 60 s in 4 of 8 games against 0 of 8.
2. **Mission 4, stranger: holds.** Nobody was lost in Below, Out or The road in 5 of 6 seeds; stranger 4 was lost once, on The road.
3. **The tower: holds by the lab's rule.** Every step 7/7/7 and under 5% near the lens; but in `thousands` the lab counts two players who refused to look as seeing it (`runs back` had it in sight 0% in all three seeds).
4. **Mission 8 `death`, `fall` and mission 6: holds.** Every step is seen by 6 of 7 in at least two of three seeds; all steps are under 5% near the lens. `sparks` passes with nothing to spare (6/6/6).
5. **Mission 4, whole games: no bar.** Alone it takes 11:11 to 13:32, mean 11:58 (window 11:30 to 13:00): two games a little under, one in it, one over. Downs are very few.

Set-up: clean worktrees, `tools/cloud/setup.sh --no-check`; 4 processors; lab's default lanes, one count at a time. Packs: ae9fe53a and abaac3e0 core+meshes `cloud-inputs-1224-1715`, arba `cloud-inputs-1224-1145`; 08238fc9 all three `cloud-inputs-1224-2101`. `assets/built/city/buildings/index.json` sha256 begins `6c0f61d8` on all three.

## 1. acts 08, seeds 1-8, one player

Raw: `midnight/acts08-<commit>.txt` and `.json`. The lab exits with code 1 although the tables are complete and every game finished.

| | ae9fe53a | abaac3e0 |
|---|---|---|
| finished | 8 of 8 | 8 of 8 |
| length, shortest to longest | 8:38 to 10:51 | 8:52 to 12:19 |
| length, mean | 10:02 | 10:27 |
| downs, all eight games | 22 | 21 |
| downs in ten minutes (lab's bar 1 to 2.5) | 2.7 (too many) | 2.5 (marked too many) |
| longest quiet | 16 s, wood | 16 s, wood |
| put at the goal (all in swords) | 3 | 3 |
| restarts, all games | 9 | 8 |
| `bridge`, seconds by seed 1..8 | 39 31 31 29 41 31 37 36 | 142 73 32 41 63 38 30 105 |
| `bridge`, downs | 0 | 2 |

Length: the difference of means (25 s) is less than the scatter between seeds. Downs: with about 22 a side, only a difference of roughly half or double would show. `bridge`: 4 of 8 over 60 s against 0 of 8 is the one difference that looks like more than scatter, but eight games do not prove it.

Seconds to look at (mission 8, abaac3e0, one player; times from the start of the game, from the act lengths):

| seed | minute:second | what happens |
|---|---|---|
| 1 | 8:43 to 11:05 | `bridge` takes 142 s, one down |
| 1 | from 9:44 | 10 s quiet inside `bridge` |
| 8 | 10:20 to 12:05 | `bridge` takes 105 s; 13 s quiet from 9:51 (lab's clock) |
| 2 | 10:11 to 11:24 | `bridge` takes 73 s |
| 2 | 6:08 | swords: player put at the goal (both commits) |

## 2. 04 --who stranger --seeds 6 (08238fc9)

The first run stopped at the lab's default time budget after 2 strangers ("No time for 4 more"); it is kept as `midnight/stranger04-first-cut-short.txt`. The count is from the second run with `--budget 3000`, all 6 seeds (seeds 1 and 2 came out identical). Raw: `midnight/stranger04.txt`, `stranger04-LAB.md`.

"alone" = got through without the marker; time = length of the act.

| seed | Below | The bowl (not in bar) | The tower (not in bar) | Out | The road |
|---|---|---|---|---|---|
| 1 | alone 2:11 | alone 6:26 | alone 1:01 | alone 1:53 | alone 3:16 |
| 2 | alone 1:56 | alone 8:02 | alone 2:44 | alone 1:25 | alone 4:00 |
| 3 | alone 1:58 | alone 5:15 | alone 2:45 | alone 1:18 | alone 2:47 |
| 4 | alone 2:17 | alone 7:08 | alone 2:36 | alone 0:46 | **NOT alone 6:21** |
| 5 | alone 2:22 | alone 6:31 | alone 1:08 | alone 1:16 | alone 2:20 |
| 6 | alone 1:39 | alone 7:26 | alone 1:40 | alone 0:46 | alone 3:06 |

Seconds to look at (mission 4, seed 4, stranger; game clock):

| minute:second | coordinates x, y, z | what happens |
|---|---|---|
| 12:47 | | The road begins |
| 15:40 to 17:30 | wanders x 1394..1474, z -255..-350 | back and forth, not closing in |
| 17:40 to 18:10 | 1394,-37,-231 / 1379,-36,-232 / 1374,-36,-245 | farthest west |
| 18:20 | 1402,-37,-256 | declared lost: 81 s no nearer, 110 m still to go |

The lab's words: followed light `road/1/fire` 7 times, light `road/0/fire` 6 times, light `road/1/light` 6 times; at the goal there is no light, nobody looks there and no voice comes from there. Positions are from replaying the recording (replay matched every fingerprint). Files: `midnight/stranger4-lost.svg`, `stranger4-meta.json`, `stranger4-recording.json`.

## 3. moments 04 --draw --seeds 3, "The tower" (08238fc9)

Raw: `midnight/moments04.txt` (every kind of player, every seed, with the share of time in sight).

| step | seen by, of 7 (seed 1/2/3) | within 1.5 m of the lens (seed 1/2/3) | step was there |
|---|---|---|---|
| midnight | 7/7/7 | 0/0/0% | 100% |
| mast | 7/7/7 | 0/0/0% | 95% |
| tips | 7/7/7 | 0/0/0% | 99% |
| thousands | 7/7/7 | 1/1/0% | 74% |
| tunnel | 7/7/7 | 1/1/1% | 100% |
| look back | 7/7/7 | 0/0/0% | 95% |

"Seen" in the lab's sense allows each refusing player one lost step. In `thousands` this was used by `runs back` and `shoots elsewhere` in all three seeds: in sight 0/0/0% and 0/19/5%. Counted without that allowance `thousands` would be lower than 7 in every seed.

## 4. moments 08 and moments 06, --draw --seeds 3 (08238fc9)

Raw: `midnight/moments08.txt`, `moments06.txt`.

| mission, act | step | seen by, of 7 (seed 1/2/3) | within 1.5 m of the lens (seed 1/2/3) | step was there |
|---|---|---|---|---|
| 08 death | king | 6/7/7 | 0/0/0% | 93% |
| 08 death | first | 7/6/7 | 0/0/0% | 94% |
| 08 death | second | 7/6/6 | 1/1/1% | 93% |
| 08 death | fall | 7/7/6 | 0/1/0% | 91% |
| 08 death | cut | 6/7/5 | 1/2/1% | 87% |
| 08 death | rise | 7/7/7 | 0/0/0% | 88% |
| 08 death | theirs | 7/7/7 | 0/0/0% | 95% |
| 08 fall | sparks | 6/6/6 | 0/0/0% | 89% |
| 08 fall | mast | 7/7/6 | 0/0/0% | 81% |
| 08 fall | trees | 7/7/7 | 0/0/0% | 87% |
| 08 fall | castle | 7/7/7 | 1/0/0% | 87% |
| 08 fall | grid | 7/7/7 | 0/0/0% | 90% |
| 08 fall | look back | 7/7/7 | 0/0/0% | 96% |
| 06 | brake | 7/7/6 | 0/0/0% | 92% |
| 06 | snaps | 7/7/7 | 1/1/5% | 99% |
| 06 | drops | 7/7/6 | 0/0/0% | 88% |
| 06 | runs | 7/7/7 | 0/1/0% | 90% |
| 06 | shuts | 7/7/7 | 0/0/0% | 96% |
| 06 | quiet | 7/7/7 | 0/0/0% | 93% |

In `death`, seed 3, `shoots elsewhere` was never played to `second`, `fall` and `cut`.
Refusals counted as seen (lab's rule): `death` rise (seed 2: runs back, shoots elsewhere), first (seed 3: shoots elsewhere); `fall` trees (seed 1), castle (seed 2, both), mast (seed 3); 06 runs (seed 1, both), quiet (seed 2), drops (seed 3, both).

Seconds to look at (times are the lab's own clock for that game, which starts shortly before the moment):

| mission, act | seed | minute:second | what happens |
|---|---|---|---|
| 08 fall | 1, 2, 3 | 0:14 | `runs back` has `sparks` in sight only 43 to 49% of about 13 s (needs more than 50%) |
| 08 fall | 3 | 0:26 | `runs back`: `mast` in sight 1% of 14.9 s |
| 08 death | 1 | 0:16 / 0:42 | `runs back` misses `king` (18%) / `cut` (2%) |
| 08 death | 2 | 0:23 / 0:26 | `runs back` misses `first` (48%) / `shoots elsewhere` misses `second` (42%) |
| 08 death | 3 | 0:44 | `runs back` misses `cut` (45%) |
| 06 | 3 | 1:19 | `goes down`: after the fall in `brake`, `drops` in sight 47% of 10.2 s |
| 06 | 3 | 1:44 | `stays behind`: first player has `brake` (first hit) in sight 17% of 8.6 s |

## 5. acts 04, seeds 1-4, crews 1 and 4 (08238fc9)

Raw: `midnight/acts04-08238fc9.txt` and `.json`. All 8 games finished.

| length | seed 1 | seed 2 | seed 3 | seed 4 | mean |
|---|---|---|---|---|---|
| alone | 11:11 | 11:29 | 11:38 (helped) | 13:32 (helped) | 11:58 |
| 4 players | 9:08 | 10:11 | 10:11 (helped) | 10:20 | 9:58 |

"helped" = put at the goal once in The bowl because he got no further for two minutes (alone seed 3 at 7:46, seed 4 at 8:39; 4 players seed 3 at 5:46). One restart, alone seed 2.

| act | alone: length | downs in 10 min | downs (count) | longest quiet | 4 players: length | downs in 10 min | downs (count) | longest quiet |
|---|---|---|---|---|---|---|---|---|
| Below | 0:47 to 1:22 | 0.0 | 0 | 21 s, seed 2 at 0:48 | 0:26 to 1:01 | 0.0 | 0 | 11 s, seed 1 at 0:23 |
| The bowl | 6:05 to 7:32 | 0.7 | 2 | 9 s, seed 1 at 5:46 | 4:13 to 5:45 | 0.6 | 4 | 5 s, seed 1 at 2:13 |
| The tower | 1:00 | 0.0 | 0 | 16 s, seed 3 at 7:48 | 1:00 to 1:07 | 0.0 | 0 | 16 s, seed 2 at 6:12 |
| Out | 0:28 to 1:23 | 0.0 | 0 | 8 s, seed 1 at 8:21 | 0:25 to 0:35 | 0.0 | 0 | 7 s, seed 1 at 6:22 |
| The road | 2:12 to 2:22 | 0.0 | 0 | 22 s, seed 4 at 11:43 | 2:19 to 2:31 | 0.0 | 0 | 29 s, seed 2 at 8:18 |
| whole | | 0.4 (lab's bar 1 to 2.5: too few) | 2 | | | 0.3 (bar 2 to 4.5: too few) | 4 | |

With 2 and 4 downs in all, the true rate can easily be half or twice as much.

Seconds to look at (mission 4):

| players, seed | minute:second | what happens |
|---|---|---|
| 4, seed 2 | 8:18 | The road: 29 s with nothing happening |
| alone, seed 4 | 11:43 | The road: 22 s quiet |
| alone, seed 2 | 0:48 | Below: 21 s quiet |
| alone, seed 4 | 8:39 | The bowl: stuck two minutes, put at the goal |
| alone, seed 3 | 7:46 | The bowl: the same |
| 4, seed 3 | 5:46 | The bowl: the same; 3 downs in this act |

## Left out

- No films or pictures from the real game; `--draw` counts only what the simulation knows, so ropes, smoke, dust or flags that hide the view are not counted.
- Order 2: the first, cut-short run is kept but not used for the count.
- No tests or type checks were run (`setup.sh --no-check`); none were ordered.
