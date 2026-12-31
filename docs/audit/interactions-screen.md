# Interactions, menus and the screen

Owner of the part: branch `t3/fundamentals-interactions-menus-screen`. State of my own work: *developer tested* at most. Nothing here is verified.

## What was broken, by cause

Seen on `11e744285` with keys and pictures (`tools/play`).

| Cause | How one saw it |
|---|---|
| **Three places decided what the key does.** The prompt had its own rule (nearest prop with a word), the press another (first in a list), held work a third (whatever is in reach). | Boat instead of the bell beside it; the prompt named one thing and the key did another; held work jumped to a neighbour. |
| **Nothing could be told from scenery.** | 01, bedroom, first 30 s: five presses at desk, chair, bed, door, no answer. 11 `chase`, 0–16 s: "Any car. Go!", and no car showed that it can be used. 03, first 30 s: nothing. |
| **The prompt stood at the foot of the screen,** not at the thing, and without a word for 175 of the props. | 07: a box with E and nothing beside it, also in a fight. |
| **"Get out" was the first thing said at a wheel.** | 07, boat. |
| **A press half a step too soon counted for nothing.** | 11 `chase`: run at the car, press, stand beside it. Found after the first repair, in play. |
| **A refusal was silent.** | Locked and wrecked cars, shut doors, full cars. |
| **Held work showed no progress** except one mission's own bar, and letting go or walking off did not clearly end it. | 02 bar, 07 wedges. |
| **Health showed only as red at the rim; a crew member's state only at his name in the world.** | |
| **Menus: every choice was a stop of its own;** left and right did nothing, hover and focus lit two lines, numbers unreadable before a bright sky, no way back to the last checkpoint. | Title screen, settings, pause. |
| **Sessions of `tools/play` had neither pause nor end screen,** so nobody could see them there. | Escape: nothing. |

## What was changed

- `src/sim/offers.ts` (new) is the only place that decides. `offer()` answers for the prompt, the press and the hold. It weighs distance, direction and height of the look; what the look goes straight through is meant first; walls count; what is behind him only at arm's length; a friend in need comes before all things; what lies on a car before the car. What he has hold of stays his until he lets go. A press that finds nothing counts for another 8 ticks.
- `src/client/ui/prompts.ts` (new) draws only that: a dot on up to four usable things a few steps on (cars from 24 m), the key and a word at the thing within reach, a ring that fills for whatever is held, one word for a refusal.
- "Get out" is said when he has driven and stands, or has sat for nine seconds without setting off.
- Own health bar while hurt, crew rows (name, bar, one word), help bar at the fallen; whoever is being helped sees the same ring.
- The goal waits until the name of the mission has faded. An act without a goal of its own no longer says "Reach the marker" unasked. Mission 1 shows the marker to whoever is lost or holds Tab. Names of friends never lie on each other.
- On the deck of a boat what he faces wins, near or far, and the wheel only when he turns away. Before, the wheel under his feet won against everybody further than two metres, and in mission 7 people are taken aboard from six.
- A marker or a name that would lie on what is being said stands above it.
- Beside a car the key starts the walk to the door of the car he looks at (`board`). On the way nothing is offered, and the press that stops it does not start it again. The cross and the count of rounds follow `canUseWeaponInSeat`: none at the wheel, both beside the driver and on a horse.
- One press does one thing. Whoever gets out of a car with the key and keeps it down does not go on to work at what lies there. Tests of missions 2, 3, 4, 7, 10 and 15 that stood with their backs to a thing, or never let go, were corrected, with the reason beside them.
- `tools/play` sessions open with `person`, so pause and end screen are there as people have them (`src/client/core/game.ts`).
- Menus: up and down by line, left and right along it, one light for mouse, keys and pad, Escape goes back, "Continue" first, "Last checkpoint" in the pause (alone only), readable ground.
- After two blind players (build 213364adc): with bare hands a bottle can be thrown (`players.ts` never reached the throw without a gun, so in mission 1 it stayed in his hand); W in a vehicle that does not run says "Won't start"; B without a bag says "No bag"; Tab in the first act says "Leave the apartment" and not "Look around"; the key at a shut door that belongs to no house (a piece of the course with `hinge` still closed, or marked `shut`) says "Locked" on both halves. Mission 1 has to mark its fire doors `shut` for that; until then they are silent.
- What he has hold of goes away in the middle (broken, or finished by somebody else): that press is over until he lets go. Before, the held key went on to the next thing beside it. Pushed out of reach he keeps hold of the same thing, takes nothing else, and goes on when he is back.
- A vehicle that a mission keeps shut and that does not run says "Won't start" and not "Locked": in mission 1 he stood before his own truck, its hood up, and heard that it was locked.
- While the game is paused nothing of the play stands behind the menu: the cross, the marker and what was being said lay under the settings.
- The word of a refusal is as bright as any other and stands clear below the cross. In the first film "Locked" was there, grey on wet asphalt and on the lower tick of the cross: nobody would have read it.
- A friend on the ground is offered all round him within his reach, also behind his shoulder where the camera still shows him. Only a thing he squarely faces (20 degrees) comes first, and only when the friend lies more than 50 degrees beside the look; a car only when he lies behind. The two angles are chosen by hand, tried in the test and not yet in a fight.
- The key vanishes in the same picture as its thing. It used to fade for an eighth of a second over an empty place.
- A bottle breaks into splinters where it arrives, and a brick bounces off and stays lying there. Before, both vanished at the first touch without anything to be seen; with the sound off nobody could tell whether he had hit (two blind players).
- "Throw" is not said while everybody keeps his hands down. At the start of mission 4 it stood there, and the key did nothing.
- Wire format 16 (`way`, `far`).

## Tests that stay

| Test | Fails on |
|---|---|
| `tests/sim/offers.test.ts` | prompt and key disagreeing, a thing behind his back, things on a car, the early press, two cars, the walk to the door, the deck of a boat, the pedal of what does not run, a shut door on both halves, a held key that goes on to the neighbour, a friend beside or behind him (red on the old rule: the rifle is offered), the prompt flickering between friend and rifle |
| `src/client/combat/projectiles.test.ts` | a brick that hangs on a wall or never comes to rest |
| `tests/sim/toss.test.ts` | a throw with bare hands (red without the repair) |
| `tests/missions/use-key.test.ts` | all sixteen: from three distances and eight sides he gets the thing he looks at; nothing usable inside a wall (red: two controls, below) |
| `tests/missions/use-words.test.ts` | all sixteen: a word at everything (red until the missions give it) |
| `tests/client/menu-browser.mjs`, `tests/client/screen-browser.mjs` | menus by keys and pad; one text in the corner, names apart, rings, no "Throw" during a truce, a key that does not outlive its thing, cross in seats, marks and names above what is said. Goal and name, names, ring, and marks over what is said were undone one by one, and it turned red each time |

## Compared with others

Read as code: Valve, [baseplayer_shared.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/baseplayer_shared.cpp) `CBasePlayer::FindUseEntity` (own licence, only read, the family of engine of Left 4 Dead); Cogito, `PlayerInteractionComponent.gd` and `HoldInteraction.gd` (MIT, read in a copy, as the original address is gone); W3C radio group pattern for the menus. No code was taken over, so CREDITS.md has nothing new. bitECS is MPL-2.0 and was left alone.

| Point | There | Here now |
|---|---|---|
| What the key means | Valve: straight under the cross wins; else nearest to the line of sight, within 80 units and 37°, not behind glass | the same order; also usable to the side and at the feet, because the lens stands behind him |
| Held work | Cogito: a timer that ends with the key or with distance | the same, with half a step of tolerance |
| Reach | Valve: from the eye to the nearest point of the thing | from his feet to the middle of the thing, so high things need a wider radius from the mission. Weak. |
| Prompt | The Last of Us: a sign at the thing that turns into the button when near (from memory, not from footage) | the same idea, seen in our pictures |
| Footage of the named games | **not looked at.** That is the job of the comparing reviewer. | |

## Things without a word, for the mission teams

`says` is missing. The screen then says "Use", which says nothing. The test `tests/missions/use-words.test.ts` stays red until they are there. At most three words; articles and "Hold:" are dropped by the screen.

| Mission | Props |
|---|---|
| 01 Quiet Hours | `life/car`, `life/monitor`, `life/door`, `life/chalk`, `life/star`, `life/fire`, `life/ice`, `life/nurse`, `life/lamp`, `box` |
| 02 Toll Road | `cart/pull` |
| 03 Dine In | `take/window`, `take/cold`, `take/wall`, `take/his`, `give/window`, `give/cold`, `give/wall`, `give/his`, `warm/0`, `warm/1`, `warm/2`, `warm/3`, `stir`, `catch`, `catch2`, `sole`, `book`, `pullChain`, `speak`, `pennies`, `turnBowl`, `liftFriend`, `holdShield`, `cutCords`, `secondBowl`, `holdLight`, `taste`, `turnTin`, `cart`, `otherEnd`, `push`, `keys` |
| 04 New Year | `bars`, `mouth`, `valveA`, `valveB`, `striper`, `cannon`, `life/string`, `life/fall`, `life/shirt`, `life/hidden`, `life/scraps`, `life/bet`, `life/girth`, `life/tape`, `life/bow`, `life/lamp`, `life/blanket`, `road/lift` |
| 05 Still Water | `pipe0`, `pipe1`, `pipe2`, `shutter`, `crumbs`, `cup`, `coat`, `skiff`, `ring` |
| 06 Home Court | – |
| 07 High Water | `plank`, `save/table`, `save/rice`, `save/post`, `save/roof`, `save/drum`, `save/horse`, `save/bus`, `save/chair`, `lake/push`, `lake/tube`, `raft/hand`, `raft/plank0`, `raft/plank1`, `life/shield`, `life/rope`, `life/wedges`, `life/candles`, `life/boat`, `life/vest`, `life/bucket`, `life/cup` |
| 08 Command Performance | `applaud`, `brush`, `buy`, `sew`, `shoes`, `sever`, `sheet`, `net` |
| 09 Top Down | `cake`, `candles`, `sweeper`, `plumb`, `phone`, `cleaner`, `copier`, `shore`, `bowl`, `crate`, `load0`, `load1` |
| 10 Epiphany | – |
| 11 Last Mile | `life/shrine`, `life/dog`, `life/jury`, `life/guard`, `life/smith`, `life/mare`, `life/drum`, `life/joust`, `life/kite`, `life/light` |
| 12 Quiet Floor | `wick/desk`, `wick/kettle`, `wick/maps`, `wick/ringer`, `wick/reader`, `exam`, `strap`, `blanket`, `volume`, `gap`, `slot`, `shoes`, `mic`, `board`, `lookout`, `plug` |
| 13 Bus Loop | `nineteenth`, `card`, `pan`, `button`, `soup`, `kettle`, `mat`, `fuse`, `seat`, `case`, `timetable` |
| 14 Office Hours | – |
| 15 Open Gym | `winch`, `life/broom`, `life/tread`, `life/mare`, `life/goal`, `life/beds`, `life/wall`, `life/pane`, `life/wash`, `life/waits`, `life/lamp`, `hall/hammer`, `hall/plan`, `hall/switch`, `hall/strings` |
| 16 First Day | `life/shirts`, `life/laces`, `life/english`, `life/relief`, `life/lesson`, `life/chess`, `life/receipts`, `life/birds`, `life/dog`, `life/phones`, `life/lesson/2` |

Clumsy when read as a button: 04 `road/home` "Leave without stragglers"; 06 `wave` "Wave them over", `locker` "Take her inhaler", `balls` "Let balls go", `motor` "Fold stands out", `saint` "Talk to him", `coat` "Take her coat", `throw` "Throw it bread"; 15 `alarm` "Pull fire alarm", `horn` "Take their horn", `rope` "Cut banner down".

**Two controls that can never be used** (`tests/missions/use-key.test.ts` stays red until they are moved):

| Mission | Control | Why |
|---|---|---|
| 06 Home Court | `breaker`, "Blind them", at (572.7, -27.1, 91.6) | sits 20 cm behind a partition, no line from anywhere in its radius |
| 08 Command Performance | `coat/king`, "Change costume", at (140.9, -35.3, 273.6) | sits inside a wall |

Missions that read the key themselves, with ranges of their own, so no prompt can know of it: 03 (`ride.ts`, `kitchen.ts`, `table.ts`, `boy.ts`), 09 `siege.ts`, 11 `wagons.ts`, 13 `bridge.ts`, 14 `bench.ts`, 16 `king.ts`; `src/sim/bosses/herald.ts`, `archivist.ts`, `src/sim/plays.ts`.

## Tried, mission by mission

Each session: real keys and mouse through `tools/play`, at least two minutes of play time unless it says otherwise, the pictures looked at. Most of it was steered by a script that runs at the marker and at things nearby and gets stuck at walls, so it is messy, and it is not a person playing the mission through. Pictures one second apart say nothing about how it feels.

| Mission | Place | What I did | Seen to work | Seen to fail | Not checked |
|---|---|---|---|---|---|
| 01 Quiet Hours | bedroom, `armed`, 3:40 in all | Every piece of furniture, the pause in the film, a fight without a gun, went down, got up, went down again, the hall, the kitchen | No sign at things that do nothing; "Get up" with its ring; own health bar; goal and who is hitting him; back at the checkpoint | No marker in this mission, not even for whoever asks (repaired since) | The cables, the hood of the truck |
| 02 Toll Road | `stall`, `strip`, 3:10 in all | Ran past the pickup, to the ramp, along the houses, stood in a corner with four soldiers, went down | Mark on the pickup from 14 m; goal and marker change with the act; "Get up" | – | Pushing Walt's car, the chain, the hood |
| 03 Dine In | `kitchen`, 3:10 in all | Round the building, the drive-through, the kitchen, took a brick, held the tin and the warm pot | "Take brick"; marks at the shelf; the ring; the one he holds stays while the crowd passes | "Use" without a word (listed below) | Carrying bowls to the end |
| 04 New Year | start, 2:10 | Cut bonds, forced the door, the gate, out to the fence, badly hurt | "Cut bonds" with ring, "Force door", mark at the gate from 7 m, health bar red when low | "Reach the marker" was said unasked (repaired since) | Winch, valves, cannon |
| 05 Still Water | `coats`, 2:14 | Off the deck into the reeds and under water, back to the house, badly hurt, back at the checkpoint | Marker at the edge of the picture with the way it lies, goal again after 20 s without progress, health bar; a mark at the desk | He never got the key: he stood at the bench and was not sent round it. Reeds before the lens | Pipes, skiff, coat, ring |
| 06 Home Court | `yard`, 2:13 | Film skipped, round the building, took the horn between three soldiers, blew it where the marker said, was hurt, down, checkpoint | "Blow horn" with its key, also while he carries it; the marker moves on with each step; arc towards whoever hits him; health bar red | – | Breaker (inside a wall), stands, saint |
| 07 High Water | `lake`, 2:11 | In and out of the boat six times, from the deck and from the water, the shed, the jetty with the horse | "Get in" on deck; no prompt while he sits down; "Not without a boat." | From the deck the wheel won against people in the water (repaired since, see causes). "Use" without a word at the shed and the horse | Somebody taken aboard, seen in the picture |
| 08 Command Performance | `wardrobe`, `storm`, 2:13 | The dressing rooms, the wings, fell behind the light, got up twice, back on stage | Costume taken, the goal follows the scene, "Get up" with ring, a mark at the rope | A soldier's body was lost and made again (physics) | Costume of the king (inside a wall), net, trap |
| 09 Top Down | `roof`, `knocking`, 2:13 | Fell off the roof, up the ladder, took the radio, down through the house, went down, got up | The mark on the radio from the ladder; name of the mission, then the goal; marker on the way down; "Get up" | At the first try he fell to his death beside the ladder: the picture does not say where it is (mission) | Crate, bridge, siege |
| 10 Epiphany | `market`, 2:13 | Yard, stairs, roofs, the lane, the horse | Goal and marker, mark on the horse from 20 m, "Ride" | The metres of the marker lay on what was being said (repaired since). He climbed onto the neck of the horse instead of vaulting it (movement) | The market itself, the trial, the houses |
| 11 Last Mile | `load`, 1:28, `chase`, 0:55, and with four players from a recording, 0:30 | Loaded the cooler, opened the hood, started the engine; ran at a car, pressed too early, drove, got out; one goes down, a friend lets go once and helps again | Mark on the car, "Get in", "Get out" only after standing; "Down", "Helping", "Getting up", both rings start again after letting go | Name of the mission and goal lay on each other, the fallen one saw no ring, names lay on each other (all three repaired, seen again) | |
| 12 Quiet Floor | `candles`, `quiet`, 1:55, and `dark`, 1:01 | Yard, wall, stairs with candles, into the hall, went down between four monks, got up, went down again | "Throw" and "Bag" once with a bottle in the hand; mark on the pickup in the dark; "Get up" the first time, back at the checkpoint the second | The desk in the hall says only "Use": the mission has no word for it | Wicks, the microphone, the list upstairs |
| 13 Bus Loop | `queue`, 1:45, and `tower`, 1:02 (most of it in a corner of the hall) | From the bus into the garage, the stairs, four fights, down four times | Goal and marker, the marker goes up the stairs with him, arcs, red bar, "×" where the barrel is blocked | The second time he goes down the picture shows a wall and not him (camera). In `tower` the marker points at the garage roof straight through the wall of the hall, and the way out is another: whoever follows it stands in a corner and is beaten there | The bus, kettle, bridge |
| 14 Office Hours | `site`, 1:04, and `forge`, 1:18 | Ran to the machine shop, in, up the stairs, hurt down to 14 | Goal "Climb to the crane", the marker high up with its arrow, arcs, "×", red bar; "Free the student" and its marker, "Get up" after a fall | In `forge` the marker points at the student 145 m off, straight out over the edge of the building: whoever follows it climbs the rail and falls, twice in one minute | The crane itself, the student, everything after |
| 15 Open Gym | `ready` to `stampede`, 1:40, `ride`, 0:34, and the pause and the end | Court, hall, down once and up again, took the saddles, opened a door | "Get the saddles", then "Open the court doors" at once, "Get up", the hint about alarm and scoreboard, "Open doors", "Ride" at the horse; pause, settings, controls and back by clicking; the end offers "January 13, Old Main" and "Leave" | When he lies behind a pillar the picture shows the pillar (camera) | The horses, the alarm, the end |
| 16 First Day | `wall`, 2:10 | Yard, brazier, up to the wall, down three times | Mark on the case, "Take bottle", "Get up" when he can save himself and no key when he cannot, goal, marker, arcs, "×" | – | Ladders, the later acts |

## Faults of others, seen in passing

- **Camera.** 03 at about 11 s: the lantern post stands right before the lens. 01 bathroom: the lens goes behind the shower curtain and he cannot be seen. 01 clubhouse: when he goes down, the soldiers around him fill the picture.
- **Camera.** 05, off the boat house deck: the lens goes into the tall reeds and he cannot be seen for a moment; under water a reed lies across the picture.
- **Progression.** 10, `epiphany.test.ts:267`: alone and down for six seconds he no longer lies there, the act has begun again. Fails without this work too; the test or the shorter wait is wrong.
- **Mission 9.** Red without this work too: `top-down-crate.test.ts:47`, `top-down-way.test.ts:80`.
- **Mission 16.** "wounded, horse, king" (`tests/missions/first-day.test.ts:193`) fails on the base copy too, before any of this work. Cause not looked for.
- **Mission 4, `Below`.** "Cut bonds": his hands hang free at his sides, no cord and no sharp edge is drawn, and he does nothing while the ring fills. The key stands on his back, because its place is the wall in front of him. Either the bonds are shown and he works at them, or the control goes.
- **Movement / camera.** 01 bathroom, pressed into the corner beside the door frame: his look turns up to 60° away from the view, because the cross meets the near wall.

- **The walking map leads through thin walls that stand at an angle to its grid** (`Land.grow()`, `src/sim/land.ts`; soldiers walk by it too). A real step (`passes()`) is only tried where a neighbour is already missing or a railing of the terrain is near, so a thin panel at 45 degrees with free squares on both sides is never felt. Mission 1 `armed`: from (3541.5, -31.7, -329.5) to (3542.5, -31.7, -330.5) through a fence. Mission 13 `rain`: beside the stair at (-547.9, 9.6, 6.0) through its railing. Whoever runs that way runs against it for good. Whoever owns the ways of soldiers should treat a panel at an angle as `walled`.

## A friend on the ground, tried by hand

Mission 16, `wall`, an idle friend lying beside a case with a rifle (`tools/play start x --mission 16-first-day --act wall --query "friends=1&down=1"`). He wins against everything up to 109 degrees beside the look, also when the look goes straight at the case; and beyond that he loses against everything, although he still lies in the picture, lower right, with the camera over the shoulder: the key said "Take rifle" with the friend in plain sight. Changed since (see above); the new rule has not been played with two people yet.

## The marker showed where, and not the way

**Seen:** mission 2, the sign: the mark stays at 4 to 7 m however one walks, because the place lies behind a bare wall and the door is round the corner (blind players, repeated by hand). Mission 13 `tower`, mission 14 `forge`: through walls and over the edge of a roof. Mission 4: on a solid wall. One cause: the mark stood at the place the mission names, as the crow flies.

**Now** (`src/sim/way.ts`): the mark stands at the next door, corner or stair of the way there, on the map the soldiers walk by, and at the place itself as soon as one can simply go up to it. The metres are those he has to walk. Each player has his own. Missions change nothing and notice nothing. Where he could drop down a bank, climb something low or swim, and the way round is a good deal longer, it is the place itself. A tap on Tab shows it for four seconds. At the edge of the picture it is an arrow that points out of it.

**What it costs** (four players far apart, the target jumps; the least of three measurements of each tick, on the busy Mac; milliseconds): 

| Mission | Squares | Target jumps: worst tick | Usual: middle | Usual: worst | All four know after, at most |
|---|---|---|---|---|---|
| 02-toll-road | 65436 | 1.20 | 0.00 | 1.27 | 20 ticks |
| 05-still-water | 66346 | 0.83 | 0.00 | 0.23 | 14 ticks |
| 07-high-water | 27433 | 1.27 | 0.00 | 0.36 | 13 ticks |
| 11-last-mile | 12037 | 1.31 | 0.00 | 1.63 | 9 ticks |
| 15-open-gym | 66372 | 3.39 | 0.00 | 1.70 | one never ticks |

Before it was spread: up to 63 ms in one tick. In a car, in the water, on a deck and on the ground it is the place as before.

**Permanent tests:** `tests/sim/way.test.ts` (a house whose door is at the back: whoever runs at the place never arrives, whoever runs at the mark does; open field; two players; the wire), `tests/client/screen-browser.mjs` (mark and metres on the screen, red on the old screen).

**Tried in the simulation, not in the picture:** a runner who knows nothing goes straight at the mark, from four places behind walls in each act, 25 seconds, and steps aside when he hangs. Arrived of four, mark at the place against mark on the way:

@@WALK@@

## Weak in our own system

For experiment C (`docs/REUSE.md`, order of 31 December): which thing he means is a sum of weights set by hand (`answers()` in `src/sim/offers.ts`), and unlike things in one place have already beaten each other wrongly twice (hood and door, deck and swimmer). Reach is measured from his feet, so high things need wide radii. Sight is one ray to one point. Until the experiment has reported, nothing new of this kind is built here, faults are repaired.

@@OPEN@@
