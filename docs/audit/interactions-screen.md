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

## After the first independent review (refused, 31 December)

[The review](../evidence/review-interactions-1.md), its numbers. The hands (2) are the next piece.

| # | Cause | Changed |
|---|---|---|
| 1 | 02: the rail was drawn 1.05 m too high and 1.4 m beside the doorway, and had no body | `DOORWAY` in `places.ts`; two rails close the opening while `bar` is active, and lean on the wall afterwards; bodies in `set.json` |
| 3 | A use pushed a bag onto the ground where the mission had put it | `{ give, by, at }` in `src/sim/mission.ts`, `give()` in `players.ts`: it goes to whoever pressed. Only who has no room for cartridges finds them lying at `at`. 29 uses in 13 missions changed |
| 3 | 08: "Kill lights" was only heard while they played | heard whenever it is pressed, half a minute dark |
| 3 | 09: the lamp was drawn burning | it burns from the moment it is lit |
| 4 | Every sign had its own rule, the key had none | `src/client/ui/room.ts`: what stands at a place in the world goes above what is said, the goal, the count, health, crew and throw, and stays in the picture |
| 5 | The bar showed `done` before `bleeds` | the bar is his time, always; the ring is the help |
| 6 | Out of reach was silent | "Too far" within 0.9 m more than the reach, if he faces it; a friend from 2.45 m (96 units, as in Left 4 Dead) |
| 7 | A bag answered wherever he looked | only to who looks at it (0.6 rad) |
| 8 | 07: the goal was taken away when the wave came, not when the pin was out, and `guidance()` put the goal of the act back in the same step | an empty goal means "done": nothing is said until the next act (`src/sim/acts.ts`) |
| 9 | The same key still down counted as a tap on the next thing | a press belongs to what stood there when it began, and a word stands 0.9 s before "Hold" takes its place |
| 10 | Each page lit its first line, and the list of missions cut off the stroke before the lit one | `light()` and `pages()` in `dom.ts`: what is chosen is lit, Back returns to the line he left by |

### Does the way hold before the key opens it?

`tests/missions/ways-hold.test.ts`: walks, runs and jumps at it without the key, from both sides, then uses it and walks through.

| Mission | Use | Before the key | After it |
|---|---|---|---|
| 02 | `bar` "Lift bar" | **was open**, now two rails hold | open |
| 02 | `windlass` | holds | open after 8 s |
| 04 | `back`, `farBars`, `grilleA` and the other bars, `mouth` | holds | open; `mouth` only later in the act |
| 05 | `knock` | **was open in three ways**: by itself to whoever stood before it (the circle of the ballroom reaches out through the door), beside the leaf (the opening is 2.1 m wide, 0.8 m of it were free), and through a second opening in the same wall that nothing closed. Seen only in the picture: my test had walked straight at the door. Now a door of two leaves in each, as wide as its opening, and the test tries both over their whole width | they let him in, all four leaves swing |
| 06 | the four cells | holds | open |
| 06 | `bar` | a beam at the belt: stops who walks or runs, and he can jump over it, as it looks | **stayed shut in the simulation** and was gone in the picture: nobody had called `settle()` on the host. It is called for every mission now (`src/sim/index.ts`) | 
| 09 | `door` | holds | open |
| 10 | `waiting` | holds | open |
| 12 | `exit`, `breakIn` | holds | open |
| 15 | `gateFront` | **was open**: its leaves stand open and the bar across them had no body. Now it is as the bar of 06: stops who walks or runs, and he can jump over it. Its sign hung 2 m beside it and stands at it now | open |
| 15 | `gateCourt`, `gateEast` | holds | open |
| 16 | `bar` | holds from outside; whoever is inside has the gate behind him already | open |

**What `settle()` removes.** A wall the mission itself has brought along goes out of the world while the prop of the same name is not active, and comes back with it; nothing of the city, and nothing of a mission that has no such pair. Every screen has always done this in every mission (`src/client/stage/venues.ts`), and the host did it in 4, 5 and 7: what is new is only that the host does it in 6 and 15 too, where the picture was open and the simulation shut.

| Mission | Walls that can go (panels) |
|---|---|
| 04 | `bars`, `back`, `farBars`, `farBack`, `mouth`, `grilleA`, `grilleB`, `grilleS` (1 each, 8) |
| 05 | `bandstand` 21, `door` 2, `boards` 1, `stone` 8 (32) |
| 06 | `gateBar` 1, **new on the host** |
| 07 | `dam` 6 |
| 15 | `gateFront` 1, **new on the host** |
| 01 02 03 08 09 10 11 12 13 14 16 | none |

`tests/missions/walls-with-props.test.ts` keeps this list: a wall that is called like a prop by chance turns it red, and at the start of every act each of them stands exactly while its prop does.

Not ways, although they sound like it: 03 `breakerPin`, `pullChain`, `cutCords`, `keys`; 08 `lever`, `bolt`; 09 `bar` (a tool), `pile6`, `cleaner`, `beam`; 11 `pin`; 13 `soup`; 14 `chain`; 15 `winch`; 01 `life/door` (he holds it for others).

### Word against picture

Asked in three ways. `tools/lab/uses-seen.ts` presses each use once and plays the same moment without the press beside it: what does the stage draw otherwise, what has he got, what is only said? That covers 272 uses of 400, in all 16 missions; the other 128 become usable only later in an act or need something done first, and nothing was asked of them. By eye, in the game's own picture: some thirty, in 01 `truck`, 02 `strip`, 08, 09 `ward`, 13 `queue`, 15 `ready` and 16 `wall`. And where the tool saw nothing although the word promises something to see, in the code.

- **231 of 272** change something the stage draws, somebody who answers, or his own count. That something is drawn does not say that one notices it: that only an eye can say.
- **Untrue and repaired:** 15 "Open the doors" at doors that stand open (now "Lift the bar"); 02 `bar`, 06 `bar`, 15 `gateFront`, 05 `knock` (table above); 08 "Kill the lights"; 09 "Light the lamp"; everything one eats, drinks or takes (29 uses); 04 "Rattle bars": the first press opened them in the same step, so that they were gone in one picture and my rattling of 31 December was never seen. Now they rattle for 0.7 s (who presses again does not wait) and run aside into the wall, and so do "Force door" and "Free prisoners"; 14 "Lend a hand", where no bucket was set down; 12 "Put the light out" at the desk of the maps, where no light was ever drawn (this one the tool found; the picture then showed it hanging in the air, because no desk stands there, and gone altogether with its flame: now it stands on the floor, and stays there when it is out, as at the other four desks).
- **Nothing to see with the tool, by their names because only his hands would show it** (the next piece; the names are the reason, not each was looked at): 01 "Hold the door", "Take the bandage"; 02 "Beat the drum", "Drink the tea"; 03 "Warm your hands", "Hold the light", "Hold the line"; 04 "Bow", "Tap his chest", "Loosen the girth"; 05 "Knock" (two); 07 "Take a hot drink"; 08 "Applaud", "Sew the coat shut", "Buy a ticket"; 09 "Brace the post"; 10 "Pick up" (the telephone); 11 and 16 "Stroke the dog"; 16 "Sit down" (two).
- **The tool saw nothing, the code draws it** (not seen in the picture): 02 "Tip the pot over", 04 "Push the door", 07 "Shelter the candle", 08 "Repaint the smile" and "Make thunder", 10 "Put it straight", 15 "Send the signal" (a lantern answers after 3.4 s) and "Stop the belt" (the pilgrim gets off).
- **The tool saw nothing and nobody has looked since:** 07 "Pull him in" and "Pull them in", 08 "Open trapdoor", 09 "Pull clear", 10 "Open the door" at the waiting room. "Listen" in 10 (four) is heard, and that is what it says. The bar of 02 was seen in the picture.
- **Left by somebody else a few seconds later** (04 `life/hidden`, 06 nurse and janitor, 10 basket and bread, 13 number and soup, 14 printer, clock and fish, 15 wall and washing, 16 pupils and chess, 01 door): a bag or chest still appears on the ground there without anybody putting it down. It is their thanks and not what the key said, so it is not repaired here; it belongs to the hands as well.

## Tests that stay

| Test | Fails on |
|---|---|
| `tests/sim/offers.test.ts` | prompt and key disagreeing, a thing behind his back, things on a car, the early press, two cars, the walk to the door, the deck of a boat, the pedal of what does not run, a shut door on both halves, a held key that goes on to the neighbour, a friend beside or behind him (red on the old rule: the rifle is offered), the prompt flickering between friend and rifle |
| `src/client/combat/projectiles.test.ts` | a brick that hangs on a wall or never comes to rest |
| `tests/sim/toss.test.ts` | a throw with bare hands (red without the repair) |
| `tests/missions/use-key.test.ts` | all sixteen: from three distances and eight sides he gets the thing he looks at; nothing usable inside a wall (red: two controls, below) |
| `tests/missions/use-words.test.ts` | all sixteen: a word at everything (red until the missions give it) |
| `tests/missions/ways-hold.test.ts` | a way the key opens that is open already, or that stays shut after it (red on 02, 05, 06 and 15 before the repairs) |
| `tests/missions/given-by-hand.test.ts` | a bag or a chest that appears beside what he has just used |
| `tests/missions/walls-with-props.test.ts` | a wall that goes with a prop and is not on the list, or stands while its prop does not (red on 6 before) |
| `tests/stage/bars-04.test.ts` | bars that are gone instead of opening (red before) |
| `tests/missions/words-true.test.ts` | the lights of 08, the lamp of 09, the five candles of 12, the last pin of 07 |
| `tests/stage/sign-room.test.ts` | a sign on a word, also on one that is just fading out |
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

## Words at the things

Every thing the key can be used on now has a word of at most three (`says`), in all 16 missions; `tests/missions/use-words.test.ts` is green. The words were read off the code of each mission; what has since been compared with the picture stands under "Word against picture". The doors, fire doors and gates of mission 1 that never open answer "Locked" (`tests/missions/shut-01.test.ts`); at a gate the key used to look through between the bars.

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
| 03 Dine In | `kitchen`, 3:10 in all | Round the building, the drive-through, the kitchen, took a brick, held the tin and the warm pot | "Take brick"; marks at the shelf; the ring; the one he holds stays while the crowd passes | "Use" without a word | Carrying bowls to the end |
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

## Using things by key: is it the game or the test?

Red tests of the full run in eight missions, decided by playing, not by reading (31 December). There is no single fault behind them.

| Mission | Verdict | Cause |
|---|---|---|
| 14 bench and screen, 3 kitchen, 7 "all three out", 9 aerial, archive, bales, 16 chairs | Test | It leaned on the key from one deed to the next. One press is one deed (`grasp()`): whoever goes on holding after "Take the gun" is asked "Lay it down" on the screen and has to press again. A person reads that and does it; done so with real keys at the bench. The scripts now use `tests/fixtures/thumb.ts`, a thumb that lets go when the offer changes. No demand of a test was changed. In the bales test he also began to walk before he had hold of the bale |
| 9 cake | Game, repaired | The back of a chair, 0.94 m, stood in the one line from his chest to the plate. Now chest or eyes have to see it (`propInReach()`) |
| 6 horn | Game, repaired | It was switched off for good as soon as its guard was dead or alarmed, with "Blow their horn" still the goal. Test: "the horn hangs there for whoever has shot the man beside it". It is still off for 17 of every 38 seconds while a calm guard blows it himself |
| 2 tug | Not the key | The thieves arrive too late. The team of mission 2 has an uncommitted change that names exactly this |
| 12 `life-12.test.ts:393` | Not the key | The key part passes; Tally does not get 20 m away. Cause not looked for |
| 13 `life-13.test.ts:362` | Not the key | The case opens; red at line 368, `takeAmmo`. Cause not looked for |
| 1 `rest-01.test.ts:9` | Not the key | "an idle friend still comes along": no key involved. Cause not looked for |

**Mission 14 with keys:** `forge` (talk, answer, take, lay down), `store`, `gun` (went down alone, got up, lit the fuse), `learned`, `ending`, in three sessions started at the acts. The first act, `site` with the crane, was not played by hand. So it is not shown in one go from the first second to the last.

## The bike, and what the blind player pressed in vain in mission 9

**The bike.** "Get on" and "Get off". Whoever lies knocked off his feet, by a car, a horse, a fall or the bike, is offered nothing and sees no small marks until he stands (`p.floored` in `bound()`, `around()`, `grips()`, `refusal()`); a friend he was helping up is not helped on by somebody who lies there. Seen in mission 11: thrown off, nothing for as long as he lies, then "Get on". "Get off" is tested and not seen in the picture. A wrecked bike is offered from no side, has no mark and says "Wrecked": this was right before, the test only keeps it so. It does not depend on `hull()`.

**Mission 9, the causes that all missions share** (each with a test that is red on the old state):

| What the player met | Cause | Now |
|---|---|---|
| 0354 the lamp, tapped: nothing, and nobody says hold | The ring was the only sign, and as long as it is empty it is nearly invisible | A tap on something that wants to be held answers "Hold" for a moment, to him and to nobody who holds it anyway. The empty ring is lighter |
| 0244 down, the ring nearly full, black | His time ran on while he held the key. In a mission alone he has 3.8 seconds and needs 2: whoever began after 1.8 lost however long he held | His time stands still while he goes on holding, and the picture does not go dark. Before that the ring around the key and his own bar are the time he has left |
| 0249 cartridge chest gives nothing | It holds a share for each gun up to a limit, and said nothing when he had it all | Whoever tries the key there reads "Full", or "Empty" when he has had his share. A first-aid bag says "Not hurt". Nobody else reads anything |
| 0379 the chest is gone and he does not know what he got; it filled another gun than the one in his hand | Nothing on the screen said it | "+12" beside the count for two seconds, "+12 rifle" for another gun. Seen: 16 `hill`, "Not hurt", "+20", "+7 shotgun" |
| 0090, 0105 "Use" on robot vacuum and desk | The missions had no words. They have since the round of words: "Switch it off" and so on. That nothing much happens afterwards is the mission's, see below | |

**For the team of mission 9** (nothing changed there):

- First-aid bags and cartridge chests that are only decoration: repaired for all missions, next section.
- 0090: the sweeper, switched off, shows a dark spot and stands; the line for it ("You can leave that on.") is only said when the guard is near (`life.ts:256`).
- 0105: the desk on storey 9: after the press nothing is to be seen. Which of the things on it, the notes do not say.
- 0354: "Light lamp" at a lamp that burns already, and 0356: his hands do not go to it.
- The mark for "Reach the hospital" stands two metres before the lamp, and from the mark the lamp is not in reach yet: tried, `ward`, (136.8, -25.7, 59.3).

**Seen on the way, for the camera:** mission 16, `wall`, at (-318.9, -6.6, 40.1) with his back to the palisade: the lens hangs over him and looks down at boards for seconds while he is being struck.

## Decoration that looked like supplies

**What was broken.** What helps by itself (first-aid bag, cartridge chest, toolbox) has no key and no mark, only its look, and missions used the same three drawings as decoration. Blind player, mission 9, 0351: a third of his health, standing at a camp bed with a bag that gives nothing.

**The rule** (`PLAIN` in `src/client/stage/score.ts`, the one place every drawn thing passes): red bag with the cross, green chest with brass and red toolbox are drawn only where the note says `gives`. Everywhere else the same call draws a plain twin of the same size: canvas satchel, wooden chest, grey toolbox. A mission cannot get it wrong by forgetting something.

**Who has the real look:** every supply that lies there (`common.ts`), the cartridges thrown into the ring of 4, and in 11 the lady's first-aid bag and the smith's chest, which give when the key is pressed and are then gone.

**Decoration, all 16 missions** (from the running missions, every act; `LIST=1 ONLY=09` at the test prints it with places):

| Mission | What | Where |
|---|---|---|
| 01 | toolbox on the south stairs | (3536.4, -31.9, -270.8) |
| 01 | the nurse's bag: key "Take the bandage" while she is there, dead afterwards | (3449.3, -31.5, -344.1) |
| 03 | toolbox at the tooth-puller; toolbox at the van | (2710, -31.6, -368.7); (2688.7, -32.1, -372.6) |
| 04 | bag in the camp at the road | (1441.2, -37.2, -308.9) |
| 09 | storey 7: eight toolboxes along the walls | from (142.7, -10.9, 61.1) |
| 09 | storey 4: two chests | (139.1, -22, 64.2), (133.3, -21.2, 64.3) |
| 09 | storey 3: fourteen bags | four on the desks, two on the table, one at the surgeon's, one at the board, six along the walls |
| 09 | storey 2: eight toolboxes | from (142.5, -29, 70.6) |
| 10 | the drill on the table; toolbox at the tree | (-156.8, -25.1, 645.2); (-156.1, -26.2, 698.5) |
| 14 | toolbox at the printer | (-639.9, 4.8, 206.1) |
| 14 | chest of the three who learn to shoot: a key in one act, dead in the other five | (-632.7, 5.8, 110.4) |
| 02 05 06 07 08 11 12 13 15 16 | none | |

Gun cases were looked at and left alone: 01 `club/case` has a key, 01 `errand/case` and the one on storey 4 of 9 are open and empty.

**Permanent test:** `tests/stage/supplies-look.test.ts`. In every act of all 16 missions whatever has the real look must lie there as a supply or have a working key beside it; the viewer is put at every usable thing in turn, because small scenes are drawn only from near. Red with the old drawing in 03, 04, 09 and 10 (run), green in all 16 now. It looks at the first three seconds of each act, not at what changes later in it.

**Seen in the picture:** mission 9 `ward`, the table of the surgeon: the red bag under it among three canvas ones; real and plain side by side in the kitchen of 10 (trial row, removed again). The two toolboxes stood half behind a table there. Not seen: 1, 3, 4, and 11 with its real ones. In 10 the shelves of that kitchen carry small red boxes with a white label; from far they are red and white too.

**For the team of 14:** the key "Take the cartridges" cannot be reached. It is offered until somebody is within 6.5 m of the three in plain sight (`aim()` in `life.ts`), and the chest stands 2.4 m from them. Tried once by hand: no key at the chest.

**Everything offered, pressed once (1 January).** A script stands in front of every thing with a word, in the first act in which it is there, presses or holds, calm and again after two shots beside it, and compares with the same seconds without the press. What changes nothing is a find. Later states of the same thing are not in it, nor crews of more than one.

| Mission | Was offered and gave nothing | Now |
|---|---|---|
| 11 | "Repair the car" once the smith had fled, or with no damaged car near | only while he is there and a damaged car stands within 30 m |
| 11 | the handle of the shrine and the dog, a second time | the handle again after ten seconds, the dog after four |
| 10 | the flask once its owner had fled | it heals |
| 15 | the keeper, frightened | he goes, and his word with him |
| 03 | after a shot or the end of supper: "Help him up", "Hold the shield", "Turn the tin round", "Hold the line", "Take something", "Take the pennies", "Turn the bowl over", "Hold the light", "Taste the stew" | each scene says what can be done in it and for how long (`hands` in `03-dine-in/life.ts`); then the word goes |
| 08 | "Buy a ticket" when the seller had run, "Sew the coat shut" once they fight | the word goes with them |
| 12 | "Follow my cane" with nobody on FIVE: an order against the one of the banner | offered only while somebody is on FIVE |

Tests: `life-11.test.ts` (smith, shrine, dog), `epiphany.test.ts` (market 4), `dine-in.test.ts` ("what nobody is there for any more"), `command.test.ts` ("once they fight"). 03 and 08 were found by reading the code. The keeper of 15 and the blind man of 12 have none, and none of the seven was seen in the picture. Swept to the end: 11 and 12. In part, without a find: 1, 2, 3, 8; what stands in the `line` act of 2 could not be tried, the script gets no further than his truck. Not swept: 4, 5, 6, 7, 9, 10, 13 to 16. Their code was read instead, 5 and 6 only briefly. What to do next: finish the sweep, then the later acts of each thing.

## Faults of others, seen in passing

- **Movement.** `tests/characters/ladder-top.test.ts`, "over the edge one boot stands": 4 of 37 pictures without a boot that stands, 3 allowed. Red on `6273ff142`, with and without the repair of the ladders of 7 and 9.
- **Army.** `tests/missions/command.test.ts`, "storm goes on differently" (mission 8): `sim/breaksUp` and `sim/flank` are not in the saved game. Red on `e7b1ae6ca` too. `tests/missions/breach.test.ts` "backs away in the crush" (four players) and "where the tower throws him" are red on `7ecf8f1d2` too.
- **Playing with friends / movement.** `tests/net/together.test.ts:278` (150 ms, mission 13) is red: a correction of 0.51 m on foot, the limit is 0.5. The same number on the merged state `3cfac7bbe` without the work of this round.
- **Mission 14.** Wedged for four seconds between anvil and plasma cutter at (-653.5, -5.07, 229.5), free after a jump. "Get out" has no marker (`o.target = null`). The gun lies on the master's table before anybody has laid it down.
- **Mission 6, the chains of the scoreboard.** They have to be shot; the blind player had no round left and nothing there gives any. That is what stopped them, not the key.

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
| 15-open-gym | 66372 | 3.39 | 0.00 | 1.70 | one of the four not within the measured time |

Before it was spread: up to 63 ms in one tick. In a car, in the water, on a deck and on the ground it is the place as before.

**Permanent tests:** `tests/sim/way.test.ts` (a house whose door is at the back: whoever runs at the place never arrives, whoever runs at the mark does; open field; two players; the wire), `tests/client/screen-browser.mjs` (mark and metres on the screen, red on the old screen).

**Tried in the simulation, not in the picture:** a runner who knows nothing goes straight at the mark, from four places behind walls in each act, 25 seconds, and steps aside when he hangs. Arrived of four, mark at the place against mark on the way:

**The table of all missions is missing.** Only these were run with a fair comparison, before the last change of the rule (`2bf9af8cc`), and have to be run again:

| Mission, act | Mark at the place | Mark on the way | Places |
|---|---|---|---|
| 01 `run` | 0 | 4 | 4 |
| 01 `armed` | 3 | 3 | 4 |
| 02 `out` | 4 | 3 | 4 |
| 02 `motel` | 1 | 4 | 4 |
| 05 `coats` | 2 | 3 | 4 |
| 05 `hall` | 3 | 3 | 4 |
| 05 `ride` | 2 | 2 | 4 |
| 07 `rain` | 6 | 6 | 6 |
| 07 `drum` | 2 | 5 | 6 |
| 07 `lake` | 3 | 3 | 6 |

Whoever has not arrived either hangs or has run out of time; the runner did not tell the two apart. Mission 2 `out` is worse with the way than without, cause not looked for. In 05 `ride` he hangs in the air at (604.3, -35.7, -175.2).

**Seen in the picture:** mission 2 `strip`, followed to "Lift bar". Mission 13 `tower` with the rule before the last change only. **Not seen:** 14 `forge`, mission 1 in the apartment, a way over a stair, and nothing at all with the last change.

## Hands on the things (first piece, 1 January)

Before, nobody in the game touched what he used: the thing changed in one picture (the last bar of 06 by 6.52 m), and he stood there with his gun. Now there is one way for every use:

| Step | Where |
|---|---|
| The key works from 2 m and more, an arm is 0.6 m long: only about an eighth of the ground from which a use is offered is within reach of a hand. So whoever holds the key walks up to the thing by himself, 0.62 m from its middle. The stick, letting go, aiming, a drop and a wall end it | `src/shared/nears.ts`, `walksUp()` in `src/sim/offers.ts`, one line in `src/shared/movement.ts` (both sides of the wire, like the way to a car's door) |
| What the thing does in his hands: how it moves from 0 to 1, where one takes it, both hands or the free one | `handled()` in `src/client/stage/score.ts`, `src/client/core/uses.ts` |
| He turns to it, kneels to what is low, his gun goes to his back when it takes both hands | `turnsTo()` in `players/index.ts` |
| Hand to the place in 0.32 s, back bent if the arm is short, fist closed round it, palm within 3 cm. The thing waits for the hand, goes with it, and lets go of it when it gets too high | `Body.hands` in `motion/player.ts`, `motion/reach.ts` |

| A gun taken with one press: the free hand goes to it, and from there the gun hangs on the palm as it stands in the finished picture, until he has it | `taken()` in `score.ts`, `palm()` in `motion/player.ts`, `src/client/stage/chests.ts` |

| One press at something farther off than an arm (0.75 m): he walks up without the key being held, and it is done when he is there. At once, where he stands: with an enemy who fights within 6 m, a shot or a blow in the last two seconds, the stick elsewhere, a second press, a wall, an edge. The free hand goes to the outside of the thing | `waits()`, `arrives()` in `src/sim/offers.ts`, the event `touch`, `touch()` in `core/uses.ts` |
| The key held at something that has no handle of its own: the free hand lies on its outside until it is done | `Uses.step()` in `src/client/core/uses.ts` |
| What somebody takes goes with his hand. Missions only say that a thing is there and then that it is not, and it was gone before his hand had set out. Now whatever vanishes beside a thing whose word says that he takes it (take, pick up, carry, get, give, load, untie, put on, wear, eat, drink) waits for his hand, goes with it, and is gone when he puts it away; of a heap only the nearest hangs on the hand. What he gets where nothing vanishes (ammunition, a bandage, a cup, a bottle, a slice) is in his hand from the moment that is there, and what hangs on his back comes there only afterwards ([the cloth of 9](../evidence/review-interactions-1/after/09-cloth-taken.jpg); its reels stay on the table). One way for all missions, and nothing to write in any of them | `src/client/stage/takes.ts` |
| A gun on the ground, offered from 2 m: he walks up to it, as to everything else | `waits()`, `arrives()` in `src/sim/offers.ts` |
| Nobody falls because he holds a key: with every step the floor is looked at, 0.4 m ahead and 0.2 m to both sides. At the big drum of 07 he stood on a beam 25 cm wide, brushed against the drum, and was pushed off | `level()` in `shared/nears.ts`; `tests/sim/offers.test.ts` (red before: "over the end, 0.00"), `tests/missions/walks-up.test.ts` |

Seen in the picture of it, in 12 (the plug): he walks up, kneels, and the plug is out. Two faults belong to the kneeling pose that helping a friend uses too (movement): in the picture in which he begins to kneel the crossbow jumps from his hip to upright, and while he kneels its stock sticks out of his backpack. "Too far" is only said where he may not walk up by himself.

Done with it so far:

| Mission | Thing | Before | Now |
|---|---|---|---|
| 02 | the two lengths of railing in the doorway | 2.65 m further in one picture | hung like a gate at one jamb, they swing into the room, away from whoever pushes, and stay along the wall in there; bodies in `set.json` go with them |
| 06 | the last bar | 6.52 m further in one picture | turns about its western post and stays up; on the floor people would have walked through it wherever it lay |
| 06 | the locker | open in one picture | opens by its handle |
| 15 | the bars of the three gates | gone in one picture | stand up on one end against the wall beside the doorway, more than 2.1 m from its middle: out of the way of feet and horses, and out of the picture of whoever stands at the door or walks through |
| 16 | the bar of the stockade | 1.48 m further in one picture | out of its hooks, towards him, and from his hands to the ground before his feet. The lamp there went out in the picture in which the bar came free, so nobody saw it; now it goes down slowly, in 15 as well. If the engine breaks the gate it goes down with it, in its hooks |
| 15 | the doors of the court and the east | fell to pieces when somebody opened them | the two steel leaves of the court swing out on their hinges, the rolling door goes up: the real panels of the house with their bodies, the same on every machine (`src/shared/doors.ts`). Whoever stands before them is shoved aside. Only the horses break a door that is shut. The panes beside the front bar no longer burst when it is lifted |
| 4, 5, 8, 12, 14, 15 | switch, valves, brake, trap lever and stage wheel, switch, tap, winch of the ramp | jumped, or were gone with the press | move with the hand and stay where it leaves them (`src/client/stage/levers.ts`). The trap lever of 8 looked away from the stage, out of reach from there; switch of 4 and winch of 15 stood 1 m beside their signs |
| 6 | the light switch in the stand; the switch of the stands | both vanished, post and all, when they were used | they stay where they are in every act. The light switch has a lever of its own, which goes over with his hand and comes back when the lights are ready again. Their lamps went out at the press and left him in the dark; now they only dim |
| 8 | the ropes of the bridge and of the weight | nothing on the rail moved | he draws the wooden pin out of its hole, and the line runs; it is back in when the rope is ready again |
| 5 | the grate under the house | swung open by itself | goes with his hands if they are free. Not tested: he is in the water there |
| 06 | the gates of the four pens | burst | slide aside along the bars, with lock and chain on them; the sign hangs on the lock |
| 04 | the grilles of the tunnels | went up without him | his hands are on them, and they go up into the ceiling |
| 09 | the brake of the lift | its handle looked away from him | turned to him |
| 12 | the exit | **nothing was drawn at all**: an open doorway that stopped everybody, under a sign "Push the exit door"; the grilles of the lobby beside it the same | two leaves of steel with push bars and a lock whose lamp burns red while the alarm rings; they swing out onto the steps |
| 10 | the waiting room | **nothing was drawn but the bar**: one saw the forty sitting behind a wall of air | the wall of church pews, a door in it, and the bar that his hands lift out and lay at the foot of the wall; the door swings in |
| 09 | the jammed door on nine | **nothing was drawn but a crooked frame** | two leaves of veneer in it, which give way into his room; the bar comes off his back, he prises with it and lays it down ([picture](../evidence/review-interactions-1/after/09-door-on-nine.jpg)) |
| 16, 13 | the ladders they put up | he stood more than a metre away with his gun in his hands, and the ladder fell by itself | the mark is at the ladder's head; he walks up to it, both hands take the top rung (13: the ends of its rails), it goes out with them and then falls. What gets out of his reach he lets go of, here and everywhere ([16](../evidence/review-interactions-1/after/16-ladder-hands.jpg), [13](../evidence/review-interactions-1/after/13-ladder-hands.jpg)) |
| 06 | the two horns | taken from the post a horn hung in the air a hand's breadth beside him, and was gone as soon as it had sounded | it hangs by its strap across his pack for as long as the evening outside lasts; with the key held it comes round him into his open hand and to his lips, sounds on for a moment, and goes back (`blown` in `score.ts`, one way for whatever goes to a mouth) |
| 07 | the beam from the pile | on his shoulder in one picture, and gone in one when he shot, climbed or got in | comes up from the pile once his hand has been there; what he lets go of falls beside him and lies along the ground (`falls: true` on a note, `src/client/stage/falls.ts`; only a picture, it stops nobody) |
| 08, 05, 07 | costumes, the wet coat, the life jacket | on him with the press | on him when his hand has had it. The tree is 1.5 m tall and changes over at once. The costume he takes off the rack in 08 does not go with his hand: written, never seen on film before the freeze of Alpha 1.1, so the word is out again (`TAKEN` in `takes.ts`) |
| 05 | the wet coat after a short press from a step away | he walked up, and nobody had it: the mission asked who holds the key in that tick, and by then he had let go | whose hand arrived has it: `user()` in `content/missions/06-home-court/host.ts`, used for everything in 3, 5, 6, 7, 13 and 16 that only one of them can have. It is one line that asks `runtime.usedBy()` |
| 07 | the pile of beams | its sign stood inside the pile and did not show from two sides | 0.55 m higher |
| 07, 05 | a beam, a wet coat, for whoever has one already | "Pick up plank" stayed beside him while the beam lay on his shoulder (film of 1 January), and a press did nothing | `each` in the prop names the counter that says who has his. To him it is not offered, to his friends it is. Prompt, press and mark go by the same line (`propInReach()`) |
| all | the walk to a thing, along a pile or a table | up to two seconds of sliding | 0.4 s and 0.6 s for every metre, and then it is done from where he stands |
| 07, 09 | the mast | nothing to do | he has had both hands on the shaft before: it holds him like an edge he climbs (`mastHold`) |
| 07, 09 | going up the missions' own ladders | hands and shoes slide down the ladder all the way up: the clip climbs a metre a step and is played as 0.6 m, counted from the height of the sea | **still so in Alpha 1.1.** A repair lies on the branch `t3/fundamentals-interactions-ladders-7-9` (`8e7f99d1a`): its test `rungs.test.ts` is green, nobody has seen it on film, so it stayed out. Filmed on 2 January in the old state only (07, `dam`, from 461,-43.5,46.5): the ladder is 2.15 m high, so from halfway up his hands are above its end and close on air. The repair lays them on rungs that are not there any more, and its test climbs a ladder of 12 m and cannot see it. Next: above the last rung his hands belong on the rails and then on the edge, as in `players/ladder.ts`; a test with 2.15 m; then the films of 07 and 09 (`up11`, `roof`, from 132.907,3.64,57.372), before and after. The ladders of climbing lines (06) are `players/ladder.ts` of the movement team, another thing |
| all | guns to take | the lid opened by itself from 7 m, and chest and gun were gone together | the chest stands open and stays, empty; the gun comes up in his hand. A gun somebody dropped lies on the ground, without a chest |

The signs of `bar` in 16 and of `gateCourt` and `gateEast` in 15 stood 1.3 to 1.8 m beside their bars, so no hand could have reached them from there; they are on the bars now (16: reach 3.2 m instead of 2.6; from outside that still begins a metre later than before).

Seen on film from the side: [railing of 02](../evidence/review-interactions-1/after/02-railing-hands.jpg), the same [on both pages of two players](../evidence/review-interactions-1/after/02-railing-two-pages.jpg) at 80 ms and 1 % loss (above: who lifts it, below: his friend), [the three gates of 15](../evidence/review-interactions-1/after/15-bar-hands.jpg), [bar of 16](../evidence/review-interactions-1/after/16-bar-hands.jpg), [gun of 02](../evidence/review-interactions-1/after/02-chest-hands.jpg). Of 06: [bar](../evidence/review-interactions-1/after/06-bar-hands.jpg), [locker](../evidence/review-interactions-1/after/06-locker-hands.jpg); before: [bar](../evidence/review-interactions-1/after/06-bar.jpg).

| Test | Fails on |
|---|---|
| `src/client/characters/motion/uses.test.ts` | a thing that moves before the hand is there, a palm further than 3 cm off, a hand that jumps, an arm that reaches for what is too far, a thing let go too early that stays up |
| `tests/missions/home-court.test.ts`, "the bar of the last door" | a bar that is somewhere else in the next picture (red before: 6.52 m), on the floor or through the ceiling |
| `tests/stage/bars.test.ts` | the bars of 02, 15, 16 in the real game, key held: further than 0.32 m in the next picture, gone, through him, through a wall, out of reach of his hands, or in the dark as soon as it moves (all six red before) |
| `tests/stage/chests.test.ts` | a chest that goes with its gun, a gun that leaves before the hand is there, one that flies to somebody far away, the wrong one of two taken, a chest left behind by what rolled on |
| `tests/stage/falls.test.ts`, `tests/stage/horns-06.test.ts` (last), `uses.test.ts` (last) | a beam that vanishes, jumps, lies in the slope or over it; a horn on the wrong back or gone after it has sounded; one more than 8 cm from his lips, pointing backwards, or still there when he aims |
| `tests/stage/ladders-pushed.test.ts` | a ladder that moves before or without his hands, hands out of reach of it, or one that does not fall |
| `tests/missions/home-court.test.ts`, "a saved game goes on" | doors and gates that open a second later on the soldiers' map after loading than they did before: one of them took another step, and the same minute ended differently |
| `tests/sim/offers.test.ts`, last two | not walking up, walking on after letting go, walking against the stick or a wall for ever |
| `tests/missions/who-used.test.ts` | a friend who stands beside it gets it, or nobody; it is offered to whoever has one |
| `tests/missions/walks-up.test.ts` | a use lost by the walk, in all sixteen missions |

In the sixteen missions, held uses begun from 1.5 m on four sides: 334 tried, 235 end with the hands on the thing (within 0.77 m), 36 do not get nearer because something stands in the way or the floor is uneven, the rest stop in between or are still on their way; none loses the use. 3, 9 and 15 were given 1.2 s for it, the others 0.8 s.

Seen on film, developer tested: both doors of 15, switch of 4, switch of 12, tap of 14, winch of 15, trap lever of 8 (half hidden by a ladder). Of the brake of 5, the valve of 4 and the pin of the bridge in 8 his back hides the hand. Not seen: the stage wheel of 8, the weight of 8 and the brake of 9 in use. At the light switch of 6 his body hides the lever.

**One cause behind three of them:** what a mission brings along as `structures` is a body only. The city draws its own houses, and nobody draws these unless the stage of the mission does. `src/client/stage/pens.ts` now draws walls of any mission by name, and what is left of them when they break. Seen on film: [exit of 12 from inside](../evidence/review-interactions-1/after/12-exit-door.jpg), [from outside](../evidence/review-interactions-1/after/12-exit-door-outside.jpg), [waiting room of 10](../evidence/review-interactions-1/after/10-waiting-room.jpg).

Permanent test of every door that is opened: `tests/missions/doors.test.ts` (6, 9, 10, 12, 15): it stays whole, moves without a jump, goes through no wall, hurts nobody, and he can walk through. In 9 the first leaves stood out into the room and the guard could not get out past them (`top-down-way.test.ts`, "with the bar"); they fly back against the wall now.

Weak: Whoever has an empty gun in his hands gets the new one into them at the press, without reaching for it. If somebody stands inside the dining room of 02 and lifts the railing, it swings towards him. At the bar most of its way happens after he has let go. The gun comes back into his hands within four pictures, up to 17 cm in one (`mover/arms.ts`, also at a truce): for the owner of movement. Two players who hold the same bar at the same moment were not seen: the first in the list has his hands on it, the other stands beside it. A gun he takes ends beside the one in his hands and is gone there: what is slung on his back is drawn nowhere in the game.

## Weak in our own system

For experiment C (`docs/REUSE.md`, order of 31 December): which thing he means is a sum of weights set by hand (`answers()` in `src/sim/offers.ts`), and unlike things in one place have already beaten each other wrongly twice (hood and door, deck and swimmer). Reach is measured from his feet, so high things need wide radii. Sight is one ray to one point. Until the experiment has reported, nothing new of this kind is built here, faults are repaired.

## Not checked, or still open

- Red before this work as well, with the same values on `353cabc18`: `life-14` "the fish: lend a hand" (one of the men from inside is 29 m away), `top-down-way` "the bales" (`load1 is at 1,3`) and "the lift with 4" (4 instead of 3), `life-13` "9 luggage". They belong to the teams of 14, 9 and 13.
- `life-16` "on foot, quad": of its six places five are reached on both states, and `english` on neither (asked one by one, the search for a way is not done after a minute; whole, it ends in "Map maximum size exceeded"). Red before this work too; it belongs to the team of 16 or to the walking map.
- Seen in the picture on 1 January, after the repair ([after](../evidence/review-interactions-1/after)): `04-bars` rattle and run aside; `05-crossbow` clear of what is said and of the count; `05-doors`; `06-bar` lifted, the way is free (that it jumped to the floor is repaired, see the hands); `08-costume` (left the sign, right what is said after it. Both in the same moment did not happen there again; `05-crossbow` shows the same rule); `12-light` out, and the lamp stays; `14-bucket` half hidden by his arm, and a first aid bag appears beside the buckets out of nothing.
- Not seen: the second and third door of 4 ("Force door", "Free prisoners") running aside; they go by the same lines as the bars.
- The marks at a bike that lies there still take the standing outline, until `hull()` takes `shapeOf(v)` (the driving helper).
- The horn of 6, seen on film on 1 January from behind, from the side and running: from the post to his back, round his side to his mouth, and back, outside the pack. Its strap is stiff and stands in the air while he blows.
- The beam of 7 on his shoulder while he aims: both hands are on the gun and none on the beam. He drops it with the first shot.
- The marker as above: table, films, cost since the last change.
- A film of a player who goes down alone and cannot get up. The one who can: `reports/screen/get-up-alone-14.mp4` (not in the repository), one who begins late: `time-left-16.mp4`, the horn of 6: `horn-06.mp4`.
- In a car the mark still stands at the place, also behind walls.
- At the wheel the first thing offered is getting out again. A bare fist gives no sign whether it hit.
- The door of the locked house and the door with the crash bar in mission 1, seen in the picture; the marker and the cables there; mission 7 by hand; the horses of mission 15; a second full session in 13.
- The rule about a friend on the ground, with two real people.
- "Locked", "Full", "Empty" and "Get off", in the picture.
