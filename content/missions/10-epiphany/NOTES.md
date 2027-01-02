# Epiphany: how it is built

PLAN.md says what it is. This says where things are and what is easy to break.

| File | What |
|---|---|
| `places.ts` | The stage, the row, the waiting room, four gaps, regions, the ways she and the ten take. Everything measured on the real Square |
| `seats.ts` | Where 380 people stand. Made by a script, checked against the ground |
| `crowd.ts` | Silence, the wave of knees, the fright, the four ways out, the jam, those who stay, those who come back |
| `market.ts` | The hood: four pairs who talk, the sergeant, what is under the coat, the rail, three places for the first shot |
| `stalls.ts` | The four small situations at the market |
| `list.ts` | Three from the list: five houses with one idea each, their way to her room, her stairs in the dark, the generator and its way out (`TRACK`) |
| `trial.ts` | The endless list and the five ways it stops (a sixth: the waiting room is opened first). `go` walks a person along a way |
| `houses.ts` | The charge, the ram, a bulb for every house that is free, her window, the files from the lawn, the hooks, the kitchen |
| `breach.ts` | Which panels of a wall a charge takes out |
| `captain.ts` | The judge once he is the guard. Only this file moves him |
| `dark.ts` | Who comes while they start the generator. They walk only while it is dark, and whatever is lit stands still |
| `stairs.ts` | Who comes up her stairs, the way of the beam (`WAY`), and the way round for those without a light (`ROUND`) |
| `door.ts` | The front door of the taproom: who shuts it, who comes in meanwhile, and the way of the generator once it is shut (`next`) |
| `moment.ts` | The big moment. Her star, the platform behind them, the stone, and when each of them moves. `course` is all of it. Who is where, who is pulled in, what they look at |
| `mast.ts` | The mast: six lengths of 10 m out of one bending line (`bends`), when it strikes and gives (`SLAM`, `SINKS`), how each length tears off (`torn`), the slides into the dome (`lines`) |
| `yard.ts` | Thirteen men under it who look up, point, shout and run |
| `ring.ts` | The planks in the dome, the iron ring under them, the chain, what it does when it lands |
| `court.ts` | The wooden door, the knocking, soldiers who wait, riders who ride home, the ten, the names |
| `index.ts` | The acts. `square` is what goes on in every one of them. `before` prepares whoever is set down in a later one |
| `life.ts` | The ten small situations below. Each has its own clock and goes on in every act |
| `cast.ts` | Stage directions for one to three men: when, what, where, looking at whom. `rise` gives them back to the engine, `leave` takes them out of sight |
| `lines.ts` | What is said, and forty names |
| `src/client/stage/missions/10.ts` | Lamps, bulbs, awnings, dust, the ring and its candles, the other thirty people |
| `src/client/stage/film/scenes/epiphany.ts` | `star` opens, `names` while she reads, `string` closes |
| `tests/missions/epiphany.test.ts` | One test for each way it can be played, the wrong ones included |

**What happens**

| Act | Goal | Kind of play | What it is |
|---|---|---|---|
| `market` | Listen to those two | pretending | Hoods up, weapons under the coat. Stand where people stand, kneel when they kneel. The two by the candles talk about the one rope that holds the canvas, and that is enough. The other three pairs are still there for whoever stops by them. (It was three talks and an act of its own about who reads. Nobody new to it knew what they were for.) |
| `place` | Get onto the roof | climbing or sneaking | The roof over the street: the arrow goes to the foot of the nearer ladder (`roofWay`), and both are lit. Behind the judge's chair and the front row count as well. Somebody can also go in by the back and let the others out |
| `shot` | Stop the trial | one shot | It is her turn. Rope, judge, any shot, walking up, sitting down behind him. If nobody does anything he has her taken in after 47 s, and she bites |
| `houses` | The lit window | escaping | 0.7 s of nothing, then 280 people run. She lights a bulb, and calls the ranks to the south side. The street empties while you cross it |
| `list`, `two`, `one` | Free three of five · Free two more · Free one more | sabotage, rescue | Three of five houses, any order. Saloon: move while the music plays. Taproom: start the generator. Harvers: talk to three boys with empty hands. Barfish: the oven speaks. Root Collar: follow the telephones. In each one can also simply shoot |
| `wire` | Keep the stairs clear | holding a place | She needs her fuse, so it is dark. Twice two of them come: one stops on the landing and holds up the only candle, and one without a light comes by the far gap meanwhile, and wants her, not you. Then all of them in one file, and in front four with a beam, who push everybody on the landing back into her room. See `stairs.ts` |
| `drag` | Drag the generator out | carrying, with a door to watch | Her cable ends in front of the taproom, the generator stands on the stage at the other end of it. One drags it out in 15 s, two in 8, and one of the freed pushes: slow, but it always gets there. On the boards it screams, and that is heard outside: one looks in and shouts, two swing the front door shut in five shoves and wedge it, and then the way out is the other opening, seven metres further on. See `door.ts` |
| `power` | Start the generator | sabotage, in the dark | Out in the street now, under the star. Three pulls at the cord, and each of them lights the whole street for a second. First: one man at its far end, who turns his head. Second: twelve, half way. Third: within reach, and then the light stays on. See `dark.ts` |
| `star` | Follow the star | the big moment | `Act.big`. Eleven quiet seconds under a star that lights up, then the mast, the run over the street, the dome, the planks and down |
| `court` | Take his key, then: Open the waiting room | a duel | The key is on his belt. Take it while he is on his knees. After the third time he stays there |
| `names` | | quiet | She reads them. One does not answer. Then it is light |

**Rules that are easy to break**

- **With the hood up nobody of theirs sees an enemy.** Everything that reacts to a player in the first four acts asks `caught`, never `seen`. `coat` puts a weapon away again that nobody has seen.
- **A man who is taken out of the world counts as hurt.** `hurt(c, group)` is true for ever after the first one of a group has been retired, so ask it before they leave, not while.
- **Several goals of the same kind are several acts** (`list`, `two`, `one`), because each is a place to come back to, and because the lab counts two minutes without progress in one act as being stuck.
- **`send` waits for quiet.** Nine seconds after a restart and more. Whoever has to come at a certain second is spawned at a hidden spot instead, see `COMES` in `list.ts`.
- **`south` empties the street** 2.4 s after her light and saves the game. Whoever has a player within ten metres stays. Before this the way over took four minutes of plain fighting.
- **Whoever is set down somewhere else is told so:** `brought` in `trial.ts` turns them to what matters there and sends the event that closes the eyes of their machine. Only the few steps back to the middle of the roof (`stay`) go without: the event puts the view level, and the star hangs overhead. The engine's own `moved` closes their eyes there.
- **An arrow never points through a floor or a party wall.** `down` leads whoever is in her room or on her roof back to the stairs, `haulTo` goes to the nearest door of the taproom first. Without them somebody stood on the edge of the roof over the right door for a minute.
- **A point at the foot of a stair lies behind it, not on the last step** (`BELOW`). Close enough counts as there, so whoever followed the arrow stopped on the last step but two, and went up again. Out of her room it leads by the front door, never to the house next door through the wall.
- **`TRACK` is measured between the tables**, 0.34 m of free room on both sides. Two cannot walk side by side there, only one before the other. It has to go north all the way, because the next point is the first one further north. The prop `engine` goes along: the sounds ask where it is.
- **`dark.ts`: the light is the way out, not the rifle.** For as long as it is dark somebody steps into the place of whoever falls (`keep`, and `most` in one evening), otherwise a good shot empties the street in fifteen seconds and nobody is there for the third pull. While somebody pulls for the third time nobody lifts a hand, they only come up to him: whoever holds on is not hurt, whoever lets go has them round him. It is all measured from the engine (`OUTSIDE`), not from the players.
- **The first man stands at `FAR_END` from the moment the thing leaves the stage.** Nobody can see that place from inside the taproom. The view leans towards him for two seconds at the first pull (`gaze`), once.
- **Whoever starts running there gets `rage` for five seconds.** Without it the first shot puts every one of them behind a wall, and one rifle holds twelve men at bay.
- **Dark men are posed** (`pose` 3 or 8) until they strike. The counter `tools/lab/zz-acts.ts` calls that "staged" and does not count them as enemies near.
- **`dark.ts`: they want the cord, not somebody.** Whoever has run 32 m after somebody turns round and goes back to it. Without that six of them drove a player with no rounds left across the whole Square, for two minutes. For the same reason there is ammunition on both sides of the front door and some inside it. In the corner beside that door the marker shows out through the doorway (`cordAt`). It must never lie inside the room: whoever is two metres from a marker thinks he is there.
- **`door.ts`: they wait for each other.** One after another each of them was dead three metres from him, and he lost nothing in the whole act. Now they gather beside the opening and in the passage to the yard, one shouts, and they come from both sides at once (`WAIT`, `BEHIND`). One of them has a crossbow, stays outside and shoots in through the opening (`THROUGH`): whoever pulls has to get out of that line, or go and see to him.
- **`stairs.ts`: they come out of her back yard, never out of the street.** From there it takes them eight seconds to the top. Out of the street it took twenty, some never found the stairs, and the procession arrived when she was done. When they come is counted in seconds of her work, not of the clock.
- **The beam goes over whoever crouches**, two can carry it, one cannot. There are two more ways out: the other gap in the wall, and shooting three of the four. It is a prop (`beam`) that is never active, so that the picture knows where it is.
- **Men who walk by `towards` see no walls**, and her stairs are a man and a half wide. That is why those without a light go exactly to the foot of the stairs first.
- **`door.ts`: the leaf is a piece of the course with a `hinge`** (`leaf`, listed in `moment.ts`). For this one the engine's `open` means shut: at rest it stands open against the front of the house, so an older save has an open door as well. The map of ways (`land`) does not know that it is shut. That is why `haulTo` says each point of the way round, and why their men are led through the other opening before they are let go.
- **Four ways past that door:** shoot the two before it is shut, stand in it (they do not shut it on anybody), take the other opening, or let somebody outside knock the wedge away. It is never shut before whoever pushes has come in.
- **Whoever pushes stops while a soldier is within three metres of them**, and goes on with one hand after ten seconds. With nobody within nine metres of the generator nobody pushes.
- **There is one place with boards over the low wall along the lawn** (`structures`), 0.44 m high, at x -171.5. A second one at x -194.5 was where 21 of the crowd got stuck.
- **The signs hang on the wall** (`DOORS`, `HERE`), measured: 0.66 m before it is where a hand with chalk belongs. A test looks for anybody who floats or stands in a parked car.
- **`own` in `cast.ts` lists what has a movement of its own** (sleep, chalk, pray, drink, laces, tend). `play` and `doing` wait until he is on his feet again before he does something else.
- `waiting` is closed until `place`, open until the trial ends, and closed again until somebody has the key. Whoever was in there before the shot does not have to open it twice.
- **A waypoint that flips on a line is worse than none.** `toHers` and `upTo` say one thing until it is done. Two of them used to change their minds on the second step of a stair and on the last rung of a ladder, and whoever followed the arrow went to and fro or fell.
- **He takes the first one who sits beside him for his clerk** (`CLERK`, `lines.dictates`). Fourteen seconds, or until somebody gets up. She waits as long.
- **The first hand on the belt counts.** He says something (`captain/grips`), once, and whoever holds on has the key. He used to get up and push them off, and nothing had told them why. Only what happens in the hall counts towards `ENOUGH`.
- **Nobody is lost** (`stray`): on foot more than 150 m from the Square, or off the north end, a line after 4 s, back at the start after 20 s. The same for whoever goes round in one small circle for 45 s, more than 70 m out: there are back yards one can jump into and not climb out of, one of them at (-148, 599). Whoever drives is on a trip. Before this a crew waited for minutes for a friend who had walked to the next county.
- **The roof waits for nobody's eyes.** All of them on the saloon's roof (`platform`), and it begins after two seconds (`together`), looked at or not. The engine alone wants a look or twelve seconds, and whoever finds nothing up there climbs down again. One of them alone sees the arrow point straight up.
- **Nobody watches from the gutter** (`stay`): at the west edge the camera hangs in the alley and the mast is behind the roof.
- **On the planks nobody is thrown back for walking.** At the open end they stand on the last board (`END`). Only who jumps over the side is fetched, or who is left above on a gallery.
- **Her stairs can be gone** (`stairs`), or only the floor at the top of them. Then the arrow goes to the ladder behind the saloon, or right below her, where `withHer` counts twelve seconds.
- **A ladder's foot belongs into the wall.** The engine does not climb with somebody who walks away from the foot, and between ladder and wall every step forward is away from it.
- **`falls` names metres 2 to 10 of the mast, not the mast.** Its foot is behind the platform and its tip too fast, and the lab counts what cannot be seen. `bridge` names the far half of the first length, the way onto it, which is near enough to be a quarter of the picture, and `sinks` the last, from its deck upwards (`AHEAD`): the lengths before it hide what is lower.
- **Every length of the mast is worked out from the same seven joints.** Change `SHAPES`, never the keys of one length, or there is a gap to step into. The test measures it.
- **The lengths are `gentle`:** a floor that jolts pushes into whoever stands on it, and without that word the engine counts it as being crushed, 30 a time.
- **Nobody is set down on the way over.** Whoever waits is pushed on by a slide (`on0` to `on3`, they ride on their length), at the end the slide `in` takes everybody who is still out there, and `back` whoever strolls about on the gallery. `haul` is a black picture and only the last resort.
- **A slide begins 0.4 s after it is asked for.** Say where he will be then, not where he is, or it finds nobody.
- **A length waits for whoever stands on it** (`letGo`), 4.2 s at most, and they go in order from the foot.
- Whoever opens the waiting room at the very beginning (`OPENED`) has no use for the key, but still has to bring him down: nobody walks out past him.
- **While `big` is `light` nothing of the moment has begun.** `begin` runs with the step `whistle`. After that the clock of the mast decides when a step starts, `after` is 0.
- **The crowd is pose 8 (`patrol`), never 6.** The renderer plays its own clips for spectators and lets a third of them cheer. In pose 8 a man shows exactly the `anim` he is given. The same is true for the captain.
- **`steady` 4e9 and `calm` 1 keep a man out of the engine's hands.** `enlist` and `pose(…, 'join')` clear `calm`, so set it afterwards. `hush` also takes such men out of `s.lures` every tick. Without that one broken board sent the whole crowd to have a look, at 17 ms a step instead of 2.
- **A posed man with a wound is woken by the engine in every tick.** `calm` in `court.ts` therefore sets `max` to what he has left.
- **Shots are judged two ticks after they are heard,** because the engine reports the noise before it reports what was hit. Otherwise the shot at the rope counts as any shot.
- **`court` is only what is under the courthouse roof.** With the stage in its region, everybody who walks up to her would skip act 3.
- Harvers' upstairs is not connected to the rest in `g.land`, though people can walk there. She takes `FLIGHT`, a baked way. Soldiers cannot get up there by themselves.
- The waiting room is open to the hall in the model. `structures` closes it. Three ways in: use the door for 6 s, break it, or come through its windows.
- A piece of a `course` may not sink faster than 16 m/s, or people lose it under their feet. `ring.ts` stays below 15.
- **The moment happens once, in one of two ways** (`mo/way`). 1: over the roofs. 2: the crew went straight in through the door, then the stone comes through the dome by itself, the ring falls in front of them, and mast and star stay up outside. Everything else asks `passed(c)`.
- **It waits for them.** On the platform the engine does it (`big.place`). In the rotunda 6 s, always counted from when the last one is there, and at most eight to eleven after the first. Whoever is missing then is set down with the others. If the door is opened first, it comes two seconds later.
- **From the floor of the hall one sees the ring only from within four metres of the well,** and only when it has dropped three. That is why `inHall` is so narrow down there and why the look goes to where it lands, not to where it hangs.
- **No `break` cue on a piece somebody stands on:** the engine takes it out of the world. The camera is never led by more than 34° up or down, so nothing that matters may be steeper than that.
- The mast is as wide as it is (2 m) and exactly north to south because people walk off anything narrower or slanted. Its way through the air is the area `over`; without it the director sends riders after whoever runs there.
- `last` is the star a second time. `star` goes with the mast, `last` with the planks, and they change places on the planks in one step.
- `hunt` men belong to `riders` in `court.ts`. As soon as nobody is off the ground they ride home and are taken away out of sight.
- What lasts is repeated as `now/…` every four seconds for whoever joins late. Give a new lasting thing its name in `remind`.
- `freed/square` lights the Square in the campaign. It is sent when she turns the bulb.

**Ten small situations** (`life.ts`, see docs/LIFE.md). Place · cause · what goes on · what one can do · what stays

1. **Yard behind the row** · a boy of the baggage train has his first snow · he makes a snowman and gives it a helmet, is told off and sent for wood, the officer looks round and straightens the helmet; 62 s, then a smaller one, then a third · watch; put the helmet straight oneself, and they leave as friends; shoot it off; walk up, and they send the boy away before they fight · one to three snowmen, the helmet on or beside it, and what is left of the first when they came through him.
2. **The five bar doors** · tonight every house gets its blessing and its soldiers · a priest chalks C + M + B, a clerk one stroke for each man who sleeps there; 22 s a door, then they argue at the corner · read it: the number is true; disturb them, and they run · the chalk, broken off in the middle if they were disturbed.
3. **Taproom** (the light one) · whoever finds the bean in the cake is king until midnight · the king wears a pint measure, and when he drinks, all drink; every 34 s · come in without a shot and get the piece that is always left for a stranger, it heals; shoot, and all stand up, he last · an empty tray.
4. **Roof of the Ballot** · two watches, one of them has not slept since yesterday · one sleeps, the other walks for both, with a staff and a helmet put up as a third man · go past while he is at the far end; take the bolts beside the sleeper; be seen, and he shakes him awake first · the third man, who fools nobody any more.
5. **Pavement by the Blue Dahlio** · it has snowed and the shop is his · the grocer sweeps, a soldier with long legs gets up for him, sits down again and sweeps nothing; 56 s · walk up, and he holds the door, inside is something that heals; make noise, and he is gone · three heaps of snow, an open door. Back when the names are read.
6. **Rear window over the yard** · somebody up there counts who walks below · a candle, and a hand goes round it when soldiers are on the move in the yard · read it as a warning; stand under it wounded, and a bucket comes down, twice at most; shoot it · a dark window.
7. **South side of the courthouse** · last night Walt Hanley went out of a window on eleven knotted coats and lost a shoe · nobody is there, only prints that lead one way · climb in where he climbed out; follow the prints to his bag · when his name is read, nobody has to answer: "He got out."
8. **Tree by the street** · they took Mrs. Okafor off the ladder while she hung the lights · half a tree is lit up, the reel and her cup lie there · once her window is lit, put the plug in: soldiers near it kneel for five seconds, once · a tree that burns as high as she got.
9. **East window of the waiting room** · one of the guards cannot listen to them being hungry · he carries a loaf from the fire to the window every 48 s · watch; meet him, and he leaves you the loaf (it heals), puts a finger to his lips and points at the boarded east door · once the dome is open, five seconds of work on those boards are a way round the judge. Not earlier: they would be a way round the whole evening.
10. **South steps** (the beautiful one) · one for each of the forty names · a man lights 39 candles, the wind takes them, he begins again; 75 s · walk round; run through or shoot, and it is dark; help him, and all forty burn · forty flames, and he shows the south door.

Easy to break: whoever has `calm` and `steady` is moved by `cast.ts` alone, so nobody of them may be in a group that something else wakes. A new way between two doors needs its corners in `WAYS`, the test counts steps inside things. Most of those with people in the yard and the street end with the trial or a shot near them; the traces and the candles go on.

**Four small situations at the market** (`stalls.ts`). They end with the trial, and what they leave behind stays

1. **North edge, by the street** (the light one) · whoever walks sixty miles for a hanging wants to take something holy home · a looter sells keys, a flask and one glove from a rug, two buy in turns, and the one who has bought kneels in the snow with it; 34 s a sale · stand in the queue; draw a weapon, and he throws the corners together · one thing less on the rug after every sale.
2. **Fire on the west lawn** · it is cold, and one of two pairs of boots is dry · the second man swaps them behind the first one's back, puts them back when he feels watched; 48 s · set them back yourself while they are swapped: the two shout at each other, and the sergeant has something better to do than to look at hoods for the rest of the evening · two pairs of boots, two men in socks.
3. **South end of the lawn** · somebody has to know how many there are · an old neighbour ties a knot for every man who goes by, and stops while anybody looks at her hands · stay beside her for seven seconds with your hood up: she gives you what she has (ammunition) and goes home; draw a weapon, and she is gone with it · a string with twenty-four knots in the snow.
4. **Second row, west side** (the quiet one) · a friend stood here until Tuesday · an empty folding chair with a blanket, a flask and a candle; the man beside it brushes the snow off every 40 s · ask for the flask: he pours, it heals · afterwards nobody brushes it any more, and it snows in.

**Not there yet**, of the plan and of row 10 in docs/SETPIECES.md

- The engine and its crew who shoot the stone. One hears it come, sees it burn, and sees what it does.
- Nobody is put there to stop them on the mast. Whoever hunts them already may still shoot from the street.
- Her hands on the bulb and the glove on the wrist. The scene has the bulb, the light, the sound and the look, no acted hand.
- The judge keeps his sword in his hand when he lays it down: the figure has no empty hand.

**Costs**, on the real level with one player: the trial standing 0.3 ms a step, the first four seconds of the flight 1.3 to 1.4 ms (p95 3.7, longest 5.4) and 31 KB/s, after half a minute under 1 ms. The big moment with four players: 2.7 ms on average, p95 6.8, longest 38 on one step while walls open.
