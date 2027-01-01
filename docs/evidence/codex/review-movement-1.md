# On foot · Refused

Build `948060b03749fb449dcdf103aaaeab497b33446b` · 1 January 2027 · independent review · [Movement §2](../../ACCEPTANCE.md).

| Movement bar | Verdict on the sampled moves |
|---|---|
| Visible response by 0.10 s | Accepted on W at 01/1 and 06/1 |
| Full speed by 0.30 s | Refused on sprint, 01/1 |
| Standing by 0.25 s | Refused from sprint, 12/5 and 05 shore. Accepted for the sampled jog |
| Stance travel ≤3 cm | Refused on recovery from the roll in 03/4 |
| Frames, kerbs, stairs, corners, friends | Accepted on the sampled doorway, wheel stop, stairs and lift passage |
| Vault exit | Accepted over the bench, 12/2. Ladder exit refused for visible loss of contact |
| Hands, weight and continuity | Refused on tray carry and ladder |

My films (01, 03, 06 roof, 12 quiet) are local under `reports/movement-1/king-of-marcos-play/mvNN/000K.mp4` (NN/K), with matching `log.jsonl`. Key display over real hidden game, 30 frames/s, high, seed 1, lab act starts, pistol and hunting rifle. Frame 0 is the first step. All setup moves excluded. The owner superseded the audit’s no-push instruction during the review.

## 03 Dine In · kitchen · a tray stays in the air throughout a roll

**Seen, 03/4.** Two players, one stationary lab friend. At (2663.06, −32.29, −323.62), facing the serving lamps, `prop:take/cold:1.2:135.54`. Wait 0.7, E 0.6, wait 0.4, S 0.8, A 0.8 turning 60° right and 15° down, W+C 0.8, W 0.6, Shift+W 0.9, W+X 0.2, W 1.

At 1.83–2.57 both arms hang down as he turns away. The steaming tray follows behind his shoulder. At 5.90–6.43, beside the stew pot (2661.58, −32.29, −324.11), both hands go to the floor, the feet come over his head and the tray stays level at the wall. At 6.63 he sits up under it. The bowl should travel with his hands or fall when released. Inferred reason to check with staging and movement together — `bringing` in `src/client/stage/missions/03.ts` places the tray from player position and facing.

**Measured, same roll.** At (2661.41, −32.29, −324.28), W held, the right shoe skids **32.3 cm in 0.067 s** while the player moves less than 2 cm in the simulation. Bottom row below, 6.53, 6.57, 6.60 (ticks 847–849). The shoe tucks under him without a lifted step. The pistol also pops up beside his head at 6.57. A recovery needs a planted foot or a lifted step before the body comes up.

Read the drawn skeleton and skin weights after each game step. For 47 right sole points (lowest per 3 cm square, bottom 2.5 cm of the rest mesh), the lowest point was +4, −1, −8 mm from the tile. The least horizontal travel of corresponding points within 2.5 cm of the floor in each pair was 19.1 then 13.2 cm, both towards +x. Right toe joint x 2660.836 → 2661.029 → 2661.160. The foot lock goes on, off, on. Counting only locked frames misses this. The pack partly hides the shoe, so the distance comes from the mesh.

![Turning with hands empty, diving, both hands down away from tray, right shoe moving under the pack](move1-tray.jpg)

**Door, 03/1.** Aadin at (2656.27, −32.29, −336.09), me at (2653.60, −32.38, −338.38), yaw −2.31. Shift+W 0.60–1.90 passes on his right, W+D 0.30 then W 0.70. Wait 0.50, S+C 1.40 and S 0.60 back to the jamb. Stop, press 2 and walk back in at 5.90. No sustained catch. Guns stay down in this act.

**Measured.** Frames 168–185, left foot at (2655.83, −32.29, −335.63). Summing the smallest horizontal movement per frame of sole vertices near the floor gives 4.11 cm. The toe joint stays within 0.2 cm horizontally through the turn. A pivot can produce that reading. I do not count it as sliding. 03/2 jumps beside the counter, 03/3 jumps into the sign on the roof. Neither demonstrates a vault or drop.

![Sprinting in, stopping beside Aadin and starting again](move1-door.jpg)

## 06 Home Court · roof · west ladder

**Seen, 06/1.** Start (574.70, −25.00, 86.06), facing west along the catwalk. W from 0.60, add E at 1.00 for 0.30, continue W to 4.80. He has already caught the ladder at 0.87. At 1.70 a rung crosses in front of his upper arms and behind his head. At 2.30 the hands keep reaching above the last rung, between the curved rails. At 3.30–3.60 he travels across the red roof still pedalling, knees apart, hands down. Shift+S at 5.30 plays this backwards into the hatch at 6.34–6.54.

**Measured.** At 3.57 (tick 116) his toe joints are at y −20.79 and −21.04, the body origin at −21.24, near (572.45, −21.25, 86.15). The left toe drops 21 cm in one frame at 3.63. Those are joint heights, not a measurement of sole slip. Expect the hands to stay on the rungs or rails until a boot takes his weight on the roof, and the opposite sequence going down.

![Approach to the last rung, both hands up, clearing the ladder, knees still raised over the roof, first step, reverse onto the ladder](move1-hatch.jpg)

06/1 frames 51, 69, 85, 106, 112, 196. The jump back to the catwalk in 06/2 follows a failed lab reposition while attached. Excluded from verdicts.

## 01 Quiet Hours · armed · parking lot

**Measured and seen, 01/1.** Start (3586.30, −32.48, −357.90), yaw 3.14. Select pistol, W 0.70–1.50. Right knee starts forward by 0.77. Speed 3.13 m/s after nine ticks, 3.17 on the next. Body stops moving to the nearest centimetre by 1.70. From (3586.30, −32.44, −355.50) Shift+W 2.00–3.20 gives 3.27 m/s after nine ticks and first reaches 5.17 after nineteen, 5.18 next. The sprint misses 0.30 s. Discard this sprint stop as he is beside the sedan.

![Start and sprint, frames 21, 23, 29 and 60, 68, 78](move1-sprint.jpg)

**Seen, 01/2.** Brick in left hand and hunting rifle in right, (3586.68, −31.27, −318.44), yaw −0.64. Sprint from 0.70, Space at 2.40, land among broken joists at 3.07, stop on them, crouch diagonally at 4.20, W+X at 5.00. The roll by the wheel stop finishes and he runs clear at 6.00. At (3594.83, −31.98, −330.55), 5.37–6.10, a canopy post runs through the red car's hood. The car and post need separate footprints (world/parked cars).

![Broken joists, crouch and roll by the post](move1-brick.jpg)

**Seen, 01/3, camera.** At (3585.90, −32.31, −348.40), 55 health, four lab men-at-arms across z −344.40. Throw brick, fire, W 0.8, D 0.5, S 0.7, wait. He recoils visibly, goes down at (3583.36, −32.29, −347.48) at 8.37. At 8.93–11.37 “Get up” floats over the side of a silver car. He and his attackers disappear behind it. Keep him visible as he drops.

![Player hidden on going down](move1-down.jpg)

## 12 Quiet Floor · quiet · my keys

**Measured and seen, 12/5.** Start in the doorway (−425.53, 8.60, 23.20), yaw 1.71, hunting rifle and brick. Shift+W 1.10 from 0.50, W turning right 90° over 0.55, Shift+W 1.30. He clears the corner into the narrow staff passage. Release both at 3.47, (−432.44, 8.60, 16.52). On clear level carpet he runs on **0.90 m**. Still at 1.58 m/s after eight ticks (0.27 s), last centimetre of travel around 3.77, speed zero at 3.87. Expect him stationary by 3.72. This confirms the shore result without the rail.

**Seen, 12/2–4.** At (−347.45, −3.69, 35.60), yaw −1.57, pistol, W at 0.50 and add Space at 0.93 for 0.20. He clears the bench, lands at (−344.31, −3.69, 35.87) at 1.73 and runs on without a hitch. With the rifle, start (−396.84, 3.18, 20.45), yaw 0.26. Shift+W 0.60–3.30 climbs the inside flight obliquely to the landing, barrel comes up at the wall. Again from (−397.34, 3.18, 20.24), yaw 0.14, brick in left hand. Shift+W 0.50–1.80 into W+C to 2.50. He climbs and crouches without catching.

**Seen, 12/1 and 12/6–8.** The rail at (−357, −3.69, 49) blocks forward movement. Throw the brick, walk against it. Lab down at (−357.13, −3.69, 48.83), E 0.80–3.00. He drops onto his knees, stands with rifle back by 3.58. Lab down again, no keys. Death at 1.97, fade to black, back on the steps by 2.43. The fade hides the final pose. No claim on the time to regain control.

## Further film checks · other reviewers drove the keys

Same build and seed. I reviewed the following runs and their position logs independently. They are additional views of the same events, not repeat runs. Local paths below are in the respective reviewers' worktrees.

**05 Still Water · shore · measured stop.** In `reports/seen-m04-06/m5start.mp4` wait 12 s, Shift+W for 7 s, release at 19.00, (881.49, −37.33, −503.13). He keeps moving through the fence to (880.86, −37.33, −503.70), **0.85 m in about 0.37 s**. At 19.27 still 5 cm short of rest. Positions are rounded to 1 cm, first unchanged pair 19.37–19.40. The rail masks the feet, but the torso continues past the post. The developer's deliberate sprint exception still misses §2. Let the body settle inside a stop that obeys the key in 0.25 s.

**05 · hall · seen, `m5hall.mp4`.** W at 24, Space 27, Shift+W 29, W 33. Confirmed the scene review's swim cycle above the broken roof at 28.40–29.14, (866.95, −37.08, −528.67). He lands legs wide, tips onto his chest, braces with one arm at 30.07 and pushes up through a knee by 30.87 at (863.61, −38.34, −525.20). He runs past the drums, steps off the roof by the white rings at 33.10 (858.51, −38.64, −516.58) and swims by 33.93. The return to water reads clearly. The outward jump needs to leave the swim pose once clear of the water.

![Stopping at the rail, above the hole, falling and rising, then entering the water](move1-lake.jpg)

**12 Quiet Floor · seen, `reports/seen-m10-12/`.** `12open.mp4`, candles into quiet. Shift+W at 15 s, turn 8° left then 10° right. He takes the slope and grand steps diagonally from (−362.39, −3.69, 42.49) at 17.50 to (−384.68, 3.18, 45.48) at 24.30 beside the left rail without snagging. `12fire.mp4`, fire. W and turn 90° right at 48.10, past the pillar and counter (−402.65, 26.20, 17.80) at 50.00. Turn right again at 55.90. W+Space at 56.90 gets through the narrow passage between the lifts and stops against solid doors at 58.40. No sustained catch seen.

![Library staircase at 17.50, 22.50 and 24.30, then the lift corridor](move1-library.jpg)

**06 · keys · seen, `reports/fights/06.mp4`.** The combat review's E recovery between the bench and pen (601.55, −36.05, 78.52). Still kneeling at 19.26, recoils under another hit at 19.47 before he can run through at 20.00. The switch from pistol to pump is easier to read than when he can move again.

## Limits

Against The Last of Us Part II from memory, the missing detail is the transfer of weight. The body is already moving across the roof before a boot supports it. The tray keeps moving when the hands have another job. First movement is prompt in the sampled starts.

I drove 01, 03, 06 and 12. For 05 I reviewed another player’s keyed films. The review cutoff ended my queue before a separate lake run. Timings are game time at 30 Hz, not display latency. No full playthrough, network friend, exhaustive geometry sweep or repetition of every move with every load. I would repeat the roll at the pot from the side, then check open sprint stops and vault landings with each load.
