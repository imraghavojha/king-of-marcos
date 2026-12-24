state: ready
step: mission 4, life: all ten are done and tested in the simulation. Nobody has seen them yet: the film comes next.

## Take over
- `content/missions/04-new-year/life.ts`, `src/client/stage/missions/04-life.ts`, `tests/missions/life-04.test.ts`, the part "Life" in the mission's NOTES.md and in section 04 of SIGNALS.md.
- The hook lines in `content/missions/04-new-year/index.ts`. They are on this branch and tested with it:
  - `import { life, lifeProps, lifeSetup } from './life.ts';`
  - in each of the four acts `always(life, evening, …)`. `life` comes first, because `evening` listens for one of its signals in the same tick.
  - `...lifeSetup,` in `setup`, after the line that switches off `gift3`
  - `...lifeProps,` as the last line of `props`
- The ten: 1 the line, 2 the fall, 3 Walter's corner, 4 the Guild's dogs, 5 the odds, 6 the girths, 7 the ankles, 8 the waltz, 9 the clicker, 10 the cart outside. The table in NOTES.md has place, cause, what one can do and what stays.
- For somebody alone: 1, 2, 4, 6 and 8 each make one round easier, 3, 5 and 7 give something to heal or to fight with, 9 and 10 help on the way out.

## Tested
- `tests/missions/life-04.test.ts`: 43 of 43. All ten without a player, each of the four ways to meet each of them, a checkpoint with everything untouched and with a friend in each of the ten, a checkpoint in the last round, a late joiner, the end of the show, reachable places, and what is drawn.
- `lab -- 04 --seeds 3 --budget 300`: 41 games before and 41 after, and all 34 ordinary games finish in both. The rows of the moments are the same. New is one man who walks on the spot at the wall of the south building (1290, −36, −135) in one game; none of mine goes there. Before, there was one pair of soldiers stacked instead.
- One earlier run, with four of the ten, had a jumper who did not get out of the cell. So ten games of only the jumper: 10 of 10 finish on `build` and 10 of 10 with the ten in it. The spot in the cell where he gets stuck for a while is there in both.
- `lab -- moments 04`: the output is identical to the one before I began.
- `gladiator.test.ts`: 14 of 14.
- The eight other test files that load this mission or the campaign: the same 14 failures with and without my work.
- `tests/sim` with the first four in it: 11 of 644 fail, as many as on `build` before I began. I kept only the number from that first run, not the names. Now it is 5, 164, 185, 214, 250, 450, 451, 464, 470, 578 and 608; 250 is "a pedestrian cannot walk through an empty sedan". Not run again with all ten.
- Not measured: how much it helps somebody alone. The players of the lab do not go looking for it, so 8.7 times down in ten minutes will not change in the lab by itself.
- Not tested: how anything looks. It has been counted and measured, not seen.

## Pictures, please
**One film of 60 s in which nobody shoots.** One start of the mission, the player stands still in the cell. Seven pieces, seconds after the start, world metres:

| Seconds | Camera | Target | What goes on |
|---|---|---|---|
| 28–36 | (1335.6, −34.6, −242.0) | (1330.8, −35.7, −246.6) | 4: the empty bucket, and the bread in two halves |
| 37–45 | (1356.3, −34.5, −239.0) | (1360.6, −35.0, −236.3) | 9: he goes to the door and looks in |
| 53–62 | (1345.9, −34.5, −226.5) | (1352.1, −35.3, −225.4) | 2: the long fall |
| 63–71 | (1338.6, −34.5, −199.4) | (1336.7, −35.4, −194.9) | 7: he tapes, and the next one sits and waits |
| 74–83 | (1356.7, −34.5, −221.8) | (1357.4, −35.2, −216.9) | 8: the waltz, and at 79 somebody's foot |
| 83–92 | (1340.0, −34.9, −191.1) | (1343.2, −35.5, −188.6) | 1: the end of the line. He looks along it |
| 93–102 | (1328.1, −34.5, −210.8) | (1325.7, −35.2, −206.4) | 5: they quarrel over the slate |

And three stills, because they decide something:
1. Walter's wall, any time: camera (1357.4, −34.4, −208.2), target (1359.6, −34.7, −209.1). Can one read the ring, the cross and the eleven strokes by one candle?
2. The girths, 5 s: camera (1325.2, −34.5, −157.2), target (1320.4, −35.3, −159.8). A folded shawl stands in for a saddle. Does it read as one?
3. The cart, any time: camera (1363.2, −34.3, −205.6), target (1368.2, −35.3, −201.9). Is it found in the dark at all?

## Needs from others
- `src/client/stage/missions/04.ts`: `import { life } from './04-life.ts';` and `life(f);` as the last statement of the score. **Without it nothing of what they hold is drawn**, the film shows people with empty hands, and three of them wear the clothes of prisoners.
- Residents: a groundsman with white on his trousers (now `janitor`), a trainer (now `coach`), an old usher in a stadium jacket (now `elder`).
- A model of a saddle, if somebody makes one.
- Sound: three dogs for `dogs/bark`, a small wheel for the line machine, plaster for `wall/gone`, a click for `count/one`, a horn that does not stop for `cart/horn`, somebody counting to three for the waltz.

## Open
- `index.ts` waits for its owner's answer, as agreed.
- If the authors of the fights rename the groups `r1`, `r2`, `squires` or `chain/0` to `chain/5`, the counters `round`, `over/1` to `over/4`, `fell/`, `broken`, `midnight` or `lane/who0`, or the signals `rider/lane0`, `rider/rides0` and `striper/burst`, what somebody has earned under the stand does not arrive any more. Nothing breaks, but the tests say so.
