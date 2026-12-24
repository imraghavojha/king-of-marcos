state: ready
step: net11: trial ea9eb35b, mission 01 finished; seed 2 of 02 and 03 pushed. Open: why 01 with four, seed 3, did not end with the repair of the guards

**NOTHING OF MINE IS MISSING IN BUILD** (checked against 552917bc: groups, their tests and `tools/lab/crew.ts` are the same there, and `ready.patch` is in). **Open is only `src/sim/groups/patches/stones.patch`:** it lies in build, is not applied, and still fits.

## Measured: mission 01 of the commit for the first players (trial, ea9eb35b, `net11/`)
**Does anything speak against putting it in front of players tonight? No: in mission 01 nothing on the line does, at 80 or at 150 ms.** Both games ran to the end, no error, no jump, nothing the players are told got lost or came late.

Four players, seed 1, `tests/net/evening.ts 01-quiet-hours --tour 30 --pulls --steps --jerks`, clean checkout. Per player and minute; at the wheel counted in full. *old* is the old walk on 552917bc, 558fd3ea the walk alone (all three from `net9/`).

| ping | >5 cm/min | | | | >30 cm/min | | | | jerks/min on foot | | | | jumps | | | | at the wheel, >5 cm, >30 cm | | | | KB/s, top 5 s | | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | old | ec0bb15b | 558fd3ea | **ea9eb35b** | old | ec0bb15b | 558fd3ea | **ea9eb35b** | old | ec0bb15b | 558fd3ea | **ea9eb35b** | old | ec0bb15b | 558fd3ea | **ea9eb35b** | old | ec0bb15b | 558fd3ea | **ea9eb35b** | old | ec0bb15b | 558fd3ea | **ea9eb35b** |
| 80 | 2.5 | 6.3 | 2.7 | **4.5** | 0.64 | 1 | 0.36 | **0.82** | 1.3 | 1.1 | 0.8 | **2** | 0 | 0 | 0 | **0** | 1, 1 | 31, 4 | 8, 1 | **29, 5** | 11.6, 21.2 | 13.3, 22.7 | 12.8, 21.5 | **13.5, 23.1** |
| 150 | 3.6 | 2.9 | 3.7 | **4.1** | 1.43 | 0.57 | 0.96 | **0.96** | 2.5 | 1.4 | 0.9 | **1.8** | 0 | 0 | 0 | **0** | 5, 1 | 17, 4 | 16, 4 | **17, 3** | 12.1, 22 | 12.8, 22.2 | 13.8, 21.1 | **13.6, 21.6** |

- **80 ms:** between the walk alone and ec0bb15b in corrections. **150 ms:** the most over 5 cm of the four (4.1), over 30 cm the same as the walk alone.
- **More jerks on foot than both newer versions:** 2.0 a minute at 80 ms (ec0bb15b 1.1, the walk alone 0.8), 1.8 at 150 ms (1.4, 0.9). The old walk had 1.3 and 2.5.
- Off the wheel no correction is over 1 m: the worst is 0.53 m at 80 ms (`over`, second 22) and 0.69 m at 150 ms (`overpass`, second 4, beside a vehicle). ec0bb15b and the walk alone had some of 1.3 m and more.
- Next to 8f79dc73 (02 and 03, below) this commit changes nothing in `src/shared`, `src/sim`, `src/net` or `server`, so those games count for it too.
- One game per cell, bots, not people: small differences may be chance, and it says nothing about how it feels.

## Measured: the build for the first players (trial, 8f79dc73, `net10/`)
**Does anything speak against putting it in front of players tonight? No, nothing on the line that stops a game; the weakest place is 03 `ride` at 150 ms, where all four stand beside the car.** All eight games of this build (seeds 1 and 2) ran to the end, no error, nothing the players are told got lost.

Branch `trial`, commit 8f79dc73, clean checkout. Four players, seed 1, `tests/net/evening.ts … --tour 30 --pulls --steps --jerks`. Corrections and jerks are per player and minute; corrections at the wheel are counted in full. *old* is the old walk on 552917bc.

| mission | ping | >5 cm/min | | | >30 cm/min | | | jerks/min on foot | | | jumps | | | at the wheel, >5 cm, >30 cm | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** |
| 02-toll-road | 80 | 15.6 | 32.5 | **21.9** | 0.31 | 0.86 | **0.93** | 2.6 | 4 | **2.6** | 0 | 0 | **0** | 183, 3 | 415, 10 | **262, 9** | 18, 26.1 | 17.5, 29.2 | **17.8, 26.3** |
| 02-toll-road | 150 | 14 | 33.2 | **23.1** | 1.39 | 1.72 | **2.05** | 4 | 3.2 | **5.8** | 0 | 0 | **1** | 151, 14 | 403, 20 | **255, 19** | 18.1, 30.1 | 20.3, 31.8 | **19.7, 37.8** |
| 03-dine-in | 80 | 17.3 | 19.3 | **17.7** | 3.6 | 6.7 | **4.01** | 1.3 | 0.6 | **0.6** | 0 | 0 | **0** | 0, 0 | 0, 0 | **0, 0** | 11.3, 24.1 | 11.3, 25.4 | **11.5, 24.7** |
| 03-dine-in | 150 | 22.9 | 20.5 | **27.9** | 7.53 | 6.37 | **10.31** | 1.1 | 1.7 | **1.8** | 0 | 0 | **1** | 0, 0 | 0, 0 | **0, 0** | 11.9, 27.2 | 12, 26.6 | **12, 28.2** |

- **02:** fewer corrections than ec0bb15b at both pings, nearly all at the wheel. New are a few big pulls beside a vehicle: `gate`, 80 ms, seconds 6 to 13 (15, the worst 1.68 m); `gate`, 150 ms, seconds 16 to 27 (10, the worst 1.83 m); `out`, 150 ms, second 11 (4, the worst 3.22 m, the one jump). ec0bb15b had none there.
- **03, 80 ms:** better than ec0bb15b. **03, 150 ms: worse,** 20.5 → 27.9 over 5 cm and 6.4 → 10.3 over 30 cm. It is `ride`, all four on one spot beside the car [2688, −32, −373]: 61 → 95 corrections over 30 cm a minute, the worst 2.0 m; and the same spot in `home`, up to second 60, the worst 3.41 m. The place is old: ec0bb15b and 552917bc have it too.
- **The repair of the guards (67607024) is not in this build.**
- Bots played, one game per cell: this says nothing about how it feels.

**Seed 2,** played on ec0bb15b and on this build only (`*_seed2_ec0.txt`, `*_seed2_trial.txt`), ec0bb15b > **8f79dc73**:

| mission | ping | >5 cm/min | >30 cm/min | jerks/min on foot | jumps | at the wheel, >5 cm, >30 cm | KB/s, top 5 s |
|---|---|---|---|---|---|---|---|
| 02-toll-road | 80 | 12 > **31.4** | 1.08 > **2.63** | 2 > **6.6** | 0 > **0** | 150, 11 > **359, 28** | 18.8, 30 > **20.4, 33.2** |
| 02-toll-road | 150 | 14.2 > **14** | 1.9 > **1.4** | 5.5 > **3.7** | 0 > **1** | 135, 8 > **164, 14** | 18.4, 36.8 > **20.2, 30.7** |
| 03-dine-in | 80 | 23.8 > **19.1** | 8.17 > **5.37** | 0.6 > **1** | 0 > **0** | 0, 0 > **0, 0** | 11.6, 26.6 > **11.1, 23.5** |
| 03-dine-in | 150 | 25.3 > **22.8** | 6.71 > **6.3** | 1 > **0.9** | 0 > **0** | 0, 0 > **0, 0** | 12.4, 26.5 > **12.4, 28.1** |

- 03 at 150 ms is not worse with seed 2, so the rise with seed 1 may be chance. 02 at 80 ms is worse with seed 2 and better with seed 1.
- Pulls over 1 m beside a vehicle in 02: in three of the four games of this build, the worst 4.81 m (150 ms, seed 2, `batteries`, second 27); on ec0bb15b in one of four, the worst 1.56 m.

## Measured: guards who heard one distant shot (67607024, `unrest-with.jsonl`, `unrest-without.jsonl`)
**Corrected: the 64 games asked for meet the bar, but an extra one does not: mission 01 with four, seed 3, did not get to the end with the repair** (stopped by the limit of 20 minutes, 21 falls; without the repair finished in about 9 minutes, 4 falls). Why is not looked into. Seeds 1 to 6: 01 with four 1.2 > 2.1 downs in ten minutes, finished 6 > 5 of 6; 02 alone 1.4 > 1.3, all finished. What follows is about the 64 games.

**In the 64 games the repair meets the bar.** Alone 0.94 > 0.94 downs in ten minutes over the eight missions, the hardest mission alone is 04 with 2.1, and it is the same without the repair (its worst single game is 2.9, also in both). All 64 games were finished, none less often. **One thing outside the bar: mission 01 with four players gets clearly harder, 1.9 > 3.5, with both seeds, and all of it in the act `armed`.** 

Commit 67607024 as checked out, against the same commit with `src/sim` of de81cabf (three files differ). `tools/lab/zz-acts.ts play`, missions 01 to 08, crews 1 and 4, seeds 1 and 2. Downs are per player in ten minutes; the first figure pools both seeds by time. Nothing was repaired.

| mission | alone, without > with | seed 1 / seed 2 | with four, without > with | seed 1 / seed 2 | minutes, alone; with four | games not to the end |
|---|---|---|---|---|---|---|
| 01-quiet-hours | 1.8 > **0.9** | 0.8 > 0.9 / 2.6 > 0.8 | 1.9 > **3.5** | 2.5 > 3.7 / 1.4 > 3.3 | 13.9 > 11.6; 9.1 > 10.4 | 0 > **0** |
| 02-toll-road | 0.5 > **1.4** | 0.0 > 0.0 / 0.9 > 2.7 | 1.2 > **1.2** | 2.1 > 1.4 / 0.2 > 1.1 | 10.3 > 7.2; 11.2 > 9.0 | 0 > **0** |
| 03-dine-in | 0.0 > **0.0** | 0.0 > 0.0 / 0.0 > 0.0 | 0.0 > **0.0** | 0.0 > 0.0 / 0.0 > 0.0 | 10.2 > 11.0; 9.9 > 9.8 | 0 > **0** |
| 04-new-year | 2.1 > **2.1** | 1.3 > 1.3 / 2.9 > 2.9 | 1.8 > **1.8** | 3.1 > 3.1 / 0.2 > 0.2 | 16.4 > 16.4; 16.4 > 16.4 | 0 > **0** |
| 05-still-water | 0.0 > **0.0** | 0.0 > 0.0 / 0.0 > 0.0 | 0.9 > **0.9** | 1.4 > 1.4 / 0.5 > 0.5 | 10.9 > 10.9; 9.8 > 9.8 | 0 > **0** |
| 06-home-court | 0.9 > **0.9** | 1.8 > 0.9 / 0.0 > 0.9 | 0.0 > **0.0** | 0.0 > 0.0 / 0.0 > 0.0 | 11.1 > 10.7; 8.7 > 9.8 | 0 > **0** |
| 07-high-water | 0.0 > **0.0** | 0.0 > 0.0 / 0.0 > 0.0 | 0.7 > **0.1** | 0.0 > 0.2 / 1.3 > 0.0 | 12.6 > 11.7; 10.7 > 10.5 | 0 > **0** |
| 08-command-performance | 1.5 > **1.8** | 1.0 > 1.9 / 1.9 > 1.7 | 1.4 > **0.9** | 0.5 > 1.5 / 2.3 > 0.3 | 10.2 > 11.0; 9.0 > 8.8 | 0 > **0** |
| **all so far** | **0.94 > 0.94** | | **1.06 > 1.12** | | 11.9 > 11.3; 10.6 > 10.6 | 0 > **0** of 32 each |

- **01 with four, act `armed`:** 4 and 2 downs without the repair, 10 and 9 with it, and the act lasts 291 and 268 s instead of 204 and 144. The rest of the mission: 8 downs without, 10 with. Alone the mission does not get harder.
- **04 and 05 are the same games to the last number, with and without:** nobody there gets into the state that the repair mends. The two checkouts are right, their `src/sim` differs in three files. So six missions test the repair, not eight.
- 03, and 06 with four, are weak tests: nobody falls in them, with or without.
- Finished does not mean without help: a bot that got no further was put at the goal 12 times without the repair and 11 times with it.
- Alone these are zero to five falls in a game. One fall more or less moves a cell by about half to one, so 02 (0.5 > 1.4) and 08 (1.5 > 1.8) are not proven to be harder. Bots played, not people.

## Measured: the final version of the new walk (558fd3ea, `net9/`)
**Is there anything in it that speaks against going live today? No: in missions 01 and 04 the final walk is on the line as good as ec0bb15b or better, in the mean of the two seeds at both pings, and what is worse in single acts is small.**

Commit 558fd3ea, clean checkout, `src/shared/movement.ts` begins with f656a794. Four players, 80 and 150 ms, seeds 1 and 2. Tours: `--tour 30 --pulls --steps --jerks`. *The tower*: `--act "The tower" --minutes 3`, no tour. Corrections and jerks are per player and minute; *old* is the old walk on 552917bc. No job had an error or stopped, and nothing the players are told got lost.

| what was played | ping | seed | >5 cm/min | |  | >30 cm/min | |  | jerks/min on foot | |  | jumps | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** |
| 01, tour | 80 | 1 | 2.5 | 6.3 | **2.7** | 0.64 | 1 | **0.36** | 1.3 | 1.1 | **0.8** | 0 | 0 | **0** | 11.6, 21.2 | 13.3, 22.7 | **12.8, 21.5** |
| 01, tour | 80 | 2 | 5.9 | 10.5 | **5.6** | 2.25 | 1.26 | **0.72** | 1.3 | 2.3 | **1** | 0 | 0 | **0** | 12.3, 21.6 | 13, 20 | **13.1, 26.4** |
| 01, tour | 150 | 1 | 3.6 | 2.9 | **3.7** | 1.43 | 0.57 | **0.96** | 2.5 | 1.4 | **0.9** | 0 | 0 | **0** | 12.1, 22 | 12.8, 22.2 | **13.8, 21.1** |
| 01, tour | 150 | 2 | 10.1 | 2.2 | **0.8** | 1.72 | 0.57 | **0.19** | 3.2 | 2.4 | **1** | 0 | 0 | **0** | 13.7, 29.6 | 12.6, 23.4 | **14.3, 25** |
| 04, tour | 80 | 1 | 14.7 | 0.9 | **0.9** | 5.21 | 0.22 | **0** | 1.6 | 0.4 | **0** | 0 | 0 | **0** | 12.4, 25.1 | 11.9, 20.3 | **11.9, 19.9** |
| 04, tour | 80 | 2 | 8.3 | 1.9 | **1.2** | 3.23 | 0.65 | **0.32** | 2.1 | 0.5 | **0.2** | 0 | 0 | **0** | 12.4, 22.9 | 12.2, 20.3 | **12.1, 19.7** |
| 04, tour | 150 | 1 | 47.8 | 1.5 | **1.7** | 4.11 | 0.57 | **0.34** | 2 | 0.1 | **0.4** | 1 | 0 | **0** | 13.4, 26.1 | 12.5, 20.8 | **12.4, 22.3** |
| 04, tour | 150 | 2 | 9.1 | 5.2 | **2.4** | 2.53 | 1.49 | **0.34** | 1.3 | 0.4 | **0.7** | 0 | 0 | **0** | 13.1, 25.8 | 13.4, 24.5 | **12.8, 21** |
| 04, The tower, 3 min | 80 | 1 | 100 | 96.4 | **30.3** | 8.17 | 3.36 | **1.36** | 3.2 | 6.2 | **3.3** | 0 | 1 | **0** | 11.8, 21.9 | 13.5, 20.7 | **14, 23.3** |
| 04, The tower, 3 min | 80 | 2 | 72.2 | 69.9 | **53.6** | 3.96 | 2.34 | **2.07** | 4.4 | 5 | **3.4** | 1 | 1 | **1** | 13, 22.5 | 13.9, 25.4 | **13.5, 22.9** |
| 04, The tower, 3 min | 150 | 1 | 75 | 86.4 | **69.8** | 7.83 | 4.78 | **4.68** | 4.8 | 4.7 | **4.5** | 0 | 2 | **1** | 13.6, 25.5 | 14.3, 23.8 | **14.1, 22.5** |
| 04, The tower, 3 min | 150 | 2 | 59.6 | 64.9 | **63** | 7.28 | 4.69 | **4.6** | 3.3 | 8.7 | **4** | 1 | 3 | **2** | 13.2, 21.5 | 13.4, 23.4 | **13.7, 24.8** |
| **mean, 80 ms (jumps: sum)** | | | **33.93** | **30.98** | **15.72** | **3.91** | **1.47** | **0.81** | **2.32** | **2.58** | **1.45** | **1** | **2** | **1** | **12.2, 22.5** | **13.0, 21.6** | **12.9, 22.3** |
| **mean, 150 ms (jumps: sum)** | | | **34.20** | **27.18** | **23.57** | **4.15** | **2.11** | **1.85** | **2.85** | **2.95** | **1.92** | **2** | **5** | **3** | **13.2, 25.1** | **13.2, 23.0** | **13.5, 22.8** |

The rows "04, tour" are too good on ec0bb15b and 558fd3ea, see the ladder below. Read the rows of the tower.

**Worse than on ec0bb15b, every act of both missions compared:**

| act | what | seed 1 | seed 2 |
|---|---|---|---|
| 04 `The road`, 150 ms, three-minute game, about second 18 | small corrections beside a vehicle at [1371, −34, −205], the worst 0.85 m; >5 cm a minute | 0.4 → 1.3 | **1.7 → 5.3** |
| 01 `armed`, 150 ms, seconds 28 and 29 | beside a vehicle at [3590, −32, −336], the worst 0.33 and 0.82 m; >30 cm a minute, that is one or two more | 0 → 1.2 | 0.6 → 1.2 |
| 01 `drive`, 150 ms, second 24 | 12 corrections in a crowd, the worst 0.36 m; >5 cm a minute | 2.9 → 6.9 | not: 5.3 → 0.6 |
| 01 `over`, 80 ms, second 3 | beside a vehicle, the worst 0.17 m; >5 cm a minute | not: 9.9 → 0 | 1.2 → 6.9 |

The first version of this section also named a pull of 1.31 m in 01 `over`, 150 ms. That was wrong: ec0bb15b has as many there.

**The ladder of the tower, 04** [1264, −36 to −22, −178], corrected twice now, this is what holds:
- Who climbs down it does not get away at the bottom: nine ways tried on copies for ten seconds each, holding S, to either side, turning and walking, sprinting, jumping. The same with the old walk on 552917bc and on ec0bb15b, so it is not the new walk.
- **Nobody is trapped by it in the game.** In four more games with 60 s in each act all four were at the top by second 33 to 45, and midnight ran as it should. Bots lost up to 14 s in one go on it. Who hangs on the ladder is not pulled up with the others after 21 s (`content/missions/04-new-year/moment.ts`, `!p.stunt`).
- In the tours of 30 s some still hang there when `--tour` jumps on, and then for good: in 0 of 4 tours with the old walk, 3 of 4 on ec0bb15b, 4 of 4 on 558fd3ea. That flatters their last acts, and happens only with `--tour`.

- In one of the four games of 01 (80 ms, seed 2) 12 key steps of a player did not reach the server, under half a second. That happens with every version, the old walk included.
- Bots played, not people: this says nothing about how the walk feels. Between the versions the missions and the bots changed as well, not only the walk.

## Measured: the second version of the new walk (28841ca6, `net8/`)
**Stopped on request, and not the version that goes live:** how he leans on a wall changes once more. No answer yet to whether anything speaks against going live; the same job begins again on the next commit.

Finished before that: mission 01 (four games on each version, no error, nothing against it) and one tour of 04. The rest of 04, and 11 and 13, were not played on 28841ca6. The games on the two older versions stay valid for the comparison.

Corrections and jerks are per player and minute. *old* is the old walk on 552917bc. Four players, 80 and 150 ms, seeds 1 and 2, `--tour 30 --pulls --steps --jerks`. The means are mission 01 only.

| what was played | ping | seed | >5 cm/min | |  | >30 cm/min | |  | jerks/min on foot | |  | jumps | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | old | ec0bb15b | **28841ca6** | old | ec0bb15b | **28841ca6** | old | ec0bb15b | **28841ca6** | old | ec0bb15b | **28841ca6** | old | ec0bb15b | **28841ca6** |
| 01, tour | 80 | 1 | 2.5 | 6.3 | **5.1** | 0.64 | 1 | **0.82** | 1.3 | 1.1 | **2.6** | 0 | 0 | **0** | 11.6, 21.2 | 13.3, 22.7 | **14, 29** |
| 01, tour | 80 | 2 | 5.9 | 10.5 | **1.9** | 2.25 | 1.26 | **0.27** | 1.3 | 2.3 | **1.1** | 0 | 0 | **0** | 12.3, 21.6 | 13, 20 | **13, 21.2** |
| 01, tour | 150 | 1 | 3.6 | 2.9 | **4.7** | 1.43 | 0.57 | **1.24** | 2.5 | 1.4 | **1.5** | 0 | 0 | **0** | 12.1, 22 | 12.8, 22.2 | **14, 22.7** |
| 01, tour | 150 | 2 | 10.1 | 2.2 | **2.9** | 1.72 | 0.57 | **0.86** | 3.2 | 2.4 | **1.3** | 0 | 0 | **0** | 13.7, 29.6 | 12.6, 23.4 | **13.9, 22.7** |
| 04, tour | 80 | 1 | … | … | **1.4** | … | … | **0.33** | … | … | **0.3** | … | … | **0** | … | … | **12.3, 20.1** |
| **mean, 80 ms (jumps: sum)** | | | **4.20** | **8.40** | **3.50** | **1.45** | **1.13** | **0.54** | **1.30** | **1.70** | **1.85** | **0** | **0** | **0** | **11.9, 21.4** | **13.2, 21.4** | **13.5, 25.1** |
| **mean, 150 ms (jumps: sum)** | | | **6.85** | **2.55** | **3.80** | **1.57** | **0.57** | **1.05** | **2.85** | **1.90** | **1.40** | **0** | **0** | **0** | **12.9, 25.8** | **12.7, 22.8** | **13.9, 22.7** |

- **Correction to net7 below:** "nothing got lost" is true for what the players are told. Key steps of a player that never reached the server did occur, in 2 of the 16 jobs (11 and 24 steps, under a second). The same happens with every version, the old walk included.

## Measured: the new walk that goes live (ec0bb15b, `net7/`)
Commit ec0bb15b on `cloud/new-walk`, your command word for word, four players, 80 and 150 ms, missions 01, 02, 03, 04, 05, 06, 11, 13. All 16 network jobs ran to the end without an error; nothing the players were told got lost, late or doubled; in two jobs 11 and 24 key steps of a player did not reach the server, as before in net6. `life.ts`: 63 of 64 cases good. Every place that looked worse was played again with other seeds, on 552917bc and on ec0bb15b (`net7/seeds/`). Nothing was repaired.

**In short: I found no place where the new walk is clearly worse on the line.** But it is not better either. Mean of the missions, corrections a minute:

| | 80 ms, >5 cm | 80 ms, >30 cm | 150 ms, >5 cm | 150 ms, >30 cm |
|---|---|---|---|---|
| 552917bc, old walk, without 04 | 10.0 | 1.10 | 8.8 | 1.78 |
| 552917bc, new walk, without 04 | 9.3 | 1.51 | 7.5 | 1.67 |
| **ec0bb15b, without 04** | **11.1** | **1.41** | **10.6** | **2.13** |

Mission 04 is left out because its numbers in the big table are much too good (below). The first version of this section counted it in and said 10.3 instead of 11.9; that was too kind. Without 02 as well, whose extra corrections are stuck cars, 552917bc and ec0bb15b are 7.6 and 7.5 at 80 ms, 5.6 and 6.8 at 150.

**Faults of the game that this turned up. All three are in 552917bc too:**
1. **04, the ladder of the tower** [1264, −36 to −22, −178]. Who climbs *down* it and walks straight away from the wall with W comes off at the foot, takes hold again, comes off again, and is still there after ten seconds (tried on copies in both commits). Walking up to it from the ground, and climbing up, is fine. Bots hung on it into the next acts in 3 of 4 tours on ec0bb15b, 2 of 4 on 552917bc, 1 of 4 on ec0bb15b with `--gait 1`. Four tours each are too few to say that the new walk makes it more frequent, or that it does not. `--tour` makes it look worse than it is: it jumps to the next act while they still hang there.
2. **05 `reeds`, 150 ms, second 11.7 to 15.1.** The driver of the boat goes down at 14 m/s and lies on the deck. The server takes him along (`carryDeck`, `src/sim/water.ts:22`), his own machine leaves him where he was: 47 cm in every step, over three seconds. Seen in one game; in four more on each commit nobody went down there. The code is the same in 552917bc.
3. **05, `life.ts` case `late`:** the third player starts 16 m from the nearest friend, 12 are allowed. On 552917bc 15 m.

**Looked worse, and did not hold with other seeds:**

| place | in the big table | with other seeds |
|---|---|---|
| 02, at the wheel | 187 → 403 corrections (150 ms) | nearly all exactly 5.0 cm: that fits `wedged()`, `content/missions/02-toll-road/road.ts:75`, unchanged, which frees a stuck car 5 cm a step. Up in seed 1, down in seed 2. All others: 23 → 25 a minute at the wheel |
| 04 `The tower`, played alone, seeds 1 to 4 | (not usable) | >5 cm a minute 232 → 213 at 80 ms, 186 → 172 at 150. **By far the worst act on both commits**, mostly on moving pieces |
| 06 `dark` and `box`, 80 ms | 35 and 21 small corrections | seeds 2 to 4: `dark` 4.0 → 5.1 a minute (once better, twice worse), `box` 2.8 → 3.0 |
| 13, jerks on foot | 1.3 → 3.4 a minute | seed 2: 2.9 → 2.4 |

**Seen once, not played again:** 01 `over` 80 ms, 13 small corrections standing beside a vehicle, none before. 03 `ride` 80 ms, 50 → 64 corrections over 30 cm a minute, all four on one spot beside the car, as in net6. 11 at 150 ms, 4.0 → 8.4 a minute over 5 cm (old walk 10.7), and at 80 ms fewer than before.

**What this cannot say:** bots played, not people, so nothing here says that the walk feels good. The big table is one game per cell, and another seed often turns a difference round. Mission 04 also changed between the two commits (rounds, tower, herald), so its acts are not quite the same.

**The big table** (old walk / new walk on 552917bc / **ec0bb15b**). The row of 04 is too good: two of the four hung on the ladder in the last acts.
### The table beside net6
Corrections and jerks are per player and minute. *old* and *new* are net6 (552917bc, without and with `--gait 2`), **today** is ec0bb15b. One game for each cell.

| mission | ping | >5 cm/min | | | >30 cm/min | | | jerks/min on foot | | | jumps | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | old | new | **today** | old | new | **today** | old | new | **today** | old | new | **today** | old | new | **today** |
| 01-quiet-hours | 80 | 2.5 | 6.4 | **6.3** | 0.64 | 3.09 | **1** | 1.3 | 3.1 | **1.1** | 0 | 0 | **0** | 11.6, 21.2 | 13, 21.9 | 13.3, 22.7 |
| 01-quiet-hours | 150 | 3.6 | 4.3 | **2.9** | 1.43 | 2.1 | **0.57** | 2.5 | 3.1 | **1.4** | 0 | 0 | **0** | 12.1, 22 | 12.7, 22.5 | 12.8, 22.2 |
| 02-toll-road | 80 | 15.6 | 19.5 | **32.5** | 0.31 | 1.01 | **0.86** | 2.6 | 3.8 | **4.0** | 0 | 0 | **0** | 18, 26.1 | 16.9, 23.6 | 17.5, 29.2 |
| 02-toll-road | 150 | 14 | 19 | **33.2** | 1.39 | 2.29 | **1.72** | 4.0 | 6.3 | **3.2** | 0 | 1 | **0** | 18.1, 30.1 | 17.7, 26.8 | 20.3, 31.8 |
| 03-dine-in | 80 | 17.3 | 19 | **19.3** | 3.6 | 4.75 | **6.7** | 1.3 | 1.0 | **0.6** | 0 | 0 | **0** | 11.3, 24.1 | 11.1, 23.4 | 11.3, 25.4 |
| 03-dine-in | 150 | 22.9 | 19.5 | **20.5** | 7.53 | 6.16 | **6.37** | 1.1 | 0.7 | **1.7** | 0 | 1 | **0** | 11.9, 27.2 | 12.3, 29.1 | 12, 26.6 |
| 04-new-year | 80 | 14.7 | 43.4 | **0.9** | 5.21 | 2.61 | **0.22** | 1.6 | 0.8 | **0.4** | 0 | 0 | **0** | 12.4, 25.1 | 12.6, 23.6 | 11.9, 20.3 |
| 04-new-year | 150 | 47.8 | 68.9 | **1.5** | 4.11 | 6.39 | **0.57** | 2.0 | 2.9 | **0.1** | 1 | 1 | **0** | 13.4, 26.1 | 14, 28.6 | 12.5, 20.8 |
| 05-still-water | 80 | 17.9 | 5.6 | **7.7** | 0.25 | 0.15 | **0.3** | 3.1 | 4.1 | **3.7** | 0 | 0 | **0** | 7.7, 10.8 | 7.8, 11.5 | 7.8, 10.8 |
| 05-still-water | 150 | 5.2 | 2.7 | **6.2** | 0.37 | 0.05 | **5.05** | 3.3 | 2.5 | **2.5** | 0 | 0 | **1** | 8.1, 13.5 | 7.8, 12.8 | 9.2, 13.5 |
| 06-home-court | 80 | 2.3 | 0.6 | **5.1** | 0.27 | 0 | **0.14** | 8.5 | 6.4 | **9.3** | 0 | 0 | **0** | 8.5, 13.6 | 8.7, 15.6 | 9.2, 15.3 |
| 06-home-court | 150 | 3.5 | 2.1 | **1.3** | 0.34 | 0.14 | **0.05** | 11.2 | 11.6 | **10.0** | 0 | 0 | **0** | 9, 14.8 | 8.6, 16.1 | 8.9, 16.4 |
| 11-last-mile | 80 | 10.9 | 6.5 | **5.3** | 2.63 | 1.27 | **0.89** | 1.5 | 1.4 | **1.2** | 2 | 1 | **0** | 9.3, 13.9 | 9.3, 15.2 | 9.5, 15.4 |
| 11-last-mile | 150 | 10.7 | 4 | **8.4** | 1.43 | 0.96 | **1.15** | 0.5 | 1.6 | **2.1** | 1 | 0 | **0** | 9.6, 15.1 | 9.8, 14.5 | 9.7, 16.1 |
| 13-bus-loop | 80 | 3.6 | 7.5 | **1.2** | 0 | 0.33 | **0** | 2.1 | 1.3 | **3.4** | 0 | 0 | **0** | 11.7, 17.8 | 11.7, 15.1 | 12.2, 17.1 |
| 13-bus-loop | 150 | 1.5 | 0.7 | **1.5** | 0 | 0 | **0** | 2.8 | 1.3 | **3.3** | 0 | 0 | **0** | 12.4, 16.6 | 12.5, 16.9 | 13.7, 24.1 |
| **all, by time** | 80 | **11.03** | **11.89** | **10.26** | **1.49** | **1.62** | **1.44** | **3.22** | **3.12** | **3.45** | 2 | 1 | 0 | | | |
| **all, by time** | 150 | **12.43** | **12.76** | **9.69** | **2.19** | **2.17** | **2.29** | **4.0** | **4.24** | **3.57** | 2 | 3 | 1 | | | |

## Measured: `home` of mission 1 with the buzzer (for its author)
Commit 552917bc, four players, `tools/lab/crew.ts`, whole games. Seeds 1 and 2 as before the buzzer, seeds 3 and 4 as well, and the same four games again with the buzzer and the box taken out in memory. Pages: `crew/pages/01-quiet-hours-552917bc-*.txt`.

**In short: the buzzer works and gives two people something to do for half a minute. The longest wait did not get shorter, because it lies after the buzzer, and because the act has become longer.**

| Longest time in which one of four has nothing to do | seed 1 | seed 2 | seed 3 | seed 4 | mean |
|---|---|---|---|---|---|
| before the buzzer, b8bc33e0 | 98 s | 42 s | | | 70 s |
| now | **103 s** | **69 s** | 128 s | 125 s | 106 s |
| now, without buzzer and box | 122 s | 90 s | 108 s | 87 s | 102 s |

- **98 and 42 cannot be compared with today.** `home` lasted 110 and 56 s then and lasts 170 and 69 s now: finds no longer bring the horn 20 s closer each, and five are needed instead of four. The row without the buzzer is the fair comparison: no difference that four games could show.
- **What it does give:** in the first 68 s somebody does something that counts for 27 to 34 s, without it for 2 to 12 s. Two at once in the whole act: 4 to 12 s, without it 0 to 7 s.
- **Nobody is ever needed at the box while a friend holds.** In all four games the buzzer had jammed open at second 24 to 26, and the box was opened 30 to 60 s later, at second 56 to 85. `wedge: 20` counts with four players as well, although the comment says "Alone it jams open". So the "one holds, one runs down" never happened. The bots do not talk to each other and find the box by chance; people may be quicker.
- **After second 68 it is empty.** In the three long games something that counts happened in 10, 0 and 24 of about 102 s. That is where the long waits lie, by the stairs and the dryer, [3509, −32, −278] and [3513, −25, −285].
- **Never touched in all eight games:** `life/car` and `life/monitor`; nobody shot `life/pot` either. The bots pass them. I cannot say whether people see them.

**If you want to change something** (not tried):
1. Let the buzzer jam only when somebody is alone. Then holding means something, and the friend at the box is needed.
2. Bring back "a find brings the horn closer" for four players, or begin something at about second 70, in the house and for two. The snort of the horse at second 70 is a sound, not a thing to do.

Bots, four games each. This says who has something to do, not whether it is fun.

## Measured: network with the new gait and without it (`net6/`)
Commit 552917bc, all sixteen missions, 30 s in each act, 80 and 150 ms, four at a time, your command word for word. **All 64 jobs ran to the end: no error, none stopped, the longest 206 s.** Raw output: `net6/*.txt`; the plain tables of `sum`: `net6/sum-gait1.txt` (old), `net6/sum-gait2.txt` (new).

**In short**
- **On the line the new gait is not worse than the old one.** In the two tables it is better in 16 rows, worse in 15 and equal in one. Starting, stopping, turning, slopes, walls and aiming are corrected about as often.
- **One thing does get worse: a blow that leaves him on his feet pulls him further**, 0.22 → 0.48 m in the 64 jobs. In 112 more games it was only 0.23 → 0.30 m. With one blow on an empty plain it is certain, see below.
- **The ten places are not places of the gait.** I played each of them again with other seeds, and in none is the new gait worse in most games at both pings. This corrects what stood here in the first version ("blows are the gait's doing, 103 → 192"): that count was mostly luck in who was hit.
- **Two causes in the game itself are proven**, both with either gait: friends standing inside each other (03 `ride`), and a mission that moves players without their machines knowing (07 `water`).

### The two tables side by side
Old is without `--gait 2`, new with it. Corrections and jerks are per player and minute.

| mission | ping | >5 cm/min | | >30 cm/min | | jerks/min on foot | | jumps | | KB/s, top 5 s | |
|---|---|---|---|---|---|---|---|---|---|---|---|
| | | **old** | **new** | **old** | **new** | **old** | **new** | **old** | **new** | **old** | **new** |
| 01-quiet-hours | 80 | 2.5 | 6.4 | 0.64 | 3.09 | 1.3 | 3.1 | 0 | 0 | 11.6, 21.2 | 13, 21.9 |
| 01-quiet-hours | 150 | 3.6 | 4.3 | 1.43 | 2.1 | 2.5 | 3.1 | 0 | 0 | 12.1, 22 | 12.7, 22.5 |
| 02-toll-road | 80 | 15.6 | 19.5 | 0.31 | 1.01 | 2.6 | 3.8 | 0 | 0 | 18, 26.1 | 16.9, 23.6 |
| 02-toll-road | 150 | 14 | 19 | 1.39 | 2.29 | 4.0 | 6.3 | 0 | 1 | 18.1, 30.1 | 17.7, 26.8 |
| 03-dine-in | 80 | 17.3 | 19 | 3.6 | 4.75 | 1.3 | 1.0 | 0 | 0 | 11.3, 24.1 | 11.1, 23.4 |
| 03-dine-in | 150 | 22.9 | 19.5 | 7.53 | 6.16 | 1.1 | 0.7 | 0 | 1 | 11.9, 27.2 | 12.3, 29.1 |
| 04-new-year | 80 | 14.7 | 43.4 | 5.21 | 2.61 | 1.6 | 0.8 | 0 | 0 | 12.4, 25.1 | 12.6, 23.6 |
| 04-new-year | 150 | 47.8 | 68.9 | 4.11 | 6.39 | 2.0 | 2.9 | 1 | 1 | 13.4, 26.1 | 14, 28.6 |
| 05-still-water | 80 | 17.9 | 5.6 | 0.25 | 0.15 | 3.1 | 4.1 | 0 | 0 | 7.7, 10.8 | 7.8, 11.5 |
| 05-still-water | 150 | 5.2 | 2.7 | 0.37 | 0.05 | 3.3 | 2.5 | 0 | 0 | 8.1, 13.5 | 7.8, 12.8 |
| 06-home-court | 80 | 2.3 | 0.6 | 0.27 | 0 | 8.5 | 6.4 | 0 | 0 | 8.5, 13.6 | 8.7, 15.6 |
| 06-home-court | 150 | 3.5 | 2.1 | 0.34 | 0.14 | 11.2 | 11.6 | 0 | 0 | 9, 14.8 | 8.6, 16.1 |
| 07-high-water | 80 | 6.9 | 18 | 0.66 | 0.33 | 5.4 | 4.1 | 0 | 0 | 13.6, 25.8 | 14.9, 32 |
| 07-high-water | 150 | 21.1 | 16.3 | 0.87 | 0.46 | 4.8 | 5.1 | 0 | 0 | 14.7, 31.2 | 14.8, 28.9 |
| 08-command-performance | 80 | 5.8 | 1.7 | 1.06 | 0.85 | 1.2 | 1.3 | 0 | 0 | 12.2, 22.2 | 14.9, 40.4 |
| 08-command-performance | 150 | 4.3 | 1.3 | 0.8 | 0.45 | 1.4 | 0.5 | 0 | 0 | 11.2, 18.3 | 9.9, 18 |
| 09-top-down | 80 | 3.2 | 21.7 | 0.42 | 0.68 | 1.6 | 3.1 | 0 | 3 | 10.8, 30.8 | 10.8, 24.2 |
| 09-top-down | 150 | 27.1 | 4.8 | 1.92 | 0.49 | 3.5 | 1.6 | 6 | 3 | 11.4, 24.8 | 11.2, 22.2 |
| 10-epiphany | 80 | 2.3 | 2 | 0.12 | 0.9 | 4.1 | 4.1 | 0 | 0 | 11.2, 39.1 | 11.4, 38.1 |
| 10-epiphany | 150 | 2.3 | 1.9 | 0.17 | 0.83 | 5.0 | 3.9 | 0 | 0 | 11.6, 38.5 | 11.9, 39.8 |
| 11-last-mile | 80 | 10.9 | 6.5 | 2.63 | 1.27 | 1.5 | 1.4 | 2 | 1 | 9.3, 13.9 | 9.3, 15.2 |
| 11-last-mile | 150 | 10.7 | 4 | 1.43 | 0.96 | 0.5 | 1.6 | 1 | 0 | 9.6, 15.1 | 9.8, 14.5 |
| 12-quiet-floor | 80 | 1.9 | 2.2 | 0.09 | 0 | 2.4 | 1.7 | 0 | 0 | 7.5, 11.2 | 7.7, 12 |
| 12-quiet-floor | 150 | 2.1 | 2.2 | 0.29 | 0.19 | 0.7 | 0.6 | 0 | 0 | 7.6, 11.8 | 7.8, 11.9 |
| 13-bus-loop | 80 | 3.6 | 7.5 | 0 | 0.33 | 2.1 | 1.3 | 0 | 0 | 11.7, 17.8 | 11.7, 15.1 |
| 13-bus-loop | 150 | 1.5 | 0.7 | 0 | 0 | 2.8 | 1.3 | 0 | 0 | 12.4, 16.6 | 12.5, 16.9 |
| 14-office-hours | 80 | 0.5 | 0.9 | 0 | 0.73 | 3.1 | 1.9 | 0 | 0 | 12.2, 24 | 12.5, 21.2 |
| 14-office-hours | 150 | 0.5 | 0.4 | 0.19 | 0 | 1.7 | 2.4 | 0 | 0 | 12.8, 23.2 | 13.1, 19.5 |
| 15-open-gym | 80 | 1.6 | 4.6 | 0.67 | 1.22 | 3.1 | 1.0 | 0 | 1 | 15.8, 27.6 | 19.2, 32.4 |
| 15-open-gym | 150 | 1.2 | 7.5 | 0.71 | 4.04 | 0.4 | 11.5 | 0 | 8 | 22, 37.8 | 20.2, 34.4 |
| 16-first-day | 80 | 1.7 | 1.4 | 0.22 | 0 | 2.3 | 1.3 | 0 | 0 | 23.5, 39.6 | 20, 35.3 |
| 16-first-day | 150 | 0.8 | 0.8 | 0 | 0.11 | 2.6 | 1.2 | 0 | 0 | 21.8, 34.2 | 20.4, 35.6 |
| **all, by time** | 80 | **6.84** | **9.55** | **0.93** | **1.1** | **3.05** | **2.8** | 2 | 5 | | |
| **all, by time** | 150 | **10.53** | **8.35** | **1.4** | **1.46** | **3.34** | **3.79** | 8 | 14 | | |

### The ten places with the largest difference
Measured in metres of correction per player and minute (corrections over 5 cm, without teleports, getting in or out, and the dead). The act counts once, at the ping where it differs most. Seconds count from the start of the act.

| | Mission, act, ping | Seconds | What the player does | Old → new | What pulls |
|---|---|---|---|---|---|
| 1 | 15 `stampede`, 150 ms | 2 to 4 | runs straight on, turns, aims | 2.9 → **14.5** | blows |
| 2 | 03 `ride`, 150 ms | all the time | stands at her car or pushes against it | **64.4** → 54.7 | friends inside each other |
| 3 | 07 `water`, 80 ms | 3 to 9 | aims and turns in the mud | 4.3 → **13.1** | the crowd's push |
| 4 | 05 `sky`, 80 ms | 19 to 23 | turns or stands on the boat | **12.2** → 3.4 | moving boat |
| 5 | 09 `look`, 80 ms | 1 to 9 | stands, starts, against a wall | 0 → **8.3** | the bots climb in and out of the parked van; this is what remains after each time |
| 6 | 09 `lift`, 80 ms | 5 | steps off the edge, turns in the air | 0.6 → **8.8** | the mission sets him back from the edge (`haul()`, `lean.ts:93`), 5.1 m; `evening.ts` counted this one as "on foot" |
| 7 | 04 `The tower`, 80 ms | 22 to 29 | walks up the slope of the falling tower | 8.0 → **15.9** | moving floor |
| 8 | 04 `Out`, 150 ms | 19 to 28 | runs straight on, sprints | 1.6 → **9.1** | blows |
| 9 | 01 `drive`, 80 ms | 22 to 29 | runs straight on | 1.4 → **7.6** | blows |
| 10 | 04 `The road`, 80 ms | 12 to 15 | sprints, straight on | **5.8** → 0.2 | blows, in this one game |

Rows 2, 4 and 10 are places where the **new** gait is the better one.

**The same places with other seeds.** Metres of correction per player and minute, seed 1 (the table above) and then seeds 2 to 4; mission 09 has seeds 2 and 3 only, because `--act` does not start `look` and `lift` and whole tours were needed. "Worse" counts the seeds in which the new gait is the worse one.

| Place | ping | old | new | worse | other ping: old | new | worse |
|---|---|---|---|---|---|---|---|
| 15 `stampede` | 150 | 2.9 7.2 1.4 3.9 | 14.5 4.2 0.4 3.8 | 1 of 4 | 1.5 6.8 5.5 5.1 | 5.1 1.1 0.5 3.1 | 1 of 4 |
| 03 `ride` | 150 | 64.4 66.1 58.8 59.0 | 54.7 58.6 56.6 55.3 | 0 of 4 | 37.5 66.5 56.1 54.3 | 43.4 62.4 58.5 55.0 | 3 of 4 |
| 07 `water` | 80 | 4.3 5.4 1.9 4.4 | 13.1 6.4 0.3 11.0 | 3 of 4 | 14.1 10.3 1.8 0.7 | 9.1 3.8 2.0 2.7 | 2 of 4 |
| 05 `sky` | 80 | 12.1 0.0 0.0 0.0 | 3.4 0.0 0.0 0.0 | 0 of 4 | 1.8 0.0 0.0 0.0 | 0.0 0.0 0.0 0.0 | 0 of 4 |
| 09 `look` | 80 | 0.0 2.1 0.2 | 8.3 5.2 5.1 | 3 of 3 | 4.1 4.9 2.9 | 1.8 0.1 0.1 | 0 of 3 |
| 09 `lift` | 80 | 0.6 0.0 0.5 | 8.8 0.0 0.0 | 1 of 3 | 0.8 0.0 | 0.0 19.7 | 1 of 2 |
| 04 `The tower` | 80 | 8.0 32.9 4.4 38.1 | 15.9 22.9 32.1 27.6 | 2 of 4 | 38.8 6.0 37.7 44.4 | 35.9 33.1 34.3 35.8 | 1 of 4 |
| 04 `Out` | 150 | 1.6 1.1 1.8 1.0 | 9.1 1.5 1.1 0.0 | 2 of 4 | 6.8 0.9 0.4 0.0 | 4.0 1.5 0.6 0.1 | 3 of 4 |
| 01 `drive` | 80 | 1.4 0.7 0.7 4.0 | 7.6 1.5 0.0 0.1 | 2 of 4 | 0.3 0.0 3.6 0.0 | 2.9 0.0 0.2 1.9 | 2 of 4 |
| 04 `The road` | 80 | 5.8 0.3 0.0 0.0 | 0.2 0.5 0.1 0.4 | 3 of 4 | 0.0 0.4 0.0 0.7 | 0.2 0.0 0.0 0.1 | 1 of 4 |

### My reading of the cause for the worst three
1. **15 `stampede`: riders who throw him into the air, not the gait.** Every pull there is a blow while he runs, 2 with the old gait and 9 with the new in seed 1. With seeds 2 to 4 the old gait is the worse one all six times. A blow that lifts him pulls 0.8 to 1.0 m **with both gaits**, because in the air nothing brakes him and his own machine learns of it a ping later. The difference is how many were hit.
2. **03 `ride`: friends inside each other, not the gait.** All four stand on the same spot beside her car (2688.65, −372.93). `makeRoom` pushes them apart, on the server and on each machine, but each machine has the friends where they were a moment ago. **Proof:** with nobody making room, on both sides, the same act has 4 corrections over 5 cm and not 374. Four bots go to exactly the same point; people will hardly do that, so the size is exaggerated.
3. **07 `water`: the crowd's push, not the gait.** `push()` in `content/missions/07-high-water/bed.ts:306` moves everybody who stands in the crowd by writing to `position`, only on the server. His own machine learns of it a ping later, all the time. He is pulled up the river at 2.3 m/s, and the crowd turns back at 2.4 m/s. **Proof:** without `push()` the same act has 0 corrections with the new gait and not 111, and 5 with the old one and not 27.

### What the new gait does, and what it does not
**Walking.** Corrections over 5 cm for each minute in which somebody does that; on foot, without blows and crowds, and without the few spots where one friend is corrected twenty times and more:

| | starts | stops | turns | stairs | slope | against a wall | aims | sprints | crouches | straight on | stands |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 80 ms, old → new | 3.3 → 3.4 | 11.0 → 6.5 | 2.0 → 0.7 | 1.1 → 0.5 | 0.6 → 0.9 | 1.4 → 1.3 | 0.3 → 0.3 | 0.2 → 0.1 | 1.3 → 0.7 | 0.5 → 0.3 | 2.7 → 1.7 |
| 150 ms, old → new | 2.3 → 1.4 | 7.2 → 6.5 | 1.0 → 0.7 | 1.6 → 0 | 0.7 → 0.8 | 2.5 → 3.5 | 0.6 → 1.0 | 0.2 → 0.1 | 0.4 → 1.1 | 0.4 → 0.2 | 1.6 → 1.7 |

Stairs are only two minutes in each game, so they say little. The rest is 6 to 68 minutes for each number.

**Blows.** The middle correction after a blow, and in brackets how many there were:

| | old, 64 jobs | new, 64 jobs | old, 112 more games | new, 112 more games |
|---|---|---|---|---|
| he stays on his feet | 0.22 m (216) | **0.48 m** (222) | 0.23 m (56) | 0.30 m (45) |
| he is thrown into the air | 0.89 m (22) | 1.01 m (32) | 0.82 m (59) | 0.94 m (24) |

One blow of 6 m/s on an empty plain, only `stepMovement` and `strike`; his own machine learns of it 6 steps later (about 80 ms) or 10 steps later. So far he is pulled:

| he | blow from | old | new | new, thrown without `strike()` |
|---|---|---|---|---|
| stands | anywhere | 0.11 / 0.11 m | 0.46 / 0.52 m | 1.00 / 1.48 m |
| walks | the side | 0.20 / 0.21 m | 0.58 / 0.87 m | 0.96 / 1.40 m |
| walks | the front | 0.20 / 0.21 m | 0.81 / 1.22 m | 1.00 / 1.48 m |
| sprints | the side | 0.20 / 0.21 m | 0.76 / 1.31 m | 0.97 / 1.42 m |
| sprints | the front | 0.20 / 0.21 m | 1.06 / 1.72 m | 1.01 / 1.53 m |

- Why: with the old gait half of the speed of a blow is gone after one step. With the new one `stagger()` leaves 73 % in each step, and his keys count for little for eleven steps. On the server he staggers, on his own screen he runs on, and that difference is the pull. It grows with the ping; with the old gait it does not.
- **Five places push the player by adding to `velocity`, not with `strike()`:** `content/missions/10-epiphany/captain.ts:99` and `:151`, `content/missions/08-command-performance/machines.ts:21`, `big.ts:58` and `scenes.ts:259`. With the new gait he then slides 1 to 1.5 m, last column. `big.ts` and mostly `scenes.ts` also lift him, and in the air the gait matters little. I have only read these places, not played each of them alone.

### How far to trust this
- **Bots, not people.** This says where the picture jumps, not whether anybody minds.
- The two tables are one game for each cell, and the bots walk elsewhere with another gait. A single row says nothing about the gait.
- The ten places were chosen because they differ most, so with other seeds the difference had to shrink.
- What the player does at each correction is not in the output of `evening.ts` (`--pulls` lists 25, without keys). So a recorder that only watches was loaded beside your unchanged command. The 8 jobs of missions 01 and 02 ran both with it and without it and gave the same output apart from the time they took; the other 56 ran with it only.

## Take over
The branch is build 552917bc plus STATUS.md and the folders with results (`balance/`, `balance4/`, `net/`, `net3/`, `net6/`, `crew/`). There is no code to take. `ready.patch` is in build. What is left to decide is one patch, for mission 09, where I may not write:

| Patch | What a player notices |
|---|---|
| `stones.patch` | Mission 09: with player 1 or 2 on the ground after the red cloth, three stones come and not 174. |

### Tested on b8bc33e0
- Group tests: 120, all green. With both patches: 126 in `tests/sim/groups-*`, all green, types clean. The test for the stones is red without its patch and green with it.
- Older, on c18095e3: `npm run lab -- 02`, `13` and `16` had the same findings with my groups and without. Each played only 6 to 8 of about 40 games in its 80 seconds, so that shows only that nothing broke.
## Has each of four friends a part to play?
`tools/lab/crew.ts`, regular, 20 minutes at most, clean checkouts. **Bots play, two games for each cell.** Missions 03, 05, 06, 08, 09 and 10 on c18095e3, played again after they were rewritten, with one, two, three and four players (48 games). The other ten on f295c93c, with two and four players (40 games; 14 of the games with three also ran, those with one did not, because the run was stopped on your word). No game ended with an error. Not played to the end: 05 (three players, seed 2), 11 (two players both seeds, three players seed 1), 13 (two players, seed 1), 14 (four players, seed 2). In 11, 12, 15 and 16 the lab had to help the bots on once or twice in some games. **Four players in 01, 02, 03 and 11: on b8bc33e0**, played once more today because build has changed them again; all eight games ended. The tables with four players use these. Raw data, a page for each game and the summaries: `crew/`.

### One, two, three, four: what changes
The six rewritten missions (on c18095e3), all sizes, twelve games each. Shares of each player's time:

| Players | does something that counts | walks behind | nothing else to do | acts in which somebody waits more than 20 s | nobody does anything that counts | big moments seen by all |
|---|---|---|---|---|---|---|
| 1 | 37 % | – | 44 % | 14 % | 62 % | 89 of 90 |
| 2 | 32 % | 10 % | 38 % | 21 % | 57 % | 85 of 87 |
| 3 | 40 % | 14 % | 29 % | 27 % | 44 % | 83 of 86 |
| 4 | 27 % | 18 % | 32 % | 31 % | 51 % | 82 of 86 |

(What is missing to 100 %: watches a big moment, creeps, is held, lies on the ground, or the bot was lost.)

- **More friends are more spectators.** With four, somebody waits longer than 20 s in twice as many acts as alone. Three did better than four here, but with two games for each mission that may be chance.
- **They hardly ever do different things.** With four, at least two different things that count are being done 7 % of the time, three different ones 0.2 %. In all sixteen missions 10 % and 0.3 %.
- **All sixteen, four players:** each counts 43 % of the time (34 % is fighting), walks behind 11 %, has nothing else to do 21 %. They are 38 m apart on average, all within 8 m 30 % of the time, somebody alone 25 %.
- **Two needed at once:** 273 times in 32 games, 16 % of the time. The third and fourth meanwhile do something that counts 43 % of the time and nothing 37 %.
- **The big moment on the screen:** 197 parts, 175 seen by all four. The first missed 8, the second 5, the third 12, the fourth 15. By name: 15 the wall and the pool (the third and fourth, who drive), 04 "tips", 02 "falls", 05 "out", 09 "slides", 13 "across".
- **On the ground:** 256 times, 14 s on average. In 245 a friend was standing, and in 230 they could have got there in time. 116 were helped up, 94 came back by themselves. So the way is short enough nearly always; the bots just do not go. People may.
- **The new missions are slower for the hands.** The same six, four players: before they were rewritten each counted 40 % of the time in 58 minutes, now 27 % in 105. Much of it is talk, walking and looking, and `quiet` on purpose. A bot cannot say whether that is boring. It can say that the third and fourth have nothing to hold in it.

### Ten worst, five best
**The ten worst places** (the longest time in which one of four had nothing to do, mean of both seeds; the second is counted from the start of the act):

| | mission, act | seconds without anything (seed 1, 2) | place | from second | what was there, and what the friends did |
|---|---|---|---|---|---|
| 1 | 05 `ride` | 90, 88 | in the cabin of the sky ride, [495, -33, -178] | 21, 27 | nothing. Two hang on the rope, the other two are not even near |
| 2 | 09 `down` | 88, 84 | storey nine, [138, -4, 68] | 1, 1 | seven candles. All four wait until the guard has done his round |
| 3 | 03 `among` | 83, 82 | the camp road, [2654, -32, -339] | 0, 0 | 11 to 14 things, all to the side of the road; all four walk past them |
| 4 | 01 `home` | 98, 42 | the flat and the stairs, [3511, -25, -277] and [3525, -25, -294] | 13, 0 | since today six or seven small things in the house; all four mostly walk past them |
| 5 | 16 `wall` | 74, 62 | behind the palisade, [-315, -7, 47] | 0, 0 | one basket to light, for one of them; the others stand and wait for the lamps |
| 6 | 09 `ward` | 45, 56 | the hospital, [138, -26, 55] | 11, 8 | one lamp, then three beds. One works or carries, three follow him |
| 7 | 08 `wood` | 39, 57 | the stage, [141, -34, 261] and [147, -35, 263] | 23, 0 | two lights for two players; the others walk behind |
| 8 | 16 `king` | 40, 56 | stairs and ridge of the hall, [-6, 17, -10] and [-21, 5, 1] | 77, 26 | nothing until the ridge, then one rope for one pair of hands |
| 9 | 16 `class` | 45, 44 | corridor and room 201, [-21, 5, -16] | 0, 0 | one chair; the scene ends for all when one sits |
| 10 | 08 `storm` | 44, 34 | beside the stage, [148, -35, 263] | 0, 36 | as in `wood`: two are in the light, two are not in the play |

- **Quiet on purpose:** 1, 2, 4 and 9, and partly 3, 5 and 8. A slow beginning is no fault. But a quiet minute with four people is one in which three watch the fourth, and that is what the ideas below are about.
- **1 is also the bots':** in both games two of four did not get up to the cabin and were lost or in a boat meanwhile. It takes whoever comes, and does not wait for the others.
- **3, 4, 7 and 10 are partly the bots':** plenty lies about there and they do not go looking for it. What the numbers do show: nothing on the way leads there.
- Close behind: 03 `kitchen` 44, 32 · 02 `batteries` 51, 21 · 13 `queue` 39, 31 · 06 `star` 27, 41 · 15 `officers` 19, 48 · 09 `drive` 47, 19 · 08 `call` 34, 30 · 03 `ride` 47, 16.
- Better since the first count: 01 `home` (110, 98 before its ten small situations), 05 `far` (36, now 16), 11 `wagons` (36, 32, now 23, 9) and 11 `chase` (57, 9, now 0, 9).
- The set of ten is the same with the older and the newer 01, 02, 03 and 11; only 01 `home` went from first to fourth. Two games each, so a few seconds mean nothing.

**The five best, and why they work** (longest time without anything; how much of his time each player counts):
1. **06 `pens`** (0, 0 s; 85 to 100 %, apart from one who lay on the ground). Four cages, four directions, and each takes a moment of work while they come. Two were needed at once 83 and 86 % of the time, and the other two counted 86 and 87 % of it, the best in the game. Nobody has to be told where the fourth goes.
2. **07 `dam`** (0, 0 s; 61 to 98 %). Two wedges at the two ends of the dam, thirteen metres apart, eight seconds of hammering each, and a fight round both for whoever does not hammer. The same job twice, too far apart for one, close enough to see and shout.
3. **04 `The bowl`** (16, 9 s in 11 and 15 minutes; 66 to 86 %). Valves on two sides, cannon, grilles, wire, lashings: always more to do than hands, and it changes. Up to four things done at once, the most in the game. A friend on the ground is picked up here too: helping up took up to 20 % of a player's time.
4. **03 `lane`** (15, 7 s; 74 to 94 %). Up to thirteen things in one street: push the van, cut the cords, hold the light, hold the shield, and a fight round all of it. Two were needed at once for 5 and 11 % of the time in the newest version, 40 and 26 % in the one before: it has become more of a fight and less of a job for two.
5. **08 `swords`** (9, 20 s; 61 to 94 %, one player only 13 %, on the ground or standing about). The ropes, crank and lever that were jokes three scenes ago are weapons now, on men who stand under them, and the rope of the flap keeps a whole troop out as long as somebody holds it.

What they share: a job that holds one person in a place, something that comes for him, a second job in sight but out of reach, and tools everybody already knows. No order to work together anywhere. 03 `house` (0, 0 s) is as dense, but lasts only fourteen seconds now.

### Ten ideas for the ten places
Each: two sentences for the idea, one line for building it, one for what I tried. Nothing in a mission was changed: I hung the props into the running game in memory, on c18095e3 unless it says otherwise. All of it can be left alone, and one person alone gets there too. Whether it is fun, nobody knows.

**1. 05 `ride`: the skipper is coming already.** While two of you hang over the lake, the old skipper is already knocking on his boat, and whoever has stayed below has his hand on the shutter of the lamp: that is the next act, only at the same time. The two on the rope see from above whose lamp is coming, his or theirs, and call "dark!" and "light!", because the one at the lamp cannot see it.
- Build: in `ride` one more beat that calls `call(c); told(c)` from `call.ts` as soon as `cable/goes` is set and somebody stands within 40 m of the lamp and is not in the cabin; and `done: (c) => c.id === 'call' && isIn(c)`, because later acts are asked as well and the ride would be cut off. For one player nothing changes.
- Tried, all of it, by a script that puts one in the cabin and one at the lamp, not by players: both strands end at 90 s, instead of 159 s one after the other. How much of the lake can be seen from the cabin I have not looked at.

**2. 09 `down`: his last round, for him.** Before he comes along he wants to have tried the window, the door handle and the book, as on every night, and he needs more than a minute for it: "One minute" becomes "One of you the window, one the handle", and what a friend has done he does not do himself. The one at the window sees where the engines stand and says it, the one at the handle hears whether somebody is behind it, the third signs, and the fourth lights the seventh candle.
- Build: three `use` props with `work: 3` at `spot(9, -3.6, 11.2)`, `areas.handle` and `areas.book`, 0.9 m up; in `guard()`: a used one counts as his (`guard/pane` with `guard/east`, `guard/handle`, `guard/book`). His lines stay, only sooner.
- Tried by a script that puts three at the three places and sets the counters the way the author would: he comes along after 26 s instead of 74. The middle of `areas.pane` lies outside the glass, so do not put the prop there.

**3. 03 `among`: what he will ask.** Four fires beside the road each know one of the questions that will be asked at the table, and the one who warms his hands there hears it: the kettle the loaded gun, the soup line the number of friends, the brazier the toll road, the cobbler who gives the orders. Whoever is asked something that one of them has heard, and answers honestly, takes one spoon more off the count, so four go to four fires and tell each other on the way to the door.
- Build: four `beats` with `c.near('kettle' | 'queue' | 'brazier' | 'cobbler', 7)`, a line each and `c.counters['hint/loaded' | 'all' | 'road' | 'order']`; one line in `answer()` in `table.ts`: heard and no lie, `uneasy(c, -1)`. With fewer players only the questions of `plan(n)`. Everybody hears lines, so the reward is for having been there, not for a secret.
- Tried: only the ways. All four can be walked to, 38, 87, 124 and 129 m from the start. **`heavy` does not work in this act**: weapons are lowered, and then nobody can take hold.

**4. 01 `home`: the buzzer.** On the wall of the flat is the buzzer for a neighbour's box beside the north door, and the box opens only while somebody upstairs keeps his hand on it: one holds, one runs down past the man at the dryer, and the other two are free to find what else is wrong. In it are a bottle and a bandage, for when the horn goes, and it counts as something found.
- Build: `{ id: 'buzzer', at: [3518.4, -24.46, -289.2], via: 'use', radius: 2, hold: { open: [{ setProp: 'box', active: true }], shut: [{ setProp: 'box', active: false }], lasts: 4, wedge: 20 }, actions: [{ setProp: 'box', active: true }] }` and `{ id: 'box', at: [3506, -30.96, -283], via: 'use', radius: 1.8, actions: [{ setProp: 'buzzer', active: false }, { reward: 'bottle', at: … }, { reward: 'heal', at: … }] }`, `box` off in `setup`, one more `found()`.
- The flat across has a door since today that one can hold (`life/door`). If that is enough hands for one act, hang the box on that hold instead of a buzzer.
- Tried, once more on b8bc33e0: opens under his hand, shuts 4 s after, the friend gets both things; alone it is jammed after 20 s and he walks down himself (48 m).

**5. 16 `wall`: the second rack.** A second rack of rockets stands on the terrace, on the wrong side, and in the forty seconds before the lamps it can be pulled down to the wall while somebody else has his hand on the basket and says when it begins. When the towers roll, each rack burns only the tower in front of it, so two light at two ends, the third has the man with the white light and the fourth those who come round the buildings; if it was never moved, the first rack burns both, as today.
- Build: `{ id: 'rack2', at: [-343, -4.1, 51.5], via: 'use', radius: 2.4, heavy: { to: [-323, -6.9, 52], within: 2.5 }, actions: [{ setProp: 'match2', active: true }] }`, `match2` as `use` there; in `rockets()` `k % 2` picks the tower, so give each rack its own `k`. The model follows `props[].position`.
- Tried: only the hauling, on the new build. 20 m, 12.3 s for one, 6.5 for two. The steps further north are blocked since the small situations came: from there it is 140 m.

**6. 09 `ward`: under the crack.** The ceiling over the three beds is breaking, and somebody can stand under it with a bed frame and hold it up while the others carry the three away: as long as he holds it nothing falls, and when he lets go plaster comes down on whoever is walking there. So one has the lamp, and after that one holds and up to three carry at the same time, and the one who holds is the last to leave and has to be told when.
- Build: `{ id: 'post', at: spot(3, -0.6, 7.6, 0.9), via: 'use', radius: 2, hold: { open: [], shut: [], lasts: 2, wedge: 12 }, actions: [] }`, on from the beginning of the act; in `fetch()` after `ward/crack`, every 7 s without `counters['hold/post']` and as long as it is not jammed: the signal `ward/hit` and `floored = 20` for one who carries. Alone one jams it first, and then carries in peace.
- Tried: the place can be walked to, and `hold` works there although weapons are down (jams after the time given). The plaster I have not tried.

**7. 08 `wood`: the wood walks.** The second scene is a forest, and there are ropes on trees: as long as somebody holds one on the gallery, a tree walks across the stage beside the one in the light, and the beam that swings over hits the tree and not him. The one in the light goes at the tree's pace, the third pulls the second tree for the second light, and the house has never seen a forest do that.
- Build: two trees as pieces with a hinge or a slide, like `flap`, and two `hold` props, one on the west gallery at [139.6, -28.5, 262.2], one at `gantryEast`, 0.9 m up: `hold: { open: [{ piece: 'walker/0', do: 'open' }], shut: [{ piece: 'walker/0', do: 'shut' }], lasts: 2, wedge: 12 }`. In `event()`: with `counters['hold/…']` the `beam` misses whoever stands in that light, and `house` + 1.
- Tried: only that `hold` works in this act at both places, 39 and 13 m from the start on foot. The two trees have to be made; they are the long part of the hour.

**8. 16 `king`: the two on the stairs.** In the hall sit two of his men who cannot climb, and he does not want to go before them, so while one of you talks to him on the ridge two others carry them up through the hospital with their hands full. Everybody who has arrived under the roof takes four seconds off the thirteen that the rope needs, and the last pull is then done by four who have all just come up.
- Build: in `arrive` `{ person: 'page', kind: 'wounded', at: 'hall' }` and a second one two metres on; in `king()`, once each: the person within 3 m of `studio`, `counters.pull += 4`. Nobody carries them: they stay with the wounded downstairs, and the rope takes as long as today.
- Tried: only the carrying. `use` lifts him, 22 s from the hall to `studio` with him on the shoulder, over the stairs, without a ladder.

**9. 16 `class`: four chairs.** The chairs of the other three are in the last picture already, so let each of you sit down on his own, and let the lesson begin when all sit or twelve seconds after the first. The teacher looks at whoever is still standing, and "Who did the reading?" goes to him.
- Build: `seat2` to `seat4` as `use` at `CLASS.crew[0..2]`, 0.9 m up, radius 0.7, on for as many as play; in `morning()` `seated` is set when all have been used or 12 s after the first.
- Tried: only the ways. All four places can be walked to, 11 to 12 m from the corridor. The scene stays as quiet as it is.

**10. 08 `storm`: somebody makes the thunder.** The thunder sheet beside the stage hangs there already: as long as somebody keeps it rolling, the light waits longer for the two in it, and the house claps for the storm as well. From the west gallery the fourth holds the lamp on them, and while he does the light is wide enough for people who are not good at standing in it.
- Build: give the prop `sheet` a `hold` (`lasts: 2, wedge: 12`) and add `beam` at [139.6, -28.5, 262.2] with the same. In `scenes()`: `counters['hold/sheet']` adds 6 s to `WAITS` and 1 to `house` for each scene, `counters['hold/beam']` makes `POOL` 2.4 instead of 1.5.
- Tried: only that `hold` works in this act at both places, 48 m apart on foot. The numbers in `scenes()` I have not changed.

### Two more, for places just behind the ten
**11. 13 `queue`: a roof for the queue.** Eighteen people lie under the arrows at the bus, and on the lower deck of the garage stands a roof on wheels: two pull it over to them, each with a pistol in the other hand, and need somebody who shoots for them. Once it is there the arrows hit wood and nobody ducks any more, so there is a second job beside fetching the three groups, and the third and fourth know what they are for.
- Build: `{ id: 'cover', at: [-604, 14.05, -28], via: 'use', radius: 2.2, heavy: { to: [-577.5, 13.9, -39.5], within: 2.5 }, actions: [{ signal: 'cover/there' }, { reward: 'ammo', at: 'queue' }] }`; in `volley()` a third reason to stop: `c.used('cover')`.
- Tried: only the hauling. 31 m with a bend, 18.2 s for one, 10.0 for two, 8.3 for three.

**12. 11 `wagons`: the pin.** The chain of the wagon wall is held by one pin on the far side, and whoever has got there first, or was thrown off, can walk round over the lawn and work it out, so that the middle wagon falls and the car with her in it goes through without a scratch. Until then the driver has to keep moving, because riders reach for her when he stands, and the one on the bed shoots at the men on the wagons, who shoot at the one with the pin.
- Build: `{ id: 'pin', at: [-1121.5, 19.7, 10.6], via: 'use', radius: 2, work: 6, actions: [{ collapse: WALL, panels: [2] }] }`, off again when the third wagon is gone anyway.
- Tried: 24 m on foot from `before`; 6.0 s for one, 3.8 for two, and only the middle wagon is gone. Ramming and driving round stay as they are.

**If only three get built:** 1, 2 and 11. 1 and 2 are nearly only wiring: everything they need stands there, and I saw both run to the end. 11 is the one for a fight: only its hauling is tried, not the line in `volley()`. Since today `heavy` is used in 02 (the cart) and 03 (the hand cart in `call`), `hold` in 01 (a door) and 08 (the flap): good places to copy from.

**Two traps for whoever builds them.** A `use` prop exactly on the floor may be hidden by the floor and never answer: put it 0.9 m up. And `heavy` needs raised weapons, a hand on `use`, and a way without a high kerb: try the line first.

**What I took from where.** I could read only what a search shows of these pages, not the pages themselves.
- *It Takes Two* (1, 4, 7): one works something here and it changes something over there, and each of the two is needed for the other's joke. [Interview with Josef Fares, Inverse](https://www.inverse.com/gaming/josef-fares-it-takes-two-interview), [AV Club](https://www.avclub.com/josef-fares-it-takes-two-interview), [Unreal Engine](https://www.unrealengine.com/developer-interviews/it-takes-two-lovingly-marries-story-and-gameplay-together), [Push Square](https://pushsquare.com/news/2021/03/hands_on_co-op_puzzle_adventure_it_takes_two_offers_outrageous_variety). Not taken: that both *must*. With us one alone has to get there too.
- *Left 4 Dead 2* (6, 11, 12): the enemy makes people help each other, not a rule. Cans carried by some and covered by others. [Booth, GDC 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf), [Crescendo events](https://left4dead.fandom.com/wiki/Crescendo_Event), [Scavenge](https://left4dead.fandom.com/wiki/Scavenge_Mode), [the Atrium](https://primagames.com/eguides/left-4-dead-2-eguide/walkthrough/scavenge-mode/dead-center-atrium).
- *Sea of Thieves* (5, 10): no roles, but more stations than hands, so that everybody finds his own and changes when it burns. [Game Developer](https://www.gamedeveloper.com/design/how-emotional-psychology-and-the-goonies-inspired-i-sea-of-thieves-i-), [Windows Central](https://www.windowscentral.com/the-sea-of-thieves-vision-interview), [Crews, wiki](https://seaofthieves.wiki.gg/wiki/Crews).
- *Heists in GTA Online* (1, 2, 3, 8): four different jobs in four places at the same time, that meet again at the end, so that nobody is only the escort of another (that last part is my reading, not theirs). [Softpedia on the mechanics](https://news.softpedia.com/news/Rockstar-Explains-GTA-5-Online-Heists-Mechanic-467998.shtml), [Kotaku](https://kotaku.com/heres-what-gta-onlines-heists-will-look-like-1671685562), [the Prison Break, GTA BOOM](https://www.gtaboom.com/gta-online-heist-the-prison-break-1643).

### All acts, four players
Seconds for seed 1, seed 2. (q) is an act its author marked `quiet`. "Things to do there": different things within 45 m of any of them at the same moment (fight, a prop, a car, somebody to distract). "Done at once": different things that two or more of them did at the same moment. "Lost": time in which the bots did not find the way, not counted.

| mission | act | act lasts, s | longest nothing, s | things to do there, usually / at most | done at once, at most |
|---|---|---|---|---|---|
| 01 | home (q) | 110, 56 | 98, 42 | 6 / 7 | 1 |
| 01 | run (q) | 68, 72 | 22, 26 | 1 / 3 | 1 |
| 01 | armed | 31, 21 | 13, 15 | 6 / 6 | 2 |
| 01 | truck | 54, 86 | 12, 11 | 4 / 4 | 2 |
| 01 | drive | 389, 89 | 14, 23 | 3 / 4 | 2 |
| 01 | overpass (q) | 24, 7 | 23, 7 | 2 / 3 | 2 |
| 02 | line (q) | 20, 20 | 10, 0 | 2 / 3 | 2 |
| 02 | strip | 17, 17 | 11, 15 | 5 / 8 | 2 |
| 02 | ines (q) | 119, 122 | 27, 24 | 2 / 7 | 3 |
| 02 | batteries | 72, 86 | 51, 21 | 6 / 7 | 2 |
| 02 | gate (q) | 96, 34 | 12, 23 | 3 / 6 | 3 |
| 02 | out | 135, 209 | 30, 14 | 2 / 4 | 2 |
| 02 | motel | 58, 44 | 23, 30 | 3 / 5 | 2 |
| 03 | among (q) | 83, 82 | 83, 82 | 11 / 14 | 0 |
| 03 | kitchen (q) | 90, 57 | 44, 32 | 8 / 11 | 2 |
| 03 | supper (q) | 95, 79 | 7, 7 | 9 / 10 | 1 |
| 03 | house | 14, 15 | 0, 0 | 9 / 10 | 2 |
| 03 | keys (q) | 12, 28 | 5, 5 | 8 / 11 | 2 |
| 03 | lane | 65, 92 | 15, 7 | 11 / 13 | 2 |
| 03 | ride (q) | 80, 46 | 47, 16 | 5 / 13 | 3 |
| 03 | wash (q) | 17, 17 | 0, 0 | 2 / 3 | 1 |
| 03 | hide (q) | 33, 33 | 10, 14 | 0 / 1 | 1 |
| 03 | call (q) | 114, 71 | 14, 29 | 1 / 1 | 1 |
| 03 | home (q) | 42, 82 | 21, 25 | 2 / 2 | 2 |
| 04 | Below (q) | 60, 45 | 15, 10 | 10 / 10 | 3 |
| 04 | The bowl (q) | 655, 919 | 16, 9 | 6 / 10 | 4 |
| 04 | The tower (q) | 60, 60 | 11, 22 | 3 / 6 | 2 |
| 04 | Out | 28, 28 | 10, 14 | 3 / 5 | 1 |
| 05 | shore (q) | 8, 9 | 7, 7 | 2 / 3 | 1 |
| 05 | coats (q) | 46, 46 | 16, 11 | 9 / 10 | 1 |
| 05 | hall (q) | 52, 54 | 9, 8 | 5 / 8 | 2 |
| 05 | lake (q) | 39, 47 | 13, 15 | 6 / 8 | 3 |
| 05 | sky (q) | 15, 34 | 13, 31 | 4 / 6 | 3 |
| 05 | house (q) | 73, 79 | 10, 17 | 2 / 6 | 2 |
| 05 | reeds (q) | 42, 46 | 15, 26 | 3 / 6 | 2 |
| 05 | far (q) | 16, 16 | 16, 16 | 2 / 2 | 0 |
| 05 | ride (q) | 110, 115 | 90, 88 | 0 / 3 | 1 |
| 05 | call (q) | 72, 102 | 30, 20 | 4 / 5 | 3 |
| 05 | lamp (q) | 4, 5 | 0, 5 | 3 / 3 | 1 |
| 06 | doors (q) | 18, 24 | 6, 7 | 4 / 5 | 2 |
| 06 | keys (q) | 20, 15 | 7, 0 | 6 / 7 | 2 |
| 06 | pens (q) | 21, 30 | 0, 0 | 8 / 10 | 3 |
| 06 | out (q) | 54, 59 | 26, 20 | 4 / 8 | 2 |
| 06 | missing (q) | 34, 42 | 16, 30 | 4 / 6 | 2 |
| 06 | ready (q) | 66, 66 | 26, 13 | 6 / 9 | 2 |
| 06 | board | 71, 73 | 11, 13 | 1 / 5 | 1 |
| 06 | dark (q) | 81, 54 | 26, 26 | 6 / 8 | 2 |
| 06 | zero (q) | 12, 5 | 6, 0 | 4 / 5 | 3 |
| 06 | box (q) | 28, 23 | 0, 6 | 4 / 5 | 2 |
| 06 | roof (q) | 27, 29 | 14, 9 | 4 / 5 | 2 |
| 06 | star (q) | 80, 105 | 27, 41 | 3 / 5 | 2 |
| 07 | rain (q) | 17, 14 | 7, 6 | 1 / 2 | 1 |
| 07 | bed | 16, 53 | 7, 0 | 2 / 6 | 1 |
| 07 | dam | 54, 63 | 0, 0 | 5 / 6 | 3 |
| 07 | water (q) | 55, 67 | 6, 8 | 2 / 4 | 2 |
| 07 | after (q) | 10, 10 | 10, 10 | 2 / 3 | 0 |
| 08 | queue (q) | 10, 10 | 0, 0 | 17 / 23 | 1 |
| 08 | wardrobe (q) | 12, 27 | 5, 7 | 23 / 23 | 2 |
| 08 | call (q) | 40, 30 | 34, 30 | 22 / 24 | 1 |
| 08 | play (q) | 9, 13 | 9, 13 | 21 / 21 | 1 |
| 08 | storm (q) | 67, 70 | 44, 34 | 19 / 22 | 2 |
| 08 | wood (q) | 62, 57 | 39, 57 | 18 / 20 | 1 |
| 08 | battle (q) | 53, 51 | 23, 31 | 19 / 20 | 2 |
| 08 | swords (q) | 64, 64 | 9, 20 | 22 / 23 | 2 |
| 08 | death (q) | 53, 61 | 0, 7 | 16 / 19 | 1 |
| 08 | herald (q) | 118, 104 | 39, 24 | 17 / 21 | 3 |
| 08 | fall (q) | 55, 55 | 7, 7 | 15 / 18 | 2 |
| 08 | bridge | 23, 20 | 14, 7 | 15 / 18 | 1 |
| 08 | page (q) | 14, 14 | 14, 14 | 5 / 6 | 0 |
| 09 | roof | 24, 54 | 12, 21 | 1 / 2 | 2 |
| 09 | knocking | 5, 10 | 0, 0 | 3 / 5 | 1 |
| 09 | door (q) | 30, 21 | 19, 13 | 3 / 6 | 2 |
| 09 | down (q) | 89, 85 | 88, 84 | 1 / 3 | 1 |
| 09 | lean (q) | 37, 38 | 5, 0 | 2 / 6 | 1 |
| 09 | cloth | 64, 88 | 20, 18 | 5 / 9 | 2 |
| 09 | lift | 28, 26 | 20, 18 | 6 / 7 | 2 |
| 09 | ward (q) | 56, 63 | 45, 56 | 4 / 7 | 1 |
| 09 | saws (q) | 32, 27 | 13, 6 | 7 / 9 | 2 |
| 09 | last (q) | 24, 29 | 24, 29 | 2 / 2 | 1 |
| 09 | drive (q) | 95, 83 | 47, 19 | 3 / 5 | 2 |
| 09 | look (q) | 16, 16 | 16, 16 | 2 / 3 | 2 |
| 10 | market (q) | 52, 52 | 27, 27 | 7 / 11 | 1 |
| 10 | reader (q) | 26, 22 | 12, 7 | 6 / 7 | 2 |
| 10 | place (q) | 7, 6 | 7, 6 | 7 / 7 | 1 |
| 10 | shot (q) | 20, 33 | 20, 33 | 5 / 7 | 0 |
| 10 | houses | 63, 164 | 0, 19 | 6 / 9 | 2 |
| 10 | list (q) | 16, 17 | 8, 7 | 7 / 10 | 1 |
| 10 | two (q) | 23, 19 | 8, 5 | 7 / 11 | 2 |
| 10 | one (q) | 30, 24 | 15, 6 | 5 / 8 | 1 |
| 10 | wire (q) | 64, 56 | 30, 24 | 6 / 7 | 1 |
| 10 | power (q) | 46, 42 | 23, 22 | 6 / 7 | 2 |
| 10 | star (q) | 96, 64 | 23, 13 | 4 / 7 | 1 |
| 10 | court (q) | 24, 22 | 0, 0 | 4 / 5 | 2 |
| 10 | names (q) | 37, 58 | 5, 12 | 5 / 5 | 1 |
| 11 | load (q) | 11, 10 | 0, 0 | 3 / 3 | 1 |
| 11 | chase | 41, 50 | 0, 9 | 1 / 2 | 1 |
| 11 | run | 369, 458 | 15, 17 | 3 / 5 | 3 |
| 11 | wagons | 170, 9 | 23, 9 | 3 / 4 | 2 |
| 11 | gold | 84, 37 | 54, 0 | 3 / 4 | 2 |
| 11 | porch (q) | 3, 3 | 0, 0 | 2 / 3 | 2 |
| 12 | candles (q) | 7, 7 | 0, 0 | 1 / 5 | 0 |
| 12 | quiet (q) | 227, 224 | 39, 16 | 6 / 10 | 2 |
| 12 | dark (q) | 230, 395 | 17, 22 | 5 / 9 | 2 |
| 12 | door (q) | 571, 165+245 lost | 24, 16 | 5 / 7 | 2 |
| 12 | names (q) | 13, 38+1 lost | 13, 30 | 2 / 5 | 1 |
| 13 | rain (q) | 81, 104 | 23, 17 | 1 / 1 | 1 |
| 13 | queue | 299, 299 | 39, 31 | 1 / 1 | 1 |
| 13 | tower (q) | 161, 205 | 36, 20 | 1 / 4 | 2 |
| 13 | out | 84, 148 | 17, 12 | 1 / 2 | 2 |
| 13 | counted (q) | 1, 1 | 0, 0 | 2 / 2 | 2 |
| 14 | site (q) | 72, 77 | 22, 27 | 1 / 4 | 1 |
| 14 | forge | 19, 34 | 0, 14 | 3 / 4 | 2 |
| 14 | store | 256, 93 | 23, 8 | 2 / 4 | 2 |
| 14 | gun | 38, 845 | 18, 26 | 2 / 4 | 2 |
| 14 | learned | 301, 153 | 18, 30 | 3 / 3 | 1 |
| 14 | last (q) | 1 | 0 | 2 / 2 | 1 |
| 15 | stable (q) | 11, 11 | 9, 11 | 4 / 5 | 1 |
| 15 | ready (q) | 140, 85 | 33, 10 | 5 / 5 | 2 |
| 15 | stampede | 31, 11 | 7, 9 | 3 / 4 | 2 |
| 15 | ride (q) | 49, 51 | 7, 0 | 2 / 6 | 2 |
| 15 | field | 5, 5 | 0, 0 | 2 / 2 | 2 |
| 15 | duel (q) | 130, 130 | 16, 26 | 1 / 3 | 2 |
| 15 | officers | 230+101 lost, 347+154 lost | 19, 48 | 2 / 3 | 2 |
| 15 | ridge | 78, 339 | 36, 24 | 2 / 2 | 2 |
| 15 | last (q) | 1, 1 | 0, 0 | 1 / 1 | 1 |
| 16 | wall (q) | 137, 150 | 74, 62 | 1 / 2 | 1 |
| 16 | quad | 98, 78 | 25, 18 | 1 / 2 | 2 |
| 16 | hill (q) | 56, 23 | 11, 11 | 1 / 1 | 1 |
| 16 | king (q) | 126, 212 | 40, 56 | 0 / 1 | 1 |
| 16 | class (q) | 45, 44 | 45, 44 | 1 / 1 | 1 |

### The tool
`tools/lab/crew.ts` plays a mission with one to four persons and writes down, twice a second, what each of them does, what there was to do within 45 m, and what the others did meanwhile.
- One game: `node --experimental-strip-types tools/lab/crew.ts 09-top-down --crew 4 --seed 1 --raw game.jsonl`. Then `sum *.jsonl` for one table of many games, `show game.jsonl` for a page again without playing.
- For each act and player: something that counts (fights, uses, carries, drives, climbs, distracts, helps up, plays his part in a big moment), walks behind, nothing. Also the longest time without anything that counts, with place and second; how far apart; when two are needed at once and what the others do; who has each step of the big moment on his screen (the game's own camera, as in `lab moments`); who lies on the ground, how long, and how fast a standing friend could get there by the way he has to go.
- **What it cannot see.** Bots all walk to the same goal. They do not split up, talk, or notice that a friend could use them elsewhere. So what they did and what was there to do are measured apart: where nothing was there, people would find nothing either. Time in which the bots lost their way is marked and never counted as waiting. None of this says whether it is fun; only people can.
## Measured: answers to strong habits, missions 11 to 16
Clean checkout of 77ac5f7d, `tools/lab/answers.ts`, one player, seeds 1 and 2, the four pairs of habits, 12 minutes at most. **All 48 games ran**, none ended with an error (the longest took 59 s). Raw lines: `balance4/all.txt`, summary: `balance4/sum.txt`.
```
mission                   games  seen in  groups sent  two at once
11-last-mile                  8       0%          0.0          0 s
12-quiet-floor                8     100%          2.4         34 s
13-bus-loop                   8      88%          4.5         68 s
14-office-hours               8     100%          4.0          0 s
15-open-gym                   8      63%          1.1          0 s
16-first-day                  8      25%          0.9          0 s
all                          48      63%          2.1        102 s
```
**An answer was seen in 30 of 48 games.** Bots play, two games for each cell.

| mission | games with an answer seen | games in which one was wanted at all | seconds wanted, mean |
|---|---|---|---|
| 11 | 0 of 8 | 2 | 52 |
| 12 | 8 of 8 | 8 | 302 |
| 13 | 7 of 8 | 8 | 405 |
| 14 | 8 of 8 | 8 | 274 |
| 15 | 5 of 8 | 7 | 165 |
| 16 | 2 of 8 | 2 | 32 |

**What became of the groups** (`became`, all 48 games). Taken on: 74 times by men who live there (`at home`, in 31 games), and by 20 of the 93 groups that came while an answer was wanted (`answer`, in 15 games). Why the other 73 did not:

| reason | groups | games |
|---|---|---|
| not asked: fuse | 13 | 11 |
| no place | 12 | 10 |
| two in a row | 12 | 10 |
| somebody else was sent | 11 | 7 |
| not in this act | 10 | 6 |
| another one is still there | 7 | 5 |
| the same goal again | 5 | 5 |
| not asked: bell | 2 | 2 |
| not asked: drum | 1 | 1 |

No reason stands out. `fuse` is the first by a hair, 8 of its 13 in mission 14.

What I see in it:
- **Where nothing was seen, mostly nothing was wanted.** In 13 of the 18 games without an answer `wanted` is 0 s: the army never had a habit to answer, so no reason appears in `became` either. That is 6 of 8 games in mission 11 and 6 of 8 in mission 16, and one in mission 15. As I read `review()`, the habit was then below the threshold every time they looked. No act of these missions switches the answers off.
- Mission 11: in the two games in which an answer was wanted (`run,wheels`, 186 and 234 s) nobody took it on: once `no place`, once no group came while it was wanted.
- Men who live there carry most of it: 74 of 94.
- **The answer is often to another habit than the one the game began with.** One of the two given habits was answered in 19 games, only another one in 11. Of 12 games each: indoors 7, still 6, officer 4, roof 2, blast 1, **far, run and wheels 0**. In all 48 games no answer to `far`, `run` or `wheels` was ever seen.
- Two at once, which the head of the tool says should never be: 34 s in mission 12 (`still,blast`, seed 1) and 68 s in mission 13 (`roof,indoors`, seed 2).
- In three games men took an answer on and nobody saw it: 13 `run,wheels` seed 1, 15 `still,blast` seed 1, 15 `far,officer` seed 2. In the last one `sent` is 1 but `became` is empty, so one way of taking it on is not counted.
## Measured: balance, missions 01 to 04
Clean checkout of build 8529f1c2. **All 144 games ran and all 144 are in the table**; none ended with an error, none was stopped (the slowest took 146 s). Four at a time. `balance/all-01-04.txt`, `balance/sum-01-04.txt`.
```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
01-quiet-hours               36                  2.4                3.2          5%         3%        28     16%
02-toll-road                 36                  2.5                9.3          5%         6%        35     24%
03-dine-in                   36                  0.4                3.3          0%         0%        18     36%
04-new-year                  36                  4.2                0.0          0%         0%        81     12%
all                         144                  2.4                3.9          4%         4%        40     18%
easy, 1 player               12                  2.3                2.7          0%         0%        40     12%
easy, 2 players              12                  2.1                3.3          0%         5%        37     12%
easy, 3 players              12                  0.7                3.7          0%         0%        26     17%
easy, 4 players              12                  1.5                4.5          7%         4%        32     24%
hard, 1 player               12                  3.8                3.8          9%         0%        51     12%
hard, 2 players              12                  2.6                4.4          4%         0%        49     16%
hard, 3 players              12                  3.1                5.2          3%        10%        41     17%
hard, 4 players              12                  3.5                5.0          3%         7%        49     20%
regular, 1 player            12                  2.9                2.5          7%         0%        45     20%
regular, 2 players           12                  2.2                4.0          0%         8%        41     18%
regular, 3 players           12                  2.1                3.7          9%         5%        40     15%
regular, 4 players           12                  2.8                4.3          4%         8%        44     20%
```
What I see in it, three seeds for each cell, bots only:
- **Mission 04: not one encounter in 36 games of five minutes**, and yet the most downs of the four (4.2). Alone 6.7 / 8.7 / 8.7 on easy / regular / hard, with four players 1.2 / 2.8 / 4.0: it is hardest for one.
- Mission 01 the other way round: alone 0.0 / 0.7 / 1.3, with four players 2.8 / 6.3 / 4.8.
- Easy against regular: hardly any difference alone and with two (2.3 to 2.9, 2.1 to 2.2), a clear one with three and four (0.7 to 2.1, 1.5 to 2.8). Mission 03 is almost free of downs on every level.
## Measured: network, missions 09 to 12, old (0d072bad, `net/`) against new (86eaa4c4, `net3/`)
**All 28 jobs ran on both sides. No job stopped on an error, none took more than twenty minutes** (the longest 284 s). `net2/` was stopped after your correction and is not on the branch. The plain tables of `evening.ts sum` are in `net/sum-tour.txt`, `net/sum-play.txt`, `net3/sum-tour.txt`, `net3/sum-play.txt`.
Test files on 86eaa4c4, each once: `life.test.ts` 8 of 8, `moments.test.ts` 19 of 19, `together.test.ts` 12 of 12. **Nothing fails, nothing was skipped.** Outputs: `net3/test-*.txt`. They play mission 13 and small stages, not 09 to 12.

Old → new. `tour` is 30 s in every act, `play` up to 12 minutes or until the mission is finished.

| run | mission | ping | >5cm/min | >30cm/min | of these on foot | jumps | jerks/min | KB/s | not heard | late | minutes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| tour | 09-top-down | 20 | 17.4 → 5.2 | 6.65 → 0.22 | 5.78 → 0.22 | 80 → 0 | 13.1 → 0.6 | 14.0 → 14.3 | 21 → 21 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 80 | 12.0 → 8.6 | 2.72 → 0.70 | 1.96 → 0.31 | 19 → 1 | 6.3 → 4.6 | 13.7 → 12.9 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 09-top-down | 150 | 38.1 → 6.5 | 6.10 → 0.90 | 4.04 → 0.00 | 40 → 8 | 8.7 → 2.2 | 15.2 → 14.0 | 0 → 0 | 0 → 0 | 3.6 → 3.6 |
| tour | 10-epiphany | 20 | 3.8 → 18.6 | 2.21 → 0.26 | 0.18 → 0.26 | 21 → 0 | 7.8 → 5.6 | 23.3 → 21.8 | 17 → 17 | 2 → 2 | 3.1 → 3.1 |
| tour | 10-epiphany | 80 | 7.7 → 10.9 | 3.27 → 2.09 | 0.20 → 1.09 | 23 → 12 | 7.8 → 5.3 | 23.4 → 22.4 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 10-epiphany | 150 | 15.2 → 11.5 | 6.13 → 1.91 | 1.64 → 1.05 | 35 → 5 | 12.3 → 5.2 | 23.6 → 23.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 20 | 13.7 → 19.5 | 1.30 → 0.78 | 0.00 → 0.00 | 0 → 0 | 4.4 → 1.2 | 13.0 → 12.9 | 2 → 2 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 80 | 17.4 → 23.1 | 2.48 → 3.26 | 0.30 → 1.00 | 2 → 2 | 3.2 → 1.4 | 10.8 → 14.1 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 11-last-mile | 150 | 13.9 → 10.5 | 2.40 → 2.10 | 0.65 → 0.19 | 2 → 2 | 3.6 → 3.5 | 11.9 → 12.8 | 0 → 0 | 0 → 0 | 3.1 → 3.1 |
| tour | 12-quiet-floor | 20 | 1.6 → 3.6 | 0.11 → 0.10 | 0.11 → 0.10 | 0 → 0 | 5.0 → 4.0 | 6.8 → 7.1 | 4 → 4 | 2 → 2 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 80 | 3.7 → 5.5 | 0.36 → 0.98 | 0.36 → 0.98 | 0 → 0 | 3.7 → 2.2 | 7.2 → 7.4 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| tour | 12-quiet-floor | 150 | 4.6 → 8.0 | 0.78 → 0.80 | 0.39 → 0.80 | 0 → 0 | 3.0 → 2.7 | 7.6 → 8.3 | 0 → 0 | 0 → 0 | 2.6 → 2.6 |
| play | 09-top-down | 20 | 7.1 → 3.8 | 1.45 → 0.40 | 1.01 → 0.32 | 16 → 1 | 5.6 → 1.5 | 13.9 → 13.3 | 21 → 21 | 0 → 0 | 4.5 → 3.3 |
| play | 09-top-down | 80 | 8.8 → 5.4 | 1.94 → 0.79 | 1.32 → 0.32 | 18 → 0 | 3.2 → 1.9 | 13.6 → 14.6 | 0 → 0 | 0 → 0 | 3.9 → 3.5 |
| play | 09-top-down | 150 | 69.2 → 12.3 | 14.90 → 0.37 | 3.48 → 0.07 | 26 → 1 | 6.7 → 0.9 | 13.9 → 12.6 | 0 → 0 | 0 → 0 | 3.5 → 3.9 |
| play | 10-epiphany | 20 | 4.4 → 4.3 | 2.27 → 1.19 | 0.05 → 0.08 | 36 → 4 | 8.7 → 5.1 | 19.4 → 18.9 | 17 → 17 | 4 → 2 | 5.2 → 3.1 |
| play | 10-epiphany | 80 | 3.9 → 5.6 | 1.19 → 1.05 | 1.02 → 1.05 | 5 → 0 | 1.8 → 0.7 | 20.5 → 21.4 | 0 → 0 | 0 → 0 | 3.6 → 2.9 |
| play | 10-epiphany | 150 | 8.1 → 6.2 | 2.56 → 1.13 | 1.07 → 0.96 | 29 → 4 | 4.3 → 3.1 | 15.8 → 19.3 | 0 → 0 | 0 → 0 | 9.7 → 5.2 |
| play | 11-last-mile | 20 | 5.5 → 7.4 | 0.70 → 0.73 | 0.19 → 0.18 | 6 → 0 | 2.8 → 2.3 | 10.1 → 9.5 | 2 → 36 | 0 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 80 | 9.8 → 8.8 | 2.45 → 0.78 | 0.66 → 0.14 | 9 → 1 | 2.1 → 1.5 | 8.6 → 11.7 | 1 → 0 | 6 → 0 | 12.1 → 12.1 |
| play | 11-last-mile | 150 | 10.7 → 8.8 | 2.89 → 1.28 | 0.50 → 0.29 | 7 → 0 | 3.0 → 1.2 | 9.9 → 9.1 | 0 → 27 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 20 | 3.1 → 2.8 | 0.38 → 0.22 | 0.36 → 0.22 | 0 → 4 | 5.6 → 3.9 | 6.6 → 7.2 | 4 → 4 | 4 → 4 | 12.1 → 12.1 |
| play | 12-quiet-floor | 80 | 5.3 → 5.7 | 0.86 → 1.31 | 0.81 → 1.01 | 1 → 0 | 6.3 → 5.0 | 7.2 → 6.8 | 0 → 0 | 0 → 0 | 12.1 → 12.1 |
| play | 12-quiet-floor | 150 | 15.9 → 5.3 | 4.30 → 0.72 | 2.04 → 0.72 | 1 → 0 | 3.3 → 4.6 | 8.1 → 7.7 | 0 → 0 | 0 → 0 | 12.1 → 6.6 |

**The test itself has changed between the two commits**, so not every column compares the game alone:
- `>5cm`: the new test leaves out who is put somewhere, gets in or out, or is dead. I have worked out the old numbers by the same rule here; `net/sum-*.txt` has them as they were printed.
- `>30cm` and `jumps`: the new test no longer judges anybody who is dragged, held, lifted, or on a rope, nor passengers. A part of the gain is this. **"Of these on foot" (on foot and in a crowd) is the fair column**, nearly the same rule on both sides.
- `not heard`: the new test also counts projectiles, hooks and `moved`. The 36 and 27 in mission 11 are crossbow bolts (and at 20 ms the two of tick 1), so they are not a loss against the old state. The numbers at 20 ms (21, 17, 2, 4) are the same on both sides and all from tick 1, before anybody has begun.
- One run for each cell. A difference in a single row can be chance.

**Better**
- Mission 09, clearly and in all six runs: corrections over 30 cm on foot from 1.0 to 5.8 a minute down to 0 to 0.3, jumps from 199 to 11 in all.
- Jumps over 2.5 m, all 24 runs together: 376 → 45 (a part of it is the rule above).
- Jerks of the picture: fewer in 23 of 24 runs.
- Mission 09, somebody away for more than two minutes: 192 panels differed for two friends, now good.

**Worse, or not mended**
- Mission 09, `late`: "three seconds after the fourth came: 192 panels stand differently for friend 0" (1, 2 and 3 as well). Before, only a told thing was missing there. The number is the one that the case `back` had before.
- Mission 09, `loading` (a new case, so no old value): "after twenty seconds of loading: 44 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, `asleep`, the same as before: "the tab is in front again: 84 panels stand differently for friend 0" (1 and 2 as well).
- Mission 09, walls: in all six runs on both sides everybody had at some moment at least 190 panels that stood differently. In the new run `play` at 150 ms two friends had 940.
- Mission 10, `stall`: "after three dead seconds: friend 1 knows 14 of 15 things that were told". It was good before.
- Small corrections (5 to 30 cm) on foot are more frequent in some runs: mission 10 `tour` at 20 ms, 14 → 206 of them. In all, `>5cm` is lower in 14 runs and higher in 10.
- Mission 12 at 80 ms and mission 10 `tour` at 80 ms: more corrections over 30 cm on foot than before (0.36 → 0.98, 0.81 → 1.01, 0.20 → 1.09).
- Mission 11, driver at the wheel: 27 → 60 corrections over 30 cm in six runs, but the worst is smaller (4.0 → 2.2 m). How long somebody drove differs from run to run.
- Mission 11 `tour` at 80 ms: one correction of 1828 m on foot, on both sides (1837 m before). Probably the jump of the tour to another act; I have not looked into it.

`life.ts`, all other cases: good, on both sides.
## Tested earlier (groups)
These numbers are from builds before today's, and both sides had the built city of 05:55.
- Groups: 112 tests, green. For each group one where it works and one for every way to break it, the same after a restore, somebody who joins late, one to four players, fair from the player's side (warning, at most one thing that takes control). With each patch alone and with `ready` and `men` together: green.
- All test files of the repository on this build (3f38f4c), without and with my branch: the same 21 fail on both sides (some because this machine lacks parts of the built assets), 1264 pass there and 1270 here.
- `npm run lab`, all 16 missions, 256 games each, **played on the build before this one (68df753)**, as were the numbers below: 244 finished on the build and 244 with my branch, mission by mission the same, with the same problems. With `ready` and `men` 242; the one game of mission 13 that hangs has no group near it. The build has my groups of `e9abf43` in it. Against a build with no groups at all I compared earlier, and no difference could be shown there either.
- `lab numbers`, 13 missions, 52 games each, what the bots got to see:

| | groups formed | main act shown | down in 10 min |
|---|---|---|---|
| my branch | 43 | 23 | 2.2 |
| with `ready` | 42 | 18 | 2.4 |
| with `ready` and `men` | 32 | 10 | 2.4 |

  All eight kinds came. Main acts on my branch: drum 8, shields 7, engineers 4, riders 2, archers 1, falcon 1, **hooks 0, smoke 0**: these two form, but are beaten or left behind before the throw or the rush.
- Forms when the director sends it between houses, distance to the player, eight games each: 4 to 16 m as it is, 21 to 34 m with `ready.patch`.
- Cost, 300 awake men and four players: bands and groups take 1.5 to 2.9 % of a tick with one to five of them at once, about 0.03 ms. A whole tick, p95: 1.37 to 1.41 ms without groups on this build, 1.32 to 1.62 with them, depending on how the fight goes. **So single fights are over the 1.5 allowed**, and the build alone is close to it. At most 0.7 KB of state for each group.
- 200 games with random goals, places and players: no crash, no broken number.
## Pictures, please
Each of the eight yards, player at [1458.5, -37, -240] looking north, 16:00, clear, 45 s of film with sound. They come 3 s after the start, from 38 m. What I want to know:
- Can one tell from 40 m, without the name, which group it is?
- `yard-shields`: do the gaps show when it opens? `yard-drum`: does one see the officer step out at the roll? `yard-hooks`: does the swinging before the shields look like swinging (it is the `operate` animation)?
- `yard-engineers`: do the mantlets look like something two men have just hammered together?
- `yard-smoke`: do men stick out of the clouds while they gather?
## Needs from others
Patches in `src/sim/groups/patches/`, made again on c18095e3, each alone or both, each with a test that fails without it:
1. **`ready.patch`** (`bands.ts`, `population.ts`, one number in my `ground.ts`), owner of the soldiers: a group with a plan gets ready round the corner and waits there, up to ten seconds, instead of forming under the player's nose. I expected more main acts from it, and the bots did not see more (table above). What it does give is distance: nobody has a drum forming at his elbow. A matter of taste, so look at it in a yard with houses.
2. **`stones.patch`** (mission 09, `cloth.ts`, two lines): a bug that is there without my groups. `cloth/1` means both "player 1 carries it" and "stone 1 has been thrown". With player 1 or 2 on the ground after red cloth was hung, a stone comes in every tick for 2.4 s: 174 instead of 3 in its test. `tests/missions/top-down.test.ts` (four players) turned red on it with my branch on the build before the last, and green with this patch. In the rewritten mission it is still there, and `top-down.test.ts` is green with the patch.
Also:
- Missions with a group of their own called `riders` (02, 03, 07, 08, 13), `hooks` (03, 07, 13) or `shields` (09) never get the plan of that name. If they should: `plan: 'riders'` in that line.
- The director's announced `falcon` and `drum` (`specials` in `director.ts`) have these names as well, but no plan.
- `band/<plan>/there` says that they stand at the door, the captive or the cargo. What becomes of it is up to the mission; the plans free and take nothing themselves.
- Sound: `line` (spears down, the horses come next), `cry` and `quiet` (before the rush out of the smoke) have only the drum that every unknown phase gets.
- Lab: in mission 10 the player of the lab gets stuck in the hole at -180, -26.6, 727.7. In mission 07 a lone spearman stood stuck at 511, -40, 119 (seen on the build before this one).
## Open
- **I cannot judge whether it is fun, how it looks or how it sounds.** Nothing was rendered or heard. The tests show that it works and is fair, nothing more.
- In the open at 28 m a good shot still beats some of them before they have done anything: of 12 games each, engineers finished a wall in 5 and riders charged in 4, even with more big shields. They need corners.
- Groups are rare: less than one in a game of eight minutes, and 43 of them showed 23 main acts, several of these from the same group. On open ground a test proves each of them; in the missions `hooks` and `smoke` have not shown theirs once on this branch. If you want to see more of them, the lever is the director's limits, not the plans.
- A small effect on "big moments" that fail in the lab cannot be excluded: one other random number changes as many of them as the groups do.
- When a group breaks, those who come back are ordinary soldiers.
- Not built: meat for the dogs, taking a horse, naming the officer, stakes and platforms, wind other than storm, arrows on a fixed place.
- Of the sources in `SOURCES.md` I read only the excerpts a search shows, not the whole texts.
