# Quiet Hours

December 29, 6:41 in the morning. You wake up at home and find out by looking. The level is drawn in [plan.png](plan.png), made by `map.py` from the survey.

## The idea

Nobody tells you anything. A call breaks off, dogs stop barking, a horse in armour eats the hedge. Everything wrong can be found in any order, from anywhere, or missed. Then the horn goes and it is all true at once.

## Acts

| Act | You are | It ends when | Goal on screen |
|---|---|---|---|
| home | in an ordinary flat, unarmed, nobody hostile near you | you are seen, loud, gone from the complex or at the truck; or you have found five of the six wrong things; or after 170 s, up to 190 s if nobody stands where the horn can be seen | none |
| run | unarmed, with neighbours running the same way, into the court of building 3 | the big moment is over: they stand at the shutter of building 4 and have looked back | After them |
| armed | crossing the complex for jump leads, with the first gun in your hands | somebody who has the leads is at the truck. They are taken in the lounge of the clubhouse and go to everybody who comes within 6 m | Cables from the clubhouse |
| truck | holding a car park while a dead battery charges | the battery holds | Get it running |
| drive | on Aquarena, with something going on every hundred metres | somebody is up on the interstate | The overpass |
| overpass | looking at the host | you have taken it in: looked that way for 6.5 s in all, walked up to the rider, or fired. After 26 s otherwise | none |

Any later act can begin early. Whoever skips one still gets the world it leaves behind.

## Wrong things, from far to near

1. **The glow.** The television goes dead. Five seconds later the same explosion stands over the interstate, seen through the window beside it.
2. **The lights.** Rows of lanterns by the river (south galleries) and on Aquarena (home balcony). They stop when you have watched them for a moment.
3. **The horse** at the hedge, from the balcony, from under it, from the north exit.
4. **The neighbour** on the next balcony, on the phone about it.
5. **The arrow** in the steel door by the north exit.
6. **The man at the dryer**, ground floor. A real soldier who does not want to fight.

The dogs, the power and the starter motor behind building 4 come to you wherever you are.

## Two hands at home

The buzzer in the flat opens the parcel box beside the north door, only while somebody holds it. One holds, one runs down past the man at the dryer: a bottle and a bandage. Alone it jams open after 20 s. It does not count as a wrong thing, so the horn does not come sooner.

## The run

`run.ts`, six steps: the corner falls, the wall opens under three storeys that lean, the ceiling of the passage comes down, the car park with riders crossing and a door that is locked, the wing goes, quiet. It takes real wall panels out of building 3 by boxes. If that building is rebuilt, the mission says at load when a box catches nothing, and `npm run lab -- moments 01` says whether everybody still sees it.

The pieces wait for people. The wall (`front`) leans until nobody stands under it, the ceiling of the passage (`slab`) goes all the way down behind the last one, the wing waits until the passage is empty, and the second stone waits until whoever stands behind the fallen corner has walked round it (16 s at most). Nobody is set down anywhere else. While the corner falls people walk: the view is led up to it, and whoever only holds forward would run under it. Sprinting works.

**One way forward at the shutter** (25 December). It was half a minute within eight metres: hammering, waiting, a look back. Now the door is locked, the neighbour tells everyone to stand clear, everybody turns, and as they turn the wing falls before their eyes and not in their backs. Its air throws them down for 0.8 s (`thrown`, the fall of the physical bodies), a neighbour who was already on the way pulls them up (`hurry`), and the shutter goes up over a warm hall some seventeen metres away. It has to be up when they are on their feet: before a closed door one runs the other way. They turn out into the open (`TURN`) and not along the house, from where one sees the door edge on. The neighbours run on past the pool (`AWAY`) and do not come back between them and the men.

**From the shutter to the clubhouse** is `flow.ts`. It hangs on where they are and not on a clock: the yard, a rider, the corner of the pool, the clubhouse. The same neighbour takes the lead in either the hall or the garden. There used to be a second caller sending them the other way. Three soldiers come after them only if fewer than three of the first line are left.

**The first fight has an end**, alone. Six seconds and a half after the second group has come everybody who still stands off at a distance loses heart and runs (`breaks` in `flow.ts`): with somebody always in sight at twenty metres one stood at the shutter for a minute. The director keeps quiet for forty seconds (`breath`).

**Two at a time.** Six men with `rage` made one clump. `charging` in `dropped.ts` gives it to the nearest two of the first line for each player and takes it from the rest, for eighty seconds.

`crowd.ts` holds everybody who flees: about thirty neighbours who are only drawn, on four ways, each a function of the seconds since the step began. One falls and is pulled up. It also keeps people out of the lens and holds the places of the first line.

The first fight: eleven on foot and a rider. Two run out of the dust while the shutter is still going up (`line/charge`), four follow when the act begins (`line/left`), five more (`line/right`) four seconds after the last of those has fallen, after 26 s at the latest, and at once with friends. With friends the rider gallops in as soon as somebody is in the open; alone only for whoever still stands about fourteen seconds after the line has broken. The neighbours leave during the quiet, each as late as they can and still be gone before the shutter is up (`gone` in `crowd.ts`): six through the hall and round the corner of the corridor, the others along the front and round the corner of the house. There they stay low. The mechanic waits behind whoever has the rifle, the friend round the other corner, where the way goes on. A test counts who stands between him and the men.

The way back with the cables: whoever came through building 4 is shown out by its west door, past the pool and across the car park (`homeward` in `guide.ts`). The straight line to the truck goes through the shutter that has come down.

The horn that begins the run follows curiosity: whoever goes on finding things gets up to three minutes, whoever has found nothing new for 26 s hears it earlier.

The act is `quiet`: no director and no filler groups. Men who stand about near the shutter pull the view away from the wing.

## What lies on the way

`dropped.ts`, from the court to the truck: six cars that wanted to leave, a loose horse that shies away and can be ridden by whoever catches it, a neighbour at a pickup that will not start, and about fifty things people dropped. It appears with the signal `run/dressed`, when the big moment begins and nobody can see the car park.

- Cars are real ones, locked. Lamps, arrows, the stone, phones and water are drawn in `src/client/stage/missions/01.ts` from the same places (`onCar`).
- Small things come from the kit of Arba. After a change in `THINGS`: `node --experimental-strip-types tools/missions/m1/dropped.ts --live`.
- `SOLID` is what one bumps into. All of it can be jumped, and the lane left of the car in the post stays free.
- The horn that is stuck needs a sound for `run/dressed`; until then that car is silent.

## The errand

Three ways from the shutter to the lounge, each with a sight and a find:

- **Through building 4** (`four`): the quick one. Two looters at a refrigerator, one man who wants to go home and warns you, a phone, Ana who cannot walk. Whoever carries her to the hall gets what is in the cabinet.
- **Over the pool deck** (`pool`): the obvious one. A priest gathers everybody who is afraid around a fire. Ammunition and a bandage.
- **Around the north** (`north`): the long one. A family with farm tools and their dogs. A pistol.

The way they came by is shut when they have the leads: a shutter falls, or a band holds it.

## How you learn where to go

The neighbour in the orange jacket is the roommate alone and the first runner with friends. The intended route goes through the kitchen, along the gallery and down the south stairs. Across the car park it takes the north opening of 3, goes through the broken wall and under the shutter, then along the corridor inside 4 and out by the west door to the clubhouse. Come back past the pool. If the players take the pool first, the friend joins them and returns through 4 instead.

The friend uses the walkable ground. Before a corner, check whether someone can see the next step as well as the friend. After eight seconds without progress the neighbour stops in sight, turns and waves. If somebody raises a rifle, the guide waits clear of the firing lane. A call about the hall made through a wall is no help. The upper lamps lead down the stairs. The deck lamps come on for the return. The truck beacon waits until someone has the leads.

There is no directional HUD marker in this mission. The goal appears after 15 seconds without progress. Other missions keep the usual controls. The beacon in the simulation is still there for the ordinary lab player. The separate follower in tools/lab/follow.ts gets the positions of visible people, lights and calls from the stage and never receives that beacon. It measures whether those cues can carry the route. It cannot measure whether someone notices them in a picture.

## Guns

None at first, and none in the flat. The hunting rifle leans behind the shutter and appears when the run is over. Pistols by the parked midsize under carport 1 and on the north way, shotgun with the leads in the lounge, an old double barrel at the maintenance truck.

## Three ways everywhere

- Flat to ground: balcony, north stairs, south stairs.
- Shutter to clubhouse: see above.
- Out: round building 4 to the front (the beacon goes this way), the back gate and River Road, or straight over the grass.
- No truck: three abandoned cars along the road, one by the front, or on foot.

## The road

A neighbour leaves first. The red tail lamps lead round the front and the driver slows if the truck falls behind. Pedestrians flee along the verge in the same direction. Thirteen sights in 1.4 km, a hundred metres apart, listed at the top of `drive.ts` with their distances. At the usual 16 m/s that is one every six seconds and 85 s in all. Most of them happen whether somebody looks or not, and those that move are moved by hand, so that they are where the car is: riders round the corner at the family, a stone that throws a car across the lane, riders who overtake and jump the ditch, three volleys into the bed.

`out` in places.ts is the way, `on(s, side)` a place on it, `along(p)` how far somebody is. `drive/s` only grows. While the truck runs and nobody sits in it, the beacon is the truck. Whoever leaves by the back gate follows the old way (`road`, `leg`) until it meets this one, and misses the first three sights.

**With two to four players** (`shut`, `waits`, `board` in `drive.ts`; alone none of it happens). Before the engine runs the doors stay shut and the truck cannot be lost: whoever sat in it, waiting, drew every blow into it, twice as hard. Once it runs it is repaired, stands still with every other car in the lot, and the truck waits until all of them are in, 60 s at most. When one sits in it and the others stand within 9 m, they are pulled in together; when the minute is over, whoever is within 14 m. If it is empty at that moment, that happens with the first who sits down. Whoever fights near it runs from the engine.

The host is 1,740 men in nine blocks, front rank first. After a long game with four players about 1,000 of the 3,000 slots are taken, so do not add more.

## Still poorer than the models

Compared with The Last of Us (the first evening) and Kingmakers, from our own films. Honest, so that nobody has to find it twice.

- **Light.** Much better since fire lights walls and wet ground. Still dull: the way over the pool deck and the porch of the clubhouse.
- **People.** Six models play everybody, and two of them in the same hoodie stand next to each other. They stand and look; nobody carries, pushes or falls.
- **Walls.** The corridors and the passage are grey plaster without anything on them.
- **Plants.** The bushes in the court are green lumps, the leaves of the trees black squares. The camera can end up inside a bush.
- **Rubble.** What breaks off lands as clean plates and leaves too little dust and small stuff.
- **Hands.** Nobody touches the door they knock on, and nobody is pulled along by a friend.
- **The drive.** You sit behind the truck and never see a face. In the model the people in the car talk about what they pass.

## Testing

- `tests/missions/m1/run.sh "jumper 1 trace" "good 2"` plays misbehaving players on the real level, a few seconds each. Who they are: `brain.ts`.
- `tests/missions/m1/film.sh <name> --who good` records a whole playthrough in the real client, silently, to `refs/review/m1/`.
- `tests/missions/m1/spots.ts` checks what can be reached and seen, `walk.ts` a single way.
- `npm run lab -- 01` plays people who have never seen the mission.

`passage.ts` is not used here any more. Missions 2 to 10 still import it.

## Life

Ten small situations, `life.ts`, drawn by `src/client/stage/missions/01-life.ts`. After docs/LIFE.md. It is twenty to seven, foggy, the power has just gone, and nobody in this house knows the rules of what is coming. Each has a round counted from the tick, none is needed, none of these men begins a fight, and none of them counts as a find: the horn does not come sooner for it. "Building 2" is where they live.

| | Where, and why | What goes on | What one can do | What stays |
|---|---|---|---|---|
| 1 `car` | The row of cars west of building 2, below the third floor's open gallery. A car answers when it is leaned on, and they do not know which one will be next | Two look into a wing mirror and see the same face, a third leans on the next car. It blinks and sounds. All three jump, go and look, and one of them prays to it. 34 s | On a chair up on the gallery lie somebody's keys. Press: a third car, further off, blinks, and all three walk to it, stand there and come back. Again as often as one likes. Come close or shoot: they run | A brick where they stood |
| 2 `sleeper` | The lowest step of the south stairs. He was to watch them | He sleeps. Whoever lives on that corridor fetches four things from behind him in socks, one at a time, and freezes whenever he stirs. 40 s each | Creep past, or walk past quickly: he stirs at most. Run, or stay and walk about: he wakes, is more frightened than you, and runs. In his bag is a bandage | His lantern, the bag, what was not fetched. A door that shuts |
| 3 `monitor` | A chair at the end of the dark corridor on the third floor, seen through the whole house. They took the child and left the pram, down in the passage beside those stairs | Its bars breathe with the man who sleeps two floors below, and jump when somebody goes past him | Press: a voice out of the pram. He gets up, looks in, there is nobody, he rocks it all the same, and goes back. The stairs are free for 16 s. For two: one up here, one down there | The pram |
| 4 `door` | The flat at the north end of the third floor. It shuts by itself, as doors here do | Two want to carry somebody out on a chair. One holds the door and sees that it takes two to lift her. One lets go, and it falls shut. 24 s | Hold it for three seconds, or jam it: they are through, carry her along the corridor to the open gallery, and she waves. A bandage lies where she sat. A shot: the door shuts, from inside | Her chair on the gallery |
| 5 `chalk` | Beside four doors on the third floor. Somebody has counted who sleeps here | Nothing any more. One stroke, three strokes, two and a half where there was a child. At yours four, and the last one breaks off in the middle | Wipe yours off. His bottle stands where he stopped | When the war has come yours are there again, and it is five |
| 6 `star` | The grass north of building 1. The power has gone, and one tree made of strings of light has a battery of its own | Three come out of the fog one after another, lay something down and kneel. 48 s | Stand among them, they do not mind. Switch it off: silence, then all of them at once, and after a while one of them finds the switch. Switch it on: they cheer. A shot: they run | It is still lit, with other men before it, in "armed" and "truck" |
| 7 `fire` | The one free place in the row of cars. They were cold, and there were lines | A cooking fire exactly between them. Three beds in a row, four plates washed, the broom leaning. Stuck on a post, a notice about parking | Eat: it is warm (health). Shoot the pot: steam, and the fire is out | All of it |
| 8 `ice` | The ground floor gallery of building 1, 100 m from the refrigerator in building 4. "armed" and "truck" | Two pilgrims in a queue of two. One has understood the machine, and shows the other, who waits, presses, jumps, bows and goes to the end of the queue. 32 s | Come close: a guest goes first. Press: all of it at once, and they have never seen anybody so good at it. A shot: they run | Ice on the floor, a helmet under the spout |
| 9 `nurse` | The garden of building 1, in the middle of it all. She has worked nights for eleven years, and a burn is a burn | She bandages a levy's hand. He flinches, thanks her with both hands, flinches again. 36 s | Take what she has for you: a bandage, two for a crew. Whoever is bleeding is called over. A shot: he gets up and stands in front of her, then both run, each to their own side | Her box, open |
| 10 `lamp` | The east lot, 60 m from the truck. Somebody lives in a car there and wants to know who comes | A garage lamp on a pole goes on for whoever passes. Once in a round an arm is waved to see whether it still works. 40 s | From the truck it says that somebody comes from the east, before one can see him. Turn it: it goes on in their faces and costs each of them a second, and there are shells. Shoot it out, and it is dark and nobody lives there | A pole |

Soldiers' days: 1, 6, 8. People of the town: 4, 9, and the one in socks in 2. Last night: 5, 7. Warning and help: 3, 10. The strange and beautiful one is 6, the light one 7.

**What teaches, without a word.** 1: a sound calls people, and one can make it. The brick and the bottle are the same lesson in one's own hand. 2: one can pass unseen, and somebody shows how. 3: they can be led away and come back. 4: a door can be held, alone too. In each the thing happens once by itself before the player has anything to do with it.

How it works: both sides read the tick and `told` (the last time of every signal), nothing else. The people of the town are drawn only, and nothing can hit them. At the horn the men of the evening run off and are gone when nobody looks, after eight seconds in any case. In "run" nothing can be used and nobody is there. What lies about inside building 2 is drawn only for somebody who is still beside it.

**What I studied, and what was taken**
- **Thief: The Dark Project.** What one's own steps sound like is part of the play, and a thrown noise calls guards away ([PC Gamer](https://pcgamer.com/20-years-ago-thief-the-dark-project-defined-the-stealth-game), [Wikipedia](https://en.wikipedia.org/wiki/Thief:_The_Dark_Project)). Taken: the sleeper hears speed and distance, nothing hidden. Changed: his answer is seen, on him, on somebody in socks and on five bars upstairs.
- **Half-Life 2, the bird and the barnacle.** The danger is shown on somebody else before it can happen to the player ([GameDev Academy](https://gamedevacademy.org/game-tutorials-guide/)). Taken: the car calls them before there is a key, the door falls shut before one can hold it, socks go past him first.
- **Jacques Tati, Playtime.** The jokes happen at the edge of the picture, and whoever lets the eyes wander finds more of them ([Jonathan Rosenbaum](https://jonathanrosenbaum.net/2025/04/tatis-democracy/), [Criterion](https://www.criterion.com/current/posts/3339-jacques-tati-things-fall-together)). Taken: nothing points at any of the ten, people are polite to machines, and nobody is laughed at.
