state: ready
step: mission 4, life: all ten are done and tested in the simulation. Nobody has seen them yet: the film comes next.

## Take over
- The other six, on top of the first four that are in `build` (6680d1eb): `content/missions/04-new-year/life.ts`, `src/client/stage/missions/04-life.ts`, `tests/missions/life-04.test.ts`, the part "Life" in the mission's NOTES.md and in section 04 of SIGNALS.md. In `build` these were my own earlier versions, unchanged, so mine can be taken whole. SIGNALS.md also has lines of others and is merged.
- **No new hook lines.** The seven in `index.ts` and the call in `04.ts` that are already in `build` carry all ten.
- The ten: 1 the line, 2 the fall, 3 Walter's corner, 4 the Guild's dogs, 5 the odds, 6 the girths, 7 the ankles, 8 the waltz, 9 the clicker, 10 the cart outside. The table in NOTES.md has place, cause, what one can do and what stays.
- The owner's notes, one by one:
  - The inside of the ring in rounds 1 to 4: 5 to 10 put nothing in it and nobody dies in it because of them. For that four things have moved since my last push: what a won bet pays lies beside the barrel, the loosened girth gives way between the door and the gate, the trainer's bottle stands outside the gate to the cells, and the squires salute outside their gate.
  - "The tower": all of it is silent. Only those already on their way home go on walking, and dogs and squires that had been borrowed are given back at once. The usher's lamp calls only in "Out".
  - The king's box and the watch tower: nothing of mine is near them.
  - Nothing solid in the passage (x 54 to 69, z 10 to 46): nothing of mine stands there. The only solid thing of the ten is the golf cart, outside the wall at (79.4, 30).
- **The first four do reach into the ring**, as they are in `build`: the groundsman pulls over the line machine in round 2, Walter's bag lies under the wagon, two levies of round 1 fall at the first touch, and up to three dogs under the lids sit down in round 4. I have left that as it was taken. If the owner wants it out, say which.
- For somebody alone: 1, 2, 4, 6 and 8 each make one round easier, 3, 5 and 7 give something to heal or to fight with, 9 and 10 help on the way out.

## Tested
Everything again after the merge, next to a clean copy of `build` (b065ab1).
- `tests/missions/life-04.test.ts`: 44 of 44. New: during "The tower" nothing is said, done or called for; the bottle and the winnings lie outside the lists; the rider falls and the squires salute outside them.
- `gladiator.test.ts`: 14 of 14. `lab -- moments 04 --draw`: the same output as `build`, line for line.
- `lab -- 04 --seeds 3 --budget 300`: 41 games each. All 34 ordinary games finish here; on `build` 33, one jumper stays in the cell, by chance as before.
- The lab named two things here that it did not name on `build` in that run. Neither comes from this work:
  - "snapshot over 40 KB/s", only in the pair. A player of the lab whose hands hold only a knife and the gas bottle of round 3 throws a bottle every two seconds to the end, and bottles that have come to rest are never cleared away: over 200 of them, 121 KB/s. 32 games of the pair each: 6 on `build`, 7 here. See "Needs from others".
  - "soldiers stacked", men of `hunt` outside the east wall: 1 of 8 vandals here, 0 of 8 on `build`, and 1 of 32 pairs on `build`, 0 of 32 here.
- `tests/sim`: 6 of 664 fail, the same 6 on `build`. The six other files that load this mission or the campaign: 5 of 79 fail and 11 are skipped, the same on `build`.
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
- `src/sim/players.ts:362`: gas bottles that are thrown stay in `s.tanks` for ever and go to every player with each picture. A limit (the oldest goes first, say above 24) would end the 121 KB/s. A real player can do the same by holding the button.
- Residents: a groundsman with white on his trousers (now `janitor`), a trainer (now `coach`), an old usher in a stadium jacket (now `elder`).
- A model of a saddle, if somebody makes one.
- Sound: three dogs for `dogs/bark`, a small wheel for the line machine, plaster for `wall/gone`, a click for `count/one`, a horn that does not stop for `cart/horn`, somebody counting to three for the waltz.

## Open
- The golf cart is a real vehicle and can be pushed. In one game riders of `hunt` pushed it 5 m to the east wall, and eighteen of them stood round it for some seconds. It blocks nobody who has to finish.
- If the authors of the fights rename the groups `r1`, `r2`, `squires` or `chain/0` to `chain/5`, the counters `round`, `over/1` to `over/4`, `fell/`, `broken`, `midnight` or `lane/who0`, or the signals `rider/lane0`, `rider/rides0` and `striper/burst`, what somebody has earned under the stand does not arrive any more. Nothing breaks, but the tests say so.
