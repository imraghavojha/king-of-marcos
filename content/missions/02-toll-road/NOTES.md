# Toll Road: how it is built

PLAN.md says what it is. This says where things are and what is easy to break.

| File | What |
|---|---|
| `places.ts` | The bridge, the strip, the gate, the motel; the ranks of the wall; regions |
| `road.ts` | The gate and the four ways to open it, the chain, the people from the burger place, the two cars of the convoy |
| `load.ts` | The three heaps by the scale, what each does for the rest of the mission, and the engine that boils |
| `volley.ts` | A posed wall that opens for one volley and closes: on the interstate, at the head of the new ramp, across the gap |
| `bands.ts` | Two groups with an idea, for the free fight: `tollwall` and `tollworks` |
| `flyover.ts` | Every piece of the new bridge: ramp, workmen's stair, slab, trestle, pier, leaf, the truck once it hangs, the two breastworks. Edges and lines to climb |
| `moment.ts` | The big moment: its ten steps, who is where, who is caught, who gets a hand |
| `camp.ts` | Tents, desk, cart, pot, washing, picket, the luggage beside the queue, the barricade: one list, read by the simulation (what stops you, what a truck flattens) and by the picture |
| `ines.ts` | The one who is missing: the queue from the south, who goes through it, the two who knock, her way home on foot or in a car |
| `cart.ts` | The batteries: the cart, the two hoods, and Walt, who does all of it if nobody else does |
| `fare.ts` | Be counted: the clerk, the row, the price, the receipt; how the truce ends, and what the receipt is good for at the gate |
| `harold.ts` | Ten in the dining room, and Harold in the walk-in: asked for, knocked at, and what he says |
| `tug.ts` | Who comes for the batteries: two at the other end of the cart, those who go for whoever has it, and one who runs off with a battery |
| `trap.ts` | The box in the car park of the burger place: two carts, poles at the windows, a hook over the tailgate |
| `stall.ts` | The first car dies in the opening: pushing it by hand or with a bumper |
| `life.ts` | Ten small things that go on without anybody. See below |
| `fires.ts`, `lines.ts` | Fires; what is said |
| `index.ts` | The nine acts. `always` is what goes on in all of them |
| `src/client/stage/missions/02.ts`, `toll-kit.ts` | Lamps, gate, chain, loads, steam, wreck |
| `src/client/stage/film/scenes/toll-road.ts` | `hazard` opens, `tray` closes |
| `tests/missions/trap.test.ts` | The box: each way out of it, whoever sits still, whoever walks away, whoever comes on foot |
| `tests/missions/tug.test.ts` | The tug-of-war and the battery under somebody's arm: pulled, won, hit, left alone, and nobody stuck |
| `tests/missions/toll-road.test.ts` | One test for each promise, on the real road. `strip.test.ts` has the older ones on flat ground |

## What happens

1. **Past the bridge.** A pickup, an army on both decks, a wall of 126 shields with six crossbows behind it. It opens every eight seconds, 1.5 s, and closes. Through it, round it, or down either bank.
2. **The burger place.** A car horn under the one lit sign. Eleven people behind a rail. Beside the scale lies what the toll took, in three heaps, and a truck has room for one.
3. **Get Ines out.** Act `ines`. They count themselves: ten. The eleventh sits locked in her car on the interstate since yesterday, on the far shoulder, behind twenty-one stopped cars. Two men knock at her window and are polite. A horn calls whoever was after the players back to the bridge, so it is quiet. Four ways to her: from car to car while the two warm their hands (42 s a round: 15 at the window, 7 there, 13 at the fire, 7 back); past them upright with a receipt, at a walk; after leaning on the horn of a car at the other end, and everybody goes to see which one it was; or loud. She opens to whoever knocks. Then her alarm goes off, and everybody is awake. Home: beside her on foot, or in her car along the shoulder.
4. **Batteries to the cars.** Act `batteries`. The place has changed: the sign is off, both hoods stand open, and the toll has taken every battery so that nobody leaves without having paid. They are on a hand cart by the fence. One pulls (two are almost twice as quick), the others keep a small toll off them. Then two hoods: one is Walt's, the other is for whoever has a hand free. It takes half as long with two.
5. **Be counted.** Act `fare`. Two engines have been heard, so the toll comes to them: a clerk, a lantern, three to six men in no hurry. Guns down, stand in the headlights, hold still. He counts aloud, asks eight dollars a head, takes three dollars, a bus pass and some gum (or sixty burgers), sits down in the wet road and writes a receipt. It works, and it is good for people. "The wagons stay." So the gate has to be opened anyway, and that is why. Whoever raises a gun, drives off or hangs the chain on has chosen the other way: a short fight, and no receipt.
6. **Pull the gate down.** Everybody takes a seat, and the two cars drive ahead: whoever follows two pairs of red lamps is at the gate. Walt turns round there, backs up to the free end of the chain and calls. One key, and he pulls: the wicket flies out, the big leaves lean three times, and it lies in the road. Whoever does nothing at all sees the same, half a minute later. Their winch, explosives, one’s own truck and driving Walt’s car oneself all still work. The three loads (doors, gas, insulin) lie about and are not on the marker’s way any more. A truck below 330 of its 540 boils when it pulls: somebody lifts the hood.
7. **Push.** Act `stall`. The first car dies in the opening. After 1.6 s the doors open and three people push; there is room for one more. With a hand of the player 9 to 13 s, by themselves 25, a bumper is fastest. Walt stays at the wheel.
8. **Block the new ramp.** The household has finished what the state had not: planks from the interstate to a half-built exit. The column is on its way. You drive up to put a truck across it, or walk up the workmen's stair from below. Their sergeant shouts his men off the new part, and the road gives way. The column stands at the other side of the gap and looks across.
9. **The motel.** Down the ramp, or whatever way they like. Their road is gone: a sergeant calls the rest of them back, and nobody hunts anybody any more. It rains, there is light, and a man with a tray.

## Length and shape

`docs/GAMEPLAY.md` section 7. What each act asks of them, so that nobody puts the same fight back in twice:

| Act | Kind of play |
|---|---|
| `line` | driving |
| `strip` | shut in between two carts, and out of it with the truck, on foot or by shooting; a question at the door; fetching Harold |
| `ines` | sneaking, pretending, or a fight; then a rescue and an escape |
| `batteries` | a tug-of-war for a cart, a thief with a battery, repairing while others hold the place |
| `fare` | talking and pretending, nobody shoots |
| `gate` | choosing a load, driving, sabotage with chain and winch |
| `stall` | rescue, by pushing |
| `out` | climbing, and the big moment |
| `motel` | quiet |

- **In `strip` they want the truck and not him** (`trap.ts`). Why nobody touched anybody there before: the car park slept until the first shot, he had driven through it by then, and whoever woke waited 12 to 25 m from the door for his turn. Now one cart stands across the way in with a lantern on it. Whoever comes near in anything with wheels hears the second one being rolled out behind him (`trap/roll`), five to eight seconds later it is shut (`trap/shut`), then comes the hook (`trap/hook`) and a pole at each window. The first thrust takes only the glass. It ends when the truck has shoved a cart eight metres, forward or back, when somebody has lifted the shafts, when nobody holds it any more, or after 34 s by itself.
- **The hook is slack in reverse.** Forward it holds the truck to a crawl; a metre back and it drops off. After 13 s it slips by itself, and it falls when whoever holds it is down.
- **A truck nobody stays with is rolled off,** backwards, 26 m at most, and whole. Whoever comes within seven metres or shoots one of them has it back.
- **The men of the box stand there from the start of the mission** (population of `line`). In that of `strip` they were missing: he drives in with the whole car park before his eyes, and nobody is put where somebody looks.
- **In `strip` nobody new comes to somebody alone** (`'no waves'`). From two players on the director comes back once the box is open, and four players get a small wall from behind the place: they are out of the truck at once and shoot on all sides.
- **`ines` is quiet on purpose** (`quiet: true`). Neither the director nor the street sends anybody. What was awake is called off for the first 16 s (`calledOff`). Without that, somebody with ten men behind him is asked to creep.
- **`batteries` begins in the dark and without anybody** (`quiet`, `scatter`). Whoever came after Ines loses them there. The wheels on the gravel are what brings the next ones, or 30 s. With men beside the cart, the fight about Ines simply went on, for five minutes in two games of eight.
- **In `batteries` they want the batteries back** (`tug.ts`). Why nobody touched anybody there before: `scatter` made everybody run in the first 14 s, also those the wheels had just called, so whoever took the cart quickly met nobody at all. The others came round the whole house and waited at the edge for their turn. And the can of fire stood where the cart has to go, and with four players it hurt more than the men did (`LOTFIRE` stands beside the cars now). Now `claim` goes straight for whoever has it, from the side nobody looks at (`behind`), the pair takes hold of the other end, and beside the cars somebody takes a battery and runs.
- **Two of them pull nearly as hard as one man.** Alone he gains a hand's breadth a second, with a friend or with Walt he wins, and whoever of the two is hit lets go. After 45 s they have had enough in any case. With friends the pair is there before anybody has touched the cart and only looks: four hands have it at the cars in ten seconds.
- **A plan knows straight lines only** (`by` in `tug.ts`). Round the house they run by one of the seven places in `ROUND`. Without that they looked for somebody to fight and not for a cart, and whoever stood quietly beside the cars never saw the thief.
- **The porter with the car door is the one who gets there.** With a penitent in his place, faster and lighter, the share of time in which somebody strikes fell from 8.5 to 2 % in 16 games.
- **After the batteries the road belongs to the drivers.** Two engines catch, whoever was around the cars lets go (`scatter`), and the director waits until somebody is near the gate or 50 s are over.
- **When the gate falls, whoever kept it runs** (`gateLost`), only on the town side of x 2600. And in `out` nobody new comes from the streets at all, whoever walks and however many they are (`director: false`). Before, the men of three acts followed one player for minutes, and one game went down twelve times there.
- **In `out` the marker goes through the open gate first** (`stretch`). What they built beside it still stands. Straight at the ramp, a car pushed against that for four minutes.
- **In `gate` the marker lies on the gate and never on a car.** Everybody knows what a car is for. With the marker on it, the lab's players stood beside it for two minutes until the men came, in half of all games.
- **At the door they ask first** (`trusted` in `index.ts`), 15 s. Once asked it runs on, whether anybody stays inside or not. When it only counted while somebody stood there, whoever stepped out again fought the car park for three minutes.
- **`fare` is a truce of the engine** (`weaponsLowered`, `allowRaise`). It stops wits, director and nerve, but not men who are already running at somebody. `hush` sends those away, every fifth tick, or they hit people with empty hands. The two cars are `held` meanwhile: with doors to open, everybody sat down in one of them instead of standing in the row.
- **After a paid `fare` nobody fights.** The clerk's men stay beside the cars, and the men under the bridge look away (`honoured`), until the chain rattles or a shot falls.
- **Nobody is asked how one opens a gate** (`leads`, `gate`, `jams` in `road.ts`). It was: choose one of three heaps, find a car that can pull, hang the chain on, pull, see it come off, hang it on again, pull, or go through the gap to the winch. The owner stood there: “now two people not getting in car. what do i do”. Now everybody is in a car 7 s after `gate` begins, whatever happens, and the cars go first.
- **The convoy's rescue jump and `stall`.** A car stuck for six seconds is put onto the next point of its way, and the one after the gate is 46 m further on. So in `stall` a car that is held up within 19 m before the opening dies where it is.
- **The chain is hung on once.** It holds when the wicket flies out. After that the leaves give at 30, 55 and 80 % of the pull (`gate/leans/1..3`), so one sees that it works.
- **The cars wait for whoever is far behind** (3.5 m/s beyond 32 m), and whoever drives Walt’s car to the hook himself finds it still there when he has got out. After 75 s they stand at the gate in any case. If nothing is left that can pull, the marker goes to the winch, and after 40 s it falls.
- **He takes the brick** (`fare/brick`). With a brick in the hand the use key beside a car means the pedal and not the door, so nobody got in after the counting. That cost four minutes in one game.
- **Straight on it burns** (`fires.ahead`, `turnOff` in `places.ts`), for as long as `strip` lasts. Behind the bridge the interstate ran on, wide, grey and empty, and the sign is a small thing 200 m away: “i got past the bridge now what”. Red flares lead off the road, down the bank and to the door.
- **Something to shoot with where the game is saved:** a box in `stall`, one with a bandage at the start of `out`, one at the foot of the ramp one at the workmen's stair and one with a bandage on its last landing but one. With two or more there is a second box behind the gate and at the stair. A save with 4 or 18 rounds in it, and the next box behind the enemy, sent one game in eight round in circles: with an empty gun one only runs.
- **Nobody runs about with an empty gun** (`rounds`): after eight seconds Walt calls from the nearer car and puts out one crate for each of them. Four players came through the gate with one loaded gun between them, went down nineteen times and never got on.
- **The column stays on the bridge** (`heldBack`): three may come down after a shot, and one more for each player. It was thirty-eight, and nobody had written that.
- **For one or two at the foot of the ramp or of the stair the men from the houses are called up** (`calledUp`). Those at the ramp stay. Of the column, the squad down on the road goes with them: on the stair, shields held the top and that squad the bottom, and somebody with an empty gun stood between them for a hundred seconds. From three players on nobody is called.
- **Nobody is hunted between the gate and the ramp** (`between` in `places.ts`). That ground belonged to no act, and the engine sends riders after whoever is on no act's ground.
- **Harold only sits there in his own act.** Whoever has let them out from elsewhere finds him among the others.
- **Nobody is sent after somebody who pushes alone.** Those whom the falling gate has woken are enough. From two players on somebody comes from behind.
- **No horses at the gate** (`under` in place of `push`). One rider after another was the whole fight, up to 3:46.
- **A new act brings new people into the streets.** `<act>/street` in the lab's lists is the engine's own. Two more acts were two more helpings of them. `quiet: true` keeps them out until `{ director: true }`.

## What somebody who had no hand in it found

`critique/02.md` on `cloud/streets`: the mission played second by second, before reading a note. These rules come from it.

- **A sentence belongs to the moment it is about, or it is not said.** The engine hands out one line at a time and drops what has waited three seconds, so the second of two sentences in one second is lost. Between two of ours lies the time to read the first. `no sentence of the mission is given while…` in the tests holds that for five acts.
- **Never `mark(c, …)` in a `when` that also has a `gap`.** The mark is spent, the gap says no, and the sentence is gone for good.
- **The cars stop for whoever is on foot** (`stopsFor` in `road.ts`). Rosa for one, Walt as well from two on. The marker is her car, and once somebody stands at its door it shows where to drive. The walk to the ramp was the worst part of the mission, right before its best. Whoever would rather walk is not made to: she drives on.
- **Alone, nobody shoots at somebody whose hands are full** (`noBolts`, `builders`). At the hood and at the chain bolts came for 34 each, from 27 to 47 m, outside the picture. Alone the ones who come are on foot and have no bow. From two on, one can watch the road.
- **Nobody ever came to the cart,** although it was written: the engine lets nobody appear where somebody looks, and whoever pushes the cart looks at the inn all the way. `unseen` takes the other side then.
- **The rule of the wall is shown first and said right after it.** It opens once while they are still far off, then "They open up to shoot. That's when we go.", then it opens again when they are there.
- **The marker does not follow a thumb.** After the first metre of the cart it lies on the cars, and goes back only when the cart has stood for five seconds.
- **Walt has patience.** 24 s at the cart, and he says something twice; 16 s at the chain. It was longer, and then a stranger only saw that nothing happened.
- **The gate hits nobody who hung the chain,** only those who built it. Walt calls "Timber!" before it falls.
- **Being seen in the queue costs something:** then somebody comes after her on the way home. Unseen, nobody does.
- **A truck that went through the toll wall boils at its first pull.** So the hood is looked under by whoever began with a bang.

## The hour

It begins at ten past five and ends at six, all of it in heavy rain. Sunset is at 17:41, just before the gate falls or just after. **The engine's hour is the sun's, and the clock on the wall is 34 minutes ahead of it:** write `clock(17, 10)` from `places.ts`, never `17.17`. 17.78, which stood here first, is a quarter past six and night.
Early on only headlights, hazards, flares, fires and candles are warm. Everything that has mains is neutral until the motel.

## Life in the places

Ten things, `life.ts`. The round of each is counted from the tick alone, so simulation, picture and a late joiner agree without a word being sent. The men are calm: they stay out of a fight until somebody shoots near them. Whoever stands beside them is looked at for two and a half seconds, and then it is simply not finished yet.

| | Place | Cause | What goes on, and how long a round is | What one can do | What stays |
|---|---|---|---|---|---|
| `stocking` | the pot behind the wall | the washing hangs over the soup | The cook fishes a stocking out of the pot, holds it up, looks round, hangs it back on the line and serves. 32 s | Kick the pot over: eleven seconds of steam nobody sees through | A cold fire, a cook who has run |
| `kettle` | the queue, `deck(-10.6, 160)` | four people played cards here and have run | A kettle boils on a camp stove, and every 45 s it whistles. Men from the other side come to look | Take it off: tea, which heals, and quiet. Shoot it: a small bang | Cards for four, one stool on its side |
| `receipt` | a car by the scale | a rule nobody has cancelled | A keeper writes a receipt for a driver who has paid. The date is wrong, he begins again. The wipers run. 36 s | Take one off the spike: the men at the scale let you be until a shot falls. Take the car: both run | The wipers |
| `wash` | behind the burger place | an inspection tomorrow | Two looters clean a shield with a pressure washer. It throws the shield over every time. 28 s | Turn it up: steam, and both are gone | A clean shield in the mud |
| `phones` | beside the road to the gate, quiet | half past five, and everybody has an alarm set | One of the phones in the crate rings and lights three faces. They kneel until it stops. 40 s | Take it: it is a phone one can throw. They hide their faces, then they go | The crate, dark |
| `drill` | the frontage road | one of them is always late | A sergeant drills the volley of the wall with four men. It is the same eight seconds as on the ramp, and you can learn it here. 24 s | Beat their drum: they open, stand there, and march off. Shoot: they can do it | A drum |
| `wedding` | under the bridge, where it is dry | it was on its way from a church | A cake with one slice gone, a veil on the mirror, cans on strings that rattle in the wind. 40 s | Pull the string, again and again: the sleepers go and look | The cake |
| `window` | by the pumps | a button nobody had explained | One looter has his sleeve in a car window, the other has found the switch. 28 s | The key lies on a drum: lights and lock. The others come to look, and his sleeve is still in it | One who cannot leave |
| `roof` | the motel, up the ladder | two nights of waiting for somebody's sister | Somebody signals with a flashlight: three short ones for "come", fast when men are near. 30 s | Take it and point it elsewhere: the patrol on the drive follows it | The chair, the thermos |
| `towels` | the motel yard, quiet | it is evening, so there are clean towels | She goes from door to door, knocks, listens, puts one down. 60 s, four doors | Take one: it heals. A shot, and she is inside | A trolley in the rain |

- **A use lasts** (`lasting`). The men it is meant for are often not there yet: the engine lets nobody appear in plain view. Without that the receipt and the light did nothing.
- **Things to use stand at the height of a hand** (`lifeProps`), not on the ground: the engine takes the ground for a wall in front of them. And nothing to use lies within four metres of a car one can get into.
- **Somebody who runs away has to be told more than once.** `lure.ts` gives whoever had turned his head his old place back.
- A noise is there for one tick only. Look at every tick.
- They stop moving when everybody is 90 m away, and go on where the clock is.

## The deck, step by step

Seconds from the first groan. The clock leads up to `climb`; from there the players do, each step with an `atMost`.

| s | Step | Who moves |
|---|---|---|
| 0 | `groans` | A warning. It creaks, dust falls, "Did you feel that?" Time to turn round for whoever would not look. The car stays where it is: the plank under a wheel is through |
| 2.6 | `gives` | The slab shudders |
| 6 | `trestle` | The planks in front fold with thirty shields on them |
| 10.4 | `hangs` | The slab drops at its far end, the truck slides to the torn edge and is caught by its axle |
| 13.2 | `abyss` | One second of nothing but the road, 13 m down, in the headlights |
| 15.8 | `climb` | Out through the back window, over the bed, tailgate |
| 18.3 | `slips` | It slips by a metre. The bows on the pier shoot across the gap |
| about 21 | `truck` | Someone has the lip. The truck groans for 1.1 s, goes past, and burns below |
| + 3 | `hand` | Walt and Teo each pull one. The other two get up by themselves |
| all up | `falls` | The slab groans for 1.4 s, long enough to turn round, and goes |
| + 3 | `look` | Eight seconds to turn round |

## The scenes it is built on

- **Uncharted 2, the train on the cliff** (`docs/references/openings-and-endings.md`, footage `XteoJ-tzrpQ`). A face, blood, a seat, a window, and *the window is below* at 0:52. He falls, hangs from the last rail, looks up, and it is the player's turn at about 1:16. *It works because* of the order: a person, something is wrong, then the space, then the fall, then you. And because the way out is through the thing that is falling. *Taken:* the order, the look straight down before the first move, the seat as the bottom of a ladder. *Not taken:* sixty seconds of film. Here the player has the stick again after about four seconds.
- **Kingmakers, a car through a line** (`docs/references/kingmakers.md`, deep dive 1:47 to 2:02). 12 to 18 m/s and hardly slowed, five to eight men a pass and not fifty, over the hood and two to three metres above the driver, a pistol over the door all the while. One officer for 20 to 30 men. *It works because* the men are light and the car pays with dents and not with its speed. *Taken:* those speeds, a wall three deep that has holes while it shoots, an officer or a banner for every thirty of the host.
- **Kingmakers, blue rain at dusk** (same file). Two colours: navy, and the orange of the guns. Haze from about a hundred metres. *Taken:* slate, and every warm light is a fire, a lamp or a car.
- **Kingdom of Heaven, the towers pulled down with ropes** (`docs/references/war-films.md`, footage `3Dup5OSK5LQ`, 2:13 to 2:26). Hook, rope, the ropes tighten, a lean, a long fall into their own men. *It works because* one sees the pull well before anything moves. *Taken:* two seconds of a tight chain and spinning wheels before the leaves give.
- **Left 4 Dead** (`docs/references/left-4-dead-flow.md`). After something big it is quiet. *Taken:* no pressure for 35 s in the motel.

## Rules that are easy to break

- **The car on the deck changes its name.** Whatever they came in gets the tag `deck`, and `c.vehicle('one')` is gone from then on. The convoy has to live with that (`road.ts`).
- **The lines `cab` and `slab` are shut until `hangs`.** Open on a level road, everybody who walks over it takes hold of it.
- **The truck piece is removed when it blows up.** It rides on the slab and would come up again with it. The stage draws the wreck.
- **`falls` waits for whoever was up first.** They have been looking at the men behind them. At half a second they only heard it. And what they are to look at (`gap`) begins eight metres out: nearer, the edge hides it.
- **Nobody hangs for ever.** 5.5 s after the truck has gone, whoever is still at the lip is pulled up, whatever his hands do. A test has three of four players do nothing at all.
- **`held` with a number of its own keeps a car from being driven:** 90 is hers while she will not open, 91 a car without a battery. `heave.ts` uses the numbers of its pieces, which are small.
- **Somebody who is not there yet comes by himself.** `ines` and `batteries` live in every act. In any act after theirs, she is home and the batteries are in, whoever skipped them. So `gate`, `out` and `motel` need not ask how it came about.
- **Walt goes by whether the cart gets anywhere,** not by whether somebody has touched it. He used to wait seven seconds after every touch, so whoever tapped the shafts now and then kept him waiting for ever: 13 of 33 games of the lab ended there.
- **Her window can be used from both sides,** so the point stands above the roof (1.7 m). Inside the car, the car itself is in the way.
- **Something of the city lies on the road at `deck(1, -159)`.** No car goes there.
- **A mission may send signals that have a sound already.** `car/alarm`, `cars/horns`, `battery/…` and `host/recall` are in `cues.ts`. The event `horn` is the riders' horn: call no prop that.
- **A posed wall is moved by `volley.ts` alone.** Every second man steps back behind his neighbour's shoulder. Straight aside he would push him, and after ten volleys the wall is a crowd.
- **The bands remember nothing of their own.** Everything is in the engine's band state or in `c.counters`, so a restore goes on in the same way.
- **`builders` never close a way.** A breastwork is 5.4 m wide on a road of 20.
- **The spare pickup stands on the ramp, nose up.** Beside its foot, people drove it into the grass under the bridge.
- **Whoever is under the new bridge** and on foot is led to the stair on the south side of its head. In a car the marker leads out to the road first. The lab once lost six of twelve players down there.
- **The stair has boards in the middle, boards toward the ramp and a rail outside.** With rails alone everybody who jumped on it fell into the well: 18 falls in 90 seconds for one player. Now it is none, and 6 to 8 seconds up.
- **The moment needs somebody who looks at it**, by the rules of `src/sim/big.ts`, or twelve seconds. In a fight nobody looks, and whoever steps off starts the clock again. So the men back off the span as soon as somebody is on it, and seconds out there add up (`shy`). Do not shorten the twelve seconds: whoever refuses to look then misses `gives`, and `docs/SETPIECES.md` allows nobody to miss the first hit.
- **In `line` the marker goes down the middle of the road**, fifty metres at a time (`lanes`). At the sides stand dead cars, and one far marker leads straight into them.
- **Nothing stops a car at the edge of town.** There were "spikes" that nobody could see, and a ditch on the same line held people for minutes. Whoever wants spikes draws them, and they cut tyres.
- **Stair and ramp lie on opposite sides,** so a marker that changes between them at one line sends people to and fro. Whoever was sent to the stair keeps it until x 2700, and from its top landing the marker goes onto the deck, not back down (`stretch`, counter `way/stair`).
- **Whoever steps off the side before `hangs` is fetched back at once** (`moment`). `big.ts` does it for somebody alone after six seconds, two parts too late.
- **After 60 s in `out` the lab leads its players straight to `span`,** whatever the marker says, by the shortest way on foot, and that is the stair. One of them tried it in the truck for a minute and a half. It is not the mission's marker.
- **Off the bridge the marker goes along it, down the grass, and only then to the sign** (`down`), in `gate` as well for whoever is still up there in a car. Straight at the sign, a truck stood in the rail for a minute and was shot to pieces. The lab never showed it, because its players cannot be hurt: `npm run lab -- numbers 02` did.
- **`spears`** caps what a second can cost the truck. A spear breaks now, but a row of them does not come one by one.
- **`pullBack` keeps the motel quiet.** Before, everybody still awake hunted one player there for up to eight minutes. Fear alone does not do it: one in six kneels down from it and stays, and riders gallop on the spot. So they are told to go, a twentieth of them in each tick.
- **What is spawned by hand in `out` does not know how many players there are.** `down` and `chasers` are for one, `downToo` and `chasersToo` for the others.
- **Nothing pushes a stuck car** any more (31 December). `wedged` slid it sideways through the world; with tyres it gets away from any dead car by reversing and steering, 5 to 13 s with a blind wheel. Test: "whoever has driven against a dead car".
- **Whoever hangs on the broken edge after the moment** and does not get up in four seconds is helped up (`afterwards`).
- **`start(1, 'line')` in the test file begins at the burger place.** For the first act it is `start(1)`.
- **A breastwork needs the road it lies on.** The builders step behind it before it goes up, and `offIt` slides everybody down who was lifted up with it. One site, one band.
- **Nobody runs across the gap in `motel`.** The column stood up and ran once, and 42 men in one tick cost 55 KB/s for each player.
- **Everything the stage draws comes from the act, the props or a signal in `told`.** The prop of the load that was taken travels with its car, so that everybody can see which one has it.
- **The hero set `camp` of the toll is off** (`heroSets` in `index.ts`): its tents were four flat sheets. Ours is `camp.ts`.
- **A car of the convoy keeps its distance from somebody on foot in front of it.** It used to push him along for hundreds of metres.
- **Nobody comes across the slab to somebody at the top of the stair** (`shy`), **and no horse goes up it** (`shies`). Otherwise whoever is two steps from the big moment is fought back down for three or four minutes.
- **A metre stays free between the things of the camp and the rail.** Men glide along walls, so a narrower slot collects everybody who walks along the rail. A test measures it.
- **Whoever is on top of a breastwork goes off on the side of the player he walks to** (`offIt`), and whoever goes down with the trestle is dead (`fell`).
- **The town's patrols overtake one another by walking through each other.** `through` sends one home while nobody looks, never before somebody's eyes.
- **A thing to look at begins beyond the edge, and its middle lies low.** The box of `falls` (`gap` in `moment.ts`) once had its front inside the road: half hidden from every place. And the view is led to its middle: led higher, the camera sinks behind the lip.
- **One marker for the whole crew: it goes by whoever is furthest along** (`foremost`), and changes hands only when somebody else is 25 m nearer. By the first in the list, it told one player in the truck to leave the ramp, because another was still in town: two and a half minutes along the rail.
- **The motel yard has one open side.** Two ladders make its roof a second way in and out. They reach over the parapet, 5 m and not 3.9: shorter ones look right, count as a way, and nobody gets over the top.
- **The carts of the box stop nobody on foot, and a car only through `trap.ts`.** They are props, and props are not solid. Once it is open, whatever drives at one of them knocks it to the side (`aside`).
- **`start(1, 'strip')` in the test file stands in the dining room,** and there that act is over. For the strip itself use `goto` and stand somewhere else.
- Each piece of the course costs every step of every player and soldier, also from far away. Thirteen are enough.
