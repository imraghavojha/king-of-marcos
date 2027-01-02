# Ways: shut doors, and the mark

For whoever looks after `src/sim/land.ts`, `errands.ts` and `way.ts`. Developer tested, nobody independent has looked at it. Counted with [tools/lab/ways.ts](../../tools/lab/ways.ts), one seed each.

## What was broken
| | How one sees it | Cause |
|---|---|---|
| 1 | Whoever of the story is sent through a shut door runs on the spot before it and sinks through; the mark points at the goal behind a locked door | The map asked the columns of the town, and those know no piece of a course: no hinged door, no gate, no fallen board. Nor did anybody tell it when one opened |
| 2 | One mark for all: whoever was left behind in 1 was shown the road and not the car | One way was worked out for the whole team |
| 3 | Beside stairs and walls the mark jumps to and fro, and he runs to and fro with it (6, [631.5, -36.1, 88.5]) | A field is filled from the goal, and everybody walks along it the other way. In 6, 8,450 of 196,626 steps exist in one direction only. Soldiers took them too |
| 4 | He runs against the end of a wall for good (6, [583.5, -36.1, 89.8], [580.1, -36.1, 89.2]) | A step between two squares was tried with 0.13 m, a man is 0.3. And the mark was worked out from the middle of his square, not from where he stands |
| 5 | The mark stands behind a wall (6, [599.4, -36.1, 66.9]) | "Far off in the open the place itself is shown" held under a roof too, as long as no wall stood within nine metres |
| 6 | The far goal and the next corner take turns with every step (8, [86.3, -35.1, 267.7]: 14 starts) | The far goal was shown as soon as the next metres were free |
| 7 | He is led to the one spot of a plank where he cannot get up (5, [875.5, -38.7, -534.4]) | Soldiers climb 47 cm, a player 41 without a jump |
| 8 | He steps to and fro in the yard of 10 ([-203, -24.3, 674]) and below the court ([-176, -25.4, 696]) | Came with the net of 25 cm: halfway round, the squares called him back |

## What was done
- **The map knows shut doors** (`gates` in `land.ts`). A step that only a movable piece bars is kept apart. It is no way, but the map knows where it would lead, and asks again when the piece swings, breaks or is moved (`openPiece` in `heave.ts`, `remap` in `acts.ts` after a checkpoint). Doors that never open (`shut` in the course) are walls.
- **Shut is shut for everybody.** Soldiers go on breaking doors and windows of houses as before (`ways.ts`, `breakIn`); they do not open doors of a course.
- **Where a group comes in** (`continuity.ts`): only from where one can walk to a player, and by a door from its far side. My first version refused a place for one slanted step that is there in one direction only, and the crew of 7 came from 118 m and was sent home after twelve seconds as "too far away". Now neither: who still comes nearer has lost nobody (`settle` in `population.ts`). `ways-in.test.ts` asks for both.
- **Whoever is sent and finds no way** goes to the door that bars it, or as near as he gets, and waits. He asks again when the map has changed (`errands.ts`, `short`). Nobody goes through anything.
- **The mark** leads each player by himself, round the door if there is a way, else to the door, else to the nearest place. A mission may give each player a place of his own (`Act.mark`; used in 1, `drive`: to the sedan).
- **The mark tries its next three metres with the player's own body**: his width, his height, the step he can take, from where he really stands. If nothing wide fits, it looks on a net of 25 cm, and stays on it until his next five steps lie straight before him. Whoever is led by a corner sees the far goal again only when the whole line is free, up to 60 m.
- **A step of the map is tried with 0.3 m**, in its middle, up to 30 cm beside it, or in a bend (without the bend the gap past the cloth in the cellar of 9 was shut, and with it a whole stair), as decided in [REUSE](../REUSE.md).

## Count: whoever does nothing but run at the mark
Every act begins, and from sixteen places he sprints at the mark. No jump, no step aside. Nobody else is about, because the world stands still in this count. *Stands*: no nearer for four seconds. *Late*: still on his way after 90 s.

| Mission | Starts | Arrive before (`132f1ab08`) | Arrive now (`aa4be6ad5`) | Now: stands | no way known | late |
|---|---|---|---|---|---|---|
| 1 | 64 | 39 | 48 | 1 | 5 | 10 |
| 2 | 144 | 135 | 140 | 1 | 0 | 3 |
| 3 | 128 | 124 | 127 | 0 | 1 | 0 |
| 4 | 80 | 67 | 80 | 0 | 0 | 0 |
| 5 | 176 | 96 | 99 | 25 | 24 | 28 |
| 6 | 176 | 118 | 176 | 0 | 0 | 0 |
| 7 | 144 | 99 | 107 | 25 | 7 | 5 |
| 8 | 112 | 73 | 108 | 4 | 0 | 0 |
| 9 | 185 | 176 | 181 | 3 | 1 | 0 |
| 10 | 208 | 156 | 199 | 9 | 0 | 0 |
| 11 | 128 | 98 | 109 | 4 | 15 | 0 |
| 12 | 96 | 65 | 79 | 17 | 0 | 0 |
| 13 | 64 | 49 | 60 | 3 | 0 | 1 |
| 14 | 79 | 65 | 68 | 11 | 0 | 0 |
| 15 | 94 | 74 | 88 | 0 | 0 | 6 |
| 16 | 79 | 52 | 77 | 1 | 0 | 1 |
| **All** | **1957** | **1486** | **1746** | **104** | **53** | **54** |

A start that does not arrive is not always the mark's fault: some places lie across water or a climb (5 `reeds`, 7 `horse`), and there the map ends.

## Count: people of the story
Whole games by the bot, one player, seed 1. *Sent through*: orders whose way leads through something solid at that moment. *Waits*: ticks in which somebody on his way was held up for more than a second.

| Mission | Sent through | now | Ticks in something solid | now | Waits | now | Seconds with the mark behind something | now | The bot's game | now |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 17 of 125 | 2 of 120 | 21 | 69 | 2414 | 0 | 17 of 191 | 4 of 170 | 6.2 min | 6.0 min |
| 2 | 0 of 19 | 0 of 29 | 0 | 0 | 0 | 0 | 47 of 412 | 49 of 411 | 15.3 min | 15.7 min |
| 6 | 3 of 63 | 1 of 72 | 0 | 0 | 0 | 0 | 212 of 917 | 82 of 622 | not finished in 16.0 (`roof`) | 11.1 min |
| 7 | 0 of 2 | 0 of 2 | 37 | 34 | 0 | 0 | 112 of 425 | 79 of 431 | not finished in 16.0 (`drift`) | 13.2 min |
| 8 | 5 of 15 | 4 of 15 | 280 | 282 | 0 | 0 | 48 of 580 | 10 of 453 | 12.5 min | 10.9 min |
| 9 | ? | 2 of 8 | 1047 | 464 | 0 | 0 | 86 of 656 | 63 of 692 | 13.5 min | 14.2 min |
| 10 | 1 of 151 | 1 of 150 | 0 | 2 | 0 | 0 | 161 of 771 | 49 of 768 | 12.9 min | 12.9 min |
| 12 | 0 of 12 | 0 of 12 | 3 | 4 | 1504 | 0 | 52 of 372 | 16 of 537 | 6.2 min | 9.1 min |
| 14 | 2 of 2 | 2 of 4 | 0 | 0 | 0 | 0 | 398 of 940 | 61 of 513 | not finished in 16.0 (`store`) | 8.9 min |

`?`: orders were not counted yet when that game was played. Now: `b11f694e5`. 3, 4, 5, 11, 13, 15 and 16 were counted only before, and there nobody stood in anything solid. One game each, and a bot that loses its way plays another game: single numbers say little, the whole column says something. **What is left:** in 1, 7 and 8 people stand in the car or boat that picks them up. In 9 the sister stands in the car and the guard, hiding, in a wall ([134.2, -22, 51.9], [143.6, -12.9, 51.7]); somebody who hides is put there and does not walk: owner of 9. The orders that still lead through something solid cross a curtain that gives way (1), or an edge or low wall he steps over (8, 9, 10); two in 14 go through wall 37/1719 at [-622.2, -5.5, 217.8] and one in 9 through a partition at [153.7, -3.7, 54.9]: not looked into.

## Two hands on one man
**Broken:** the army and a mission moved the same man in the same step. He ran from the players while the mission walked him off the stage (8), a noise called him back to where the mission had just walked him from (3), dogs pulled against their chain with every step (4).
**Now** ([hand.ts](../../src/sim/hand.ts)): whom a mission's own code has walked in the last step is not moved by lures, flight, herds, jobs, answers, rounds of the population or his own legs in a fight. It lets go by no longer walking him, and the army has him again with the next step. He aims, strikes and defends himself as ever. Three limits, each from a test that turned red: under 2 cm is a nudge and no walk; over a metre he is put somewhere; a fighter who is moved only now and then is *corrected* (a chain, the edge of a raft) and keeps his own steps. `actTick` also holds the army's squad rounds, which do not count as the mission's. The local line in `08/wardrobe.ts` is gone; 3 had none any more.

**Count**, whole games of the bot, seed 1, one player ([two-hands.ts](../../tools/lab/two-hands.ts)): steps in which both moved one man / in how many of them they pulled apart.

| Mission | before | now | Mission | before | now |
|---|---|---|---|---|---|
| 1 | 5 / 1 | 2 / 0 | 9 | 65 / 58 | 51 / 45 |
| 2 | 0 | 0 | 10 | 0 | 0 |
| 3 | 1319 / 1115 | 174 / 35 | 11 | 524 / 493 | 186 / 44 |
| 4 | 7025 / 7008 | 249 / 235 | 12 | 762 / 762 | 3 / 3 |
| 5 | 3 / 1 | 3 / 1 | 13 | 0 | 0 |
| 6 | 109 / 59 | 109 / 59 | 14 | 457 / 364 | 10 / 8 |
| 7 | 30139 / 29335 | 29041 / 29021 | 15 | 597 / 0 | 0 |
| 8 | 2938 / 2582 | 1000 / 970 | 16 | 6166 / 3384 | 998 / 862 |
| | | | **Without 7** | **19970 / 15827** | **2785 / 2262** |

One game each, and after the first difference another game is played. 2 (`out`) and 5 (`lake`) did not end within 20 minutes, in both states alike. **What is left** is nearly all fighters who are corrected. 7 is one group: the men at the lake (`holdouts`, `lake.ts`) fight, walk towards the players and are set back to their place in every step, 28,500 times. Nobody is torn to and fro by it, but the army should know their edge: owner of 7.

## Up from a seat
**Broken:** he was let go as soon as his middle was out of the chair with 24 cm of room, and every step asks for 28: the man with the toothache of 3 stood at its edge for 26 s. Asked of every seat, more came to light:
| | How one sees it | Cause |
|---|---|---|
| 1 | He stands before a chair and sways (13, the chairs at the bus loop) | He looked for what is in his way half a metre up, over every seat, and along a line, without his shoulders: a step to the left, one to the right, for ever |
| 2 | He never gets up from a crate (4, 3) | Getting up asked from 3 cm over the floor, the step from the floor: a crate of 43 cm was in the way of one and not of the other. And whoever had his goal under any table was not helped up |
| 3 | He gets up into a gap between chairs and stays there (9) | Any side on which he could stand would do |
| 4 | Between chairs he goes to and fro (9, 13) | The map has squares of a metre. Each new plan began at another one |

**Now:** he is helped on until he has the room his next step asks for, away from a table, a wall or a post as well, and to a side from which it goes on (`offSeat` in `stage-set.ts`). The straight way must have room for his shoulders for six metres, else he takes the way round (`stepTo` in `lure.ts`). Where the squares are too coarse, the next two and a half metres are looked at once on a net of 25 cm, then of 12 ([fine.ts](../../src/sim/fine.ts)); he remembers the place and goes there. Whoever a mission leads does the same, and goes along an edge and not over its corner (`tread.ts`).
**Proof:** `getting-up.test.ts` asks every seat and low crate of all missions that stands where somebody can sit, to eight sides, by both ways of walking: out of it, and half a metre further within the next second. 103 seats, 1,164 ways up, 4 wrong (before the repair 252 of 828 in 9 alone, 56 of 108 in 13). Developer tested; no film yet. 15 more stand so close to a wall or in such a stack that nobody can sit there, 28 never stood in the act that was asked.
**Left, and red in the test:** 9 `room11/17` (freely, to two sides: 20 cm further after a second) and `room9/8` (led, to one side: he brushes two chairs in turn and stays), 14 `life/wait/chair2` (led, to one side: 32 cm; alone in the trace he walks on). Mine, not looked into further.
**Changed in tests of others, please let somebody else look:** `water-drift.test.ts`, "run the boat into them": whoever flees into the river stood in her lane by chance, and she lost her way over three of them before she came to the pontoon. The lane is cleared now.

## A man with a place in a band
**Broken:** a plan gives a man a place by arithmetic, and he walked straight at it. Head on before a fire basket he stood for good, and after 24 ticks "this one will do", 13 m short of it. 7, `dam`, seed 5, the player at 480/70: the engineer of the repair crew at 481.2/121.6.
**Now** ([rank.ts](../../src/sim/rank.ts)): every sixth tick he looks five metres ahead with his own body (walls, steps, edges, deep water). Something in the way: the map's way round, between close things the fine net. A place the map does not know (the crown of the dam is a piece that will break) he feels his way to. Closer than four metres he only takes a short way round, or he leaves the formation for a place behind a wall. Who finds none stands, says so (`Band.cannot`) and asks again after two seconds; `abreast()` goes on without him.
**Proof:** [rank.test.ts](../../tests/sim/rank.test.ts), six; "a house across his line" and "a closed room" are red without it (7.5 to 10 m off). `water.test.ts`: the crew drives the wedge back in after 57 s, also after a save. 135 tests of the groups.
**Two causes that were not this one:** "one that is half out" (7) put the player into the fire basket, solid since 31 December: he now stands before it, like everybody who works there. Somebody else should look at that change. The drum of 6 (`home-court` "each pen has") starts 31 or 82 m away, as chance has it, and then waited ten seconds in order behind the wall of the lobby for somebody who had never seen it: a band now only waits round a corner for somebody it has met (`met` in `groups/ground.ts`).
**Left:** an engineer who still comes by the ordinary way hacks at the shed at 480.3/147.5 and its wall falls on him (7, seeds 5 and 6, in half of the crews). Older than this.

## On an errand
**Broken, 2, `batteries` and `fare`, from 488 to 658 s:** Ines ran on the spot into the parked sedan at 2391/-359.4, up to 0.83 m inside. Whoever got a new way round a parked car went on counting the metres of the old one: he was soon past its end, was held to have arrived, and began the next errand in the sedan. The new way now begins at its beginning (`past` in `src/sim/errands.ts`).
**Broken, everywhere:** whoever was on an errand stood at the height his route was drawn at: in the floor of a piece that had risen, in the air over one that had sunk. The height now comes from the floor under his own feet (`errandTick`).
**Proof:** `ines-02.test.ts` 5 of 5, its `:52` was red. `tests/sim/errand-floor.test.ts`, three; the risen platform is red without the repair. 74 other tests around errands. No whole game of the bot since, and no film.

## Doors that a skipped act leaves open
**Broken, 9, 10, 12, only for whoever begins a later act directly:** the jammed door on nine, the waiting room and the exit stood shut in every act after the one that opens them. Each of these acts now leaves its door open in `settle`. Measured at the start of all 29 acts and after "Continue": shut up to that act, open after it, and a person gets through. `walls-with-props.test.ts` knows all three.

## Seats of the travellers' cars (2)
**Broken, 2, `gate`:** when the gate fell while one of them was still on his way to the car, all of them were taken off the road at once, before his eyes. The convoy now waits for the last one whom somebody can see, at most 46 s (`convoy` in `road.ts`; `seats-02.test.ts`, red without it: gone at 10 m).
**Broken:** the ten sat in their two cars only while a player was within 60 m of them: whoever left a car behind saw it empty itself (`gate`, `out`, `motel`). Out of a wreck all four were gone in one step.
**Now** (`toll-board.ts`, `wrecks` in `road.ts`): they stay to 95 m. Out of a wreck they climb and run, back along the road while the gate stands, else on to the motel.
**Proof:** `tests/stage/toll-seats-02.test.ts`, four, all red without it. No whole game of the bot and no film yet.

## Two faults of mine, in `db1962b14` and repaired after it
- **14, room 2203:** a shot, and the two with the professor no longer fetched their crossbows: they stood in the door for six seconds. It lies aslant between the squares of the map, they saw their place, only a shoulder caught, and since the repair of the seats the map then led them back into the room. Where the map would send him a long way round and his place is in sight, he now looks on the fine net first (`stepTo` in `lure.ts`). `life-14.test.ts:374` green again, the seats still 4 wrong of 1,164.
- **6, `board`:** my box of cartridges on the walkway could be reached from six sides, eight are asked. It lies on the landing now. `home-court.test.ts:1644`.

## The cart of 2, the door of 10
- **2:** the two at the other end of the cart started up to 90 m away: with seeds 1 and 6 of fifteen the cart was home before them, and the seed of the tests tipped with every merge. A mission can now say how close its quick ones start (`quick` in `send`, metres). Seventeen seeds: they pull after 10 to 13 s. `tug.test.ts`, one new test with the two seeds, red without it.
- **10:** a third soldier who squeezed past shoved the man at the door into his friend, without my commits as well. Whoever a mission stands at his work now keeps his place (`atWork` in `authority.ts`), as whoever sits or kneels did already. `tests/sim/at-work.test.ts` (0.50 m without it), `epiphany-door.test.ts:9`. The price: where only one fits through, somebody at work blocks the passage.

## Over a rail, and round a flight of steps
- **2, the new road:** whoever fled aslant along the railing climbed over it onto 14 cm of planks nine metres up, and stood in the rail (act `out`, 60 s: seed 1 15 ticks, seed 2 132). Nobody climbs over any more where the strip between rail and edge is narrower than half a metre, or where the fall kills (`noRoom` in `src/sim/army.ts`). Seeds 1 to 3: nobody. Where there is room he still climbs. `tests/sim/climb-stopped.test.ts`.
- **10, the chalked door:** in flight the priest and the quartermaster ran on the spot against the side of the front steps and shut the door of the saloon, so its light did not come back. Without my commits they came free by luck. Whoever goes away (`leave` in `cast.ts`, for 4, 10, 13, 14, 15, 16) and does not get on now takes the way of the map. `epiphany.test.ts`, a new test beside `:233`.

## Somebody waits for the man in front of him
- **6, the drum in the south hall:** four stood in the front door for good, each waiting for the next (`recovery.ts`, the order on a narrow way). Nobody waits longer than three seconds there now. It was so without my commits. The test of the drum in `home-court.test.ts` was red, now green. For all missions.
- **Whoever stands where the map has no square yet** (something has just opened) gets four seconds until the map has grown there, and only then counts as somebody without a way (`waits` in `src/sim/errands.ts`).

## Mission 6, what the blind player found
| Found | What was behind it | Now |
|---|---|---|
| 150 s to find the way back in, the mark points through walls | the old map did not know doors | every start but one of 160 arrives, with the new gates |
| The chain hangs where no door stands | the gates never had leaves | two real gates of two leaves each, `gates.ts`. They stand open, one shuts them and puts chain or weights before them, they hold the first attack, the second forces them |
| A fence flies apart when unlocked, its lock stays in the air; the lock is drawn when the gate is smashed | the pens were broken instead of opened | the gate slides, the lock goes with it |
| The scoreboard falls by itself while its chain is marked | all four cables went on one clock | each waits up to 15 s for a shot, `HOLDS` in `board.ts` |
| "Hold out until zero" with its clock on the fallen board | there was no other clock | both clocks over the baskets count the seconds, readable from the stands and the court |
| 50 s at the horn without an answer; whoever fell had lost it | the goal never changed, and no point to go on from was kept | repaired before (`c51ca9ad1`), three tests |
| 100 to 240 s without bullets | not found again: with every gun empty he has some after 2 to 33 s in nine acts when he follows the mark, by the shared rules (`ease.ts`, `salvage.ts`). Whoever stands still where nobody attacks gets none, as meant | nothing changed |
| After the last merge, by the tests | the creak of the four pen gates woke the guards at the porch: whoever began at the star from a save was struck there after the horn. The dog was tied 1.3 m behind the gate one chains: one key for two things | the porch is at peace at the star like the men round the fires (`roof.ts`), the dog's post stands 1.6 m further out (`life.ts`) |
| Found by me on the way | | the switch blinds only if somebody stands there; the phones are in the hands; the rope of the banner hangs in one piece; whoever begins at a later act finds the pens open and their people on the way |

The leaves of the south gate hang clear of the steel handles of the stand, and the weights slide over one after the other instead of being there at once. The first goes the furthest, so none passes through another.

**Films:** `reports/pens-06/gate-slides.mp4`, `reports/clock-06/counts.mp4`, `reports/gates-06/chain.mp4`, `weights.mp4`, `banner-rope.jpg`, `dog-post.jpg`. **Tests:** "a gate one has shut is shut…", the cables and the pens in `home-court.test.ts`.
**Changed in old tests, for somebody else to check:** the window of "brake holds" is longer by twice `HOLDS`, because the cables hang longer; two lines at zero come in the other order, because the word not to wake them has to come first. "The box in the lobby" draws the people before the stage, as the game does, and asks that each phone lies within 0.6 m of a drawn person: in hands now, no longer on a table.
**Not repaired, somebody else's:** one bullet of a pistol (58) fells every wooden partition (55) and table, two fell four metres of drywall, in all missions. In the closing film the camera flies backwards through walls and the same shot comes back 0.7 s after the fade: `compose.ts`, `ending()`.

## A way for his body, not for a soldier's
The map takes what soldiers climb, 47 cm, and looks at one point of the ground per square. A player steps 41 and is 62 cm wide.
- **Steps too high for him** cost the mark 20 m of way (`hops` in `Field`, `hop` in `Land`): round if there is a way round, over it only if not. Soldiers are not touched. In 6, `yard`, he was sent over the foot of the stairs beside a door post, 50 cm beside the chest with the phones, and ran on the spot there (the blind player as well).
- **Grooves narrower than he is:** in 14, `site`, half a metre between two slabs. The boxes of the town let shoulders pass over a slab, the engine does not. Where an edge stands at his shoulder the mark now asks the engine (`squeezes` in `way.ts`), for the next three metres.
- **Counted again** (starts that arrive, of 16 each): 6: all ten acts but `dark` (15); 14: `site` 9, now 10 and two more still on their way after 90 s; the other four starts stand in a house nobody can get into. 2 `out`: 16. 10: 16 in seven acts, `market` 11, `houses` and `wire` 14. The rest of the missions was not counted again.
- `tests/missions/marks.test.ts`, two new tests, both red without it. **Cost:** the question for the mark, median and 99 % as before within the noise of a full Mac; the worst one of 1,500 from places far apart rose from 4 to 6 ms to 12 to 50, when the engine has to lay out walls where nobody has been. Not measured in a running game.

## What it costs
| Mission 6 | before | now |
|---|---|---|
| Building the map | 450 to 780 ms | 750 to 1,100 ms |
| One question for the mark: median, 99 %, worst | 0.01, 0.33, 7.8 ms | 0.04, 1.3, 9.3 ms |

Measured on a busy Mac, in turns, three builds each. The width of the body is what costs.

## Why not somebody else's
Order of 31 December: existing solutions first. Recast and navcat were tried in the game the same day ([experiment D](reuse-navigation.md)), and that settles the map: a wall that breaks costs a navmesh 22 to 141 ms, ours 1.7 to 3.9. A door that opens is the same kind of change. **Taken from Recast** (zlib) is how it treats doors: a polygon keeps its place in the mesh and gets a flag, each search says which flags it may cross (`dtQueryFilter`, `setPolyFlags`), and a search that does not arrive gives the way to the nearest place it reached. Ours does the same with `gates`, a search with and one without them, and `toward`. Unity's NavMeshObstacle cuts a hole instead: then nobody knows that a door is there, and the mark cannot lead to it. Valve's pages refused to be read and Unreal's page on Smart Links came empty, so nothing is said about them.
What a navmesh would do better is the last metre: on slanted stairs our squares of one metre are too coarse. The net of 25 cm round the player makes up for it, for the mark only.

## Still broken, and whose
- **5, steps to the lake house, [853.2, -34.7, -540.1] (stage or walking, team of 1 5 9 13):** he stops about 60 cm below the porch, walking and sprinting, from two places straight at it, and it was so before. At a sprint a jump takes him up, at a walk not even that. So no start in `shore`, `coats` and `hall` arrives that comes from outside.
- **6, [636.5, -36.6, 41.5]:** a kerb of 46 cm. Soldiers take it, a player has to jump.
- **14, [-691.4, 14.0, 211.9]:** four starts stand in a house with every door shut. Nobody gets into it from the start of the act either. Nothing to repair.
- **14, [-781.3, 17.2, 105.2], two starts of `gun` and `learned`; [-693.6, 8.7, 154.2], two of `store`, at a post.** Not looked into.
- **10, `market`, [-212.9, -24.8, 701.8]:** the mark expects that he climbs the low wall, the way round it is long. **7, `bed`:** the same with the bank before the dam.
- Soldiers still go along the squares and not with their own bodies. Two sides in one door: nobody gives way.
- Detours that missions carry because of the old map were left alone: `ROUND` in `06-home-court/lead.ts` and `10-epiphany/door.ts`, `detour` in `01-quiet-hours/guide.ts`. Each has to go with its own count.

**The largest groups that do not arrive, from the last count** (not looked into unless it says so above):
- 1: fifteen starts of one act end at [3362, -32, -295], where the map knows no way on or they walk about there (team of 1 5 9 13).
- 5: ten end at the edge [711.8, -40, -248.6], the way goes through water; nine walk about at [722.6, -39.2, -464.1].
- 7: eleven stand at wall 7384/17, [473, -40.3, 154.3], with the mark five metres above them.
- 10: five stand before a low wall or an edge with the mark straight ahead: the mark expects a jump there. Mine.
- 11: fifteen have no way at [-1037.7, 20.2, 60.6]. 12: ten stand at walls of building 26 with the mark 14 m behind.
- The mark goes by what soldiers can climb (47 cm), a player takes 41 without a jump.

## What proves it
`tests/sim/shut-doors.test.ts` (5) and `tests/missions/marks.test.ts` (5: two places in 6, one each in 9, 10, 15). Each was red on the state that had the fault: 6 and the doors before the repair, 9 and 10 on `b7c77d77e`, 15 on `b11f694e5`, the last two states being my own. The yard of 10 has no test: whether he is caught there is chance. `tests/sim/way.test.ts` 6 of 6, `tests/sim/land-railings.test.ts`: no way over a railing in 10.
**Film, the real game, same start and same keys** (he turns to the mark twice a second and runs): `reports/ways/06-keys-cheek-before.mp4` (build `132f1ab08`: nine seconds at the plank wall under the stands, 19 to 21 m from the goal all the time) and `06-keys-cheek-after.mp4` (`eb38d6f84` and the map's faster look: round its end, from 33 m to 5). `reports/ways/02-walt-cart.mp4` (`b11f694e5` and later): Walt takes the battery cart and pulls it past the player. Not filmed: somebody of the story before a shut door, two players with different marks, 1 with the sedan.
**26 test files about ways, doors, guides and lanes, on `fc4db0351`:** 187 tests pass, eight are red, and the same eight were red on `132f1ab08`: `epiphany-door` (1), `ines-02` (1), `under-walk-16` (1), `top-down-way` (2: the bales, the lift with four), `way-14` (3, one fewer than before). Around the two repairs in 2 and 6: `tug` 8 of 8, the nineteen of `home-court` about horn, keys and gates all green. **Not run:** the whole suite, and every mission's own tests beyond these; the map is asked by everybody, so that run is the lead's.
Each start and person by name: `reports/ways/counts/` (`before-NN`, `after-NN`, `people-…`).

**The trees:** every count and test here, before and now, ran with the release files of the builder. The integrated branch has newer ones (`~/.t3/king-of-marcos-assets/built-2`), in which trunks stand elsewhere. Not counted with those.

## Mission 6, the order of events
Found by an auditor ([logic-m05-06](../evidence/codex/logic-m05-06.md), each point marked there), repaired on 1 January, tests in `tests/missions/logic-06.test.ts` (17; each red without its repair, except "finishes it", which guards the other direction; "whoever waits" ran out of time without the repair).
- **Begun at a later act by its name alone** (an old save, and every `--act` of ours): `dark` let the board fall once more with 84 men under it, and all four at the pens spoke at once. Cause: a piece could not have begun before the game. New order for every mission: `{ piece, do: 'done' }`, it happened long ago, without noise, dust or blow (`pieceDone` in `src/sim/heave.ts`).
- **Who pressed:** `c.usedBy(id)`. Gifts (`give`), the rope, the hatch and the inhaler go by it, no longer by who stands nearest.
- The plan was told over the opening film, and afterwards nobody said a word (seen in the picture). It is told when he can walk.
- A dog freed behind the chained gate waits before it until it is forced.
- Two of the eighty ran up the lower rows instead of into the tunnel and stood on the ledge that is left, 3 m up, for the rest of the evening (`home-court.test.ts:514`). They come down as the rows shut, as one of us does, and leave by the tunnel. Film: `reports/gates-06/rows-shut.mp4`.
- "Blind them" is never offered to an empty hall, not even for a third of a second as the dark begins.
- Mission 2, `toll-road.test.ts:482`: no fault of the game and not the exchanged trees (both oaks stood there before). The test's driver backed blindly into the second oak. He steers now and has to come back 15 m instead of 5; measured 24.

## Next
1. 2, left of the nine severe cases: two men of `trestle` (act `stall`, 9:07, at 2600.6/-424.3 and 2623.7/-423.4) stand at the height of the deck (-18.6) in the edge of `span` and `leaf`, 4.6 m from the middle line, while their places end at 2.8 m. Begun at `stall`, with somebody walking up to them, none of them goes there in 40 s: it needs the whole game of the bot. `stranded/hides` appears in `strip` 56 m away; the suburban jumps 0.75 m in `gate`. Ines at her car and the woman with the towels are repaired (`seats-02.test.ts`, `toll-road.test.ts`), not counted again in a whole game.
2. 6: the railing across the first take of the closing film (`lights`, `seat(-22.4, 8.4)`).
3. 10: `epiphany-crowd.test.ts:12`, `epiphany.test.ts:545`. 14 belongs to another helper now.
4. Count all missions again with `tools/lab/ways.ts marks`.
5. All missions: the wide fields of the soldiers keep the number of a square of the map in the save (`acts.wide`, `acts.soon`). Loaded into a fresh game the number may mean another place, for four seconds at most. Found while comparing a restored game, not seen in play.
