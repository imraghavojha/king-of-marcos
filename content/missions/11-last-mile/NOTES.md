# Last Mile: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Five real streets as lines, marks, spare cars, the wagons |
| `wheel.ts` | Somebody at a wheel who is not a player: looks ahead along a street, slows down for corners |
| `bed.ts` | Men on a moving car: where they stand, how they shoot, strike, lose their grip and fall |
| `crew.ts` | The thieves: kerb, theft, flight, casks. Jumping across, cars that touch, the top speed, spare cars, the second truck |
| `riders.ts` | Riders beside a car, who board or reach for her. `street()`: which street a car is on |
| `garage.ts`, `into.ts`, `jumpers.ts` | The one big moment: up through the car park on the bed, over the edge, and how the truck gets in there and back out |
| `lens.ts` | What the camera thinks of the ride |
| `src/client/stage/missions/11-truck.ts` | What the truck looks like after all that, from the signals alone |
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
- In the Square nothing on wheels opens before the engine of the truck has been seen to (`dead` in crew.ts). Whoever sat down in the dead truck, or on the bike beside the cooler, sat there for ever.
- The chase (25 December). Nobody after them for 10 s: they stall it (`CARELESS` in crew.ts). With somebody of yours on the bed the thief does 25 m/s and takes the corners harder, the first riders come a second after you got on and then every 16 s instead of 30, and behind the last wagon he leaves the street and drives over the lawns (`roads.grass`, `IN` in into.ts). The kerb can be crossed only from point 975 of the river road on. If the truck hangs for two seconds with somebody on it, it is set back into the middle of its way (`truck/hangs`). After any change of that way: `tools/lab/zz-in.ts` says whether the truck still fits, `zz-cut.ts` looks for a way over open ground. The engine knows only the houses near an area, so a new way needs areas as well as a road.
- Two of the four casks fall by themselves (`loses` in crew.ts, 25 December): the thief tries to get the stalled truck going when somebody comes on foot, and later he jumps the kerb onto the lawns. Those were the two places in the chase where nothing was seen or heard for 21 s. They hit nobody, because nobody has lifted them.
- The way home, act `run` (25 December). `roads.home` is 2.1 km: Comanche, Hopkins, North, Mary, Lindsey, Academy. After the garage everybody has at least 75 health (`rested` in index.ts): the ride with the thief and the garage cost about 60, and without it one started with 27 to 41. She is taken once alone and twice with friends (`wanted` in guest.ts), then they only want the car. Riders (`homeHunt` in index.ts): three turns alone, 50 s apart; with two people five, 33 s apart; with three or four ten, 21 s apart. In the build of 24 December it was five turns alone as well, but only about two reached the car, because they fell behind when the street changed its name. Now a rider keeps his place behind the car there, and tries another lane before he counts as stuck (riders.ts), so all of them arrive. The mark keeps to the street round corners (`corner` in guest.ts), or it leads into a house. After any change of the way: `tools/lab/zz-home.ts` says where there is no room for a car. Points 223, 382 and 850 are half wagons that belong there.
- Quiet on the way home (25 December, up to 48 s, now below 20). Four reasons, all old. A street here climbs 18 m in 200, and `ahead` and `pack` asked for the ground 124 m away with the height of the car: on a third of the way nobody was ever put there. Now they follow the street (`climb` in riders.ts). The mark led back to the street through garden walls, and the car stood against one (`open` in guest.ts). It sent a driver on to the wall of wagons while she ran after his car; now it stays on her while somebody drives near her (`toward`). And riders came only after a car that drives: whoever stands for 8 s with nobody near now gets one of them from behind, two with friends, three times at most (`halted` in riders.ts).
- The wall is reached from Academy Street since the garage. What `ahead.ts` puts beside the street there is driven past, and whoever has a crossbow then shoots everybody at the chain in the back from 45 to 55 m. So nobody with a crossbow is put there in the last 150 m (`NO_BOWS`): neither the bows nor the big shields.
- Beside the gardens the mark went to and fro between the end of the ditch and the chain, once a second. Now it stays on the chain till everybody is 14 m back in the street (`camp/yard` in wagons.ts).
- Every act has `enter: 'done'`. They share their streets.
- No car goes faster than 26 m/s (`TOP`). At 36 a wall takes a sedan in one hit.
- Cars do not know each other in the engine. `touch` does it here, for this mission only.

- The truck keeps what happens to it (25 December). `knocks` in crew.ts: at each of the four half wagons on the thieves' way it scrapes along, `truck/scrapes` for ear and eye and `truck/knock/<n>` for what stays: 1 the tailgate hangs on one hinge and drags, 2 a lamp is out. In the car park the top casks go over the side (`truck/spills`), and after the leap the hood stands on its catch, the front bumper hangs, a rear tyre is flat, and a cask lies in the back window. All of that is drawn from signals, so whoever joins late sees the same truck. It drives as before. `back()` in into.ts gives you the same vehicle again and not a new one: vehicles are found by their place in the list, so none may ever be taken out of it.
- Whatever lies on a car is drawn with `bolted(car)` (11-truck.ts), never with `car.position`: that is where it was at the last tick, up to 0.8 m from where one sees it.
- The lens (`lens.ts`): closer and lower while a rider is level with you, wider while half a wagon or three men stand ahead, one look back at the car park. Never two changes within four seconds, nothing on foot, and only the look back turns the view.
- Beside the street stand men for whoever rides along with the thieves too, bows and dogs in turn, every 184 m. Nothing in the ride is longer than about seven seconds without something.
- A rider loses the pose of a guard 14 m behind you. Before, the lab's player shot at nobody who had not climbed onto the bed.

## The car park

`tools/lab/zz-way.ts` says whether the truck still fits. Measured from the foot of the ramps: `u` along them, `v` to the right.

- The truck comes down on the open ground to the left of the way out, because nothing stands between there and the house. Straight on and to the right a tree stood before the lens for the whole of the look back. The simulation knows trunks but no crowns: a new place has to be looked at.
- It stops across, so that whoever is on the bed looks over the side and not over the roof of the cab.
- The boards of the bed are as high as one sees them. While it drives the piece `sides` holds whoever is on it (`holds`: no floor, no cover), and it is gone the moment the truck stands. Before, the boards were 40 cm wider and 60 cm higher than drawn, and whoever got off stood on air.
- The parapet is two pieces of the real wall. On the second round the deck above the lane falls with the floor, for the daylight.
- The corner falls when everybody stands and has had it in the picture for 0.9 s (`LOOKS`), at the latest 3.5 s after the truck has come to rest. It is `ruin`: three decks in two halves each, their front walls, and the rows of pillars. The numbers in `DECKS` say how far each has come down by which second; the test in `keeps-11.test.ts` sees to it that none goes through the one below.
- What is parked in there (`CARS` in `src/client/stage/missions/11-cars.ts`) and the camp on the second storey are only for the eye: nobody is on foot in there. The two beside the lane are 0.35 and 1 m from the truck, so ask `zz-way.ts` again before moving either. What stands on a piece falls with it.
- Floors and ceilings of this one house have their own concrete (`src/client/world/buildings/decks.ts`), measured in `u` and `v` like everything else here.

## The wagons

`wagons.ts` (rules and places), `src/client/stage/missions/11-wagons.ts` and `11-wagons-kit.ts` (what one sees), `tests/missions/wagons-11.test.ts`.

**What it is for.** Until here the mission was a quarter of an hour at the wheel. This is the one gate the truck does not get through, so you walk, and the only minute in which somebody else drives.

**Three acts.**

| Act | Goal | What happens | Over when |
|---|---|---|---|
| `wagons` | Open the wall | The truck stands behind a single wagon that lies across the street. She stays on it. You go into the camp. | the gate is loose or gone |
| `bed` | Onto the truck | She takes the wheel, goes through the gap and rolls on at walking pace | everybody is on it |
| `ride` | Keep them off her | Read Street, past the turn, round and home over the soccer field, at 7 to 12 m/s | she stops and gives the wheel back |

**The way in where the mark points** (30 December). The row of stakes on the right was closed, 0.7 m high, and the mark led straight to it: on foot one only got in at the other end of the wall, 61 m round, and nothing said so. Now there is a gap between the last wagon and the first stake, wide enough for a person and too narrow for the truck (`SLIP`, `STAKES`), and their own man walks his round out through it and back, so one sees it.

**Three ways in.** Up the street and over the wagons: short, and they see you. They call out, and 0.8 s later two to four bolts come, every three seconds, every five once the whole camp is up, 14 each. Through the gardens on the right, and through the stadium on the left: nobody looks there. Crouched one is not noticed until the edge of the camp, where one man walks his round and one stands. Forty-five ticks lie between the first who gets up and the alarm: time to stop him.

**Two ways to open it.** The *pin* holds both chains at the middle wagon: four seconds of work alone, less with more hands, right behind the backs of the guards. After it the wagon is an ordinary wagon of 130, and she rams it. The *oxen* stand in their yoke, still tied to it: one slap, a gun within five metres or a blast within eleven, and they take the gate with them, over the kerb and up the street. The panel falls at once, so nothing one cannot see stands in the way.

**At the wheel sits an id nobody has** (`WHEEL`, 6). The engine drives a car whose first seat belongs to no player along `route`, so she drives exactly as the riders' truck does. With one or two players the cooler (7) has the seat beside her, so that players stand on the bed, where they can shoot. Above 5 m/s the empty seats are filled as well, and nobody can get on. `her` and `her/car` say all the time that she is in that car. Nothing here has a truth of its own about her.

**Getting on.** Hold *use* at the car, or simply stay beside it: after three seconds she gives you a hand. The truck rolls at 2.4 m/s when you are near, slower when you are not, and it stands when you are more than 22 m away. So walking (1.6 m/s) one is never left behind, jogging (3.5) one has it from ten metres in ten seconds, and a sprint (6) takes three. Whoever is missing is fetched after fourteen seconds, if somebody is on it already. If nobody is, she waits, for ever if need be. Nobody gets through this by accident.

**Her minute.** A first pack from behind as soon as she is out of the camp, a second after the turn, three from the front on the way back, and a last one on the meadow: two or three each alone, more with more of you. Whoever gets onto the bed is yours to shoot. After seven and a half seconds she has had enough: "Hold on, dears," 0.7 s, and then the brake, and he goes over the cab. If one of you falls off she stops and has you back after four seconds.

**When it goes wrong.** She cannot die, and in these acts the truck does not go below 40 percent. If they took her before the wall was open and are far away, she is at the wheel all the same: "I bit one of them." Whoever drives round the whole block with her has solved it too. Whoever was left behind on foot, with no car near, is picked up after eight seconds and stands behind the wagon. Everybody down: again at the wall, with the truck behind its wagon.

**People you have met.** The three with the shields sit on a beam. They point at the oxen if you got two or three of them up by the river, and they give you away if you shot at them there. When she comes through the gap, all three go up. The farrier is looking after the oxen and gets out of their way. The mare stands with the horses and runs level with the truck again, past the turn. None of them fights.

**Studied.**
- *Hussite wagon forts.* Wagons joined with iron chains, a ditch outside, gaps that were opened from inside when it was time to come out. Taken: the gate is one wagon like the others, and only the inside can open it. [Wagon fort](https://en.wikipedia.org/wiki/Wagon_fort), [Battle Tactics of the Hussites](https://www.deremilitari.org/RESOURCES/SOURCES/hussites.htm), [medievalists.net](https://www.medievalists.net/2019/01/wagenberg-war-wagons/)
- *Camps in Red Dead Redemption 2.* The men at the edge first, and the ground decides whether it can be quiet. Taken: the edge looks outward and the camp looks at its fire, being discovered is a turn and no failure. [PowerPyx](https://www.powerpyx.com/red-dead-redemption-2-faq-tips-tricks/)
- *The truck in Raiders of the Lost Ark.* One long struggle for one vehicle, told by where on it somebody is. Taken: onto it while it rolls, and the brake that throws a man over the front. [Collider](https://collider.com/indiana-jones-raiders-truck-sequence/), [No Film School](https://nofilmschool.com/raiders-lost-ark-truck-chase-behind-scenes)
- *The convoy in Uncharted 4.* Somebody else drives, on a course of his own, and your hands are free. Taken: she takes a wrong turn, so that the street is not a rail. [80.lv](https://80.lv/articles/uncharted-s-madagascar-chase-scene-explained-by-naughty-dog-devs), [Game Developer](https://gamedeveloper.com/design/video-the-science-of-off-roading-i-uncharted-4-s-i-4x4)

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
- When the garage or the act `porch` begins, whoever is still there comes no further (away.ts): in front of the garage they stay, at her door they turn round. They are taken away when nobody sees them. The people of `life` are left alone if somebody sees them.
- **The mare and the drum are props that move** (`moveProp`), so that one uses them where they are. The stage reads her place from the snapshot and her legs from how far she has come. The drum is computed twice from the same function, `rolling`: once from the memory of the game, once from the cues.
- **A shot at any of these people is an accident, not a fight.** They run, duck or let go. None of them counts for `remaining`, and no act waits for one.

**What was studied, and what was taken.** From memory; nothing was looked up or copied.

- Red Dead Redemption 2, the people beside the road: they are busy before you come, and one gesture says with what. From there the smith and the light, and that using something is one key and a few seconds.
- Half-Life 2, the coast road: a car that stands wrongly tells a story at sixty. From there the lance.
- Buster Keaton: a machine does exactly what it was asked, and a man goes on being serious about it. From there the meter, the drum and the kite.
- Roadside spectators of the Tour de France: they judge you for two seconds, and one hears them behind one. From there the jury and the guard.
