# Audit: missions 3, 7, 11 and 15

Faults whose cause lies in a shared system, for the owners of those systems. Nothing in this list has been patched in a mission.
Times are those of the film. Ticks are 30 a second. "Game" is a whole counted game, seed 1, one player: `npm run lab -- contact <nr> --seed 1 --crew 1`.
The player in every film and count is the lab's bot. Nobody has played these missions by hand for this list.

## Open on 2 January 2027, when everything stopped for Alpha 1.1

The release is `4e764e1a0`. Nothing runs and nothing is begun. Start here: the sections below are older, and where they differ this one is right. Numbers are from scripts and the bot, never from a person with keys.

**Ready, and not in the release: `9cb8294df`, the charge in 15** (`content/missions/15-open-gym/passes.ts`, `places.ts`; branch `t3/missions-3-7-11-15-make-the-way-forward`).
- What it repairs: in act `field` the horn came at 10.1 s instead of 4.7 s for somebody in the middle of the grass, and on the bare field of the test the riders passed 1.24 m beside whoever stood still (0.85 m is a hit). Two tests of `gym.test.ts` are red in the release because of it: "the line waits until somebody is on the grass" and "whoever stands in their way".
- Why: they aimed with the average position of all riders, so one out of place moved the aim. Now with the man in the middle. And the horn waited for eight of nine, now for seven.
- Proof: all 25 tests of `gym.test.ts` green, in five parts, and `contact-15`, `saddle-15`; no test changed. At the real place the middle of the grass is hit in both passes, also with the release; somebody standing by the timber is not hit alone, in neither.
- **Nobody else has looked at it, and the charge has not been seen in pictures.** `herd-solid-15`: four of five green; the fifth, "begun after the stampede", takes longer than a minute and had not ended when this was written.
- Scripts and numbers: `reports/way-after/charge-15/` (not in the repository; copy a script into `tests/missions/` to run it).
- Next step: film `field`, standing in the middle of the grass, alone and with four; then merge.

**7 High Water**
- `water.test.ts:519`, "the front stays behind whoever runs", is red in the release: 5.48 m in the last tick before the water takes him, limit 6 m. Agreed with the lead and not begun: measure only until the water reaches his feet, the limit stays; beside it the same with four players, none of whom may be taken before the front runs at its own speed. The reason goes into the test and into [tests-changed.md](tests-changed.md).
- With four, nearest at the wagon 7.16, 6.16, 3.62 and 4.80 m, nobody taken there. What the long ride in the water costs four players was not measured.
- The way out of the river behind the dam (`3911515a9`, `e617f29bd`) is in the release. Tests only, no film.
- Friends who are left behind, and the mare: never filmed.

**11 Last Mile**
- "Repair the car" is still offered after the smith has fled.
- `chase`, 144.9 s: the pickup jumps 17.6 m. `wagons`, 448.1 s: Ybarra jumps 1.6 m. Cause not looked for.

**15 Open Gym**
- `duel`: a horse stands in a wooden post. The captain's ride indoors was never filmed.

**3 Dine In**
- Flames come out beside the can at the cooking fires, not out of it.

**All four.** The way forward (light, people, open doors) was judged from stills only, by me and, for twenty sheets, by the lead. Nobody has walked it with keys. Red tests and places of these missions that were known before are in [waiting.md](waiting.md).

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
| 3 `lane` | Film from the start of `lane`, 0:12 to 0:17 | When a scene pulled the view, the lens went through the kitchen's drinks machine, the menu strips and the curtain. The mission now pulls less. The cause is still there. (The clip, `20261231-031102`, was deleted by mistake on 31 December to free the disk. Its stills and `FILM.md` are left and do not show this moment: whoever wants to see it has to film it again) | Furniture stops the lens as walls do |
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

Whole counted game of mission 7 on this branch with the bodies of `c7f024a8d`, seed 1. The mission asks for steps of 0.24 m at most, `place()` in `bed.ts`. The finder names `lanes.ts:188` and `src/sim/authority.ts:85` together. Which of the two makes the jump had not been proven then. **Probably** all of these are the fault of 31 December, "thrown by a thing that stands still", below, repaired in `0b8499bf0`: with that repair a trace of every tick of `bed` and `drum`, seeds 1 and 5, has no jump over 0.6 m any more. The whole game has not been counted again yet.

| Act, tick | Who and where | What happens |
|---|---|---|
| `bed`, 1582 | Spearman s263, `[485.1, -42, 99.9]` | Jumps 12.2 m, 39 m away, out of sight |
| `water`, 6211 | Man at arms s133, `[485.7, -41.9, 100.4]`, the same place | Jumps 11.8 m, out of sight |
| `water`, 7087 | Drummer s153, `[421.6, -42.8, 194.5]` | Jumps 3.2 m, then stands 0.27 m in the bridge piece `west` |
| `water`, 7141 | Man at arms s85, `[425.8, -42.8, 194.1]` | Jumps 4.7 m, 14.5 m from the player, in sight |
| `drum`, 4069 and 4100 | Spearman s263, `[477.2, -42.3, 82.1]` and `[475.8, -42.2, 81.3]` | 0.32 m and 0.47 m in the wall of the bank for a tenth and a quarter of a second, 2 m from the player, in sight |

## Faults of the missions themselves

| Mission, act | State | What | Files |
|---|---|---|---|
| 3 `lane`, `among` | Needs revalidation | Two riders of the hunt appeared in the dark house, 43 m away and in sight (lead's game, tick 12142, `[2666, -32]`). They now start on open street where nobody looks, or wait until there is such a place. Never seen in play | `index.ts`, `riders()` |
| 3 `house` | Needs revalidation | The lens went through furniture when the sign comes down. The view is pulled less. Not seen since | `index.ts`, steps `groan` to `look back` |
| 7 `water` | Needs revalidation | The wave is a current instead of a rail: one can steer, hold on to planks and climb out. Looked at in one film, before the merge. Its water was red up to then, the new colour has never been seen | `course.ts`, `moment.ts`, `dam.ts`, `src/client/world/terrain/water.ts`, `src/client/stage/flood.ts` |
| 7 `lake` | Needs revalidation | The boat drove through the lamp post and the woman on it (film from the start of `lake`, 0:52). The post is solid now. Nobody has driven against it since | `lakeside.ts`, `lake.ts` |
| 7 `tide` | Needs revalidation | A crossbowman appeared on the roof in sight, 50 m away (tick 7632, `[485.4, -34.6, 205]`). He now waits until nobody can see the place | `tide.ts`, `believer()` |
| 7 `after` | Needs revalidation | A spearman hung 2.8 m in the air beside a tree (tick 21425). He and two others climb down on something solid, on the side without a rail | `lakeside.ts`, `marooned.ts` |
| 7 `water` | Failed | A man of the column is 0.44 m in the bridge piece `middle` for a tenth of a second, 28 m away (tick 7120, `[429.2, -44.5, 204.8]`) | `dam.ts`, `bed.ts` |
| 11 `wagons` | Needs revalidation | The bot drove round and round behind the wagon and never got on ("alone, seed 2" of `way-on-11`). The pickup now stays in cover until the wall is open | `wagons.ts` |
| 11 `gold` | Failed | When the game is started with this act the player sits in the standing pickup for about 17 s. Cause not known | `index.ts`, `crew.ts` |
| 3 `keys` | Developer tested | With the furniture solid (merge `5d239d50f`) the one with the lantern walked into a chair and stood there. Nobody was counted and the act did not end by itself. He goes along the front wall and down the aisle, `ROUND`, `AISLE` and `PASS` in `keys.ts` (`dine-in`, four cases "keys"). Not filmed | `keys.ts` |
| 3 `table` | Developer tested | Three of the eight who eat sat in the middle of a table, a chair and a booth. They sit beside them on free floor, and one can be thrown over again when the roof comes in. Not filmed | `places.ts`, `eaters` |
| 3 `keys` | Not tested | When the act begins forty men run out through the hall (`front()`). Whether they get round the solid tables nobody has looked at; who is not out after 3 to 6 s is taken away unseen | `keys.ts` |
| 3 `among` | Developer tested | 111 men along the road (`spectate`) sat **on air**: the pose of the stands sits, and only `sit` and `eat` got a crate. In the open they have one now. Guards and the files of the company were put into the same pose while standing: they stay standing. Also the banner bearers of mission 4, 7 men | `src/client/stage/seats.ts` (shared), `index.ts`, `seats.test.ts`. Not seen in play yet |
| 3 `among` | Developer tested | The steam over a pot shone by itself, a pale blue cloud one saw across the whole camp at night | It has the light of the place now, `src/client/stage/sprites.ts`, shared by all missions. Not seen in play yet |
| 15 `ride` | Developer tested | Whoever got off his horse during the ride sat in the same tick on `ride0`, 3.91 m away (found by the lead) | He keeps the saddle he chose, and the key does not offer to get off while the ride holds him: `stays/<vehicle>` in `src/sim/offers.ts` (shared), `ride.ts`, `saddle-15.test.ts` 2 of 2 |
| 15 `field`, `duel` | Developer tested | The 32 timber walls round the lances, 2.4 m high, were solid and **not drawn**: a horse stopped in the open grass. They are drawn now, with a rack of lances each (`pens.ts`, `pens-15`; looked at in two films: riding at one, and shooting one to pieces) | `src/client/stage/pens.ts`, `things/gym.ts` |
| 15 `field` | Developer tested | When one of these walls broke there were splinters and brown dust, and no planks on the ground afterwards: the rubble of the city leaves out what is none of its houses. The stage hands it over now. Seen in one film: it gives way at the sixth shot, and a heap of planks stays in the gap. The horses without a rider that stand there are those of the riders who ran into the timber | `planks()` in `src/client/stage/pens.ts`, `pens-15` 3 of 3 |
| 15 `ride` | Needs revalidation | The ridden horse was knocked off its way at the pool steps and stood in a wall for 9 s (lead's game, ticks 3981 to 4292). Its rider's steering is locked until the grass. In a trace with one player (seed 1) and with four (seed 2) all four horses reach the field, at most 1.35 m off their way. Not filmed since | `ride.ts` |
| 15 `officers` | Failed | One of the men who read stands 0.33 m over the floor for 17 s, 26 m away, out of sight (tick 13231, `[-1315.2, 23.8, 213.8]`) | not looked for |

## 31 December: with the tyre cars, the use key that wants a look, and the walk to the door

What was found on the merged state, by tests and traces of one tick each. **Developer tested** means: by me, with a bot, in numbers. Nobody else has looked.

### Repaired in the missions

| Mission, act | Cause | Repair | Proof | State |
|---|---|---|---|---|
| 11 `chase` | On tyres the thief swung out to 3.5 m where he meant 1.9 m and ran into a parked suburban at road point 602, 25 m/s to 1.6 (start 246) | More damping at the wheel, `CALMS` in `wheel.ts` | Twelve starts over the whole chase: no collision, 87 to 90 s. Before: up to 100 s | Developer tested |
| 11 `chase` | Bends were taken faster than tyres hold | Speed in a bend from what the tyres hold, `HOLDS` in `wheel.ts`; the hill hairpin and the lane between the trees drawn anew | `last-mile`, `every street`, `three trees` | Developer tested |
| 11 `wagons` | She ran the wagon against a wheel that was turned and stood there | She backs out with the wheel turned, `backs()` in `wagons.ts` | `jam-11`, `wagons-11` | Developer tested |
| 7 `drift` | The bus kept the speed it had fallen with, 24 m/s, while its place was told in every tick, and killed the man with the hook | It has no speed of its own, `rests()` in `lake.ts` | `water-drift` | Developer tested |
| 7 `water` | The arrow led through a bus that lies across the bed. Whoever followed it ran against its side for half a minute | It leads round the nearer end that can be walked, `past()` in `moment.ts` | `water`, "by the arrow alone" | Developer tested |
| 7 `bed`, `water`, `drum` | Whoever of the column stood in the war wagon went on straight through it, and the files led up a bank as steep as a wall | He steps out by the shortest way, 0.12 m a tick; ground that rises more than 0.42 m within 0.6 m counts as a wall, `tread()` and `solid()` in `lanes.ts` | `water-bed` 3 of 3, `water-contact`, "nobody stands in it" | Developer tested |
| 11 `chase` | With somebody on the bed the thief hung on a car and was put past it, 10 m in one tick | He steers round it on the side that is free, and is only put past it after 8 s, `crew.ts` | `last-mile`, `wagons-11`, `jam-11`, 76 of 76 | Developer tested. Never seen in play |
| 7 `lake`, `horse`, `drift` | Boughs went through the roof of the boat, and a juniper stood right where she lands. The lake lies among grown trees, and nobody had measured their branches | Eight trees are left out of this mission, drawn and solid, `CLEARED` in `lakeside.ts`. The tall elm at `[456.1, 188.9]` stays, two men hold on to it: its boughs still reach over the place where the bus drifts by | `water-boughs`: every branch as the shader puts it, along the round of the lake and beside the bus | Developer tested, **not filmed**. Whoever leaves the straight way between two places can still steer under a crown |
| 7 `lake` | Getting out of the glass boat, a resident was a third of a metre further in one tick: people from two places came down on one spot, and room between them was made all at once | Everybody has a landing place of their own beside the others, and holds on to the boat until there is room, a second and a half at most | `water-aboard`, all four ways in and out, limit of 0.2 m as before | Developer tested. Not seen in a film |
| 7 `bed` | The company with the cloth never reached somebody down in the bed. The cloth hung on the wall of the small house at (478, 153), and the only way down that the map knows is 292 m long | It walks by the map to the edge above him; three at a time step down over the edge, 1.2 m, and stay down there; whoever falls behind comes the way the cloth went | `water-cloth`, both cases. In a trace (seed 5) two are at 4 and 13 m from him 48 s after the start of the act | Developer tested. Not seen in a film |
| 15 `field`, gym | The captain turned round in the gym and rode out by the door he had come in: a corner counted as taken a metre early, and then the map for people on foot led him to a door too low for his horse | He rides to the corner itself, and on horseback the straight way comes first wherever the horse fits (`src/sim/bosses`) | `boss-yards`, unchanged | Developer tested. Not seen in a film |
| 7 `lake` | Whoever was taken into the glass boat, or let out, climbed over her side through the glass, the posts and the benches | In and out by the open stern: beside her to the rail, up, across, down, past the engine to one of four places; out the same way back, or behind the stern if the shore is there, `climbs()` in `lake.ts` | `water-aboard`, four cases (boat from beside, ahead, astern, askew): nobody in anything she is made of, no step over 0.2 m in one tick | Developer tested, **not filmed** |
| 7 `drift` | The mark for tying up the bus was in its middle, 5 m off, and the wheel of the boat right under his feet: who looked at the bus and pressed got the wheel | It is on the side of the bus he lies at, `hands()` in `lake.ts` | `water-lake`, `water-drift` | Developer tested |
| 3 `ride` | The riders ahead of the light kept 7 m/s whatever the car did | Their pace follows the car, `comes()` in `ride.ts` | `dine-in`, "two ride beside the light", limits unchanged | Developer tested |
| 7 `lake` | The straight way from the mooring to the table, where the arrow leads first, went 1.5 m past the middle of the waiting mare: the hull went through her | She waits at (466, 127), 7.3 m from the nearest straight way between any two places. `spots` in `lakeside.ts` | `water-lake`, "the mare waits beside the ways of the boat" (new), three cases with her, `water-boughs`. **Not seen in a picture yet** | Developer tested |
| 15 `duel`, the captain in the gym | Since `b93e9cb0e` horses push each other aside. His companion rode at his shoulder or before him, also through doorways, and he was held against the wall beside the corner at (-1110.2, 42.7), gave up and rode out where he had come in | In a house they ride one behind the other, `behind()` in `src/sim/bosses/works.ts`. Indoors nobody stands between him and a gun any more | `boss-yards`, three riding cases; `boss-rider`. Traced: out at 88.5 s, companion 3.3 to 4.1 m behind. **Not seen in a picture** | Developer tested |

### Repaired at the source, for the owner to look at

| File | Cause | Repair | Proof |
|---|---|---|---|
| `src/sim/slabs.ts`, `dropping()` | `authority.ts` gives whoever has no floor 0.6 m/s in his first tick, and here more than 0.5 took the bow out of his hands. Everybody a mission stands on something the world does not know never shot again: the crew of the pontoon in `drift` | The same limit as for a throw, `STARTS` (0.7) | `water-drift`, three tests; `slabs`, `falls`, `falls-on`, `own-fall`, `rail-fall`, `climb-stopped` |
| `src/sim/falls-on.ts`, called in `heave.ts` | It looks 0.8 s ahead and left out what he rides on. On the pickup in the garage of mission 11 a floor slab came down where he was, he would have been 8 m on, and it threw him (29.77 s after the start, piece `floor13`) | His place is taken along with the piece under him | `space-11`, one and four players |

### Mission 15, from the lead's list

| What | Cause | Repair | Proof | State |
|---|---|---|---|---|
| A ridden horse goes through the 44 standing ones | Seen on a build without this branch: since `6b0110ab5` each of them has a body here | None needed | `herd-solid-15`: on foot into all 44, at a gallop into the eleven loose ones, a shot at all 44 | Developer tested, not filmed |
| Begun with `ride`, `field` or later, all of them still stood in their stalls | The jump never told them to go | They left a minute ago, `herd()` in `works.ts`; the five loose ones and the hidden rails go too, `arrived()` in `ride.ts` | `herd-solid-15`, and looked at in one picture of the hall | Developer tested |
| Begun with `field`, the player stood in the hall before a horse that could not move a metre: its hooves were on the hidden rails | As above | He begins in the saddle on the grass, where the ride ends. If somebody is out there on foot already, nothing is put beside him | `herd-solid-15`, one film of 3 s | Developer tested |
| The timber on the field breaks into grey sheets with pink dust | Wooden posts and rails (`woodPost`) broke like plasterboard: sheets with a grey core, `src/client/world/buildings/chunks.ts` | They break into planks with splintered ends, crumbs in the colour of the wood. Columns stay as they were. Shared: missions 2, 7, 9, 12, 14 and 16 use the same wood | `timber.test.ts`, red without the repair; the older rubble tests, 37 of 37 | Developer tested: in one film brown splinters and brown dust, no grey sheet and nothing pink. Of the wall itself nothing is left on the ground, see below |

### Mission 7, one whole game counted on this branch before the merge (seed 1, one player, 14.5 min)

Six severe cases in sight, fifteen in all. No severe jump in sight. The sergeant of the lead's list does not appear.

| Act, step | What | In sight |
|---|---|---|
| `water`, 6682 | One of the column 1.07 m in a concrete wall of house 505 for 30 s, `[485.4, -42.2, 102.5]` | Yes |
| `drift`, 25050 | The gardener 0.49 m over the ground for 0.4 s | Yes |
| `tide`, 9986 | One of the lake's people 0.62 m in a trunk for 1.5 s, `[461.9, -41, 197.9]` | Yes |
| `dam`, 2128 | One of `west` 0.67 m in the kerb for 0.3 s | Yes |
| `water`, 7792 | One of the column 0.44 m in the bridge piece `west` for 0.1 s | Yes |
| `bed`, 1175 | The player 0.32 m in the kerb for 0.1 s, `[475.7, -42.4]` | Yes |
| `lake`, `drift`, `tide` | 170 turns in one step, 70 of them in sight | Shared |

### Shared and open

| Owner | What | Small case |
|---|---|---|
| Physics, every mission | **Repaired by the lead in `0b8499bf0`.** Whoever touched a piece of the course that does not move could be thrown up to 13 m in one tick: a step of no time gave the standing piece 400 m/s, and `Bodies.solve()` made that step when others already had their speed | `tests/physics/bodies.test.ts`; in mission 7 `water-contact`, "somebody drives the bus slowly into them" |
| Driving | A car whose place is told in every tick piles up speed, and hurts people with it. Whoever does that has to clear `velocity`, `speed`, `driveSpeed`, `slip` and `chassis` himself | `rests()` in `lake.ts` shows what is needed |
| Driving | An empty bus that stands on the steep edge of the river bed slides down 3 to 8 m, now and then after seconds at rest | `water`, seed 5, bus put to `[479.4, ground, 88.5]`, yaw -1.5 |
| Bodies | The mark `props/<id>` that keeps somebody from falling is lost as soon as he fights. There is no way to say "he stands on this" for something the world has no floor for | crew of the pontoon, `drift` |
| Driving | **Open, with the lead.** A vehicle at rest leaves its step with up to 1,828 m/s. The bus of mission 7 lies up to 0.55 m deep in the hulls of the ground, the contacts point almost straight up, and `stand()` lets it move only sideways: the solver pushes with the tiny sideways part. `bound()` does not limit it, as everybody was slow before. Not from the last merge: 38 such steps in 108 ticks before it, 19 after | `docs/audit/cases/vehicle-at-rest-speed.ts`; `water-drift`, "20 s", stays red until then, and its expectation stays as it is |
| Bodies | The floor of her deck counts as flat over the glass well too: a player on the glass boat can stand 0.8 m over the glass | Mission 7, `lake`, middle of the boat |
| Bodies | `blanco-15`, "way 1, the front stair": still red, the closed stair further up in this list | `src/sim/entrance.ts` |
| Driving | **Open.** The glass boat goes through a horse, and through anything else that is not a boat: the pair is left out in `src/physics/driver.ts`, `(car.kind === 'glassBoat') !== (own.kind === 'glassBoat')` | Film `lake7`, orders 9 and 10: the boat from (468, 158) to (448, 123), the mare then at (457.8, 138.8) |
| Boarding | **Open.** Whoever climbs onto the glass boat at the stern vanishes there and is at the wheel 5.5 m further on in the same instant. `boarding()` in `src/sim/vehicles.ts` asks only `isAboard` for the boat, where every other vehicle asks for the distance to the door | Film `lake7`, order 8, tick 581 to 586: (472.71, 161.79) to (468.41, 158.38) |

### Tests changed, and why

Every one of these needs somebody else to say whether the replacement is right.

| Test | What changed | Why |
|---|---|---|
| `water`, `water-lake`, `water-drift`, `water-life`, `water-shallows`, `water-contact` | The bot looks at what it reaches for, `tests/fixtures/looks.ts` | The key means what one looks at, `src/sim/offers.ts`. It pressed with its eyes to the north |
| `water`, `tow()` | One press, and up to 6 s until he is at the wheel, instead of 20 ticks | He walks round the bus to the door, `src/shared/boards.ts` |
| `water-lake`, `save()` | A tenth of a second alongside before the press | The hand that is held out turns to him only then. Nobody arrives and presses in the same tick |
| `water-lake`, "the bus is tied" and "from below the eaves" | A tenth of a second alongside, and he looks at what he reaches for | As in the two rows above |
| `water`, the mare | 28 s instead of 25 | She needs half a second until she stands. Measured, not guessed |
| `water-bed`, "they are far away" | Within 30 s, and within 40 m of where they start. Before: a loop of 40 s, and 40 m at the moment they line up | It measured the moment and not the way. **Look at this one first** |
| `water-drift`, "left lying askew" | Reach is asked of the game, `propInReach()` | The test measured it differently and took the wheel instead of the rope |
| `water`, "a group goes on after a save" | 55 s instead of 45 | The pin is back in after 44 to 46 s. The comparison of the two games is as strict as before |
| `water`, "whoever lets them hammer" | No death but by the river, instead of no kill at all | An engineer who follows the bus over the edge now falls instead of walking on air, and stands in front of the jets. Nobody shot him |
| `dine-in`, `drive()` | Whoever sits at the wheel drives, and nobody is put back while he walks to the door | It gave the keys to the first player also when the fourth was at the wheel: the car stood for 70 s |
| `last-mile` | 95 s for the chase instead of 85; 480 ticks among the trees instead of 450; "throws you aside" puts the player there once the truck does 8 m/s; "flat out" counts the average until 20 m/s are reached; the bot brakes for bends | Measured alone on the empty road, tyres need 90 s. Distances and forces are unchanged |
| `tests/stage/horn-15.test.ts` | The first two claims ask for a lamp at the horn, no trail of lights to it, and that the brighter lamp over the saddles is seen from the ramp. Before: five lights along the way to the horn | The horn has been optional since `3e5568b2e`, nobody is sent there, and its trail went with that commit. The test had been forgotten |
| `tests/stage/horn-15.test.ts`, "through the lobby to the courts" | From the lobby to the hall there is a way on foot, at most a quarter longer than straight on. Before: straight on with nothing in between | Horses stand there in their stalls, and since `6b0110ab5` they are solid |
| `jam-11` | Looks for real rolling back within 45 ticks | She backs with the wheel turned |
| `tests/missions/lobby-15.test.ts`, the tack patrol | Was asked three ticks after the shot and held for one draw of the lot only: both had noticed the player before. Now: both sides answer the shot within eight seconds, for three seeds |
| `tests/missions/stairs-15.test.ts`, the cupboard, east | The clock starts when the map of the ground reaches the house, and the test waits 50 s for the two instead of 45. They need 45.4 s, before 44.1: the furniture on their way is solid now. West stays at 45 |
| `water-drift`, "run the boat into them" | The throttle is held. She used to coast 9 m into them, and now a man wades across her bow and takes 1.3 m/s off her, so she came at 3.3 m/s, and a blow counts from 4. **Not the fault of the engine as I had told the lead** |
| `water-lake`, "use beside the stranded mare" and "whoever has got out of the boat can help" | The boat and the swimmer are placed from where she waits, at the same distances as before, instead of at fixed numbers | She has moved |
| `water`, "whoever lets them hammer", again | Beside the cause, a number: at most one | After [the independent reading](tests-changed.md). It is one engineer, who runs after the bus over the edge of the crown |
| `water`, "the front stays behind", again | The last 3 m before the wagon are asked too, over 4 m instead of 6. Everywhere else 6 m, now also past the wagon | He pushes along the wagon for a second and a half there. 4.7 m measured |
| `water-drift`, "throws his hook", again | The crossbowmen shoot. What their bolts take is counted apart, and rope and water may cost nothing | One bolt, 34 |
| `wagons-11`, the wall, again | 1.5 m at the end, as at first, and never deeper than 2 m on the way | 1.53 m at the deepest, 1.1 at the end |
| `water-drift`, ramming | **Still held throttle, for Physics.** Coasting at 9 m/s the boat has 6.9 a tenth of a second later with one wading man under her bow, 8.4 without him, and without him the old demand is green | Merged state `f833d097c` |

### Places inside something solid (`occupied.md`), each judged

| Place | Verdict |
|---|---|
| 3 `van`, 3 the delivery car; 11 `chase`, 11 `bed` and `ride`; 15 `ride` with its film marks | Right as they are: the mark is on a car, on the truck the players stand on, or on a horse they are to mount |
| 11 `garage`, "late" and "stand" of all steps | Right as they are, by the code: they are four places on the truck's bed (`on: 'bed'`) and move with it. The list measured them against the parked truck. Not looked at in a film. The centre of the area is only the middle of a circle of 45 m |
| 7 the marker for the horse | **Moved** to the man on the ridge of the roof. It hung in the shed under him. Not looked at in play |
| 11 `load`, start of the fourth player | **Moved** one metre, out of something thin |
| 15 `ridge`, centre of the area | **Moved** 1.6 m, out of a parked car. Same size. The first new place put the straight way from the bend against a post, and `ground-15` went red: I had not run it. Now (-1472, -186.5), 1.6 m from the old one: 1.4 m of room there, and 0.75 m on each side along the way |
| 15 the student at the wall in Blanco | **Moved** 0.6 m, out of the partition. The way to the other one led through walls at three places and now goes round them. The knocking still sounds from the old place, 0.6 m off |

`tests/missions/clear-places.test.ts` holds the places of 11 and 15, and the whole way from one student to the other.

### Looked at in play, 31 December

With `tools/play`, keys only, one player. A film certifies nothing.

| Mission, act | What the film shows | What it does not show |
|---|---|---|
| 11 `ride`, all of it, 47 s, up to the hand-over at the wheel | She steers past the hay wagon and holds her lane. She turns round over the grass, and riders come up on both sides without touching the car. She stops at the road, gives up the wheel, and "Your turn" is said. No jump, nothing goes through anything that I could see at two pictures a second, nine a second beside the wagon | The act before it, more than one player |
| 11 `ride`, 0:14 | **Fault, open:** "Horses. Both sides." is said while only her own mare without a rider is in sight. The riders start behind and out of sight, and come into the picture about 7 s later. `pack()` in `riders.ts` says it when they start. The list of words in `tests/needs/words/lines/11.patch` takes the sentence out | |
| 11 `chase`, start | **Fault, open:** beside the truck the screen offers "Get in" while the crew is about to steal it. Pressing leads to nothing | |
| 11 `chase` | **Not seen yet.** In 13 pieces of film I drove after the thief and never had them in the picture: it shows my own car, not how they drive | How the thief drives. Only numbers speak for that: twelve starts without a collision |
| 7 `lake`, the boat, the state of `2b2728dfd` | Getting to the wheel and out again. Off the stern into the water, where the hull stops him. With the use key he wades round the stern by himself and climbs over the side. Then the jump to the wheel, and the mare in the hull, both in the tables above. While driving, roof and well fill most of the picture | **The rope, picking people up and letting them out: not seen.** My helper for steering missed the table, and the boat then crept along z = 34 to 36 at 1 m/s from x = 448 to 478: not looked into |
### Results on this branch

| Mission | Files | Passed | Failed |
|---|---|---|---|
| 3 | `dine-in` and all of `*-03` | 123 | 0 |
| 7 | `water`, `water-contact`, `water-bed` | 66 | 1: the bus, thrown by a thing that stands still |
| 7 | `water-life`, `-shallows`, `-tide`, `-drift`, `-lake`, `-shoved`, `-riders` | 84 | 0 |
| 11 | `last-mile` and all of `*-11` | all | 0 |
| 15 | `gym` and all of `*-15` | 132 | 1: `blanco-15`, the west stair |
| Shared | `slabs`, `falls`, `falls-on`, `own-fall`, `rail-fall`, `climb-stopped`, `slab-grid`, `led`, `breach` | 59 | 0 |

No picture on which a verdict in this list rests was taken in a room of Arba: none of the four missions is set there.

## Tests that were changed because they asked for the old behaviour

Whoever reviews this has to decide whether the replacement is right.

| Test | Asked before | Asks now |
|---|---|---|
| `contact-15`, "the line clears the timber" | A horse comes nearer than 1 m to the player, which is inside him, and 1 mm of tolerance on her step | Nearer than 1.3 m, a hit is counted, and 5 mm of tolerance. Measured: 1.07 m, 20 health lost, 1.6 mm |
| `supper-entry-03` | After the guard has spoken the lamps lead round the house to the kitchen, and the front step goes dim | The front door stands open since `b28e87718` and the arrow leads in at it. The step is the brightest thing on its side before and after, seen from 7 m to either side, and with keys the step and then the arrow lead into the house from three places. The commit did not name the change, and the old test was left red |
| `water` | The player is `swept` along a rail. No gap in the wave along its whole way | The player is `borne` by the current. No gap up to the war wagon, where the wave parts |

## The ten fundamentals

States as in the owner's order of 31 December. A bot played, never a person, always alone except where it says so. A film or a bot run certifies nothing, so nothing here is verified. Everything that was seen before commit `c90f76f22` was merged needs to be seen again.

| | 3 Dine In | 7 High Water | 11 Last Mile | 15 Open Gym |
|---|---|---|---|---|
| Physics | Needs revalidation: no severe case in sight in one game | Needs revalidation: thrown by a thing that stands still, repaired in `0b8499bf0` | Needs revalidation | Failed: `duel`, knight in a horse |
| Movement | Needs revalidation | Needs revalidation | Needs revalidation | Failed: `officers`, west stair closed |
| Driving | Needs revalidation | Failed: no climb into the boat | Needs revalidation: `ride` looked right in one film | Needs revalidation: the ride |
| Animation | Failed: turns in one step | Failed: turns in one step | Not tested | Failed: turns in one step |
| Camera | Failed: `hide` | Failed: `lake`, `horse`, `drift`, `water` | Needs revalidation | Needs revalidation |
| Aiming | Not tested | Not tested | Not tested | Not tested |
| Selection | Not tested | Not tested | Not tested | Not tested |
| Interactions | Not tested, the bot does not judge prompts | Failed: key without a word | Failed: `chase`, "Get in" on a truck one cannot get into | Not tested, the bot does not judge prompts |
| Cutscenes | Needs revalidation, `house` never seen since its repair | Needs revalidation | Needs revalidation | Needs revalidation |
| Progression | Needs revalidation: one game to the end | Needs revalidation: one game to the end | Not tested as a whole | Needs revalidation: one game to the end |

Never tested in any of the four: dying, saving, loading and resuming in the middle of a scripted sequence, doing things out of order on purpose, a second person at a real keyboard, sound.
Never looked at in a film: mission 7 `bed`, mission 11 `porch` (stills only), mission 15 `field`, `stable`, `duel`, `officers`, `ridge` and `last`.

## Shared faults by owner

| Owner | Faults in this list |
|---|---|
| Physics, driving | Getting into the boat, the pickup thrown out of its bed, the horse at the handrail, the knight in a riderless horse, the hounds that jump, the jumps in the bed of mission 7, the step beside the lawn |
| Movement, animation | Turns in one step, the man who gets up into the floor, the closed stair in Blanco Hall (`src/sim/entrance.ts`) |
| Camera, aiming, selection | Everything under "Camera" |
| Interactions, menus, screen | The key without a word, "Get out" as the first thing one reads |
