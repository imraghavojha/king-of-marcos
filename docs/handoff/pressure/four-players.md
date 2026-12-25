# Four players: why the balance step does almost nothing (25 December)

**The cause that matters most: the places are taken by men who are still far away, and those are shot before they arrive.**

A man counts as one of the five from the moment he sets off, up to 24 m out. He is on his way for about 3 s, four guns see him, and he dies 6 to 9 m short. As long as he runs, his place is taken, so nobody who already stands near is called (`drive.ts` counts him, and so does the older call-out in `front.ts`). The step sent two to three times as many men, but nearly all the new ones from far off:

| One game each, four players, seed 1 | set out per player and minute, before / after | of them from under 10 m | arrive and strike: called as before | arrive and strike: sent by the step | downs |
|---|---|---|---|---|---|
| 02 | 3.8 / 11.3 | 75 / 20 % | 23 % | **10 %** | 2 / 1 |
| 13 | 3.9 / 8.8 | 53 / 27 % | 26 % | **22 %** | 16 / 33 |
| 15 | 12.5 / 13.9 | 20 / 13 % | 4 % | **1 %** | 1 / 0 |
| 16 | 6.8 / 11.2 | 60 / 41 % | 25 % | **6 %** | 1 / 3 |

Mission 13 is the one where the step worked, and the one where those who are sent do arrive.

All 16 missions together, four players: **0.99 before, 1.06 after**. About 2 or more is reached by three missions before (01, 08, 14) and four after (01, 11, 13, 14).

## Your four questions
- **Too few near?** Not in 02, 13, 16: enough for five in 69, 85 and 71 % of the time in danger. Yes in 15 (41 %) and 10 (21 %). In the game of 10 not one soldier's blow hit: its 7 downs came from something else.
- **One after the other?** Yes: about 3 are on their way at a time, but on average only 0.1 to 0.6 strike. Going together does not help by itself: 16 % arrive alone, 13 to 20 % with others beside them. Setting off unseen does not help either (6 %).
- **Spread over the four?** Mostly. When two or more strike at once, it is at different players in 260 of 274 cases (16) and 438 of 629 (13); in 02 in 24 of 58.
- **Nobody reaches a player who moves?** That is the second cause. Of the close blows 12 of 84 hit (02), 22 of 123 (16), 103 of 466 (13), 0 of 12 (15). About half simply miss: he has walked 1.3 to 1.9 m on during the warning. I would not touch that: it is what the warning is for.

What decides is the distance. Set off from 5 to 10 m: 27 % strike. From 10 to 30 m: 10 to 16 %.

## Mission 8: why it became easier (2.17 to 1.59)
Most of it is the act `herald`: 15 downs before, 7 after. All four counted games of it played again on both commits, the same downs as in the count:

| `herald`, four games | before | after |
|---|---|---|
| men called out at a time | 1.0 | 1.9 |
| close blows | 19 | 17 |
| men killed per second | 0.72 | 0.83 |
| archers up at a time (as many come on: 156, 150) | 7.8 | 6.0 |
| bolts shot, and how many hit | 248, 52 | 163, 25 |

- **Most likely the same cause, seen from the other side.** Here the archers do the harm: 95 % of the wounds before, 85 % after. The step sends only men on foot. Twice as many set off, not one blow more comes of it, and they are shot sooner. The stage is emptier, so the archers are shot sooner too, and the act is over in 88 s, not 103.
- **Not the reason:** the 0.7 s after a push (42 ticks in four games), the rule for whoever is down (2 blows), or their own men in the archers' way (less often than before).
- **It may also be chance.** 15 to 7 comes about by luck in one of eight cases, 31 to 22 for the whole mission in one of four. That archers die sooner is clear in two of the four games only, and that the men on foot are the cause is my reading, not proven.

## Alone it is the same
Those sent arrive in 4, 3, 5 and 0 % of cases (02, 13, 15, 16), those called as before in 2 to 16 %. In 02 this cost the most: 27 % arrived before the step, 10 % after it.

## Proposal, one number: **10 m**
A man takes one of the 2, 3, 4, 5 places only once he is within 10 m of the player, or strikes. Whoever is further off still sets out, at most three for one player as now, but he blocks nobody: those who stand near are called as well. The rule has to hold in both places, `drive.ts` and `front.ts`. No new men, no more damage, no shorter warning; two blows at one player at most, as before.

What I expect, not measured: 02 and 16 rise with four, and alone gets back what it lost. **13 may go over 4.5**; then `MOST` from 3 to 2. In 03, 09, 10 and 15 it will do little where nobody is near. In 05 the step changes nothing at all: alone all eight games are the same to the last number, with four two of four. In 08 the archers decide, whom this rule does not touch; I expect no more there than what was lost. All of that is for the director and the acts, not for this step. I do not expect 2.0 in every mission from this alone.

## How sure is this
- The count, all 16 missions, without the broken game of 09: with four 0.99 to 1.06 downs in ten minutes, alone 1.30 to 1.19. Chance alone moves these by about 0.13 and 0.19. So "almost nothing" with four is right, and the fall alone is not proven.
- Big moments: none newly fails on a06459f2 (tester-m). One is slightly worse, 02 "falls", seen by 6/6/7 of seven, before 7/6/7. 11 gave no summary and is still open.
- The raw files hold sums for each act only, nothing about single men. So I played eight of the counted games again on each commit (02, 13, 15, 16, alone and with four, seed 1), 10 with four on the new one, and all four of 08 with four on both. Outside 08 one game a cell: good for the reasons, not for exact numbers.
- "27 % from under 10 m" are men who were near already. Whether more of them are near when they are called shows only the count.
- Tools: `zz-four.ts`, `zz-eight.ts`, `four-table.py`, `four-way.py` beside this page.
