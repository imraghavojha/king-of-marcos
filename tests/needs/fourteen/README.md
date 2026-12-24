# Mission 14 is harder for two: men on foot run down whoever faces them

| File | What |
|---|---|
| `chase.patch` | The change: three lines in `src/sim/chase.ts`, and one test in `tests/sim/chase.test.ts`. From the root: `git apply tests/needs/fourteen/chase.patch` |
| `who.ts` | Who puts players down, in which act, from where, with or without a tell, by whose order. For any mission: `node --experimental-strip-types --no-warnings tests/needs/fourteen/who.ts 14 --crew 2 --seeds 10`. The games are those of `npm run lab -- numbers`, tick for tick |

**The cause.** `fleeing()` in `src/sim/chase.ts:34` only asks how fast a player gets away from a man. Whoever steps back and shoots gets away from him as well. So levies, spearmen and men-at-arms run at 5.4 to 5.9 m/s at somebody who jogs backwards at 4.8 or less, and strike while they run (`army.ts:1165` and `army.ts:675`). In two games with two players 86 % and 62 % of all chasing was after somebody who was looking at them, and 90 % and 81 % of the blows on the run. The file came with 1dad490. It says itself what it is for: "Somebody runs away from them."

**The change.** A man closer than 75 degrees to where the player looks is not being run away from. Whoever turns his back is hunted as before: the three old tests of the chase pass unchanged.

Regular, two players, downs in ten minutes for each player:

| | seeds | downs | last blow by a man on foot | last blow by anything else | health lost to men on foot | restarts in a game |
|---|---|---|---|---|---|---|
| b8bc33e0 | 20 | 2.5 | 1.1 | 1.4 | 144 | 0.7 |
| 894f210a | 20 | 1.9 | 0.8 | 1.1 | 118 | 0.8 |
| 552917bc | 30 | 3.1 | 1.5 | 1.6 | 188 | 1.3 |
| 552917bc without `ready.patch` | 12 | the same games, tick for tick | | | | |
| 552917bc without `chase.ts` | 30 | 2.3 | 0.9 | 1.4 | 121 | 0.7 |
| 552917bc with `chase.patch` | 30 | 2.0 | 0.7 | 1.3 | 109 | 0.7 |
| b6c5193 | 10 | 1.9 | | | | 0.7 |
| b6c5193 with `chase.patch` | 10 | 1.1 | | | | 0.1 |

Tried and left out: the same, but whoever follows a player who steps back still gets out of breath. 1.7 in 15 games, against 1.5 with the short change in the same 15. No better, and longer.

**Do not trust ten games.** One game has between 0 and 15 downs. In mission 2 the first six seeds said that the patch does harm (0.2 against 1.1), and eighteen said that it does not (1.3 against 1.0).
