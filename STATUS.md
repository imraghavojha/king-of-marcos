state: ready
step: life in mission 15: all ten situations are in, tested and measured

## Take over
Task `blanco`, second job: ten small situations for mission 15 (docs/LIFE.md). Mine: `content/missions/15-open-gym/life.ts`, `src/client/stage/missions/15-life.ts`, `tests/missions/life-15.test.ts`, the part "Life" at the end of the mission's NOTES.md and of section 15 in SIGNALS.md. What they are is one table in NOTES.md.
The first job (Blanco Hall and its garage) is in `build` completely; nothing of it is missing there.
Five of the ten belong to Blanco: beds, wall, laundry inside, window half inside, and the charger below it. The others: broom and treadmill in the Rec Center, mare in the yard behind it, goal on the field, stake and lantern on the way to the hill.

## Lines changed in files of the mission's author
- `content/missions/15-open-gym/index.ts`: the import of `life, lifeProps`; `alive('life', life)` at the end of `works`; `...lifeProps` at the end of `props`.
- `src/client/stage/missions/15.ts`: the import of `life` from `15-life.ts`; `life(f);` as the second line of `openGym`.

Two effects the author should know. Whoever helps the groom to the end of his line gets the front doors opened by him (`gateFront`), so the herd goes over the field and the charge does not come. Two more horses can be ridden in Blanco and on the road (`life/charger`, `life/waits`), and the healthy mare at Read Street.

## Please film (one, 60 s, nobody shoots)
| s | Act | From | Towards |
|---|---|---|---|
| 0–20 | `ready`, not before second 17 of the mission | (-1107.1, 21.1, 85.5) | the free-throw line, (-1102.5, 21.1, 82) |
| 20–32 | `ready` | (-1134.4, 21.1, 25.2) | the treadmill, (-1137.4, 21.3, 18.8) |
| 32–46 | `officers` | (-1232.7, 29.4, 224.5) | the bunks, (-1232.3, 30.9, 220) |
| 46–60 | `ridge` | (-1394, 27.3, -112) | the lantern (-1387.4, 28.4, -114.6) and, behind it, Old Main |

To look at: do the three sleepers lie in their bunks or across them (`BEDS.lies`); does the broom sit in his hands; does the led horse walk or slide (mare, (-1156, 17, 98)); can one see the answer of Old Main at 1.36 km (`far/life/answer`).

## Measured
| | Before | With all ten |
|---|---|---|
| `lab -- 15 --seeds 3 --budget 300` | 30 games, 24 finished, 17 of 23 without the moments | 27 games, 22 finished |
| cannot finish | `officers` 5, `ready` 1 | `officers` 5 |
| nothing happens | 1 | 0 |
| soldiers stacked | 2 games | 7 games |
| `lab -- moments 15` | all seven saw it | all seven saw it; all steps within 5 points, except wall 94 % instead of 65 % for "shoots elsewhere" and sun 78 % instead of 85 % for "stays behind" |

- Fewer games because the lab stops on time, not because of an error.
- "Soldiers stacked" went up. I replayed all three reports: a `tackmen` patrol walks into one of the `smiths` at (-1144.5, 20.2, 31.6), two of `officers/street` meet at (-1280.7, 23.5, 239.3), and one of `field/street` stands where the captain appears, (-1290, 22, -28). None of them is mine. Patrols stack without my work too, but mine changes the order of the random numbers. A way to end the first: let the `tack` route pass beside `weights` instead of through it.
- Tests: `life-15` 39 of 39, `gym` 14 of 14, the three for mission 15 in `every`, types clean. Each situation: alone, passed or watched, used, spoiled; save and restore; late joiner; nobody through a wall; goal, treadmill and mare 3 m and more from ride and herd; groom and pilgrim are gone before the ride begins.
- No act waits for any of them, so they cost nobody time who ignores them.

Failing on plain `build`, before my first line, and not touched: 11 in `tests/sim`; in `tests/missions/c-signals` missions 1, 2, 4 and 14; in `tests/stage/stage.test.ts` 4 (12-quiet-floor stale props, blackout, wardrobe, civilian wrist). I did not run `tests/sim` again afterwards, because nothing in `src/sim` has changed.

## What I could not judge
- I have seen none of it. Whether it is funny, sad or noticed at all has to be seen by somebody.
- The lab's players hardly go into Blanco (below), so the situations there have been met by my tests only.
- Whether a led horse with a man beside it looks led: there is no rope between them.
- Nobody can hear them. See the next part.

## Needs from others
- **Sounds:** a knocking pipe (`life/wall/knock`, `answer`), three snores (`life/beds/snore0` to `2`), a thumping dryer as long as `life/wash/tore` and `over` are missing, a horse with a bad stomach (`life/mare/down`) and with a good one (`relief`), a horse that calls (`life/waits/calls`), a broom, a treadmill that runs down. Wall and beds need theirs most.
- **Movement:** sleeping. The three sleepers use the last frame of `knockdown`.
- **Engine:** a rope between a hand and a halter.

## For the author: the one change of shape that would help most
**Get them into Blanco. Make the house an act of its own.** From `npm run lab -- curve 15` (two games, 13:09 and 16:32):

- The longest stretch of one kind is 5:04 of fighting on foot in the open, from 3:52 in `duel` far into `officers`, and both games are over the three minutes of GAMEPLAY.md.
- `officers` lasts 271 s and 171 s. **Inside** a building the player is for 28 s of the first and for 0 s of the second. The mission's best house is hardly played.
- In both games `officers` ended because the lab helped the player on. It is also where 5 of 27 lab games cannot finish, as before my work; the one the lab shows stands at the portal, (-1324, 24, 211).

Why: the beacon is `banner`, on the roof at 32 m, from the first second. The lawn is full, `pressure` keeps sending men to it, and after 75 s `rally` sends four more out of the very door one should go in by.

What I would do:
1. `officers` becomes the way to the door: beacon `portal` (-1322.8, 23.57, 209.4), no `rally`, done as soon as somebody is inside it. 60 to 90 s.
2. A new act `house` with beacon on the west stair, (-1339.8, 23.67, 223.9), then map room (-1277.2, 26.5, 250.5), then rope (-1326.6, 33.2, 212.6). `quiet: true` until the first shot, no `pressure`, only the men of `house` who already sit there. It is a kind of play the second half does not have: sneaking, floor by floor, 2 to 3 minutes. The fight begins with the rope.
3. `rally` moves there, behind them: once the rope is cut the four come up the stairs.

Together the open fight should fall from 5:04 to under 3:00, the house rise from under 30 s to at least 2:00, and whoever is stuck at the portal gets a goal they can walk to. Two bots are not people: check it with the film and with one person first.
