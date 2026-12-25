state: handoff
step: 10, 08 and 16 are done and pushed, one commit each. They wait for the count. Handover: docs/handoff/nearer-b.md

## Take over
All three only for three and four players, only mission files. Each goes in by itself, in any order, on cloud/next plus a06459f2 and 743baaa7. They also apply without a conflict on cloud/next d6b3435c with the newest pressure (f92c25d4).
One and two players: seed 1 is the same game to the last number for all three (positions and health of everybody, every second, compared with the commit before). Types clean.
1. **60a8b057, mission 10.** `content/missions/10-epiphany/` dark, NOTES; `tests/missions/epiphany.test.ts`.
   - What: only in `power`. The same men in the dark street come out of the nearest dark places, left and right in turn, not from up to 42 m. A man on his way takes nobody's turn before he is within 10 m, at most three on their way beside those.
   - Proof: epiphany.test.ts 83 of 83, two new. One game with four: men fell 9 m short, before 12 m (median). Nobody was wounded in this act, before or after.
2. **23032e66, mission 08.** `content/missions/08-command-performance/` fight, NOTES; `tests/missions/command.test.ts`.
   - What: only in `herald`. After the second wound the late lot's three shooters come up the east ramp, the other four up the west one as before.
   - Proof: command.test.ts 44 of 45, one new. **The red one is not from here**, see "Needs from others". One game with four: 9 downs before and after, harm by archers in `herald` 202 before, 250 after.
3. **9b038fae, mission 16.** `content/missions/16-first-day/` fray, NOTES; `tests/missions/first-day.test.ts`.
   - What: only in `wall`. Each player has four soldiers of his own who may come, and one with a crossbow. Before, four players shared nearly the same four.
   - Proof: first-day.test.ts 27 of 27, one new. One game with four: 121 men came within 10 m in `wall`, before 85; downs in this act 3, before 1.
4. 97d1c3ea, `tools/lab/zz-where.ts`, only a tool: who stands where in each act, who wounds, how far from somebody each man falls.

Blows at one player at once with four (zz-blows, one game each, my change in): 10 and 08 most 2 of all kinds, 1 from close by. 16 most 3 of all kinds, 2 from close by; the threes are two close blows and one shot, or one close, one shot and one rider, all in `quad` and `hill`, which I did not touch.

## For the testers
Seeds 1 to 8, regular, **four players, and three**. Each commit against the same code without it.
| Mission | Commit | Look at | What I expect |
|---|---|---|---|
| 10 | 60a8b057 | `power` | Men fall nearer. Downs of the whole mission hardly change: the judge does them, not the soldiers |
| 08 | 23032e66 | `herald` | A little more harm by archers, at most half a down more in ten minutes |
| 16 | 9b038fae | `wall` | The clearest: more men within 10 m, some more downs |

Bar for each: 2 to 4.5 downs of one player in ten minutes; not fewer finished games; no `!!` line in zz-blows (never three from close by). One and two players: the same hash from zz-where, seeds 1 to 3.
**Look hard at the restarts in 16:** my one game had 1, the one before had none. One game says nothing about it.
Downs of my single games, whole mission, before and after: 10: 10 and 16 (the extra ones are the judge's in `court`), 08: 9 and 9, 16: 13 and 12.

## Needs from others
1. **Session pressure or the Level engine: a test of mission 08 is red with the pressure commits.** `command.test.ts`, "then they are given real swords …": `4: 132 jumps off the gantry`. Green on cloud/next d6b3435c, red with a06459f2 and 743baaa7 without my change, still red with f92c25d4. Only src/sim differs. What happens: four players, act `death`, scene `king`, tick 3300. Soldier 132 of `company` stands quietly on the west gantry (passive, speed 0) and within one tick is 0.5 m further on and 5.2 m lower. There is floor under him where he stood, up to 8.7 m from the middle. I did not find which line moves him.
2. Mission 10, whoever has it next: four at the cord in `power` who all look at the Square, and nobody comes at all, before and after my change. None of the 13 places counts as `hidden` (director.ts), because a pane of glass counts as open. In whole games somebody always looks away.

## Pictures, please
None. Nothing new to look at.
