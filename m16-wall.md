# Mission 16, act `wall`, rebuilt: dacea312 (cloud/try-11-16) beside 12bb555c

24 December 2026, clean checkout with its own packs, Linux, 4 processors. Nothing repaired.

## 1. The tests, on dacea312

Nothing fails.

| file | tests | passed | failed | skipped | seconds |
|---|---|---|---|---|---|
| tests/missions/first-day.test.ts | 23 | 23 | 0 | 0 | 24 |
| tests/missions/life-16.test.ts | 41 | 41 | 0 | 0 | 154 |

## 2. Twelve games of the whole mission on dacea312

Played by the lab's measuring player with `zz-acts.ts` of cloud/unrest-2 (first number), my own count beside it (second number). Mine: "near" counts from the first attackers on (0:49) and leaves out whoever flees or cannot fight; "attacked" is a blow drawn at him or a wound in the last second.

| act `wall` | goal | alone, 8 games | with four, 4 games |
|---|---|---|---|
| finished | | 8 of 8 | 4 of 4 |
| an enemy within 25 m | 60 % or more | 64 % / 81 % | 64 % / 79 % |
| attacked | 8 to 20 % | **5 % / 7 %** | **7 % / 7 %** |
| longest with nothing | 10 s | 13 to 21 s / up to 19 s | 11 s / up to 25 s |
| health lost a minute | alone 20 to 60 | 27 (8 to 42) | 24 each |
| downs in the act | | 0.6 a game | 0.6 for each player |
| what costs the health | | burning ground 54 %, blow 27 %, fire pot bursting 7 %, shot 7 %, press 4 % | shot 29 %, burning ground 28 %, blow 24 %, fire pot bursting 18 %, press 1 % |
| length of the act | | 3:51 | 4:10 |
| ladders shoved over | | **none** | **none** |
| whole mission: downs in 10 min | alone 1 to 2.5, four 2 to 4.5 | 2.3 | **1.5** each |

The longest stretch of `zz-acts.ts` is the scene at the beginning, before the first attackers, in all games but one (13 to 14 s alone, 11 s with four; game 7: 21 s at 3:07).

**The ladders: two of the four cannot be shoved over.** The fires of the opening burn the wooden gate (house 5393). Its wall-walk, the only place from which ladders 2 and 3 can be reached, at (-318.4, -5.7, 48) and (-318.2, -5.7, 50.9), is gone at 1:00.0:
0.2 s after ladder 2 stands for the first time, and before ladder 3 ever does. The same second with seeds 1, 2 and 3, and wherever the player is, in the yard or on the terrace. Somebody I put on the walk falls into the yard after 0.3 s, 2.8 m under the hand's place, and a shove takes 0.8 s.
On 12bb555c the walk burns too, at 1:12, but there was nothing to shove. The tests do not see it, because they play on flat ground.
Ladders 0 and 1 at Derrick's upper windows do fall after 0.8 s for somebody who stands there. The measuring player shoved none in 12 games. It follows the marker and does not know that ladders can be shoved, so its zero says nothing about people.
With four, ladder 2 never stands in any of the four games; alone all four do.

### Alone

| seed | act | near 25 m, zz / own from the first men on | attacked, zz / own | longest with nothing, zz / own from the first men on | health a minute | downs in the act | by what | ladders shoved | whole mission | downs in 10 min |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 4:05 | 62 % / 77 % | 1 % / 2 % | 14 s / 17 s | 8 | 0 | - | 0 | finished 10:01, set down at the goal 1x | 1.0 |
| 2 | 3:52 | 67 % / 85 % | 9 % / 11 % | 13 s / 17 s | 26 | 1 | shot of a crossbowman | 0 | finished 8:11 | 3.7 |
| 3 | 3:36 | 69 % / 89 % | 1 % / 4 % | 13 s / 9 s | 24 | 0 | - | 0 | finished 11:30, set down at the goal 2x, 1 restart | 2.6 |
| 4 | 4:06 | 71 % / 88 % | 9 % / 10 % | 13 s / 16 s | 19 | 0 | - | 0 | finished 8:49 | 0.0 |
| 5 | 3:31 | 65 % / 84 % | 3 % / 5 % | 13 s / 11 s | 42 | 1 | burning ground | 0 | finished 9:46, 1 restart | 5.1 |
| 6 | 3:24 | 56 % / 73 % | 0 % / 2 % | 13 s / 9 s | 27 | 0 | - | 0 | finished 10:21 | 2.9 |
| 7 | 4:41 | 59 % / 72 % | 15 % / 17 % | 21 s / 19 s | 34 | 2 | blow of a manAtArms, blow of a spearman | 0 | finished 11:21, 1 restart | 1.8 |
| 8 | 3:31 | 63 % / 82 % | 1 % / 5 % | 13 s / 8 s | 41 | 1 | burning ground | 0 | finished 7:17 | 1.4 |

### With four (health for each player and minute, downs player by player)

| seed | act | near 25 m, zz / own from the first men on | attacked, zz / own | longest with nothing, zz / own from the first men on | health a minute | downs in the act | by what | ladders shoved | whole mission | downs in 10 min |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 4:59 | 73 % / 88 % | 11 % / 8 % | 11 s / 21 s | 23 | 2, 0, 1, 0 | blow of a spearman, blow of a manAtArms, blow of a manAtArms | 0 | finished 8:34 | 0.9 |
| 2 | 4:26 | 59 % / 72 % | 7 % / 6 % | 11 s / 18 s | 20 | 0, 1, 0, 0 | blow of a levy | 0 | finished 11:05 | 1.4 |
| 3 | 3:22 | 58 % / 77 % | 1 % / 2 % | 11 s / 23 s | 21 | 0, 1, 0, 1 | fire pot bursting, fire pot bursting | 0 | finished 7:11 | 0.7 |
| 4 | 3:51 | 62 % / 79 % | 7 % / 9 % | 11 s / 25 s | 34 | 1, 0, 1, 1 | shot of a crossbowman, fire pot bursting, blow of a spearman | 0 | finished 10:12, 1 restart | 2.7 |

"Set down at the goal" is the measuring tool: whoever comes no nearer to the marker for two minutes is put there.

### Beside 12bb555c, and 3. somebody who stands still

Being played.
