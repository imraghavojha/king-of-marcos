state: working
step: gameplay pass, mission 5: `lake`, `house` and `reeds` are written and pushed, and two faults that are in `build` too are repaired (the first two points under Take over; please take those in any case). 88 of 88 tests. The last measurement of the whole mission is running, then the disobedient ones, lab, network and big moments, then the report.
## Take over
**First, and also without the rest: 078c89d2. The fault is in `build` too, and it ends the game for everybody.** The shortest plank of the boardwalk (`plank5`, 0.73 m) tipped by an angle that does not exist (`asin(1.75 / 0.73)`, NaN). As soon as it goes under, no question about the ground has an answer any more: every player of the group gets a position that is not a number, in that same tick, and the mission cannot be played on. It happens when the first of a group reaches the last forty metres of the boardwalk while the last one is still in its first 34 metres. So in `build` never alone, and seldom with friends who stay together. The act `reeds` below must not go in without it: there a pulled string can break that plank as well, also alone. The fault is mine and was there before this pass; one of four games with four players found it. One line in `walk.ts` and one test, which fails without the line. It goes onto `build` (5dd59e0a) without a conflict.

**Second, also without the rest: ff31ec82. The same place, also in `build`.** The underwater current and the foot of the boardwalk lay outside every region of the mission. `hunt()` in `src/sim/director.ts` sends riders after whoever is outside for four seconds, and the current itself takes nearly that long. In one of four games with four players two riders came, followed the crew over the boardwalk and struck down all four of them on the far bank (40 health a blow). Now that ground is a region (`foot`) of the acts `house` and `reeds`. With a test that fails without it. In four games since then nobody was outside for a single moment. Goes onto `build` after 078c89d2 without a conflict.

The rest in this order, each a commit of its own:

1. **bf858cc6**: my finished state of mission 5 merged into 12bb555c. The new walk's numbers were kept.
2. **33e9b222, act `lake`**: `quiet.ts`, `index.ts`, `room.ts` (one condition), NOTES.md of mission 5, `tests/missions/still-water.test.ts`.

3. **df27b15f and d44ad370, act `house`** (two commits, the second one after the first measurement): `pit.ts` (new), `house.ts`, `quiet.ts`, `index.ts`, SIGNALS.md 05, NOTES.md, tests.
4. **b5a4bcc5**: small stage change for it (the empty place in the pit, its back on the way), only `stage/missions/05.ts`.
5. **ecb499a5, act `reeds`**: `reeds.ts` (new), `walk.ts`, `index.ts`, SIGNALS.md 05, NOTES.md, tests.
6. **d5252fd9**: small stage change for it (the reeds part round him).

Numbers for `house` and `reeds` follow as soon as the measurement is through.

### `lake`
**Why no danger came.** Two reasons. The search boats rowed their round and turned only to a very loud motor; a bell that fell silent meant nothing to them. And in `room.ts` a loop let everybody within 40 m of the wreck panic, on every tick until the end of the act, so also the men on a boat that arrived there later.
**Now.** Two boats from the start. The nearest one comes to every bell that falls silent and goes round it for nine seconds; it also comes to shots, bottles and a motor above walking pace. A bell rung at the other end draws it away. At the wreck the first one stares and calls until somebody shoots or hits one of them. Boats shot empty are replaced only by the next noise, nine seconds after it.
**In `room.ts` I changed one condition in the loop above** (men on boats are exempt). Nothing in the big moment itself, but the file is the one it lives in, so please look at it.

Official counter, eight games alone and four with four players, all finished, nobody helped on:
| | near | attacked | health lost a minute | downs in the act | longest nothing, median (max) |
|---|---|---|---|---|---|
| alone, before | 22 % | 10.1 % | 59 | 3 | 12 s (15) |
| alone, after | **44 %** | 12.6 % | 40 | 3 | 8 s (14) |
| four, before | 40 % | 8.1 % | 33 | 2 | 8 s (11) |
| four, after | **48 %** | 6.5 % | 18 | 0 | 8 s (8) |

**Short of the order:** 60 % near is not reached, and with four the attacks (6.5 %) are under 8 %. The lab's player drives at full speed, which is faster than the boats, and needs some 15 s to reach its own. One who drives at walking pace has them near 81 % of the time (three games, only this part of the mission).

The disobedient, three games each, alone, from `hall` to `sky`; all finished:
| | near | attacked | health a minute | downs | longest nothing |
|---|---|---|---|---|---|
| runs past | 55 % | 4.2 % | 0 | 0 | 25 s (33) |
| stands still at the wreck | 40 % | 3.0 % | 0 | 0 | **60 s (62)** |
| goes back (before the last correction) | 32 % | 3.8 % | 0 | 0 | 28 s (33) |
| shoots at once (before the last correction) | 44 % | 14.3 % | 12 | 0 | 7 s (9) |

Whoever only stands there is left in peace. Before the correction he was shot down three times in three games on a wreck he had only just climbed out of.

## Tested
`still-water.test.ts`: 79 of 80. "Whoever goes in beside the walk" fails (44/2.4: at 42.7), **and fails in bf858cc6 too**, so it comes with the new walk; it belongs to `reeds` and is repaired there. Three new tests for `lake`. Not run again since this commit: lab, network, big moments.

## Pictures, please
None yet.

## Needs from others
Nothing yet. No new spoken lines so far.

## Open
**Damage nobody noticed.** The poles in the theatre and the blow and the wave at the boardwalk took health without a hurt event: no red edge, no sound, and the counter wrote 0. That is repaired with `house` and `reeds`, so their health lost goes up in the table without anybody being hit more often.
