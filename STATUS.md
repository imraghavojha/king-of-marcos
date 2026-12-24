state: ready
step: mission 14, the table for three commits is below; the cause comes next, with more seeds

## Take over
Nothing to take over yet. This is the table.

## Tested
Mission 14, regular, seeds 1 to 10, a person plays, 12 minutes at most. Sixty games, none crashed. Played with the classes of `tools/lab/numbers.ts`; `npm run lab -- numbers 14 --seeds 1 --crews 2` gives the same two games to the tick.

Downs in ten minutes for each player (all downs over all minutes; ± is one standard error between games):

| commit | alone | with two | downs in each game with two | restarts, two | to the end, two |
|---|---|---|---|---|---|
| b8bc33e0 (inputs 0802) | 5.5 ± 0.8 | 2.9 ± 0.5 | 8 11 1 7 3 3 3 9 9 1 | 8 | 7 of 10 |
| 894f210a (inputs 1021) | 3.0 ± 0.8 | 2.3 ± 0.5 | 4 4 1 4 4 6 1 4 1 14 | 9 | 7 of 10 |
| 552917bc (inputs 1021) | 2.9 ± 0.6 | 3.3 ± 0.5 | 4 5 4 10 8 5 12 3 12 0 | 14 | 8 of 10 |

By act, with two:

| commit | site | forge | store | gun | learned |
|---|---|---|---|---|---|
| b8bc33e0 | 0 | 0 | 2.4 | 3.6 | 4.0 |
| 894f210a | 0.8 | 0 | 1.8 | 3.1 | 3.6 |
| 552917bc | 0.8 | 0 | 3.6 | 3.8 | 4.7 |

- **The 0.6 is not there.** With two, b8bc33e0 has 2.9 and 894f210a 2.3. One game has between 0 and 14 downs, so a number from two or three games can be anything from 0.5 to 5.
- 3.9 fits what I see on 552917bc. From 894f210a to 552917bc it rises by 1.0 ± 0.7. That is not certain with ten seeds. Ten more for each commit are being played, and ten each with `tools/lab/balance.ts`, which has other seeds.

## Pictures, please
None.

## Needs from others
Which build, which tool and how many games gave the 0.6? If it is older than b8bc33e0, the commit is enough and I measure it too.

## Open
Who, from where, which group and which plan: being counted. First look: groups with a plan do hardly any of it.
