# Five opening missions in the full client

The [fourth pass](FOURTH-PASS.md) follows this baseline with the new recordings and balance results.

The most convincing moments were the flags seen through a chain-link fence, the truck meeting a solid line of shields, and a man passing under the floor of a boat. The weakest moments came when the player reached a destination well before the thing they had come to see.

## What was played

Each linked local recording is one solo run from spawn to mission completion in the high-tier client. The bench loaded render, terrain, buildings, vegetation, characters, vehicles, combat, stage, audio and UI. No debug bodies. Chrome was muted and the files have no audio track. Audio cues are connected, but their mix and direction still need a listening pass.

The [recorder](record-opening.mjs) uses the [pilot](opening-pilot.ts) to drive scripted input, the predictor and the solo worker one step at a time. Movement, encounters, shots and damage come from play. The camera can turn to look at the action independently of the bot's aim. The pilot knows the route, the props and the best place to look. This is a check of what the camera can show. A new player may miss those views.

The videos are accelerated. Capture uses a variable number of simulation steps between pictures, with extra frames around the main beats. [Camera marks](reels/cameras.csv) give the objective, video time, simulation time, player and camera XYZ, yaw and pitch in radians. Times below are seconds into the videos. Camera samples are the nearest recorded views. The MP4s stay in the local checkout and are ignored by Git.

## 01 · Quiet Hours

[Watch Quiet Hours](reels/01-quiet-hours-review.mp4)

The room is still lit by a television and a string of lights when the stone punches through the wall. That ordinary detail makes the hit at 1.35 seconds feel personal. The stairs are tight enough to make the first climber a genuine scare. Outside, the parking lot briefly feels like a place where people still have errands to run. Then you see what is waiting on the other side of the pool fence. The last stand asks you to look back across that same court for too long. The residents running past help, but the best image comes well before the last shot.

**Changes.** Put the player in the furnished third-floor flat and timed the incoming stone, plaster and cold light to the wall breaking. Connected Arba's room lighting, probes, glass and pool controller. A neighbour, moving lamp and lit landings lead around both stair turns. Turning off the alarm lights the cabin and reveals the belt early. Leaving it ringing attracts a climber. The casualty appears for pickup only after the belt is cut. The litter now turns through the two gates. Shooting the latch opens both fence layers. The first attacking files wait in sight, and the two distant formations sit on the grade. The clearest first look at the flags is at 58.45 seconds, camera (3530.45, −30.36, −322.70), yaw 1.79, pitch −0.03. Moved the pool file away from the return behind the building-four fence after tracing a 90-second obstruction there.

**After capture.** At 26 seconds the belt hangs in front of the sedan and the passenger clips its roof, camera (3482.33, −30.50, −292.83), yaw 7.50, pitch −0.12. Moved the passenger against the outside sill and placed the belt across his chest. The witness now stands farther to the side and ducks after the warning. The use prompt at 59.8 seconds previously appeared for a shootable latch. The gate can now be opened by hand as well as with a shot. Passing through after either action advances immediately. A compiled-city test found that the solid post itself blocked use, so both releases now sit on the near face of the chain. The test exercises real use from the walking path. These last changes have had code and simulation checks only.

**Remaining.** A cold direct launch could show the parking lot before the room arrived at camera (3525.89, −23.81, −292.65), yaw 0.80, pitch 0. The bench now waits for the buildings worker before it starts the pilot. The client owner should check the ordinary title-card path with a cold cache and keep it up until the starting room is present. The title card currently warms for a fixed 36 frames. The rescue and the last hold still have long fixed sections. The Arba marks and compiled tiles were available in place of a written PLACES guide.

## 02 · Toll Road

[Watch Toll Road](reels/02-toll-road-review.mp4)

Watching rain fall beyond the dry concrete gives the approach a useful rhythm. You can see the distance you have to run and the pillar that will get you there. By the time you climb back up, the first sight of the shield wall makes the pickup feel necessary. The red truck punching daylight through that line at 105 seconds is the best payoff in these five missions. Hooking the tow and waiting for the engine feel too similar on the way there.

**Changes.** Moved the ambulance out of the rescue camera, turned the van around, and used its lights to pick out cover. Added a bolt warning and a guide at the pillar. Removed the repeated warning about a ram that might already be gone. Shortened successful winch, ignition and padlock sequences. Tightened the cart and shield contact radii so the line breaks at the bumper. Added rail splinters and a visible flag on the foot route.

**Remaining.** At 90.8 seconds the player can stand through the pickup windshield, camera (2472.26, −24.41, −295.95), yaw 2.88, pitch −0.12. After capture the target moved to the driver's door and the mechanic moved clear. The simulation and camera still need solid queries against unoccupied vehicle bodies, with use allowed from outside the door. The impact is easiest to see at 104.95 seconds, approaching the gate with yaw 5.61 and pitch −0.18.

## 03 · Dine In

[Watch Dine In](reels/03-dine-in-review.mp4)

The most dangerous thing in this restaurant is the temptation to aim. There is enough time to wonder whether to eat, and the Quartermaster's little pause over his ledger says more about him than a speech would. Then a perfectly ordinary service opening becomes the shortest route out of a very bad room. The return through the side door is a nice reward for helping the cobbler. The hoard fight ends too quickly if you already know where both releases are.

**Changes.** Cleared the walking lane around the soup cart, bench and escort. The seated Quartermaster now writes and folds the parcel himself. He leaves when the truce breaks, with no second combat actor in the booth. Lit the hatch, cooler and escape through the window. In the recording he enters the fight through the loading door and the bot drops the rack in 3.3 simulated seconds. After capture he now comes in behind the player at the storefront and pursues them through the service pass when the cases fall. An abandoned version put him outside the door and stranded two of twelve test teams. Moving the entry to the threshold and directing the chase through the pass cleared all 60 retests. Also added a lantern to the supply cart after the sign goes dark.

**Remaining.** At 33.4 seconds the player's head masks the ledger and part of the seated man's face, camera (2657.14, −30.35, −332.27), yaw 4.58, pitch −0.09. A small shoulder shift would help. The roof at 58.05 seconds has a good silhouette but the loading door disappears below the parapet, camera (2665.64, −26.08, −333.03), yaw 3.54, pitch −0.38. The dark lane at 68.9 seconds prompted the cart lamp. The attack and lamp changes have had simulation and code checks only.

## 04 · New Year

[Watch New Year](reels/04-new-year.mp4)

The low shutter makes a fine hiding place, and the short run through the tunnel opens onto a field big enough for the truck to feel fast. The tournament is most fun when a horse and a pickup are sharing one strip of turf. It is also possible to reverse down the entire return leg, which makes the last two passes feel cheap. At midnight the fire on the field and the green and gold bursts above the stands finally share the frame.

**Changes.** Lit the relay, placed a runner in the tunnel mouth, marked the aisle and firing box, and moved the shells over the east stand with staggered tails. Watch the blast around 120 seconds. After recording, added lamps and pennants to outline the west crowd against the bright suite. The same Champion now gets an explicit charge target opposite the truck on every pass and dismounts where he finishes. A regression test checks all four bearings and the dismount position.

**Remaining.** At 24.75 seconds the west crowd reads as a dark mass at camera (1296.97, −34.52, −238.60), yaw −4.02, pitch 0.09. The bank changes need another look with the new lamps. At 42 seconds a large red flag blocks the camera, (1298.22, −34.41, −208.65), yaw −12.96, pitch −0.09. At 94.9 seconds the camera squeezes into the east aisle structure at (1339.70, −27.33, −208.35), yaw −13.99, pitch −0.12. The camera owner should fade close cloth and check the upward shoulder sweep against the underside of the seats.

## 05 · Still Water

[Watch Still Water](reels/05-still-water-review.mp4)

The lake works best when you stop trying to get anywhere. A diver slides under the viewing well, a second boat emerges close enough to touch, and the sky opens under your shoes. The long quiet crossing earns that last image. The trouble is that the canopy fills the centre of the ordinary driving view. Several stretches of grey water look interchangeable, especially after the spring, when the surprise has passed.

**Changes.** Cleared the initial camera of foliage. Added a dockhand, mooring, lanterns, a moving underwater silhouette, hands on the glass, bubbles and a lit knife by the shaft. The propeller now fouls only after arrival at low speed. A drifting crew can still free it outside the marked circle. A passenger can cut it while another stays at the helm. The motor restarts on its cue. The pilot gets nine seconds to look through the glass. After recording, shifted the bubble trail out from under the canopy and moved the patrol lantern onto the bow.

**Remaining.** The diver is visible at 29.3 seconds, camera (805.26, −30.85, −482.11), yaw 2.05, pitch −1.04. The split appears at 70.05 seconds, camera (656.63, −31.20, −382.29), yaw 2.24, pitch −0.94. These need a deliberate downward look. The roof dominates the patrol view at 48.3 seconds, camera (706.95, −35.35, −437.41), yaw 4.61, pitch −0.16. The stage and camera owners should check the −0.45 radian threshold in the [canopy cutaway](../../src/client/stage/canopy.ts) at a shallower angle and test a port-side shoulder offset. When the pilot leaves the helm to cut the line, the chase camera can hide the stern.

## Verification

All 300 [compiled-city runs](reels/runs.csv) completed with zero checkpoint restores. Each mission ran for ten seeds at three skill levels with one and four players. The four-player runs share one local simulation. No network or human run was measured. The first-time human estimates in the mission notes are still estimates.

| Mission | Regular solo | Regular team of four | Longest quiet, solo mean | Solo shots, mean | Failures |
|---|---:|---:|---:|---:|---:|
| Quiet Hours | 7m 33s | 7m 28s | 47.0s | 128.5 | 0/60 |
| Toll Road | 7m 07s | 7m 05s | 33.1s | 157.6 | 0/60 |
| Dine In | 7m 19s | 7m 12s | 53.4s | 65.0 | 0/60 |
| New Year | 8m 46s | 8m 46s | 31.9s | 99.6 | 0/60 |
| Still Water | 7m 31s | 7m 28s | 50.2s | 7.8 | 0/60 |

Quiet measures time between shots, hits, projectiles, explosions and the selected incidents in [the runner](opening-runs.ts). Under a stricter count, the restaurant and lake average 157 and 435 seconds without a shot or damage. Those stretches depend on the player watching the characters and water. The increase in challenge is primarily in coordinating actions. Only novice four-player restaurant crews recorded downs, ten in total. That leaves the combat difficulty curve unproven.

The solo pilot never ran out of every firearm at a one-second sample. In Quiet Hours, four-player groups averaged 0.6 to 4.1 empty player-seconds per run depending on skill. The pool placement cut the regular solo obstruction count from 22.9 samples to 0.8. Regular four-player groups still show 13.7 on average. A sample is one living, active soldier with at least 90 accumulated obstruction ticks at a one-second check. Counts can repeat for the same soldier. No required group blocked completion.

The project typecheck and the 29 opening tests passed. In the full test run, 242 of 244 tests passed. The four-player network case passed on its own rerun. The theatre and courthouse test still fails during its snapshot setup in [the stage test](../stage/stage.test.ts#L208). It inherits the full mission props and replaces their areas with seven custom marks. The test owner can clear the inherited props for that fixture or keep the original area map when overriding the marks.

### Reproduce

The city tests need the compiled city and height field. The films need the shared bench's muted Chrome and ffmpeg. Run from the repository root.

```sh
node --experimental-strip-types --test tests/missions/opening*.test.ts
node --experimental-strip-types tests/missions/opening-runs.ts 10 city
node tests/missions/record-opening.mjs 2 2 -review
node tests/missions/record-opening.mjs 3 1 -review
node tests/missions/record-opening.mjs 4 1
node tests/missions/record-opening.mjs 5 1 -review
node tests/missions/record-opening.mjs 1 1 -review
node tests/missions/reels/index.mjs
```
