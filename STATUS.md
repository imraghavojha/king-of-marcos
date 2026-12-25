state: working
step: last look at 15 on foot (one try running), then quiet stretches in 15 `officers`

## Take over
Each commit goes in by itself, in this order. Nothing in the engine is touched.
1. 6cf61c40 **13 `rain`: the lamps lead to the bus.** `src/client/stage/missions/13.ts`.
   They got lost because no light could be seen from the start, and none from the desk to the west doors of level 2 and the stair behind them, where all ways through the building meet. Now three oil lamps up the steps from the Mall, then hanging lamps in an order, each brighter (1500 to 3900 cd), to the kerb. Side rooms dimmer.
   Proof: `zz-stray.ts 13-bus-loop rain`, seeds 1 to 3: 0 of 3 before, 3 of 3 now (4 to 6 too). One stranger game of the lab: `rain` alone in 1:34.
2. 2c4fb026 + a0338fe8 **13 `tower`: lamps lead from the bus up the garage; the bus stays where it is.** `13.ts`, `content/missions/13-bus-loop/bridge.ts`, `west.test.ts`.
   - Fault found: whoever tried the bus's door again and again was put out each time, and each time the bus took a step. A stranger walked it 80 m up the drive in two minutes. It stands now, and he is put down on the garage's side, out of reach of the door. New test, fails without the change (15 m).
   - Until the bridge comes, the bus is dark, and lamps stand at the garage's corner, in the stair door, on every flight and on the roof.
   - Proof: the stair is found from the bus in seeds 1 to 3 after 41 to 75 s; before, nobody left the bus. **Not solved:** in the lab's own stranger game `tower` and `out` are still "not alone" (last run before a0338fe8). See "Needs from others", 1.
3. fc8aeab0 **14: out of the workshop to the store, and up the open stair.** `places.ts`, `src/client/stage/missions/14.ts`.
   - `store`: six more poles and one low lamp from the workshop through the lobby and its bent stair. `zz-stray.ts 14-office-hours store`, seeds 1 to 3: 0 of 3 in 260 s with the first half of it, 3 of 3 in 80 to 115 s now. Lab game: `store` alone in 3:58.
   - `site`: a stair lamp goes dark when the last living player is above it. **Still lost** in the lab's game (10:37), see "Needs from others", 1.
4. 0f50ecba **15: nobody misses the ride by walking.** `15-open-gym/{index,blanco}.ts`, NOTES, PLAN, `gym.test.ts`.
   `officers` was the only act one could walk into. It waits now, its rope cannot be cut before it, and walking over the field no longer skips the ride (beat `afoot` is gone). Whoever is out there hears the existing line about the four saddles. The old test that demanded the short cut is replaced by one that forbids it.

## Tested
west 15, life-13 29, turn-13 25, gym 27, life-15 39, blanco-15 28, stairs-15 11, ground-15 3, well-15 2, office 10, office-bench 16, screen-14 10, stair-14 2, life-14 37, voice-14 5: all pass. Types clean. (life-13 ran before 2c4fb026, turn-13 before a0338fe8.)
**way-14: 15 pass, 1 fails** ("along before the muzzle", 34 lost with seed 2). It fails the same way on 0db20099, before my first change.

## For the testers
All on the last commit of this branch.
1. Strangers: `npm run -s lab -- 13 --who stranger --seeds 3 --budget 1500`, the same with 14. Bar: `rain` and `store` alone in 3 of 3; `tower` and `site`: tell me where he stands when he is lost.
2. 15, whole games with the disobedient players, alone, 5 seeds. Bar: `ride` and `duel` played in 5 of 5, all finish. Tell me the minutes of whoever goes up the hill first.

## Pictures, please
1. 13 `rain`, second 5, from (-466, 6, 52) to (-487, 8, 35): can one see the lamps on the steps?
2. 13 `rain`, from (-553, 11.2, 0) to (-568, 11, -1): the lamp in the west doors. Too bright?
3. 13 `tower`, second 10, from (-594, 15, -49) to (-603, 17, -10): the dark bus and queue, the lit garage. Too dark for the queue?
4. 14 `store`, second 5, from (-651, -3.5, 221) to (-636, -3.5, 208): do the poles stand free in the passage?

## Needs from others
1. **Test lab, `tools/lab/stranger.ts`**: (a) he counts a lamp as reached when he is within 2.6 m seen from above, on whatever storey. In a stairwell he "reaches" lamps he stands under and turns back. With a check of the height (0.6 m, tried here, not committed) he got to the fourth storey in 14 `site` in 2 of 3 seeds. (b) His first look comes at tick 15, but he chooses at tick 1 with an empty list, so he always starts with up to 14 s in any direction.
2. **Level engine**: a way for a mission to say that a vehicle cannot be boarded. In 13 `tower` the screen offers "Drive" at the bus, and the driver throws everybody out.

## Open
- 13: the horn of the bus is a sound only; the lab's stranger cannot hear it, a person can.
- 14 `gun`: in one lab game the stranger was lost at (-696, 7, 182), at the lamp of `life/fish`. The handover says all three found it before. Not looked at.
- Lamps in 13 `tower` and the poles in 14 have not been seen by anybody yet.
