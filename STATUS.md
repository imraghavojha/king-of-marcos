state: ready
step: network matrix for missions 13 to 16 again, on 8529f1c2. All 28 results are there, two jobs needed a second go. The first matrix and everything before it stand below

## Network matrix again: 0d072bad → 8529f1c2

Fresh checkout of 8529f1c2, same commands, same seed, outputs in `net2/` under the same names as in `net/`. `tests/net/evening.ts` and `friends.ts` have not changed in between, so the numbers can be compared.

**Jobs that stopped on an error: two.** `13-bus-loop.12min.ping20` (after 147 s) and `13-bus-loop.12min.ping80` (after 128 s) were killed by the kernel, exit code 137, without a line of output. The machine was out of memory: such a job grows to 3.5 to 3.7 GB, four of them do not fit into 16. I ran both again, one at a time, and they ended well. The outputs in `net2/` are from that second go. The other 26 ran at the first go, nothing stands under `stopped`, no connection was lost, and nothing took longer than 4 min 31 s.

**One case of `life.ts` fails that was good before**: `15-open-gym back`, "the weapon is not the same". Three times out of three. See below.

Old → new, one number where nothing changed. **=** means that the whole output is the same to the last digit, but for the time it took.

### 1. All acts, 30 seconds in each

| Mission | Ping | Minutes | >5 cm/min | >30 cm/min | Jumps | KB/s | Top 5 s | Not heard | Late |
|---|---|---|---|---|---|---|---|---|---|
| 13-bus-loop = | 20 | 2.6 | 6.9 | 0.11 | 0 | 12.9 | 28.4 | 3 | 1 |
| 13-bus-loop = | 80 | 2.6 | 13.1 | 1.07 | 4 | 13.1 | 22.1 | 0 | 0 |
| 13-bus-loop = | 150 | 2.6 | 12.0 | 0.78 | 2 | 13.4 | 28.9 | 0 | 0 |
| 14-office-hours | 20 | 3.1 | 5.5 → 4.5 | 0.46 → 0.00 | 0 | 17.6 → 15.2 | 40.1 → 31.6 | 2 | 0 |
| 14-office-hours | 80 | 3.1 | 7.8 → 10.3 | 0.79 → 0.71 | 0 | 14.3 → 15.3 | 35.3 → 29.1 | 0 | 0 |
| 14-office-hours | 150 | 3.1 | 7.4 → 10.2 | 1.64 → 2.03 | 2 → 0 | 18.5 → 16.6 | 37.3 → 38.4 | 0 | 0 |
| 15-open-gym | 20 | 3.1 → 3.6 | 4.3 → 3.3 | 0.09 → 0.24 | 0 | 21.6 → 23.5 | 39.3 → 39.7 | 2 | 0 |
| 15-open-gym | 80 | 3.1 → 3.6 | 4.4 → 146.8 | 0.59 → 9.04 | 0 → 5 | 20.7 | 40.2 → 39.4 | 0 | 0 |
| 15-open-gym | 150 | 3.1 → 3.6 | 4.3 → 14.4 | 0.44 → 1.78 | 0 → 3 | 21.2 → 23.4 | 38.4 → 41.3 | 0 | 0 |
| 16-first-day = | 20 | 2.6 | 4.3 | 0.22 | 0 | 21.4 | 39.2 | 4 | 0 |
| 16-first-day = | 80 | 2.6 | 5.0 | 0.00 | 0 | 23.4 | 39.4 | 0 | 0 |
| 16-first-day = | 150 | 2.6 | 6.8 | 0.52 | 0 | 22.7 | 40.4 | 0 | 0 |

### 2. Twelve minutes

| Mission | Ping | Minutes | >5 cm/min | >30 cm/min | Jumps | KB/s | Top 5 s | Not heard | Late |
|---|---|---|---|---|---|---|---|---|---|
| 13-bus-loop = | 20 | 7.7 | 28.0 | 1.87 | 0 | 10.8 | 24.8 | 3 | 3 |
| 13-bus-loop = | 80 | 10.1 | 10.8 | 2.14 | 5 | 11.2 | 29.7 | 0 | 0 |
| 13-bus-loop = | 150 | 10.1 | 14.4 | 3.69 | 4 | 11.9 | 30.7 | 0 | 0 |
| 14-office-hours | 20 | 12.1 | 4.1 → 6.3 | 0.26 → 2.00 | 2 | 13.5 → 12.0 | 26.2 → 32.6 | 2 | 0 |
| 14-office-hours | 80 | 10.8 → 12.1 | 10.0 → 7.1 | 0.74 → 0.91 | 10 → 9 | 15.3 → 13.4 | 35.3 → 35.0 | 0 | 0 |
| 14-office-hours | 150 | 12.1 | 20.4 → 11.7 | 5.51 → 2.50 | 9 → 13 | 12.4 → 12.8 | 41.4 → 29.2 | 0 | 0 |
| 15-open-gym | 20 | 3.4 → 11.1 | 3.5 → 86.7 | 0.33 → 1.88 | 0 → 4 | 22.3 → 19.6 | 39.2 → 38.2 | 2 | 0 |
| 15-open-gym | 80 | 3.6 → 4.2 | 5.5 → 197.7 | 0.51 → 4.47 | 0 | 23.1 → 21.8 | 40.3 → 39.2 | 0 | 0 |
| 15-open-gym | 150 | 3.2 → 3.1 | 12.8 → 286.0 | 2.32 → 6.99 | 0 → 2 | 21.8 → 19.8 | 40.3 → 39.8 | 0 | 0 |
| 16-first-day | 20 | 9.2 → 8.5 | 2.6 → 4.6 | 0.34 → 0.73 | 4 | 27.9 → 27.6 | 39.5 | 4 | 1 |
| 16-first-day | 80 | 9.7 → 10.2 | 4.9 → 2.7 | 0.63 → 0.27 | 4 | 27.0 → 25.5 | 40.2 → 39.7 | 0 | 0 |
| 16-first-day | 150 | 8.9 → 11.0 | 6.6 → 9.7 | 1.20 → 2.85 | 7 → 8 | 27.4 → 26.8 | 40.6 → 41.2 | 0 | 0 |

### 3. The life of a room

27 of 28 are good. `life.ts` has a seventh case now, `lost`: the host's line breaks and somebody else goes on. It is good in all four missions.

### Better

- **14-office-hours, tours**: no jump any more with 150 ms (2 → 0), and the soldiers near by that a friend does not see went from 18.1 to 0.7 % of all looks there. With 20 ms no correction over 30 cm is left.
- **14-office-hours, 150 ms, twelve minutes**: corrections over 30 cm 5.51 → 2.50 a minute, but see "worse".
- **16-first-day, 80 ms, twelve minutes**: 0.63 → 0.27.

### Worse

- **15-open-gym, clearly.** Corrections over 5 cm a minute: 3.5 → 87, 5.5 → 198 and 12.8 → 286 in the runs of twelve minutes, 4.4 → 147 in the tour with 80 ms. Those over 30 cm and the jumps went up too.
  - Nearly all of them are "put somewhere": 2505 to 2858 in each run of twelve minutes, the middle one 0.33 m. "At the wheel" comes next, up to 3.50 m.
  - The mission has a new act since, `ride`, with horses. In the tour with 80 ms the first big one "at the wheel" falls into it (68.7 s). I take the ride to be the cause, but have not proved it.
  - A friend is more than 0.5 m from his place in 17.6 % of all looks with 150 ms (6.6 before), 9.2 % with 80 (3.2).
- **15-open-gym `back`**: when the line is there again he holds the same autoShotgun, 10 and 40 rounds. Two seconds later it is a leverAction with 8 and 36. He does nothing meanwhile. I have not looked for the reason.
- **14-office-hours, twelve minutes**: with 20 ms 0.26 → 2.00 over 30 cm. With 150 ms jumps 9 → 13, and soldiers not seen 0.1 → 14.4 %. With 80 ms the mission was complete after 10.8 minutes before, and now it is not after 12.
- **16-first-day, 150 ms, twelve minutes**: 1.20 → 2.85 over 30 cm.

### The same

- **13-bus-loop, all six, and the three tours of 16-first-day** are the same to the last digit. So the runs can be repeated exactly, and what differs elsewhere comes from the commit. What was wrong in 13 is still there: a jump of 46.53 m on foot and 17.0 % soldiers not seen, with 80 ms.
- **The longest jumps on foot are still there**, in twelve minutes with 20, 80 and 150 ms: 14 36.55, 6.11, 12.33 → 96.57, 8.04, 84.36 m. 15 0.54, 0.86, 1.31 → 130.28, 0.99, 0.40 m. 16 22.47, 22.79, 88.45 → 22.82, 111.08, 70.40 m.
- **16-first-day still takes the crew to the same place** near -23.6 5 -7.9 shortly before the end, 20 to 28 m, and one friend 111 m. Seen with 20 ms (481 s) and 80 ms (577 s). With 150 ms the AT lines end before that.
- "Not heard" is as before: only with 20 ms, 2 to 4 signals.

### To read them by

- In 14 and 16 the twelve minutes take another course as soon as one thing is different, and there is one run for each number. Small differences there are not a verdict on the repairs, neither the good nor the bad ones. 15 is far beyond that.
- Twelve jobs reach the 25 AT lines the script prints at most, seven did before.
- Four jobs of 12 minutes at a time are too many for 16 GB. Two or three are safe.

Nothing was repaired.

## Network matrix, missions 13 to 16

Fresh checkout of 0d072bad in a folder of its own, inputs from `tools/cloud/setup.sh --no-check`, nothing of this branch in it. Four jobs at a time, one run each with seed 1. The full output of each job, errors included, is in `net/`: `<mission>.tour.ping<P>.txt`, `<mission>.12min.ping<P>.txt`, `<mission>.life.txt`.

**Every job ran. None ended with an error (exit code 0, nothing under `stopped`), none lost a connection, none took more than twenty minutes.** The longest was `13-bus-loop.12min.ping150` with 5 min 47 s.

### 1. All acts, 30 seconds in each

```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
13-bus-loop               20     1      2.6       6.9       0.11      0  12.9     28.4          3     1
13-bus-loop               80     1      2.6      13.1       1.07      4  13.1     22.1          0     0
13-bus-loop              150     1      2.6      12.0       0.78      2  13.4     28.9          0     0
14-office-hours           20     1      3.1       5.5       0.46      0  17.6     40.1          2     0
14-office-hours           80     1      3.1       7.8       0.79      0  14.3     35.3          0     0
14-office-hours          150     1      3.1       7.4       1.64      2  18.5     37.3          0     0
15-open-gym               20     1      3.1       4.3       0.09      0  21.6     39.3          2     0
15-open-gym               80     1      3.1       4.4       0.59      0  20.7     40.2          0     0
15-open-gym              150     1      3.1       4.3       0.44      0  21.2     38.4          0     0
16-first-day              20     1      2.6       4.3       0.22      0  21.4     39.2          4     0
16-first-day              80     1      2.6       5.0       0.00      0  23.4     39.4          0     0
16-first-day             150     1      2.6       6.8       0.52      0  22.7     40.4          0     0
```

### 2. Twelve minutes

```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
13-bus-loop               20     1      7.7      28.0       1.87      0  10.8     24.8          3     3
13-bus-loop               80     1     10.1      10.8       2.14      5  11.2     29.7          0     0
13-bus-loop              150     1     10.1      14.4       3.69      4  11.9     30.7          0     0
14-office-hours           20     1     12.1       4.1       0.26      2  13.5     26.2          2     0
14-office-hours           80     1     10.8      10.0       0.74     10  15.3     35.3          0     0
14-office-hours          150     1     12.1      20.4       5.51      9  12.4     41.4          0     0
15-open-gym               20     1      3.4       3.5       0.33      0  22.3     39.2          2     0
15-open-gym               80     1      3.6       5.5       0.51      0  23.1     40.3          0     0
15-open-gym              150     1      3.2      12.8       2.32      0  21.8     40.3          0     0
16-first-day              20     1      9.2       2.6       0.34      4  27.9     39.5          4     1
16-first-day              80     1      9.7       4.9       0.63      4  27.0     40.2          0     0
16-first-day             150     1      8.9       6.6       1.20      7  27.4     40.6          0     0
```

### 3. The life of a room

All six cases (`late`, `back`, `host`, `down`, `asleep`, `stall`) are good in all four missions, 24 of 24.

### To read them by

- **Only two of the twelve runs under 2 took the twelve minutes**: 14-office-hours with 20 and 150, which were not through by then. The other ten ended when the mission was complete, 15-open-gym after 3.2 to 3.6 minutes.
- **One run for each number.** 13-bus-loop has 28.0 corrections over 5 cm a minute with 20 ms and 10.8 with 80. 636 of those with 20 ms are "beside a vehicle". One run does not show whether that comes from the ping or from what they happened to do.
- **`jumps` does not say how far.** On foot, from the AT lines:
  - `16-first-day.12min.ping150`, 265.8 s: friend 0 88.45 m and friend 1 60.74 m in the same moment, "inputs were lost or folded".
  - `13-bus-loop.12min.ping80`, 330.1 s: friend 0 34.38 m, "inputs were lost or folded". The worst on foot in that run is 46.53 m. It stands only in the PULL line, because the AT lines end at 25.
  - `14-office-hours.12min.ping20`: friend 3 36.55 m at 227.2 s, friend 2 21.89 m at 666.7 s, the latter from "downed" to "stand".
  - 16-first-day, all three runs of twelve minutes: 18 to 23 m for three or four friends at once, to the same place near -23.6 5 -7.9, about half a minute before the end (503, 524 and 549 s). That looks as if the mission puts them there and it is counted as "on foot". I have not looked into it.
- **Soldiers near by that a friend does not see**: 17.0 % of all looks in `13-bus-loop.12min.ping80`, 18.1 % in `14-office-hours.tour.ping150`, 10.7 % and 7.0 % in 13's tours with 80 and 150. Below 2 % everywhere else.
- **"Not heard" only happens with 20 ms**, in all eight of those runs. Each time signals of tick 1 are among them: the first act and its film, in 16-first-day also two ladders. In 13-bus-loop it is `bus/horn` too, which sounds several times, and the output does not say which one was missed.
- The script prints at most 25 AT lines for a job, and only those over 0.3 m. Seven jobs reach the 25: there are more than one can read there. `16-first-day.tour.ping80` has none.

Nothing was repaired.

## Balance of missions 05 to 08

Clean checkout of build 68df753 in a folder of its own, inputs from `tools/cloud/setup.sh`, nothing of this branch in it. `tools/lab/downs.ts`, four at a time, 1 to 4 players, easy, regular and hard, seeds 1, 2 and 3. All lines: `balance/all-05-08.txt`. The table: `balance/sum-05-08.txt`.

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
05-still-water               36                  0.1                0.0          0%         0%         5     42%
06-home-court                36                  0.5                5.0         14%         0%        16     38%
07-high-water                36                  4.7                7.8          1%         3%        49     26%
08-command-performance       36                  6.7                8.4          1%         0%        88     13%
all                         144                  3.2                5.5          4%         1%        41     20%
easy, 1 player               12                  1.9                4.1          0%         0%        40     11%
easy, 2 players              12                  2.8                4.3          0%         0%        41     15%
easy, 3 players              12                  1.1                5.6          0%         0%        22     24%
easy, 4 players              12                  3.1                4.2          5%         0%        37     21%
hard, 1 player               12                  3.3                5.1          0%         0%        53     20%
hard, 2 players              12                  3.7                5.3          3%         0%        50     22%
hard, 3 players              12                  3.4                8.6          9%         2%        42     21%
hard, 4 players              12                  4.1                5.8          3%         0%        43     19%
regular, 1 player            12                  3.0                4.5          0%         0%        51     14%
regular, 2 players           12                  2.3                6.3          3%         3%        40     22%
regular, 3 players           12                  2.0                6.9          9%         6%        32     24%
regular, 4 players           12                  5.0                5.0          7%         0%        53     21%
```

- **144 of 144 games are in the table.** None failed to run, none ended with an error, none was stopped. The longest took 57 s.
- **05-still-water had no encounter in any of its 36 games**, and 5 downs in all of them. The director sent nobody there. It pulls down every row for a level and a number of players.
- **73 games were over before five minutes**, because the mission had no objective any more: 27 in 05, 28 in 06, 13 in 07, 5 in 08. The shortest took 1.8 minutes (07, easy, 3 players, seed 3). The script does not say whether they were won.
- **Three seeds are few.** With four players in 08 there were 3, 8 and 28 downs on easy, 16, 26 and 33 on regular, 30, 4 and 11 on hard. That regular looks harder than hard with four players comes from there, and is not shown by this.
- By mission, downs in 10 minutes for each player on easy, regular, hard: 05 0.2, 0.1, 0.2. 06 0.2, 0.2, 1.1. 07 2.7, 4.5, 6.8. 08 5.8, 8.2, 6.2.
- `setup.sh` ended with NOT READY because of four tests, two in `blocks.test.ts` ("a friend sees the hands on it, over the net as well", "a post looks at whoever shoots, lets his friend come round the side, and is lost when he stands beside it") and two in `drag.test.ts` ("letting go stops, standing still for 0.3 s begins the revive", "a plain press on a friend still revives in 1.4 s"). 605 passed, types and the lab too. Nothing was repaired.

## Take over

1. `src/sim/answers.ts`: your version from build, with what I learned after you took mine. `habits.ts` is yours, unchanged.
2. `tests/sim/`: `answers*`, `habits.test.ts` and `choice-*`.
3. Nine yards in `content/missions/yard/director.ts`. The list of missions gets them with `git apply src/sim/choice/hooks/yards.patch`: `?mission=yard-habit-smoke`, `-mantlet`, `-watch`, `-spread`, `-decoy`, `-hounds`, `-stakes`, `-indoors`, and `-director` with everything. All my other patches are in build already.
4. Not part of the game: `src/sim/choice/offer/`, my old `choice.ts`, `difficulty.ts` and `tactics.ts`. Delete them when you have looked.

New in `answers.ts` against build:

- **The false officer was hardly ever understood.** He shouted before anybody could see him: 1 of 29 shouts was seen, and none of 11 groups was told. Now the first shout waits until somebody sees it: 12 of 15, and 10 of 12.
- Until an answer has been seen once in a mission, only groups come that can carry it, as in your version. After that horses, dogs and groups with a plan stay in the list. Sending them home every time was a present to the habit.
- Smoke is smaller and shorter, and they do not strike through it at somebody who has left.
- Two climb and two look up against somebody on a roof.
- If nobody has the breath to shout, they wait up to five seconds for somebody who has. Nobody is chosen who is marching, has just been hit or is in a rage.
- Planks: "Throw something!" and not "Go around!". Whoever went around did worse than whoever ignored them.

## Tested

- `tests/sim` and `tests/lab`: 683 pass, 5 fail, and the same 5 on an untouched build 68df753 here: two in `blocks`, two in `drag`, `occupied`. All of habits and answers pass.
- **Lab, all 16 missions, 243 games on each side**, build 8e9ab0e against this branch, both with an army that knows all eight habits from the start. No mission finishes less often, `13-bus-loop` 17 of 19 and not 16. New notes, one or two games each: a frozen soldier in 08, a missed moment in 09, one inside a wall and stacked soldiers in 11, stacked soldiers in 15. I played them again: nobody in them carries an answer. **Not run on 68df753, which has missions 5, 6, 7 and 9 new.**
- **That says less than it sounds**, because answers are rare there: 24 groups in 318 minutes.
- Bots, cost, difficulty and rhythm: `src/sim/choice/NOTES.md`. In short: 0.002 ms a tick (0.05 allowed), no answer costs a third, as many careful players get through and as many rests as with an army that knows nothing. Difficulty and rhythm were measured shortly before the last changes to who shouts and who comes first.

## Where I depart from the design, and why

- **Stakes and a rope across the way**: there is no object for either. A block of spears stands on the road (wheels), and dogs with spears in the lane (run). What one has to do is the same.
- **"No shield wall" (blast)**: pressure.ts forms it for each player, not for each group. While a group that keeps apart is near, nobody forms one.
- **run, wheels, indoors** need a place on his way, or him in a house, and never come right after another post. If there is none for eight seconds, an ordinary group comes.

## Pictures, please

`yard-habit-smoke`, `-spread`, `-mantlet` and `-decoy`, 90 s each. Can one see within four seconds what is different, without reading the line? With `-decoy`: does one notice that they look at the other man?

## Needs from others

- Voices for the eight lines in `answers.ts`, if they are not made yet. The one for `far` has changed.
- Stakes and a rope, as objects one can see and drive into.
- `tests/quick.txt`: `answers-shapes`, `answers-bots` and `answers-fair` take 15 to 30 s each.
- `content/missions/12-quiet-floor/places.ts` does not export `soundSources`, and `11-last-mile/places.ts` not `spurs`. So nobody in the lab can play 11-last-mile by its script.

## Open

- **In the campaign one hardly sees an answer.** Even an army that knows everything showed 20 in 318 minutes of the lab, in 10 of 16 missions. Half of the time there is no act or the director is off, and half of the groups have a plan or are horses or dogs. If it is to be a feature people talk about, more acts have to leave room for ordinary groups. That is a decision about the missions, not about `answers.ts`.
- **"The opposite habit does better against it than before" (section 8) is only met for `roof`** (+23 ± 8 %). `officer` (−13 ± 6) and `far` (−15 ± 6) are a little worse, the others as before within the error. Except for the officer, and for the roof and the house once they are answered, the opposite is still far better than the habit.
- **`roof` is a present to a bot** (+67 ± 16 %), `far` probably (+25 ± 13). More men come up, and he shoots them. Whether people feel cornered, a bot cannot say.
- **The army is slow to learn**: the first answer came after four to five minutes on regular (measured on 52c317e), as the three fights of the design ask for. In a short mission it depends on the save.
- Nobody has played this over a network, or looked at it. Whether it is fun, whether people notice that the army has noticed, and whether the gestures can be read, I cannot judge.
