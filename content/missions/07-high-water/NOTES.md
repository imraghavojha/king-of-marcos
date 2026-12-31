# High Water: how it is built

PLAN.md says what it is. This says where things are, what they are modelled on, and what breaks easily.

| File | What |
|---|---|
| `index.ts` | The ten acts: rain, bed, dam, drum, water, tide, lake, horse, drift, after |
| `places.ts` | Ground of the acts, marks, the dam, the line of the dry bed, the pool with the bridge. The bed was measured on the real ground |
| `bed.ts` | Three hundred men, ten companies: how they stand, march, start, press, slip, lose heart and run |
| `bands.ts` | Three groups with an idea: `bank`, `wedge`, `cloth` |
| `dam.ts` | What the river does about it: jets, repair, the break, the wave, the quiet afterwards |
| `mend.ts` | Who comes to put the pins back, when, and from where |
| `posts.ts`, `pins.ts` | Who stands at the three pins, and the three ways to undo them |
| `drum.ts` | Three hundred men who follow a drum, whoever beats it |
| `basin.ts` | The park as a lake: which squares of the ground get water, and its surface for the picture |
| `lakeside.ts` | Who sits where on the lake, the door's way, the bus's way, open water for hulls. Data only, host and stage read it |
| `shallows.ts`, `edge.ts` | Three small situations at its edge, see Life |
| `lake.ts` | All of the lake: door, boat, hands, tent, horse, bus, the men on the timber bridge, the falling water, the arrow |
| `tide.ts`, `hands.ts` | The ride on the door: who holds on to it, how it leans, the planks, the tree, the car, the one on the roof. `hands.ts` is data only, host and stage read it |
| `drift.ts`, `pontoon.ts` | The bus: their pontoon, the two ropes, who stands on the roof. `pontoon.ts` is data only, host and stage read it |
| `moment.ts` | The big moment: its six steps, what it is about from second to second, where the arrow points |
| `course.ts` | What moves in it: war wagon, standard, the five lengths of the bridge, the way the water takes |
| `life.ts` | Ten small situations that go on without a player, see Life |
| `lines.ts` | What they say |
| `map.py` | Draws plan.png, and those of 5 and 6 |
| `src/client/stage/missions/07.ts`, `river.ts` | Dam, pin, standard, bridge fires, torches, wave, what floats by, and their models |
| `src/client/stage/film/scenes/high-water.ts` | Opening and ending |
| `tests/missions/water.test.ts` | One test for each way through and each way to play it wrongly |
| `tests/missions/water-lake.test.ts` | The lake: each person fetched and each left, full, fouled, saved, and what the picture shows |
| `tests/missions/water-tide.test.ts` | The ride: pull, kick, plank, nothing, nobody |
| `tests/missions/water-drift.test.ts` | The bus: cut, shoot, ram, nothing, the roof, saved in the middle of it. `-picture`, here and for the ride: what one sees of it |
| `tests/missions/water-shallows.test.ts` | The three at the edge |
| `tests/missions/water-life.test.ts` | The ten: without anybody, passed, watched, used, spoiled, saved, and what the river leaves |

## What it is modelled on

| Scene | What makes it work | Here |
|---|---|---|
| The dam in The Two Towers ([war-films.md](../../../docs/references/war-films.md), 5) | A small cause, close. Then seven seconds of delay in one still picture: a jet, a second one, the middle. Then a face that understands, and only then the plain | One pin. 1.9 s in which nothing happens but water, then the first ranks look up and turn, 4.1 s until the wall goes, bays 0.6 s apart. It runs into things one knows: fires that go out in steam, the standard, the bridge |
| The crush in The King (the same, 4) | Lack of room is the enemy. 0.5 to 0.7 m from man to man. Nobody fences, whoever falls stays under | Files of six, 0.8 by 0.95 m. A death runs through them at 13 m/s, they press away from it up to 0.8 m, one in six within four metres goes down in the mud for 1.5 s |
| The flood in the capsized ship, Uncharted 3. Known to me only from [the summary of Eben Cook's talk at GDC 2012](https://gdcvault.com/play/1015453/Creating-the-Flood-Effects-in), not from the scene itself | Water that chases somebody down a corridor | The bed is the corridor. The front is a rubber band, never a clock: about 13 m behind whoever runs, 5.4 m/s at least, and after 74 m it wins |

The seconds and metres of the first two scenes come from war-films.md, where somebody else measured them. I have watched none of the three.

## The big moment, in seconds

Measured with a scripted player who runs where the arrow points: pin up to 24, gives 4.4, run about 14, swept about 9, bridge 6 to 8, lookback 8. Somebody who never moves is taken after about 2 s of `run` and gets the same picture from the water.

- **It waits.** Nothing begins before somebody stands in `foot` and looks at the pin. Two wedges out and nobody there: the dam stands all night.
- **It cannot be won or lost.** Health stays above 35, the wave takes everybody, on the bank as well. A front that waits is what makes it close.
- **The view.** `look()` moves what matters with the player: the dam for the first 1.8 s, the men in front of him, the standard, the next bend, the planks. All of the run has one name, all of the swim another, because the lab judges each name by itself.
- **The bridge.** Planks go behind him in the order he crosses them. The fourth length swings out into the pool and closes the gap to the ramp at 5.2 s. Jump early and fall short: the torn end of the ramp has the ranger's hand on it. Miss that as well: the river sets you on the bank after 0.7 s.

## Who falls apart without whom

| Group | Its idea | Without |
|---|---|---|
| A company in the bed, 30 | stands by its cloth | the bearer: most of them run to the narrows and climb over each other, one gets out every five seconds |
| `bank`: tall shield, two crossbows | stays on its bank opposite the player, steps out, shoots once, winds | the shield |
| `wedge`: one or two engineers, two with shields, with three and four players two spears who go for them | puts a wedge back, 9 s of hammering, twice at most, and closes one that is only half out in 4 s. It leaves whoever carries a timber alone | the last hammer. Standing next to him also stops him. Or let them hammer and take the other two |
| `cloth`: bearer and six | comes up the big stairs, sends three at a time | the bearer |

| Players | What is new |
|---|---|
| 1 | bolts from the west bank, a repair crew 2 s after the first jet, a second one when nobody of the first is left to hammer |
| 2 | bolts on both banks, the second crew comes in any case, from the other end of the road |
| 3 | their crew is on the way with new wood when it begins, with two spears; three riders between the banks |
| 4 | a second cloth from the west camp |

Nobody ever has more health, and nothing needs two people at once.

**Why nobody defended the dam** until 24 December: the crew was sent 12 s after the second pin, then waited for "room" behind the mission's own crossbows (up to 20 s), and always tried the gate nearest to a point, so it never came while somebody looked that way. `mend.ts` asks `muster()` itself, at eight places in turn: both ends of the road, and the banks behind whoever looks at the pins. No closer than 30 m, never in view.

## The ride on the door

Act `tide`, 38 s on the move. `hands.ts` has every second and every metre. All of it is fixed to the door's age, so it is the same for a player who joins, and nothing of it happens without somebody on the door.

| Second | What | Ways out |
|---|---|---|
| 33, 44, 48, 57 (three and four players: also 37, 51, 60) | Somebody in iron takes hold. The door leans to him: 3 degrees for one, 6 for two on one side, and that takes whoever only stands there over the edge | Pull him up, 1.5 s, three have room. Kick him. Push him a plank. Stand against it. After ten seconds his arms give out |
| 36 | The one on the roof is heard and seen. From 38.5 on a bolt about every four seconds, nine at most, every third one into the wood. He winds behind a tall shield and steps out to shoot | Change direction, crouch, hit him while he stands beside his shield, or have two of his own sit there |
| 42 to 45 | The door goes by under a branch | Crouch, or stand on the far half |
| 53 to 56 | A car comes free, and hits the door on the right. Whoever hangs there loses his hold | Crouch, and one keeps one's feet |

- **Falling in** costs nothing but the way back. One climbs up again anywhere, the arrow points to the door, and the door turns on the spot for up to 15 s while somebody swims within 14 m of it. He never shoots at heads in the water, and the edge of the door never comes down on them.
- **No bolt that kills somebody who is nearly down:** under 45 health all of them go into the wood.
- **None of the seven drowns**, whatever one does. water.ts drowns iron after 3 s; these have their air reset every tick.
- **The tent with its ropes is left out.** Act `horse` has a tent round the propeller, 60 s later, and that is the better place for it.
- **Why nothing happened there** until 24 December: the truce with the whole army begins with the lake, and nobody had been put in place of it. One bolt into the wood was all there was. And hardly anybody was on the door to notice: the arrow pointed at one's own feet there, and at the boat 60 m away as soon as one fell off, so the lab's players swam the whole way.

## The bus, and who else wants it

Act `drift`. A bus across the weir would keep the water in, so they come for it. `pontoon.ts` has every second and every metre, counted from when the bus breaks free.

| Second | What | Ways out |
|---|---|---|
| 1 | A lamp behind the bus: a pontoon casts off, with two at the ropes and two crossbows, who shoot one after the other. With three and four players also a spear and a third crossbow, and two shoot at once | Go there first |
| 8.5 and 10 | Two hooks fly, one to the nose and one to the tail. Each rope makes the bus 0.45 m/s faster, and nobody up there lets go to take a hand | Cut them, 1.5 s each, from the boat or from the roof. Shoot whoever holds one: one of the others takes over, once. Run the boat into the pontoon: one rope each time |
| From 48 m on | One hears a crossbow wound, then they shoot at the boat, every second bolt into her planks, and all of them once somebody is under 45 health. Never at a head in the water | Change course: they aim where the boat would be. Shoot back |
| 1 s after a rope has been cut | Whoever held it has his hands free. He whirls his hook, 2 s and more, then it flies: 11 health, off the deck and towards the pontoon. Once each | A step aside on deck, or the wheel: he throws at where one stood. Tear it off (alone), cut it or lend a hand (others). After five seconds he lets go |
| Each rope that comes off | The bus turns, by about 70 degrees. A boat that is tied to it turns with it | |

- **The roof.** One jumps up from the boat, somebody gives a hand, and one rides along up there. Nobody can get into the bus: whoever tries is put on the roof.
- **Her line.** Leave the wheel within 7.5 m of it, 10.5 m while there is a rope, and somebody up there pulls the boat in: half a metre a second, round until she lies alongside, and along to the nearest rope. So one person alone can do it. Without that she lay there askew, tied and out of reach. They catch it with somebody at the wheel too, below 3.2 m/s; whoever wants to get away gives throttle.
- **Falling in.** For half a minute they hold on to the boat, and the bus goes 0.8 m/s, while somebody swims after her within 16 m. Without that three of eight lab games alone and all four with four lost the bus after one step too many: it drifts faster than one swims.
- **The horn** sounds every seven seconds until somebody has taken them off.
- **Doing nothing** changes nothing for the four up there. The pontoon does not hurt them, and the bus ends at the weir as it did before.
- **Those on the timber bridge** look out for the bus meanwhile. They shoot only at whoever comes within 30 m, so that nobody is shot at from two sides.
- **None of theirs ever leaves the pontoon.** When they have no rope any more they shoot after the boat until it is 45 m away, half a minute at most, and then they have had enough.
- **Why nothing happened there** until 24 December: the truce again. One steered beside a bus for a minute and a half, and pressed one key.

## Life

Ten small situations, [LIFE.md](../../../docs/LIFE.md). Every place comes from the hour, the river or this war. None of them is needed, and nobody waits for a player.

| Place | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|
| **The ford**, west pool | The rain raises the pool, and his friend has hurt his leg on the far side | He carries his friend's shield across and goes back for his own, then a pack and a pot. Each time the water is higher on him, from the knee to the waist | Watch; stand in his way, he only looks; take his shield, and he comes back with nothing and sits down; shoot, and he fights | When the drum stops he helps his friend up the bank. Both live |
| **Life jackets**, grass by the hire shed. The light one | Men who cannot swim camp beside a river | Three of them take turns with one jacket. The one who has it lies in the grass and swims | Watch; disturb them, and the swimmer needs longest to get up; take the last jacket off its hook | With it one keeps 60 health in the river, not 35. Whoever wore theirs floats in the pool in the end |
| **Stuck**, the bed, 128 m down | They cut across the mud | One is in it to the hips, two pull on a rope, slip, rest and pull again | Pull too, 6 s, faster in two; shoot, and they drop, and go on nine seconds later | He is out, his boot is not. They never fight again, and leave what they carried |
| **The table**, east camp | Tonight's guard has to know what holds the dam | An engineer shows two levies with a toy dam: both ends out and it stands, the middle out and they have wet feet | Watch, and know about the pin; burn the crate of spare wedges | Without spare wedges the crew mends the dam once, not twice |
| **Two who leave**, west lawn | Tomorrow they are to stand in the bed | One folds his armour on a heap, the other keeps coming back to it | Leave them alone; be seen, and they run, and nobody has to fight | Two helmets, and a crossbow for whoever finds it |
| **Small boats**, under the timber bridge. The strange one | Two of theirs drowned when the dam was built | A priest lights a candle in each of nine bark boats. The rain puts them out behind him, all but three, and in the end it lifts them | Shelter one with both hands; step on one; stand before him, and he prays for you too | The ones that were sheltered float in the pool at the end, still lit |
| **Wild rice**, below the river stage | The bed where it was planted this year is dry, and full of soldiers | Someone from the river project carries it plant by plant to a tub, past men who sleep | Carry a bucket; make noise, and she stands still until it is over | She has it on the bank before the water comes, and plants it again |
| **The angler**, north of the road bridge | The best fishing in forty years: the whole river stands still here | Casts, waits, and the float drifts to the middle of the dam each time. Now and then a fish | Drink from the cup, it heals; shoot, and he points at you | Goes when the drum stops. Sits at the pool afterwards |
| **The saw**, west wedge. A trace | Somebody came by kayak last night to end this | A bow saw stands in a cut, a lamp nearly empty, the kayak on its rope | Go on where they stopped: that wedge needs 40% less | Nobody finds out who it was |
| **Four graves**, west bank. A trace | Last night's fight for the bridge | Four spades, three helmets and a cap of the river centre. One candle is always about to go out | Set the candles straight, 3 s | The men by the courts, who dug there, let you pass unless you hurt them |

**And three when it is a lake.** They begin when somebody is near, or after two minutes at the latest.

| Place | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|
| **Somebody who can swim**, east edge | He had the last jacket when the wave came, and it carried him | He fetches one man after the other from their planks, with the last of his breath. The third looks down, and stands up. It goes to the belt | Watch; go and stand beside them, and all of them look at your legs | Four men on the grass who do not talk about it |
| **The line**, window of the hire shed. The light one | The sign says tubes, and these are people who stand in line | Five men wait their turn, take a step each time, and go and sit on the grass, each in his tube | Wait, and there is something hot on the counter; push in, get it at once, and all of them look at you | Five men in five tubes |
| **Two in one kayak**, above the old bend | There was one kayak and both were first | They sit back to back, and each paddles where he looks. So it turns. Both change sides at the same time | Give them a push | They land on the west side, or sit in the mud |

`shallows.ts` has them as functions of the seconds since each began. The host moves the men by it (`edge.ts`) and the stage draws planks, tubes and the kayak by it.

How it works: a `Scene` has ways (`''` is the usual one), a way has legs for each man, and where somebody stands follows from the clock of his scene in `c.counters` alone. So all of it is saved, and nothing is planned twice. A scene stops while they stare at somebody, and goes on where it was. At the ford he tends his friend until somebody is within 90 m, for at most two and a half minutes. Otherwise the best one would be over before anybody can see it.

The pool has one level for all of the bed (`rain()` in dam.ts). It rises to 40 cm at the ford and no further, because the big moment is run in the same water: with 15 cm more the front caught whoever ran, and only 30 men were left in front of him. The rest is mud: he sinks deeper each time (`sinks`).

## The lake, in numbers

The water stands 2.76 m higher, up to the steps of the river centre. 32 s up, 46 s down, slow at first, so that there is time for one more trip.

| | |
|---|---|
| The door | comes for whoever waits, leaves 1 s after somebody stands on it, 40 s up the lawn, at most 1.7 m/s |
| The boat | four places. Never sinks. Whoever is on her deck can reach 6.4 m |
| The men on the timber bridge | 12, with four players 15. They wake at 46 m, cannot leave the planks, and take the bus when it comes by |
| The tent | once, on the way out in "And the horse". 6 s of pulling, or a minute of drifting |
| The horse | swims 4.4 m/s behind the boat, and the boat is no faster while she does |
| The bus | drifts at 1.7 m/s, waits for nobody, 9 m/s once it is empty. A boat beside it with nobody at the wheel is tied on |

- **The meadows have water all the time**, on the host and on every screen, 2.76 m lower and so under the grass. `spread()` does that. Only the flood lifts it.
- `meadows()` has to be asked before `spread()`, or there is nothing left to draw. `lawns` in film/scenes/high-water.ts does both, while the opening is built.
- `turn` of a piece is yaw, then pitch, then roll. The door once had them wrong and shed everybody on it half way.
- A prop inside a piece cannot be used. The hand on the floating ones is 0.9 m above them.
- `lake` is three acts, because the arrow goes back and forth. A bot that has not come nearer to its goal for two minutes is put there by the lab.
- `crew` has all soldiers of the lake in the order in which they come. `slot(c, n)` is the army's number for the n-th.
- **Under water** (`under: [areas.deep]`): the old bed is 3 to 5 m deep, the lawns mostly less than the 1.7 m one needs. On the surface nobody without a boat gets past the timber bridge: its planks lie on the water, and twelve men stand on them. Under it there is one breath of room to spare. Not enabled for the river behind the dam. The turtle of the opening swims at (470, 112).
- `retire()` and not `hp = 0`: a man without health who does not lie down is aimed at for ever.

## Rules that are easy to break

- **`fleeX` and `fleeZ` have two owners.** For a man of the files (pose `patrol`) they are metres down the bed and metres from its middle. While the engine makes him run they are the place on the map he runs to. `own()` empties them whenever somebody comes back, `left()` is the only question to ask. A 458 read as metres stopped the evening of four friends.
- **`room.ts`: after the rout two who have stopped on one spot shuffle apart.** The engine only keeps those apart who march or fight.
- **Hands (`ARMS` in lake.ts).** The place where one takes hold of the horse and of the man on the shed comes towards whoever is nearest. In the middle of her body, or behind the boards, nobody on foot got the word "Help".
- **Whoever sits in the bus after the drum is pointed at the ground beside it.** The way up the bank is none for a bus.
- **`gestures(g)` runs once a tick, in `life()`.** Swimming, drifting in the jacket and lying hurt on the shore all go through it. A second call would let the time of a gesture run twice.
- **The posts on the banks** (`nests`, plan `nest`) have to be woken, `pose: 'join'`, or the plan never takes them. The one in the west leaves when the drum begins: whoever beats it stands still, and everybody who came back from a save stood in front of its bolts again.

- The men in the bed are soldiers 0 to 299. `...column` must stay first in `setup`. Hook and stage count on it.
- The fourteen of `life.ts` are 300 to 313. `...people` must come right after `...column`: `first()` counts on it.
- `own()` in life.ts takes a man away from the engine every tick. Without it `lure.ts` sends him to look at whatever he half sees, walking on the spot. The one adrift in the pool is an exception in `front()` too, or he drowns with everybody else.
- The edge of the ramp is shut 2.9 s before the ramp has gone (`letRampGo`). Whoever still had it in his hands went four metres into the river bed with it. The same second takes ashore whoever stands on its planks, also where they lie over the bank (up to about 0.4 m), or he slides into the pool with it. Only him, 1 m round: friends on the bank stay where they are.
- They belong to `bed.ts` as long as they have pose 8, `steady` far in the future and `max` equal to `hp`. A man who is let go (`release`) belongs to the engine.
- `fleeX` is how far down the bed a man is who has left his file, `fleeZ` how far from its middle. Everything else is in counters. No variables in the files.
- `PACE` and `LANE` in bed.ts keep three hundred running men out of each other. With random numbers two of them always share a place somewhere. A sidestep (`round`) is for the picture only: stored, it adds up until all of them run in one line.
- A man whom the front has passed belongs to `release()` in dam.ts. bed.ts leaves him alone, or two rules pull at him.
- `passive` is not a mark of the water. Men on guard have it too.
- Everything from `bed` on shares its ground. Only `bed` begins by walking.
- Whoever runs beyond x 572 gets an arrow along University Drive, round the arena.
- `down()` changes evenly along the bed. When its direction jumped from metre to metre, 300 running men cost 45 KB/s and trembled.
- `key.move` of a piece is along the axes of the map, not of the piece. `flow()` in course.ts translates.
- Everything from `dam` on has `enter: 'done'`. Nobody gets there by walking.
- The dam is solid while the prop `dam` is active. `settle()` from mission 6 does that for the host and for every screen.
- The water is the terrain's, see `src/client/world/terrain/MISSION7.md`. With a crest above 2 m the stage draws the front.
- The hero sets `span-1` to `span-3` and `ramps` are off. The old crossing would block the bed.
- Camps that can be seen from the start need an exact point, or the engine does not place them.
- **Holds** (30 December). Nobody stands at a piece of wood for half a minute: the saw 8 s (4.8 with the cut that is there), the oak by hand 10, the post 6 (3 with a timber), the drum 8 and they walk on by themselves, the last pin 2.5. The bus has the oak out at 2.4 m/s, so whoever simply drives off has it.
- **The lake does not wait for whoever cannot be found.** After 100 s without anybody new in the boat (`LOST` in `lake.ts`) the bus comes by.
