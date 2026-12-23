# Missions 6 to 10, third pass

Judged from bot runs and from my own bot-played films in the real client, watched as start-to-finish sheets of stills. No person has played these missions, and nobody has judged the sound. Films are in `tests/missions/b-footage/`, which git ignores. Remake one with `node tests/missions/b-film.mjs <6-10> 1 3 -final`, or photograph single places with `tests/missions/b-look.mjs`.

Eight seeds for every solo group, four for every team group unless it says otherwise. Teams are four regular players. Runs use the published city, terrain, parked cars and walk-over supplies.

| Mission | Novice solo | Regular solo | Regular time | Regular downs | Longest quiet | Skilled solo | Teams |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 06 Home Court | 8/8 | 8/8 | 6:57 | 0.6 | 43 s | 8/8 | 4/4 |
| 07 High Water | 8/8 | 8/8 | 6:48 | 0.5 | 34 s | 8/8 | 2/2 |
| 08 Command Performance | 8/8 | 8/8 | 6:12 | 1.2 | 50 s | 8/8 | 4/4, novices 4/4 |
| 09 Top Down | 8/8 | 8/8 | 7:30 | 1.8 | 52 s | 7/8 | 4/4 |
| 10 Epiphany | 7/8 | 8/8 | 7:06 | 1.0 | 42 s | 8/8 | 4/4 |

The two solo stops are the bot wedging itself, once on a kitchen counter in 10 and once between two routes on the eleventh floor in 9. Command Performance is still under seven minutes for a bot that never hesitates over a machine.

`nerve.ts` is new and shared by 6, 7, 8 and 10. It sends the hardest reinforcements only to a party that has not been knocked down there, and it remembers that across a checkpoint. That is how High Water got harder for regular players while novices went from 4.3 downs to 3.8.

## 06 Home Court

**Review.** The middle is now the best part. You shoot the scoreboard down and it becomes the wall you fight behind. Then the lights die bank by bank until the only light in the hall is the clock on that same broken board, counting down from 1:20, and you fight the second hold from the seats in the dark with torches coming up out of the tunnel. When it reaches zero its horn goes and they simply stop, which makes the buzzer at the end feel earned. The pens before it are still an ordinary room-clearing.

**Fixed.** Two holds of different kinds. An event between waves. The block that filled the view was my own scoreboard, drawn but not solid, with the player standing inside it. It is solid cover now, and the scorer's table has moved to the sideline. A nurse marked as wounded could be picked up instead of opening a gate. A timer that ran out while a solo player was down saved a checkpoint nobody could leave.

**Remains.** A tree now stands outside the loading door and hides the three hundred men. The scoreboard breaks into white chunks that do not look like it.

## 07 High Water

**Review.** It no longer runs out of ideas after the wave. The cut-off men close into a square of tall shields round their drum and walk it at you one pace to a beat, and the wall opens on the beat. Stop the drum and it comes apart: shields down in a ring, some kneeling, the rest running. The last hold is the crown of a bridge two metres wide with the river on both sides and, if you are doing well, fire on it. It ends with the dam going under your feet in pieces.

**Fixed.** All of the above. The dam's timber washes up as solid cover. Pressure after the wave for parties that can take it.

**Remains.** No parked cars within 75 metres of Sewell Park yet, so nothing here uses them. A bot kills the drummer in about ten seconds. I expect people to need thirty.

## 08 Command Performance

**Review.** The machinery is now the mission. A lamp crew teaches you the one rule of the house with sandbags that only sting, and pays you for learning it by opening the way under the stage. You reset the stage by fighting with it. Then the Herald takes five acts and every one is a machine you have already worked. It is the most playful thing in the campaign and still has a kneeling scene in the middle that is not playful at all.

**Fixed.** The rule is taught once, safely. "Set the second half" replaces the scene dock with the same men and three machines. Two new acts: the swinging bridge and the curtain. The actors moved from a cramped dressing room to the studio, which has eleven metres of clear floor. Longest quiet stretch 54 seconds in any run. All eight four-player runs finish.

**Remains.** 6:12 for the regular bot. The fallen painted house flat can stand between a player and the Herald.

## 09 Top Down

**Review.** You can tell where you are now. Ten is where they slept, nine was never touched, eight is barricaded, seven is racks and torn cables, six took the stones, five is all red cloth, four is stores, three is a hospital, two is half sawn through. The fights are the same as before and did not need to change.

**Fixed.** One use, one kind of damage and one direction of daylight per floor, with no lamps added and three taken away. Windows on one side are really gone, and the others are covered.

**Remains.** Every crossing still has the same garland, cooler, sign and plant from the tower model. I cover the whiteboard, but the model should vary them.

## 10 Epiphany

**Review.** Two breaches, and they are opposites. You light the first and run from it. The second is not yours: you are holding a bar when something hits the wall from the other side, three times, and then it comes in on you. Going out through the hole they made is a small satisfaction. The ending is unchanged and still the best of the five.

**Fixed.** The middle wall is already knocked through behind a blanket. The third is theirs. Two objectives fewer.

**Remains.** One novice run in eight stops where the bot jumps on a counter.

## Supplies

Loot that only existed to be pressed is gone: a poleaxe, a hunting rifle, one stick of dynamite and six medkits. With walk-over supplies a solo bot is nearly out of ammunition for 0 to 3% of a run.

## Requests

- Vegetation: keep a strip 12 m wide clear from the loading door at 567, 81 west to 546, 81.
- Tower model: `office()` in `offices.mjs` draws the same whiteboard, garland, cooler, sign and plants on floors 2 to 10. Only floor 9, which nobody used, should have all of them.
- Buildings: debris from the Strahan scoreboard, panel 276, is large and white. The theatre's flats break into pink chunks.
- Simulation: never save a checkpoint while the whole party is down. I guard my own missions, but any timed objective can do it.
- Sound: lights failing on `strahan/dark`, a drum on `stage/drum` and `drum/beat`, the ram on `ram/blow1` to `ram/through`, ropes and crank on `rig/*`. Ten new spoken lines have no recording yet.
- Vehicles: rows near Sewell Park. The eight new cars by the Square are west of the trial, away from any fight.

## Changed outside `content/missions/06..10` and `tests/missions/b-*`

- `src/client/stage`: `missions/06.ts` to `10.ts`, `missions/09-floors.ts` and `.json`, `venues.ts`, `blocking.ts`, `business.ts`
- `content/missions/SIGNALS.md`, sections 06 to 10
- `tests/stage/stage.test.ts`, one renamed objective, and `tools/bench/moments.mjs`, two
