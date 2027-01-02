# Quiet Hours, Still Water, Top Down, Bus Loop

**Developer tested. No independent approval.** Evidence is local to this worktree in reports/r5, with earlier evidence under reports/round4. Times below are 30 Hz simulation ticks. A direct act or room check does not prove that somebody can find the way unaided. Only the named segments were played with keys.

## 01 Quiet Hours

| Site | Seen | Change or owner |
| --- | --- | --- |
| Wake and bedroom | On d6d7700cc, q1/0002–0005, the phone and room appeared. The view briefly tightened against the right jamb on handover. I could leave by turning into the warm light. Earlier kitchen view entered a cabinet at tick 195 in round4/arba-run/kitchen.mp4. | Camera owner. Recheck the kitchen after the furniture change. |
| Down stairs | q1/0012, 2001, went up by mistake. On two I returned to closed doors twice by 2977. Reached ground floor at 3225. | bd3f92f2b marks the down treads with amber studs. Needs a new first-time play. |
| Yard and guide | At (3545.19, −31.86, −283.81) the exit jamb stopped a forward sprint, jump and turn, 3501–3678. Backing out diagonally freed me. Down at 3942. See q1/0022–0024. In the solo test the three lantern patrolmen reached the arch by 1200 and cost 34 health by 1260. | 3941edd9d keeps the jacket beyond the exit and suppresses late directions. bd3f92f2b marks the entry and starts the patrol pursuit outdoors. The jamb still needs movement review. |
| Breach and pool | Both blind players missed the opening beside the falling flight. One lost sight of the player under the pool deck. | Mission and camera. Current play pending. |
| Lot | Measuring from the bonnet missed a collision. From pavement level runner 12 crossed car 383 at (3617.72, −364.92), as did three others. A post and two Building 4 corners also obstructed runners. | c54ede597 reroutes them. See lot-before, lot-after, poles-before, lot-routes, poles-after logs. Earlier v17 shove did not reproduce the old parked-car overlap on 7443aeb21, seed 1 through 6300, round4/lot.json. Recheck on this build. |
| First shot | On 7443aeb21 the solo test counted the hiding guide. With two it ended in run, never checking a shot. Both were green on 372a00095. On the new solo run the one reported line passed a crouched friend behind the sprinting player at 3398. First shot 3422. | Check the film before judging the assertion. No changed thresholds. |
| Cables and charge | Earlier clubhouse probe showed Take jumper cables. An optional one-second connection saves ten of 36 seconds. The cab was missing a visible indication of progress. | 83a515c6e puts the charge lamps on both sides of the cab. See battery-before and battery-after. Visual check pending. |
| Overpass | qdrive/0001 drove straight through the T. At 580 Tab pointed back to the pickup. A dead pickup in the lot could regain 150 HP while waiting for passengers. In qturn/0001 I turned left and in 0003, 909, Tab pointed up the road as soon as I got out. | 36cc0f20c stops the wait and the resurrection and adds amber reflectors. See road-before, road-after and road-recheck. The turn still reads faintly at speed. |

### Four points of 31 December, evening

Developer tested, alone; of two players only what the lab's standing friends show. Films: `reports/r6/m01`.

- **The riders' way `search`** went through the tail of the parked sedan. It now passes 1.6 m behind it (places.ts). Test: `ways-01`, all ways with the whole horse. If nobody is seen he is let loose after 15 s, which is about 3 m short of the sedan; the last metres are ridden only by one who comes sooner. Seen with the free camera and an invincible player (`rider`): he comes along the cars, stops short of the sedan, turns and goes round behind it.
- **Whoever drops from the balcony and comes in again below.** The friend did not come: he ran on the spot for 30 s before the locked fire door `southLeaf` and then sank through the floor to the one below. The west wing is shut off from his stair on every floor, and the only open way is the slanting passage on the south side. He now goes down his own stair, out by the street doors, in at the passage, is there after 34 s, and leads out to the arch the same way (guide.ts, `detour`). Test: `ways-01`, extended by the way out. Seen in the film (`way-out`), played with keys: he comes, leads, and after 57 s both are out in the yard.
- **The ammunition in the clubhouse** lay behind a table and a chair. It lies 2.4 m further along the same wall, beside the door, with the open case behind it. Test: `detours-01`, unchanged.
- **Friends left behind** were not told of the spare sedan. When the truck has gone 16 m and somebody on foot is more than 20 m from it, the mechanic runs to the bonnet of the sedan, points and calls, and its lamps flash until somebody sits in it (drive.ts, `left`; signal `drive/spare`). He calls a second time after 24 s, because a companion's `must` line empties the list of what waits (src/client/core/turns.ts). Test: new `spare-01`. Seen in the film (`truck-leaves`), with a second player who really drives the truck off: it is gone at 5.5 s, the words stand on the screen from 7 s, he waits at the bonnet, one gets in and drives on. The pointing arm and the lamps closer: `f-2`.
- **Two runners stood 0.5 m apart** (42 behind 40, crowd.ts) where `pool-turn-01` asks for 0.7 m. 42 waits 1.1 m further on. Test: `pool-turn-01`.

Left in shared systems:

- **The map people walk by (`src/sim/land.ts`) knows nothing of closed doors and other pieces of a course.** Whoever is sent through one runs on the spot and after eight seconds goes on along his way without his body: through the door or the floor (`src/sim/errands.ts`, `held`). The mark of the players uses the same map, so in the west wing of mission 1 it points at a locked door. `continuity.ts` and `entrance.ts` already ask the course; `spread` could do so for all.
- **The slab with straight edges in the sky** was no smoke and no shadow, and nothing of mission 1. The clouds are painted on a map in sixteen rows, each against the clear sky behind it. After a time cut the first two rows were painted before the clear sky of the new hour was there, so they kept the light of the old one; the end of row two was the edge. Found by hiding: without the whole scene it stayed, with the clouds painted again it went. Repaired in src/client/render/sky.ts (`airFirst`) for all missions: first the air, then the clouds. Test: `tests/render/cloud-refresh.test.ts`. Seen before and after in missions 1, 11 (`ride`) and 14 (`learned`): `reports/r6/slab`. `213364adc` has the same code in src/client/render and so the same fault; not filmed there. It came at every start in a later act, and by the code also in play where the sun of mission 1 turns (7.4 h, before the overpass).
- The mark is one for the whole team: for somebody left behind it shows the road ahead of the truck, not the sedan.

## 05 Still Water

39f054a3d corrects the direct slip and boardwalk entries. Earlier swimmer contacts at 13254, 13686, 14043, 14400, passenger at 20808 and skipper at 20892 need new pictures. The previous changes gave the swimmer a jump and the passengers a step onto the lake bed. Camera owner has the reeds.

## 09 Top Down

The guard's shut panel and the archive crew facing the wrong way were fixed in d57824fa5 and 41c3510e8. e230bc6eb puts a fresh finale outside. c6a2e432e releases the furniture and invisible supporting floor with the office. See round4/lookfinal and frags-before and frags-after at tick 369.

On 7443aeb21, solo seed 2, the test player slid back onto the wing at 7794. On 5c7c4b1c7 I crossed with keys in round4/wing-from-desks by 435, wing-at by 686 and wing-bank by 1311 with 7.6 seconds left. The last two used placed starts. 96958fa02 uses the jump in the test and waits on the landing. All four runs passed, including two and four players. This proves feasibility only. In r5/map.log the actual land graph lost all 11 links across the sampled office tear by four seconds and none returned through 20. The objective marks the opposite side. This was not evidence of a stale navigation mesh. Check the climber at 2264, guard at 9468–12387, sister, guard and mason at 20445–21951 on current film.

### The end of 9, from the ward to the fall (pictures 0432, 0433, 0459 to 0464 of the second blind round)

Played with keys from `last` to the menu, films in time order, build e8486cba1: `reports/r6/end09` (drive-1 to 3 from the van, foot-fall-last-dust, lean-1 to 3 with lean.jsonl). Tests: brothers-09, van-09, top-down-litter, top-down-way, film, meet. Developer tested, alone; two or more players have not been seen.

| Seen | Cause | Change |
| --- | --- | --- |
| The house falls unseen, the menu comes at once | A film is refused while anybody sits in a vehicle, and here everybody does | `down` may play aboard. It runs until the top is on the ground (dark at 16 s, was 12), begins with a cut and not with a flight through the tree over the van, and the night guard's sentence is heard. The dust of a fallen house (`haze.collapse`) rolls over the car park with it: `dust/over` had only a sound |
| The wounded man and his brother never meet | He left through the closed side door, the brother stood 40 m behind | The tailgate opens, he goes in and out over its edge lying down. Whoever found him walks beside the window to the carts and kneels beside him. Film `brothers` |
| He lay on the road beside the back wheel all the way down | `arrivals.ts` steps everybody aside who stands where a car is | He belongs to the van (`dismount`) |
| Half a minute against a tree with the van | It stood with its nose away from the way, and the marker pointed through the railing | Its nose points at the first bend, the marker follows the bends round the end of the railing |
| A save that begins at `last` or `drive` had no wounded man and no surgeon | The acts before it bring them | `resumes()` in below.ts |
| Fifty empty orange crates before the falling house | Whoever stood still in the truce had the pose of an onlooker, and gets a seat for it (`seats.ts`) | He has the pose of one who walks where the mission leads him, `ON_FOOT` in people.ts. Without any pose he forbids the films: `danger()` takes him for an attacker |
| "Find the last man" with him on the shoulder | One text for the whole act | "Carry him out" |

Second round, after the lead went through these films picture by picture: the house dissolved instead of falling, and nobody lifted the wounded man. Played again from the same two starts (`--act look` on foot, `--act drive` with the van), watched in time order at 5 pictures a second: `reports/r6/end09`, foot-1-fall-2, foot-2-dust-2, drive-1-brothers-2, drive-2-fall-2, drive-3-dark-2. Tests: fall-09 (new), brothers-09.

| Seen | Cause | Change |
| --- | --- | --- |
| Storeys went from below, a block with two towers hung in the air, then it got holes high up | `drop()` breaks panels where they stand, and the picture of it comes late | Every storey is a piece of the course (`STOREYS`, `UPPER` in places.ts) with the same way down: one body, gravity, a slight lean, each storey breaks when it has reached the ground |
| Parts of the stair shafts still hung there and were eaten away | The ground floor burst three ticks before the pieces began, and 254 panels above it followed the old way | It waits until they have begun |
| The half that leans over stayed behind in a start at the end | A panel belonged to the first piece that lists it, and that piece never began | `from.shared` in course.ts: a second piece may take it, whichever begins first. Small addition to world.ts and course.ts, off unless asked for |
| Chairs and boxes hung in the sky | The furniture of the slant has a floor of its own; boxes under men who sit (`seats.ts`) outlived their floor | The pieces go with the house; a box goes when its floor has gone |
| The faces towards the car park were black | The baked light of its rooms lay over the outer walls, and with the power off it was zero | It is removed when the last act begins (venues.ts) |
| He floated out of the boot and down, and stood upright before the cut | He was moved by script with nobody near, and his lying pose ended with the act | He is not lifted at all. He lies on his cloak on the floor of the boot, one of theirs, bent over with both hands in the cloth, draws him 35 cm to the edge, and his brother kneels with his head in his hands |
| A spear through the hood, heads in the tailgate | Weapons stayed in the hand, and they stood up under the sheet metal | Whoever helps has laid his weapon down (`gesture`), both go down before the tailgate, and nobody with a ladder on his back is sent there |
| Nobody could see that he is one of theirs | T-shirt, barefoot, nothing else | Green and yellow cloak of the house over him, kettle helmet beside his head |

Still seen in the new films:

- In the picture in which the house begins to move, thin dark seams show on its front, and its shaded side turns lighter.
- The dust starts as a hard white dome with a clear edge, and is smoother only after about a second. Combat effects.
- Afterwards no heap of rubble can be made out behind the trees.
- From the van: small dark things on the edge of the roof before it falls, not identified. Two men stay crouched beside the parked van in front while the dust goes over them.
- The brother runs up with his spear in his hand and lays it down only when he kneels. The second man from the carts walks up with his arm raised.
- The cap of the man who draws the cloak touches the edge of the tailgate. His hands hold the corner of the cloth, but they do not close on it: soldiers have no hand contact.
- Once he has been drawn out, the man's arm hides the helmet, and of the cloak little more than the yellow hem can be seen.

Still open there, both in shared systems:

- Reversing uphill the van makes 0.8 m/s, so whoever hits a tree needs five seconds to get off it (cars).
- While the house tips (0157 to 0162), the lens hangs in his own face or in a desk. Seen again from a start at `lean` without a key pressed: he slides into the low corner, (151.8, −11.3, 75.2), wall at his back, yaw 1.03, and from tick 580 on the lens is 0.6 to 0.85 m from him, 1.9 m before. The view turns the right way, up the slope to the torn edge; the wall takes the distance (camera). Nothing changed in lean.ts.

Third round, the lead's four points after those films. Films in time order from the real drive (`--act drive`) and on foot (`--act look`): `reports/r6/end09`, drive-1-brothers-3, drive-2-fall-3, drive-3-heap-3, foot-1-fall-3, heap-3.png. Tests: fall-09 (now also the state of a whole game), brothers-09, handover, gestures, things, c-signals, film, all of top-down and top-down-life. Developer tested, alone.

| Seen | Cause | Change |
| --- | --- | --- |
| The puller's hands close on nothing, his cap in the tailgate | He had the clip of somebody who pushes, close under the tailgate. The clip that pulls brings a chest of its own, which lay on the cloth | He stands 3.85 m behind the middle of the van and pulls (`drag`). `cloakCorner` runs from the boot to his fists. `inHand.bare` in stage/gestures.ts leaves out the thing of a gesture for somebody who holds something of the stage. The second take stands further back, so that his hands are in it |
| The front turns lighter when it begins to move | What a house gives to a moving piece left the map of heights, so its front stood in the open: 72 to 77 in the same place, from one picture to the next. Proved by putting it back while time stood still | Shared, for all missions: `Layer.roof` in render/shadows.ts, `roofs()` in stage/heave.ts. The pieces stay in the map and it follows them. Now 48.3, 48.5, 49.1. What that costs, and mission 11: next section |
| The dust starts as a hard white dome | Eleven full clouds beside each other, one for each storey, and one more from the film | One front (`cloud` in places.ts) that starts low at the foot of the arches and runs out. Before it dust out of each storey that still stands (`air2` to `air10`; `wide` and `sinks` of `blows` in shared/course.ts) |
| No heap afterwards | Every storey went to dust when it struck | The highest storey that still has floors breaks in five and comes to lie: the roof (`heap0` to `4`) where the tower was whole, storey five (`low0` to `4`) where the stones have taken what was above it |

Ruled out: to judge the end from `--act look` alone. There the whole tower stands. In a game only two to five and the two shafts are left by then, and dust came out of storeys that were not there. To start the front further back (tower y 9): the wing holds it on every side.

Seen and not repaired: looked at from above with a free camera, in a state made by hand, ladders and one body hang where the upper floors were. In the film of the real drive nothing of it is in view. Looked at since: in a game each ladder goes with its floor (`gone` in tower.ts); by hand only the counters had been set. Nothing hangs over the tower in list21 and list22.

### What the light repair costs, and mission 11 with it

Measured on `295d0eaf2`, 1 January, nothing changed yet. Films and figures: `reports/r6/light-11` (`cost.mjs` is the tool, run from the root of the tree). In 11 the front of the garage keeps its light when it starts to fall, in the normal picture (High) and on Low. Low has a renderer of its own without this map: there the repair does nothing and costs nothing.

"Ten times a second" was wrong. Every piece has its own clock, the clocks are not in step, and each of them has the whole map drawn again. Milliseconds, median, 120 pictures with and 120 without, by turns, at the same standstill:

| | Main thread, whole picture, with / without | Difference in pairs | Graphics chip: map + returned light | Pictures with a redraw while a part moves |
| --- | --- | --- | --- | --- |
| 9 High | 17.8 / 15.8 | 1.9 | 1.05 + 1.01 | 70 of 107 |
| 9 Medium | 15.3 / 13.5 | 1.6 | 0.87 + 1.01 | 84 of 107 |
| 11 High | 13.4 / 11.6 | 1.7 | 0.77 + 0.16 | 290 of 495 |
| 11 Medium | 13.5 / 11.3 | 2.0 | 0.81 + 0.20 | 322 of 495 |

So it costs more than 1 ms in each picture that draws it. Not explained: the time of the whole picture on the graphics chip came out 0.4 to 2 ms lower with the redraw than without. That figure is not used; the two passes were timed by themselves. In 9 Medium ten of the 120 pictures "without" drew the map too, so its difference is a little too small.

**Changed, on the lead's word:** one clock for everybody who asks for the map, five times a second at most, and the last change is always drawn. It sits in `Cover` (`update`, `EVERY` in render/shadows.ts) and not in `roofs()` of heave.ts, as first proposed. Tried there, the map was still drawn in 79 of 107 pictures of 9: panels that break (Buildings.update) asked five times as often as the pieces. So the repair of the light was only a part of this cost. Who comes to another part of the town, and a shader that came late, still get the map at once.

Counted again on High while a part moves: 9 in 18 of 107 pictures (before 70), 11 in 81 of 495 (before 290). Filmed again at 30 pictures a second: 9-high-film-5, 11-high-film-5. No steps in the light: the front of 9 changes by 0.3 of 255 at most from one picture to the next until the dust comes; the jumps in 11 are the shake of the camera. Test: handover (7), which fails if the clock is taken out. Not looked at: Medium, and whether a wall broken by a shot gets its light 0.2 s late to the eye.

For physics: "Broken body: soldier 30" comes in mission 11, act garage, started there with `--act garage`, snapshot tick 756 (24.9 s), the same in three runs on High and one on Medium.

### The blind player's list

**The night man in the wall and in the air (0187 to 0221).** Gone in the picture, at the same place from the same start: `reports/r6/night-09/before-after.jpg`, films n-old-after, n-new-after (he is put behind the stairs when it has begun, as in that game) and n-new-self (nobody puts him anywhere). `night.mjs` makes them.

- **What one saw:** from the tipping of eight until the end of the act he stood in the wall of the stairs and, from outside, in the air beside it, 2.2 to 2.7 m under the floor.
- **Cause:** at the split lean.ts sent him across over the map of ways, and that knows only level floors. The floor under him was rising. He sank through it, came up again 2.5 m higher in one tick, and if he had stood behind the stairs he was pressed into their wall and stayed. With the old script three sets of starts (24, 12 and 3) showed it again and again: through the floor, 2.5 m up in one tick, or in the wall for good.
- **Change:** `across` in content/missions/09-top-down/lean.ts. He runs to the boards when the stone has struck, takes his own steps on the floor that moves from the split on, and drops over the edge like everybody else, where neither the wall nor the crates stand in the way. Whoever is too late climbs over the lip from seven, as before.
- **Proof:** new test lean-guard-09 (three starts). A sweep of 24 starts: 22 ran to the end and in all of them he stands on eight, two were cut off by the minute of the quick lane (the version before the last change; that one only makes him start later). Green: lean-guard-09 (3), ledge-09, lift-guard-09, van-09 (2), all of top-down (27) and top-down-life (11). With the old script all three of lean-guard-09 are red. Played with keys beside him, n-keys: he is over at 4.7 s and waits; the player jumps short, climbs, and is across at 8.9 s. Developer tested.
- **Ruled out:** to cross at y -1.4: there he lands on the crates at the foot of the stairs.
- **For physics** (authority.ts, `lost`): a person who walks over an edge by himself does not fall. In the tick in which he moves he is let off, and after that he is no longer among those who stood, so nobody looks again. He stood in the air for good. Here the mission starts his fall (`falls`).
- **For physics or ways** (errands.ts, `errandTick`): somebody on an errand gets the height of his way, not of the floor under him. On anything that moves he sinks or jumps.
- **Never tried:** several players, who cross one after another; a checkpoint loaded in the middle of it.

**Raiders on nothing and on laps, things in the air, rope pullers, bulbs, the dying man (0184 to 0460).** Before and after from the same cameras in `reports/r6/list-09`. New tests: hung-09 (4), heap-09. Played with keys from `--act drive` to the menu: list31 to 33.mp4; each place by itself: now-*.mp4. Developer tested, alone.

| Seen | Cause | Change |
| --- | --- | --- |
| Raiders sit on nothing: bridge, racks on seven, bearer of the banner, ten once its ceiling has gone | They had the pose of an onlooker (`spectate`), and he sits. Under a roof the picture takes it that he has a seat (`seats.ts`) | They stand: `guard`, or `patrol` with `ON_FOOT` where a script leads them |
| A heap beside the white car in the last film, men crouching in each other (0453 to 0456) | Fleeing leads away from the player, and that is against the wall of the house that is about to fall, or before a parked car. With the ranks 80 cm apart 17 crouched for more than two seconds | They run round the house, each by the nearer side, led by the shared `herd` (`AWAY`, `sendOff` in people.ts). heap-09 now also counts who runs on the spot: 18 men and 76 seconds before, 1 and 6 now. In the film (rows1 to rows3.mp4) they leave to both sides before it falls |
| Red cloth and sheets hung in the middle of a room (0294, 0371) | The list of places is from an older plan; on most only the end of a wall is left behind them | `WALLED` in 09-floors.ts names the four with a whole wall. Elsewhere no cloth. Screens between the beds hang on a rod, sheets on ten on two cords, and they go with the floor above |
| Thermos flasks in the air (0366) | They were meant as drips | Bottles on cords |
| A door through the whiteboard on six | Placed at half its height | Door and plasterboard stand on the floor and lean |
| Lumps of concrete beside the player all the way down the shaft (0342 to 0346) | They lay on the upper edge of the two grilles of the lift, which nobody sees | `holds` on both (places.ts): they hold bodies back, and nothing can lie on them. Shots pass now as well; before they stopped in the empty air. In my own runs no lump came to lie there, so this rests on the player's pictures (always the same place beside him, just over his head) and on the test |
| Rope pullers crank at nothing (0396) | When the front is hit the stage drew the windlass out on the lawn, and the two stayed where they were | It stays with them (`windlass` in below.ts) |
| Two bare bulbs before the bumper of the van (0450, 0454). **An earlier report of mine said they were gone: wrong,** I had filmed the van only from behind | They were put 9 cm below and 20 cm before the lens | `lampOf` in 09-ways.ts, measured in the model; also for the van on the hill road |
| Lena sits on nothing beside the bonnet while nobody has taken the wheel | In the picture she is in, in the simulation still on her way, and `arrivals.ts` put her back in front of the side of the van | The note belongs to that van (`dismount`), as the wounded man's does. Test in van-09: before she sat 2.24 m from its middle |

The dying man through the door of the van (0432, 0459) was repaired with the end of 9 and is right in the new film of the real drive.

The list of bodies was built again on the merge with `c59831eeb` (`0673ef3c9`): only the door and the plasterboard on six and the windlass differ. set-09, set-bodies, hung-09, heap-09, lift-guard-09, top-down-life, van-09 and brothers-09: 38 green. Walked into with keys: he slides along the boards on six (now-bump6.mp4) and stops at the windlass (now-bumpw.mp4).

Still there: the taut rope of the windlass goes through whoever stands beside it, and its two men crank on while somebody stands between them (now-bumpw.mp4). The van on the hill road (`out`) has the new lamps too, but was not filmed. Three shots at the rope pullers without effect (0398): not looked at. The flames of 0460 burn on a car far off, not in the air.

**The lift with four, the guard, the bot (1 January, afternoon).**

- `top-down-way:300`: the game was wrong. The list of spots for decoration is older than the shaft of the lift: on four, crates stood in it, and two of four who had stepped aside came to hang on them 0.7 m above the floor while the lift went on. `inShaft` in 09-floors.ts leaves those spots out on four and five; list of bodies built again; new test in hung-09, red on the old list. Trace: `reports/r6/lift4/probe.ts`. Not filmed: `--act lift` begins before the cloth at the loom, so nobody gets onto the lift quickly that way.
- `ledge-09:8`: the test was out of date. Since `24e0d49d3` the guard crosses on his own feet before the edge comes up. It now begins with him too late and down on seven, where he climbs over.
- `floats:93`, `landing0`: an exception with its reason, checked by the lead.
- The bot's whole game: `lab acts 09`, alone, seed 1, finished in 12:57 of game time, nowhere put at the goal, no restart. 777 seconds are more than the 700 it was given: neither the way nor the bot hangs, in this one game.
- Green: set-09, hung-09, ledge-09, top-down-way, floats (9), look-09, heap-09, brothers-09. Red as before: `top-down-crate:47`.

For whoever owns the camera: with the van right behind him, turning round with the mouse takes the lens into the van and draws it see-through across him (now-front.mp4, 7.5 to 9 s). That is play, not a film camera.

**For whoever owns `src/client/world/buildings/debris.ts`:** the lump beside the torn edge (0184) is loose rubble that `held()` lets hang. It says yes when any one of the cells under a piece remembers 24 pieces or more, and when a piece beside it reaches as high as its underside (`reaches` measures the distance of the middles, not whether it lies under it). Counted after 60 and 90 s beside the lift: 52 and 56 pieces over 0.3 m with nothing under them (62 and 66 before this change), of 0.7 to 1.5 m, with up to 3 m of air, half of them `held`, the others still waiting for the sweep. Tool: `reports/r6/list-09/look.mjs` with `AIR=1`.

## 13 Bus Loop

Earlier boarding reached the door on foot but the camera cut away from the seat. Video in round4/king-of-marcos-play/bus13/0005.mp4. Driving and camera owners have that transition. The waiter at 7425, soldier 293 at 14452 and the whole bus drive need fresh play.

## Still open from the longer audit

The full text is in `git show 720a79aca:docs/audit/missions-1-5-9-13.md`. None of these has been seen again since; check each on the merged build before trusting or striking it.

- 01, furniture without a body: the red gaming chair at (3516.91, −25.36, −295.64) and the dining chair in the clubhouse at (3513.34, −31.90, −365.77) cut through the player. Furniture owner; the later furniture merge may have ended it.
- 01 `truck`: by the freezer the camera looks into the corner, tick 171. Camera.
- 01 `drive`: a direct start faces parked cars, away from the pickup. `src/sim/start-at.ts`.
- 01: the shape of the shoulder in the opening, reported by the lead, never measured. Movement and animation.
- 05: the reeds at (577.5, −37.76, −150) fill the picture in `call`. Camera.
- 09 `lean`: bodies of fallen soldiers were lost in an earlier log. Physics.
- 09 `drive`: the mason stays at (136.52, −7.39, 62.50), 10.98 m up, when his floor goes. Physics.
- 13 `out`: a post hides the player at ticks 14–50. 13 `counted`: a direct start cannot show the bus arriving.
- 13 `tower`: soldier 293 moved 12.66 m in one tick at 14451, written in `src/sim/authority.ts:85`. Physics.

Never tested with keys: 05 bells and boats; 09 the stairs and most use keys; 13 aiming, changing weapons, the whole drive and reverse. Nowhere: whole games, four players in the picture, saving and rejoining at bad moments, real-time feel and sound.

## 1 January, afternoon and evening: 9 again, 1, 13

Developer tested. Films named here are under `reports/r6`.

| Seen | Cause | Change and proof |
| --- | --- | --- |
| 9: a game begun with `--act lift` has nobody at the cloth for a long time | The stone that takes the stairs down belongs to the act before, and in `lift` nothing threw it | `stairs()` in shaft.ts throws it at once when somebody is on five and nobody on four. Test in top-down-way. The ride played with keys: loaded, brake, stuck on the hook, freed, down (lift4/film) |
| 9 `top-down-copier:8`: the levy on the copier drops a metre and is back | `overRim` in life.ts stood him over nothing and the fall of the engine added up | `vy` is put to 0 each tick; 2 of 2 green |
| 9 `lean-guard-09:9`: the guard ends on a desk | He was sent to a fixed line beyond the crack | `landing` in lean.ts takes the nearest free floor; 3 of 3 green |
| 9 `top-down-crate:47`, still **red** | Movement, see below | none |
| 1 `use-key:37`: the buzzer sits in a wall | Place from an older plan | On a free wall, where one can stand before it (`BUZZER`). Played: light, and green while held (m01b/buzzer.mp4). All 16 missions of that test green |
| 1, the car 48 s in the fallen wing | It was parked where the wing comes down | `CARS.stone` stands clear of it. Whole game of the bot: no severe contact in sight |
| 1, the rider of `overrun` in the parked car 2701 | | Not repaired by me: gone in that same game on the merge |
| 1 `quiet-hours:266`: the friend stands between the rifle and the men | In the first 22 s he was told to hide wherever he was as soon as the fight was near, and that was half way in the passage; and his place was in the corridor, 1.5 m wide, through which the player goes on | He finishes his run (guide.ts), and he and the first of the crew wait on the floor beside the stairs, behind the low wall next to the passage (`NOOK`, `IN.runner0` in crowd.ts). Alone red before, green now; for two green. Seen in the game: the friend m01b/waiting-place.jpg, with two players the first of the crew m01c/first-of-the-crew.jpg |
| 9: whoever of theirs had followed onto the roof of the lift rode down among the players | Nobody sent him off | He gets off before it leaves, and it waits up to 3 s for him (`clears` in shaft.ts). `top-down-way` asks for it with 1 and with 4. Film lift4/film/roof-clears.mp4 |
| 9: the gate of the lift grew out of the floor | It was drawn by stretching it | It comes down from above inside the shaft (09-ways.ts). Film lift4/film/gate-comes-down.mp4 |
| 9 `top-down:169` | The test followed the name of a group, and the men change groups on the way | It follows the men. Somebody else should check it |
| 13 `shelter-13:9`: two students go through two rows of chairs | The way led straight | By the door and the aisle (13.ts). 2 of 2 green; film m13b/students-4.mp4, students-5.mp4 |
| 13 `rest-01:9` | The test asked for a rule that `24b5dae9f` had removed on purpose | It now asks that nobody is moved and that the ceiling waits. Somebody else should check it |
| 13 `life-13:365`, luggage | The test counted on people faster than they have been since 31 December | It waits up to 20 s and asks that the leader stands by the case. Somebody else should check it |
| 1 `quiet-hours:266`, red again: `runner2` lies between the rifle and the men | The loose horse. It slowed down only for soldiers, and rode down a neighbour who ran for the passage (quiet + 2.8 s, seed 1). At full speed it also needed four metres to turn, hit the police car each time, and pushed it 2 m to the wall (ticks 2268 to 2462): three neighbours and a parent then stood stuck behind it during the whole first fight | `shy()` in dropped.ts: it sees neighbours as well, looks as far ahead as it needs to stop, and slows before it turns. 266 green alone and for two; new test in loose-01, red before. Seeds 1, 2, 3 followed to 15 s after `armed`: nobody down, nobody between, all nine away |
| 1, logic audit: the second half of two talks at home was never heard; only the first player parted the marchers, also dead; buzzer and box went on working without a picture; `runner3` began 0.38 m in the ground | See the audit | index.ts, drive.ts; three tests in logic-01, red before |
| 9, logic audit (`docs/evidence/codex/logic-m09-10.md`): things done in an order nobody had thought of | See there | The lift goes only with somebody standing in it, and waits again when they step off; a rope pulled away from outside cannot be cut and the next keeps its time; the saws stopped early no longer end the hospital; one surgeon for any crew, and if he dies he asks for nothing; whoever lies on the floor does not find the guard; a cloth belongs to its window and its player; a friend on the steps does not end the rescue; nobody boards a wreck or is asked to drive one; hints come although knock and horn repeat. Nine tests in logic-09; the first eight red on the old scripts |
| 9 `ward`: the mark for the hospital stood two metres before the lamp, out of reach of it | It stayed with the surgeon | Once he has asked, it is at the lamp (`wardGoal` in below.ts). Test in logic-09 |
| 9: a game begun directly with `out` stood on the roof | Since `3f7bdf209` the place comes from the goal of the act before, and `drive` has none while nobody has driven | `resumeAt` beside the last man's cot in the hospital, where the truce breaks. Test in logic-09. All 13 direct starts of 9 listed: the others stand where the act before ends |
| 1 `quiet-hours:131`: of the two who run out of the dust neither gets to him, alone | Two causes. The turn to attack went to the nearest, so the left file took it from the second of them; and `apart()` in `src/sim/slabs.ts` saw air between him and the player at the sill and had the first stop for 1.3 s to throw (quiet + 260, seed 1) | The turn goes to these two first until they have reached somebody, 16 s at most (`charging` in dropped.ts). `apart()` was repaired by physics (`aab02c57a`). Green on the merged state |
| 5 `still-water:555`, the grate | The test, twice. (a) It pressed in the very tick in which he comes up into the box. The grate is usable one tick later, so the press pulled the rope of the bell beside it and was spent, as `offers.ts` has had it since 31 December. (b) It wanted the pair to brush past the sleeper after five seconds of air in the first box. By then it has left the pit, as `pit.ts` says and "after the first box it is no longer where it slept" asks. That only held while a direct start left the sleeper far out on the lake (until `7c5cf4c27`) | (a) He is there for 0.2 s, the test asks that the sign is the grate's, then he holds. (b) Nobody brushes past it on either way. Touching it asleep stays tested in "what lies in the pit wakes only for whoever comes near it". Green for one and for two. Somebody else should check it |
| 5 `still-water:1372` and `:1750`, the lesson | **The game, in the shared walking code.** `walk()` in `src/sim/population.ts`: whoever stood within 2 cm of the first step of his new way counted as not moving, so the round was over before it began. He planned again from the same place and never went: the pupil went into the water once and stood in it for good. It could stop any patrol of any mission | As long as the way goes on, he counts as moving. Given by the lead. Both tests green. New in `tests/sim/town.test.ts`: a patrol set down 0 to 7 cm along its new way walks on, stands about at the other end and comes back; red at 2 cm without the line. Every patrol moves a little differently since: the lead runs the other missions |
| 9 `top-down:123`, way out: hill | **The game.** An oak of the town, 86 cm thick (trunk 36387), came up through the landing of the bridge exactly where the stair to the hill begins. He ran into it at tower coordinates (38.7, −4), slid round it over the edge and ended under the stair, at 41,3 | It is gone in this mission, picture and body (`felled` in index.ts, as in 2, 7 and 14). It was the only trunk within 75 m that came through a floor. Green |
| 13: a start in `tower` stood in the ballroom, one in `out` below the stair he is sent down | The place came from the goal of the act before | `resumeAt`: at the kerb, and on the roof. Test in horn-word-13 |
| 1 `overpass`: one sentence asked for twice | The film and the mission both had it | The film keeps it, `lines.dead` is gone |
| 9 `roof`: a call on the radio without the reply | The reply was a line that may be dropped | `call`, `hello` and `crackle` are `must`; the word about the ladder waits for calm or five seconds. Test in logic-09, red before. Which ladder the light shows was not looked at again |
| Trunks through stairs, floors and doors in the other missions | The town's trees came after the houses | `tools/lab/trunks.ts` lists them, `felled` takes them out (1, 4, 6, 10, 11, 12, 13, 15, 16). Run again: nothing left but one lamp post in 15 at (-1369.42, 205.68) |
| 9, doorway on eight: a potted plant hid him for 1.9 s while he stood there | Two plants per floor stand in doorways, 1.89 m high and without a body, so the lens went in among the leaves | The leaves are lowered to 0.92 m as the tower is unpacked (`trim` in kellam.ts), on every floor. Test in board-on-eight. Not yet seen in a picture |
| 13 `out`, alone: stuck with the coach until it was a wreck | **The town.** In the bend below the loop a coach at 15 m/s swings 12 m wide, and got wedged between an oak at (-680.34, -91.61) and a house entrance | The oak is felled. Bot, seeds 1 and 2, from the door: before, 10 s and 100 s lost there, the second with the coach at 0; after, both pass at 12 m/s. The second half of the way, traced apart from (-690, 70): both reach the end without help. **The oak was only part of it.** Whole game alone, seed 1, on build ea24521e8: finished in 15:13 without help, but in the same bend the coach ran into the porch of the house at (-690, -85) and hung there from 10:12 to 13:50, until it was a wreck and the second coach took him on. No tree there, only the walls of the porch; the bot backs up two seconds at a time and drives in again. Not repaired. **Looked at again at 02:30 on 2 January:** it is no porch. Two low walls of flower beds at (-695, -81) and (-699, -81) and a thin post at (-694.9, -82.9) stand on the forecourt of house 45, and the coach swings 12 m wide over it. With the way led inside the bend (`busWay`: (-629, -90), (-640, -93), (-660, -87.5)) it passed clear of them every time, but came into the next bend at 16 m/s, overshot onto the island at (-784, -23) and was a wreck there (whole game, seed 1). Two tighter lines for that bend met the post at (-771, -6). Left out: both bends have to be led together, or the coach has to be slower there. At the corner before Tower Hall, (-519, 254), the bot still manoeuvres for about 10 s. With the keys (m13c/bend-with-keys.mp4): turned in late, some 18 m further out than the bot and up to the house; 11 s to back out and get moving again, then on past the bend |

**For movement** (`src/shared/over.ts`, `edge`, with `ways.blocked` in movement.ts:916): a climb asks for 1.75 m of room above the edge also from somebody who crouches. Under the stairs of 9 the wall between the flights is 0.44 m high and has 1.36 m above it: with crouch and jump he stands up in the air, hits his head on the flight above, falls back, and the two with the chest see him. Tried in a throwaway copy: `low ? 1.29 : 1.75` there, and `top-down-crate:47` is green. Nothing else was run with it. In the game as it is, one gets over 0.4 m further down the flight, unseen, but with one tick to spare. `reports/r6/crate.ts`, `crate4.ts`.

**For physics, riders and cars** (`src/sim/mover.ts:136`, `lead()`): in 1 `drive` a rider of `overrun` jumps 2 to 5 m in one tick. Seed 1, tick 207 to 219 (6.9 to 7.3 s): sedan 3 pushes rider 112 from (3470.0, -413.2) to (3468.2, -413.7), through the blow (`army.ts:832`) and the bodies (`authority.ts:91`). He stands there until the car is past, and at tick 236 `lead()` puts him back to (3470.0, -413.2), where it had left him. Seed 4, driver 1.5 s late: rider 111, tick 255, (3478.5, -410.3) to (3482.6, -406.9), the pickup beside him. `lead()` goes on from his real place only if the counter `horse/shift/<id>` was written in the tick before, and its only writer, `horseCars`, went with `a3a9a0ccf`. Tried in a throwaway copy: compare his place with `on(w, s, o)` and rejoin whenever they are more than 5 cm apart, without the counter. Eight games, four seeds: 6 jumped before, none in the copy, and nobody in a car. `reports/r6/whomoves.ts` (names the line that moves him), `overrun2.ts`.

**Shared, from the same two audits, not repaired here:** whoever is carried (Ana in 1, the last man in 9) stays 0.85 m up in the air when the one who carries leaves the game (`src/sim/index.ts:323`, `roles.ts:100`, `authority.ts:77`: playing with friends). In 1 `overpass` the film and the mission ask for the same sentence, "No. No no no. Come on." (`film/scenes/overpass.ts:63`, `lines.ts:69`: voices).

**Left as it is, and why:** in 9 the line for the sweeper needs the guard within 14 m, for it is the guard who says it; in 1 the buzzer stays open after two seconds for a crew as well.

## 1 by hand from the title to the start of 2, 2 January

Developer tested, one run: `034e64ecb`, assets built-6, alone, difficulty as preset, keys and mouse through the play tool, the game standing still between orders. Seconds are game time since the title. Pictures and all notes in `reports/r6/m01d` (not in the repository).

**Nothing kept me from going on.** No death, no restart, 8:16 to the black picture after the title, one click into 2, which drives off. The truck was wrecked on the way (health 1); a van 25 m further on carries the mark, and the ending takes that van as well.

Nothing was repaired during that run; what has been since says so. Worst first:

| Second | What | Kind |
|---|---|---|
| 316, 323 | Beside the truck, with the back to it, where one stands to cover the mechanic: the camera sits over the cab, its light bar fills the picture, and I was hit blind | Camera |
| 347 | In full view, within half a second: mechanic and battery vanish, a woman in a red robe and the yellow road lamps appear. **Repaired since:** she was the mechanic, drawn as an ordinary neighbour from `drive` on (stage/missions/01.ts, test mechanic-01). His place at the side lay behind the parked pickup, and he shuffled along its front wing for two seconds: it is now at `START + 3.7, -9.8`, past its nose, 9 m in one line (`hideAt` in index.ts). quiet-hours:266 green alone and for two, as he also runs there when it is loud. The lamps still come on at once | `truck` to `drive` |
| 376 to 422 | Trees and posts stand close to the kerb and the truck skids wide. Five hits took health from 60 to 1, and it had not come back 50 s later; no first aid on the way | Driving, my driving too |
| 143, 172, 228 | Sliding along a wall the view turns by itself, 60 to 110 degrees. At the way out of the house, W held then runs back inside. 3 to 4 s each time | Camera |
| 131 to 144 | Ran past the open door to the courtyard, 10 s of searching, no mark | `run` |
| 221, 253 | The mark leads back out of the shutter and over the pool fence: the next point of the way lies at his own feet, so it shows straight ahead wherever one looks (`src/sim/way.ts`) | Shared |
| 438 to 443 | The mark points through big trees while the wide road and an overpass lie straight ahead; one single lamp on the lane to the right | `drive` |
| 462 | Up on the highway the mark jumps behind him: a U-turn, 5 s | `drive` |
| 178 to 188 | "Shutter under the white light!": neither can be seen from there, and there is no mark for 10 s | `run` |
| 337 to 349 | No sign how long the mechanic still needs; nobody mentions that the battery can be connected | `truck` |
| 481 | In the last film, within one shot, the light jumps from yellow to blue | Film |
| 474 | He seems to smile at the army | Film |
| 58 to 112 | Running into flower pots, chair, table and bench stops him dead, four times; a step aside frees him | Movement |
| 199, 285, 299, 332 | A neighbour glides in one pose; a face pokes through the lounge wall; a window frame hangs on in the broken wall; firing while walking back the gun points beside the shot | Looks |
| 2, first 10 s | Neither goal nor mark on the screen until one drives off (I also pressed Tab) | 2 |

Strong, and to be left alone: the falling house front, the lot on fire, both fights at the clubhouse, the man who surrenders, the lancers out of the explosion, the embankment with the riders, the army and the title.

## Next

Release night, 2 January, 03:15. Everything of mine is on `24fa20e6f2`; no job and no page of mine runs. Developer tested, no more.

1. 13, the coach: lead both bends below and beyond the loop together, or have it slower in the second. Traces of both bends from any start: `reports/r6/tools/bend.ts <seed> <seconds> <variant>`, the whole game `whole13.ts`. Always play the whole game afterwards: the single bend was clean while the next one broke.
2. 1, `truck`: the camera over the cab for whoever covers the mechanic with his back to the truck (316 and 323 s above). The worst place left in 1. Camera, shared.
3. 9, doorway on eight, and 1, the mechanic's new way: neither was in a picture of mine.
4. 9: play the lift with keys once more on the merged state. The lamp is played (1 January, 21:10): the mark is on it and it can be lit from where he stands.
5. `tools/play/play.mjs`: keeping one's turn at the chip for four minutes, and a clock that stands still between orders in sessions begun at the title, worked for a whole mission. Not committed, by order; the change is `reports/r6/tools/play-keep-turn.patch`.
