# Last Mile: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Five real streets as lines, marks, spare cars, the wagons |
| `wheel.ts` | Somebody at a wheel who is not a player: looks ahead along a street, slows down for corners |
| `bed.ts` | Men on a moving car: where they stand, how they shoot, strike, lose their grip and fall |
| `crew.ts` | The thieves: kerb, theft, flight, casks. Jumping across, cars that touch, the top speed, spare cars, the second truck |
| `riders.ts` | Riders beside a car, who board or reach for her. `street()`: which street a car is on |
| `ahead.ts` | What stands on the street, 124 m ahead of you, whichever street you take |
| `guest.ts` | Mrs. Ybarra, and where the goal is |
| `wall.ts` | The five wagons in chains, and which wagons are firewood |
| `src/client/stage/missions/11.ts`, `last-mile-kit.ts` | Everything that is seen of it |
| `tests/missions/last-mile.test.ts` | One test for each rule |

All memory is in saved counters: `on/<soldier>` stands on a car, `ride/<soldier>` rides beside one, `her` says where she is.

**Rules that are easy to break**
- Regions must stay small. The engine surveys every square metre of them, and a whole town takes minutes.
- `army.deck` must be set for everybody who stands on a car, or the car runs its own passengers over.
- The mission runs at the end of a tick, so whoever stands on a car is put there last. Anything that moves soldiers later than that breaks it.
- Every act has `enter: 'done'`. They share their streets.
- No car goes faster than 26 m/s (`TOP`). At 36 a wall takes a sedan in one hit.
- Cars do not know each other in the engine. `touch` does it here, for this mission only.

## Life

Small situations after docs/LIFE.md, in `life.ts`, drawn by `src/client/stage/missions/11-life.ts`. None is needed, none waits, nobody in them begins a fight. The quiet ones are on the Square and on Holland Street. Those by the river road are met at 15 to 25 m/s: one shape, one movement, and something that is heard behind you.

| | Where, and why | What goes on | Use it, or spoil it | What stays |
|---|---|---|---|---|
| 1 `shrine` | Square, a parking meter. It takes coins, so it is a shrine | A chaplain blesses it. Three men queue. A coin, a prayer, and after eleven seconds the red flag comes up, and he does it once more, to be sure. 42 s | Turn the handle: it buzzes, and all four are on their knees. One gives you his bread (25 health). A shot: they run | Candles round a meter, blown over |
| 2 `dog` | Square, behind the truck, beside a bag nobody has picked up. She is in the trunk, and he is the only one who knows | He sits, gets up, listens at the tailgate, barks at the trunk. 26 s | Stroke him: he shows you, at once. When the truck is stolen he runs after it as far as the corner. A shot: he runs home. He cannot be killed | The bag. And he sits beside her door when you get there |
| 3 `jury` | River road, right, after the bend at the bridge. Three men who have seen every tournament between here and Bastrop | They wait on a beam for somebody worth looking at, try how the shields look, and one goes to see whether anybody is coming. 32 s | Drive past: one shield from 7 m/s, two from 13, three from 19. Three: the crowd of three goes wild, and your car is worth 60 more, once. On foot: their bucket of prizes (ammo). A shot: they duck. Drive at them: they leave | A beam and three shields in the grass |
| 4 `guard` | River road, right, sixty metres before the first wagon. It is her crossing, and school is out at three | She looks both ways, stops the traffic there is not, and lets somebody across who is not there either. 24 s | From 100 m on she shows the half of the street that is free. Past the wagon: a whistle behind you. Through it: she holds her head. On foot: her first aid box (40 health). A shot: she ducks. Drive at her: she jumps | The box, until somebody needs it |
| 5 `smith` | River road, left, 676 m from the bridge. He was told to shoe everything that carries a rider, and somebody rode here in a car | He nails. It hisses. The car sinks at that corner. He looks at his fire, and goes to the next wheel. When all four are flat he pumps them up and begins again. 88 s | Drive past: he misses his nail, and shouts after you. His chest: 200 for every car within 30 m, once. A shot, or a car at him: he runs | A car that stays as flat as he left it, beside a cold brazier |
| 6 `mare` | River road, right, from 1144 to 1380 m. Her rider stayed on the Square last night | She grazes, saddled. Nobody has to look at her | Drive past: she runs level with your door, as fast as you, up to 17 m/s, until you stop or the lawn ends. On foot, when she stands: her saddlebag (ammo, once). A shot: she runs to the end of the lawn | She stands where you left her |
| 7 `drum` | River road, left, below the music building. Whoever has war drums is to be answered, and theirs is at the foot of the slope | Two students roll it up, four heaves and four breaths. At the top it rolls back down. 48 s | Drive past: four hands let go, and it booms down the slope behind you. Push with them (4 s, less for two of you): it stays up, they play it, 20 health. A shot: they lie behind it. Drive into it: it flies | Up there: a drum that is heard every 12 s. Or a dented one in the grass |
| 8 `joust` | River road, left, on the plateau. Somebody rode at a parked car last night, and won | A lance through the windscreen with a pennant on it, a helmet on the bonnet, an alarm that is hoarse. It chirps every 40 s | Drive past: the whole alarm, nine seconds, and whoever is near goes and looks. Turn it off: quiet, and ammo from the front seat. Shoot it: one long tone, and it dies | The car, the lance and the helmet |
| 9 `kite` | Soccer field, seen from the last street. They were to fold a tent. There was wind | A Red Boar levy holds half a tent at the end of a rope. Every 36 s it lifts him off his feet, and his friend hangs on to him | Drive past: it pulls him two metres up. Hold on with him (2.5 s, less for two): he stays down, and salutes. A shot: he lets go, and it flies off over the roofs into the sunset | It comes down on a lawn in Holland Street, seventy seconds later, about when you do |
| 10 `light` | Holland Street, the drive two houses from hers. The street has no power, and somebody is expected | A neighbour carries a battery out of their car to her steps, changes it, and carries the empty one back. The string of bulbs gets weaker, flickers, goes out for a second and a half, and is bright. 60 s | Carry one with them (3 s): the light stays on, 20 health. A shot: they crouch, and the light is out for 12 s | A light beside her door |

- **Where a round is follows from the tick alone** (`turn`), and what has happened is a signal: `told` in the state keeps the last time of each. So a checkpoint, whoever joins late and the stage know the same, and nothing has to be sent again. The counters keep only what may happen once.
- **`own` and no lures** (`engage`), every tick. A breaking board anywhere else sends the men of a queue to have a look, and they walk on the spot between two wills.
- **Nothing to use lies within four metres of a car.** The engine asks for props before it asks for doors, and somebody who wants to drive would stroke a dog.
- `rest` in index.ts retires every soldier when the act `porch` begins. `life` comes after it in the same beat, and sets the dog down again in the same tick.
- **The mare and the drum are props that move** (`moveProp`), so that one uses them where they are. The stage reads her place from the snapshot and her legs from how far she has come. The drum is computed twice from the same function, `rolling`: once from the memory of the game, once from the cues.
- **A shot at any of these people is an accident, not a fight.** They run, duck or let go. None of them counts for `remaining`, and no act waits for one.

**What was studied, and what was taken.** From memory; nothing was looked up or copied.

- Red Dead Redemption 2, the people beside the road: they are busy before you come, and one gesture says with what. From there the smith and the light, and that using something is one key and a few seconds.
- Half-Life 2, the coast road: a car that stands wrongly tells a story at sixty. From there the lance.
- Buster Keaton: a machine does exactly what it was asked, and a man goes on being serious about it. From there the meter, the drum and the kite.
- Roadside spectators of the Tour de France: they judge you for two seconds, and one hears them behind one. From there the jury and the guard.
