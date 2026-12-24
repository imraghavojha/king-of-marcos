state: ready
step: missions 05 to 08 measured, 144 of 144 games are in the table. The brief for habits.ts and answers.ts was finished before, its report stands below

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
