# Audit: missions 3, 7, 11 and 15

Faults whose cause lies in a shared system, for the owners of those systems. Nothing in this list has been patched in a mission.
Times are those of the film. Ticks are 30 a second. "Game" is a whole counted game, seed 1, one player: `npm run lab -- contact <nr> --seed 1 --crew 1`.
The player in every film and count is the lab's bot. Nobody has played these missions by hand for this list.

## Shared faults

### Camera (`src/client/core/camera.ts`)

| Mission, act | Where and when | What happens | What should happen |
|---|---|---|---|
| 7 `lake` | Film from the start of `lake`, 0:12 to 0:17, player in the water beside the glass boat | The lens stands inside the hull. The upper two thirds of the picture are black | The hull stops the lens. `between()` skips `glassBoat` at line 1466 and again near 926. `me.deck` is excluded on its own, so whoever stands on her deck would not be affected |
| 7 `lake` | Same film, 0:53 | Somebody aims from the wheel. The lens comes in and stops right behind the arm of the woman on the lamp post, which fills a third of the picture | People and thin posts close to the lens fade or push it aside |
| 7 `lake`, `drift` | `lake` 0:42 and 0:50, `drift` 0:13 and 0:45 | A trunk or a crown stands between the lens and the boat. In `drift` 0:45 twigs cover the whole picture for about 3 s | The lens goes round a trunk or the crown fades |
| 7 `horse` | Film from the start of `horse`, 0:02 to 0:04, player in the water beside the boat | The lens is under her deck, between green walls | The hull stops the lens, as above |
| 7 `horse` | Same film, 0:09 to 0:11, player stands on her deck, the lens above and behind | The canvas roof fades out and back in twice within two seconds. In between the player's head and shoulders stick out of a blue sheet | Once it has faded it stays so until the lens is under it again |
| 7 `water` | Film of `water`, 1:22 to 1:24 | The lens is behind the skin of the wave. Whole picture brown | The lens stays before the wave |
| 3 `lane` | Film from the start of `lane`, 0:12 to 0:17 | When a scene pulled the view, the lens went through the kitchen's drinks machine, the menu strips and the curtain. The mission now pulls less. The cause is still there | Furniture stops the lens as walls do |
| 3 `hide` | Film from `ride`, 2:00 and 2:16 | The lens is in a bush, then in the head of a horse | As above |

### Interaction and prompts

| Mission, act | When | What happens | What should happen |
|---|---|---|---|
| 7 `lake` | Film 0:00, 0:35 to 0:38, 0:53 to 1:00 | The box with the key E is shown without a word beside it, also in the middle of a fight | No key without the word that says what it does |
| 7 `lake`, `drift` | Film of `lake` 0:26, film of `drift` 0:05, both in the first seconds at the wheel | "Get out" is the first thing the screen says | How to steer, or nothing |

### Vehicles and horses

| Mission, act | When | What happens | What should happen |
|---|---|---|---|
| 7 `lake` | Film 0:25 | The player swims beside the boat and sits at the wheel in the next picture | A climb over her side. The mission does that for the people it takes aboard, `over()` in `lake.ts`. The player's own way in is shared |
| 11 `garage` | The pickup is let go while the course pieces of its bed are still solid | The car is thrown away at hundreds of metres a second. The mission waits until the pieces are gone, `back()` in `into.ts`, so a player does not see it | A car that begins inside something is pushed out slowly, with a limit |
| 15 `ride` | Tick 1095 of a game that starts with `ride`, `[-1199.6, 20.2, 78.5]` | A horse on a moving piece touches a handrail and is 10 m to the side within half a second | She is stopped or pushed aside at walking pace. The mission no longer lets her touch it, so this needs a test of its own |
| 15 `duel` | Game, tick 7320, `[-1261.2, 21.8, 3.7]` | A knight on his horse is 0.29 m inside one of the four riderless horses for 1.5 s | Two horses keep apart |
| 3 `ride` | Game, tick 12604, `[2542.3, -31.2, -411.7]` | Two mounted hounds jump 1.83 m in one step, out of sight. `src/sim/army.ts:1689` | They ride there |

### People and movement

| Mission, act | When | What happens | What should happen |
|---|---|---|---|
| 3, 15 | Whole games: 151 cases in mission 3, 28 of them in sight, and 240 in mission 15, 39 of them in sight | Soldiers turn 1.6 to 3.1 radians in one step | Nobody turns further than a body can |
| 15 `officers` | `tests/missions/blanco-15.test.ts`, "way 1, the front stair", west stair of Blanco Hall, `[-1340.5, 24.2, 226.1]` | A soldier who has been sent away (`sim/leaves`, `src/sim/entrance.ts`) meets the crouching player on the spiral stair. They stand 0.54 m apart and neither gives way for 75 s. The test fails and has been left as it is | Whoever leaves steps back or lets the player by. A narrow way never closes for good |
| 7 `after` | Game, tick 21900, `[443.1, -41.8, 182.2]` | The finder reports the player 0.41 m under the floor for 0.4 s. He stands on the lawn at -41.83, right beside a step whose top is at -41.42 | Either he is up on the step within a tick or two, or the finder must not count its edge |
| 3 `house` | Game, tick 7273, `[2660.9, -32.3, -340]` | One of the men at the tables is 0.44 m in the floor for 0.3 s, out of sight, when he gets up from his seat | He stands up onto the floor |

### Bodies in the engine

Whole counted game of mission 7 on this branch with the bodies of `c7f024a8d`, seed 1. The mission asks for steps of 0.24 m at most, `place()` in `bed.ts`. The finder names `lanes.ts:188` and `src/sim/authority.ts:85` together. Which of the two makes the jump has not been proven.

| Act, tick | Who and where | What happens |
|---|---|---|
| `bed`, 1582 | Spearman s263, `[485.1, -42, 99.9]` | Jumps 12.2 m, 39 m away, out of sight |
| `water`, 6211 | Man at arms s133, `[485.7, -41.9, 100.4]`, the same place | Jumps 11.8 m, out of sight |
| `water`, 7087 | Drummer s153, `[421.6, -42.8, 194.5]` | Jumps 3.2 m, then stands 0.27 m in the bridge piece `west` |
| `water`, 7141 | Man at arms s85, `[425.8, -42.8, 194.1]` | Jumps 4.7 m, 14.5 m from the player, in sight |
| `drum`, 4069 and 4100 | Spearman s263, `[477.2, -42.3, 82.1]` and `[475.8, -42.2, 81.3]` | 0.32 m and 0.47 m in the wall of the bank for a tenth and a quarter of a second, 2 m from the player, in sight |

## The ten fundamentals

"Works" means seen in a film or a whole counted game on the current engine. "Fails" points at the lists above.

| | 3 Dine In | 7 High Water | 11 Last Mile | 15 Open Gym |
|---|---|---|---|---|
| Physics | Works, no severe case in sight | See the open list | To be counted again | Works, one severe case in sight (`duel`) |
| Locomotion | Works | Works on foot, on the door and in the current | Works | Works |
| Driving | Works: car through the lane, wash and hide | Works: boat | Works: pickup, led cars wait and go on | Works: the horses of the ride |
| Animation | Fails: turns in one step | Not checked | Not checked | Fails: turns in one step |
| Camera | Fails | Fails | Works in the films looked at | Works in the films looked at |
| Aiming | Not checked | Not checked | Not checked | Not checked |
| Selection | Not checked | Not checked | Not checked | Not checked |
| Interactions | Works: the bot finished every task | Fails: key without a word | Works: the bot finished every task | Works: the bot finished every task |
| Cutscenes | Works, except the sign scene, which has to be filmed again | Works: the wave | Works | Works: stampede and ride |
| Progression | Works: one whole game to the end | To be counted again | To be counted again | Works: one whole game to the end |
