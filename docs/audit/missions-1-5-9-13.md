# Gameplay audit for Quiet Hours, Still Water, Top Down and Bus Loop

**Developer tested. Independent review is pending.** Times are simulation ticks at 30 Hz. Current evidence under reports/round4 uses 7443aeb21 for the lot and the bus, then the merge of 3e54be1e9 for Top Down repairs. Older direct keyboard checks below used 1b4678c07 for Quiet Hours and 4fdd92654 for Still Water and Top Down. No explicit keyboard seed. Changes to shared systems require revalidation.

## Integrated comparison

Developer tested, no independent review yet. The 16 batches for 7443aeb21 contain 461 tests, 446 passed and 15 failed, none skipped. I repeated the failures against 372a00095. This comparison excludes the suites assigned separately by the lead, including top-down-way.test.ts. Only the following regressions were green on 372a00095. Evidence is under reports/round4/tests as k4-tests-*, k4base-*, k4shot-* and k4gait-* logs. The runner's exit status alone was unreliable, so the counts come from the TAP summaries.

- **01 first shot, solo**, quiet-hours.test.ts:266, run from seed 1. The guide was already hiding at (3577.78, −31.94, −373.54) between the player and enemy 13 at 3194, 3200 and 3212. The first shot came at 3282. The original test counts the horizontal line before any shot, regardless of crouching. The guide is drawn cowering in src/client/stage/missions/01.ts. These three samples alone do not establish a blocked bullet.
- **01 first shot, two**, same test. The players never reached armed in 4,800 ticks. The first was down at 2100 and again at 3900. At 4800 the two were still in run near (3563.39, −31.27, −301.48) and (3570.04, −31.27, −288.69). Zero sight lines were evaluated.
- **09 office crossing**, top-down-gait.test.ts, solo seed 2. See the films below. On 96958fa02 the changed test route passes with both solo seeds, two and four players. See k4gait-third.log and k4current-09-{1,2,4}.log. The movement and collapse assertions are unchanged.

**Still red on 96958fa02.** Both first-shot cases fail on different paths. Solo, pullsUp crosses the line at 2876–2888 and mate is hiding on it at 2978 and 2984, before shot 3383. Two players now reach armed at 3877, but runner7 at (3574.8, −32.24, −358.65) crosses the line to enemy 10 at 3985–4009 before shot 4015. See k4shot-now.log. I left the test and firing rules unchanged.

No new failures in 05 or 13. Typecheck passed on the route change. These 461 cases were run on the requested integration revision. Only targeted rechecks ran on the repair branch.

**Next.** Replay the first fight with the positions above and compare the crouching pose against the actual shot. Recheck the indoor chair collisions and camera with the shared teams. Hand the wing crossing and the ends of the boardwalk to an independent player.

## Shared-system findings

| Mission and act | When and where | Observed and expected behaviour | Where to look |
| --- | --- | --- | --- |
| 01 Quiet Hours, run | Seed 1, ticks 4500–4620, car park | Earlier, the empty suburban v17 came to rest 0.25 m inside car 1648 at (3599.03, −31.83, −319.31). On 7443aeb21 the shove sends it to (3582.02, −32.09, −339.63). It stays there, clear, through 5326. Fifteen probes across its outline every tick from 3001 to 6300 found no parked car. The old trajectory did not recur. | Shared driving. No mission repositioning. See lot.json and lot-film, including the side view. Smoke and debris obscure some frames. |
| 09 Top Down, drive | 20445–21951, mason at (136.52, −7.39, 62.50) | After the rescue the mason finishes his errand. He remains at eighth-floor height when the floor goes, 10.98 m above support. An idle person should begin falling with the loss of support. | src/sim/authority.ts checks unsupported soldiers in poses separately from s.people. src/physics/bodies.ts starts a descent when a lower height is requested. Check the case where no further errand requests one. The shared support check changed in c90f76f22. The old case still needs a new end-to-end count. |
| 13 Bus Loop, out | Direct start on 7443aeb21, E by the middle of the bus at about tick 430 | The old 8.12 m boarding jump did not recur. He walked round the front to the door, but crossed 2.95 m between samples 537 and 542. The camera cut to road and roof. I could not see him sit. | Driving and camera, handed to the lead. See king-of-marcos-play/bus13/0002.mp4 through 0006.mp4 and boarding.jpg. |
| 13 Bus Loop, tower | 14452, man-at-arms 293, (−601.50, 18.67, −55.55), 13.9 m from the player | The bridge crew member changed position 12.66 m in a tick after the winch sequence. He should stay with his support or retain its speed as he falls. | A replay without fingerprint divergence traced both horizontal writes to src/sim/authority.ts:85, columns 12 and 44, on 1b4678c07. At recording step 14450→14451, simulation tick 10980 after a retry, slot 292 moved from (−610.505, 18.911, −64.457) to (−601.501, 18.671, −55.554). src/sim/slabs.ts:64 applied only the 0.24 m descent. The contact counter confirms a jump one step later. The replay traced the writes with the original engine code. The support rules changed in c90f76f22 and need a fresh check. I did not save a game state at frame 14450. |

### Ownership and reproduction

- **Physics and driving** own the loss of support under the mason in src/sim/authority.ts and the shared solver writeback for soldier 293. The parked car overlap did not recur in this sample.
- **Driving and camera** own the transition from walking through the bus door to the seat and the cut away from the player.
- **Camera and cutscenes** own the close return from wake, and **camera** owns occlusion in the reeds. Check src/client/core/camera.ts and src/client/stage/film. **Progression** owns the initial facing after a direct start in src/sim/start-at.ts. These are separate from which floor the lift act specifies.
- **Movement and animation** need to recheck the shoulder shape reported by the lead during the opening of 01. I have no additional measurement of it. Check src/client/characters at rest after wake. The engine team is also investigating the previously logged loss of fallen soldier bodies during 09 lean. See [the earlier playback notes](../scripted/four-mission-playback.md).
- **Mission code** owns the three original lane offsets and car attachments in 01 crowd.ts, dropped.ts and the corresponding stage score. In 05 see walk.ts and src/client/stage/missions/05.ts. In 09 see siege.ts, lean.ts, index.ts and src/client/stage/missions/09.ts. In 13 see home.ts. Simulation files are under each mission's own content/missions directory.

## Mission-side findings

| Mission | Reproduction | Correction |
| --- | --- | --- |
| 01 | Run, 4158, flee/12 near parked car 383 at (3617.65, −31.61, −363.89). The static route check also caught runners 5 and 17 near the edge of the lane. | Brought the three runners closer to the middle of their existing lanes. The test now samples the parked lot at 30 Hz as well as checking wall clearance. |
| 05 | Reeds 13254, 13686 and 14043, then far 14400. The swimmer kept walking in the air over the missing boards. | The same gap detection that gives her lift now triggers a knee tuck and raised arms over a 0.44 s jump. |
| 05 | Call 20808 and lamp 20892. Two passengers hung above the water while leaving the skiff. | They place a foot on the gunwale, step down to the measured bed beside their own seat and wade with ground contact. |
| 09 | Knocking 2264 at (132.85, 9.18, 46.92). A climber walked in the air on the far side of the coping. | Kept the climb animation until the existing path reaches roof height. |
| 09 | Lean 9468–12387 at (153.78, −13.03, 72.27), including contact with things at 10203 near (157.69, −15.10, 75.23). | The guard used to try to pull himself up from anywhere on the slab. Only someone beside the lip now starts the standard companion climb. It raises him before crossing and cancels if the destination is blocked or unsupported. |
| 09 | Drive 20385, 20445 and 20694 near the van at (92, −23, 23), (88, −22, 25) and (106, −32, 65). | The siblings use the slope underfoot when walking beside the van. Only the seats follow the van's height. |
| 13 | Out 16588 near (−726.86, 10.67, −59.84). Soldier 272 was pulled 42.6 m after the bus. | A missed or lost grip ends the ride before any new handrail position is applied. No kick is added to an already separated soldier. |

## Direct entries and the tower ending

On 7443aeb21 the seed 27 restore and continue probe found no flags in 35 acts. It checks the act name. A separate position probe on seed 1 caught bad entries. In 09 look a fresh game resolved the previous act's exit beacon from inside, at (132.68, −25.69, 58.69). The tower correctly refused to fall on the player. In the old direct-start film, control returned indoors and the ending had still not fired at tick 521. In e230bc6eb the group starts clear at (112, −35.61, 122). The collapse runs without input and the next mission menu appears by 18 s. An occupied tower still prevents the fall. The exit and a call after four seconds guide anyone returning inside. See lookold and looknew, clips 0002 and 0003, and the one- and four-player retry and act-only fallback cases in tests/missions/look-09.test.ts.

In a fresh look, the tipping office had never moved. Desks and the floor supporting them were still on eight. The last collapse skipped the usual cleanup for ladders, shelves, railings and other obstacles. In frags-before/k4frags.log at tick 369, 1,637 pieces were resting near −7.4 m. Example (149.4, −7.35, 71.52), floor −7.4 m. The intact floor was invisible. The finale now uses the normal staged removal in tower.ts. It releases the office if still aloft, the jammed door, boarding, lift, counterweight and landing pieces with their floors. In frags-after the same tick has no stationary pieces at that height. Two vertical sections in the background fragment later. See lookfinal/0003.mp4 at 2–4 seconds. The renderer was still releasing 498 of 1,906 panels at 369. By 429 all panels were released. See k4frags-360.jpg and k4frags-420.jpg in both folders. These sampled pictures cover a direct start. The full approach after tipping the wing still needs play.

In 39f054a3d I set explicit entries where the old beacon was still at the start or midpoint of a completed journey. The nine direct starts in tests/missions/act-entries.test.ts failed with one and four players on 90a4f6c2a. Both crews now begin by the shutter, hood and deck in 01, on the slip and the two ends of the boardwalk in 05, on floors nine and three in 09, and at Tower Hall in 13. I chose the dry bank two metres past the last board to leave room for four. These placements cover direct starts and reconstruction from an act name. They do not reconstruct the previous vehicle position or the passenger list. In particular, a direct counted start still cannot show the complete arrival of the bus.

## Guard and archive

Both named tests in tests/missions/top-down-way.test.ts were already red on 372a00095. Diagnostics in reports/round4/tests use seed 3 and tower-local coordinates.

- At the ninth-floor door the rescue beat ran before the door action. The player heard the guard but the door retained 420 HP. He waited behind it near (−5.4, −10.92) until both errands expired. The test passed through the solid door on 213364adc. Its immediate child be2e67575 correctly stopped him and the durations were 64 s and 9 s, later 64 s and 7 s. In d57824fa5 the panel opens first. At tick 3 it has 0 HP. He reaches pane at 837 and book at 1173. A permanent assertion checks the signal and the panel as well as the original deadlines.
- On floor two, 2eb1bf37e passed the quiet route. In b49f766f1 I made turns gradual and missed that the first turn was also the initial direction. The left worker looked into the first rope aisle before he turned to his column. He saw a stationary player at (−9.8, 9.6) and raised the alarm at tick 69. In 41c3510e8 the group takes its posts facing the columns once. Workers can turn, notice players and leave on their own. The existing rope, beam and alarm assertions pass without changing sight or timing thresholds.

## Leaving the tilted floor

On 7443aeb21 the solo seed 2 test in top-down-gait.test.ts still found player 1 on the wing at tick 7794, 45.63 s into the tilt. He repeatedly jumped beside the torn wall, then slid downhill to (152.25, −11.21, 74.35). This test passed on 372a00095 and a33c43060, failed on the latter's immediate child a3cb75672 and reproduced on b806bc25b. The runs already differ on the roof. That comparison isolates a revision, not an individual step or collision. See tests/k4gait-*.log. The original b806bc25b retest is k4gait-now.log.

On 5c7c4b1c7, seed 2, I used the real camera, movement and jump keys after taking over a direct lean recording. Each numbered MP4 in a folder continues the preceding one. facts.jsonl records button durations in frames, turn in degrees, simulation position and health. Playback matched until I took control. I chose two of the starting points with lab placement to reproduce the failed run.

- **wing-from-desks**, normal approach. At tick 380, (140.68, −6.24, 67.09), the guard and torn wall crowd the view. Turning right reveals the opposite desks and the floor number. W and Shift for five frames, add Space for ten, keep running. Standing on eight at 435 with 100 health.
- **wing-at**, placed by the torn wall. Tick 511, (140.61, −4.54, 67.90). The diagonal jump in clip 2 scarcely advanced. Turning towards the rising edge and sprinting before jumping in clip 3 got across, standing at 686 with 83 health. More than 28 s remained. A separate steering check with the hanging wall removed changed the way back down but left the forward steps identical. No evidence of a missed 0.40 m step here.
- **wing-bank**, placed after taking control at the lower end. Tick 936, (152.25, −11.28, 74.57). Smoke obscures the first part. Holding Shift and W uphill, correcting right by 11°, then jumping caught the lip. The player pulled up and stood on eight by tick 1311, more than seven seconds before collapse. He kept 62 health through the crossing. A separate late attempt in wing-recovery slipped again after landing. Approaching diagonally or waiting till the last seconds remains risky.

The search for a walking route took the bot to the torn side. Running and jumping alone got it across, then it wandered back over the gap at tick 7320. In 96958fa02, tests/missions/tower.ts, the test player now sprints uphill, jumps as the next stride loses support and looks back at the wing from the firm landing. This only changes normal input frames during lean. No change to the shared bot, player physics, wing, timer or assertions.

The first low-end take was discarded. In reports/k4winglow the original run called the bot's path search between inputs. Node and browser replays both differed from that run at tick 720. Replaying just the same controls and commands into reports/k4wingclean, then playing that recording again, matched all 34 Node marks and the browser at 940. See tests/k4copycheck.log. This isolates the original run, not the exact source of the difference.

## Furnished Arba

Pictures of Arba before the merge of 2f33d9b88 lacked the library, colour and surface binaries. Disregard the earlier indoor visual judgments. tools/whole.ts linked all three to the built copy. The following checks use the restored assets at High, seed 1. Local films and facts.jsonl live in reports/round4/arba-<act>. A start clip uses the actual act entry. Other clips begin with a lab placement at the named room, then a clockwise turn, W, D and W at 30 Hz. They test short movements, not the journey between rooms.

- **Home** on b806bc25b. In reports/round4/arbawalk/0002.mp4 the phone, mattress, lamp and pillow are in view. The tracking shot follows him sitting up without a wall covering the image. In 0003.mp4 he stands, the view passes close to the wall on his right and settles behind him facing the desk. A turn shows the bed, chair, desk, bathroom and door. The player stopped back in the bedroom at tick 617. The title film is outside Arba on the overpass. I did not repeat it as an indoor scene.
- **Run** on 39f054a3d. In start.mp4 at ticks 58–74 the red gaming chair cuts through the player at (3517.15, −25.36, −295.42). The centre is 0.33 m from the seat at (3516.905, −25.36, −295.638) in arba/props.live.json. tools/city/heroes/arba/home.py:254 adds the model with no solid or loose collider. In kitchen.mp4 the view enters a dark cabinet for 0.20 s at 0.77 s, around tick 195 at (3523.16, −25.36, −293.01). The laundry is furnished with machines and a folding table. A soldier crosses the close camera. The passage sample is outside the breach. Shared city collision and camera findings sent to the lead.
- **Armed** on b806bc25b. A fixed-position check in the real city found Ana in partition 1845 of building 105 at (3552, −31.94, −376.5) and bang1 at (3583.42, −32.20, −367.43) in wall 512 by the shutter. Both contacts persisted from spawn to tick 60, solo and four. Shifted Ana 0.35 m along the corridor in places.ts and the neighbour 0.40 m along the shutter in dropped.ts. Tests in residents-01.test.ts failed before and pass after. In firstAid.mp4 at 324 Ana sits clear along the window. At 420 the lift prompt appears with a wall in view, no button press tested. The phone and cables offered use, the lounge has its lamps and tables, the office desk and chair are visible. The near dining chair at (3513.335, −31.9, −365.771) visibly overlaps the player in club.mp4 around 573. Check tools/city/heroes/arba-club/furnish.py with city collision.
- **Truck** on b806bc25b. The opening is outdoors by the pickup. In ice.mp4 at tick 171 the camera looks into a corner by the freezer, then looks past a bicycle and into the fight. This test began on the encounter mark. The nurse and lamp sites are outdoors. I did not test fighting through every room or every costume and animation.
- **Drive** on b806bc25b. The start is beside the pickup. In a separate clubhouse probe the chair contact repeats at tick 267, player (3513.69, −31.90, −365.57), chair centre (3513.335, −31.90, −365.771). Neither this probe nor the earlier one establishes an uninterrupted return from the road.

## Play coverage

“Developer tested” covers only the specified action. “Failed” records at least one observed fault. “Not tested” includes recorded inputs without a verified result. “Needs revalidation” covers observations on an earlier build or a repaired case still awaiting a repeat in play. Act starts are indicated explicitly. The tick numbers of a direct act start do not match the full campaign.

### Quiet Hours

| Fundamental | Observation |
| --- | --- |
| Physics | Developer tested for the empty suburban in the lot. The runner near car 383 still registered contact at 3753 outside the player's view. The partial recording also flagged runner 4. No whole-mission claim. |
| Locomotion | Developer tested for walking, sprinting up to the truck, stopping, stepping sideways and jumping by the bonnet. |
| Driving | Developer tested on the previous vehicle model. At the direct drive start I turned back to the pickup, pressed E, held W and steered left. The pickup reached the road and hit a tree. S moved it back clear. E put me outside. |
| Animation | Needs revalidation. I saw the pickup entry, exit and jump in sampled frames. The phone and hand were together at the ear. I did not inspect every joint. |
| Camera | Failed. A nearby wall obscures the right side after wake. The direct drive start faced away from the pickup. See below. |
| Aiming | Not tested with a gun in the direct drive start. The player had only a knife. |
| Selection | Not tested with multiple weapons in that start. Pressing 2 with the knife did not produce a second weapon. |
| Interactions | Developer tested. Drive appeared near the bonnet and changed to Get out on entering. Get out returned control on foot. |
| Cutscenes | Developer tested in the sampled phone call and driver close-up, army reveal and title. The return from wake has the camera issue above. |
| Progression | Needs revalidation. I observed the seed 1 solo recording through overpass at 10674 and completion at 10953. This is a bot completion. I drove the start of that leg with real controls. |

Direct drive start, ticks 1–139, around (3491, −32, −402). The game said the truck was running, but the camera faced parked cars, away from the flashing pickup. Turning around revealed it. A direct start should face the immediate task. Check src/sim/start-at.ts and the camera handoff. After the opening in home around (3518, −25.36, −294.47), the wall covered roughly two fifths of the picture for as long as the character stood there. Check the return lens and obstruction handling around 13 seconds in wake. The direct drive session reported missing Arba assets. I did not establish whether the assets affected these faults.

### Still Water

| Fundamental | Observation |
| --- | --- |
| Physics | Failed in the baseline jump and landing cases above. Saw the player exit the flooded hall in the previous camera pass. Current-run coverage is incomplete. |
| Locomotion | Developer tested for the passengers wading up the bank after the rail change. At the direct lake start, W and Shift took me up the slope between ticks 33 and 56. Space put me in the air by tick 172 and my feet were back down at 193. Swimmer gap landing in a fresh full playthrough is unchecked. |
| Driving | Not tested with real controls in this pass. The previous patrol-side replay showed the bell beside the hull and clear space between the two boats. |
| Animation | Failed in the baseline walking-over-water shots. In the follow-up from the lake the resident and skipper stepped out separately, bent their knees and waded onto the bank. The swimmer's new airborne pose has no close gameplay film yet. |
| Camera | Failed from the controlled position in the reeds at (577.5, −37.76, −150), call, ticks 1110 to 1260. The reeds filled the frame, hiding the landing. This is a deliberately chosen viewpoint. Check near-camera vegetation fading. |
| Aiming | Developer tested for raising and firing both weapons towards the trees. At tick 76 the pistol was aimed and by 115 the shotgun was aimed. No range calibration. |
| Selection | Developer tested. Key 2 changed the pistol to a pump shotgun. A shot changed the HUD from 7 to 6 and a reload brought it back to 7 by tick 154. |
| Interactions | Not tested at the bells. E had no target on that slope. The lead repaired the interaction through the bell drum. |
| Cutscenes | Developer tested in the sampled shots. The lamp reflected on the water, the hand rose against the underside of the glass and the view returned behind the player. The ending showed the lamp and the light beneath the water. |
| Progression | Not tested end to end with real controls. A controlled call replay entered lamp at about tick 1290. |

### Top Down

| Fundamental | Observation |
| --- | --- |
| Physics | Failed in the baseline tower, guard and mason cases above. |
| Locomotion | Developer tested for sprinting, strafing, jumping and landing in a fight on the direct lift start. The guard cleared the sill with his feet before crossing in the companion climb test. Full stair descent with live keys unchecked. |
| Driving | Not tested with live keys. A prior drive test covered a friend taking the wheel during the greeting. |
| Animation | Failed in the baseline rope and van cases. The rope regression now checks climb posture above roof height. New van close-up unchecked. |
| Camera | Developer tested in the sampled roof opening and return behind the player, and switched to shoulder view beside the water cooler when I aimed. The earlier lift pass showed the loading area. No sweep of every room. |
| Aiming | Developer tested. In the water cooler fight, RMB brought the pistol up and LMB fired, with ammo down to 14 at tick 80. The shotgun fired at the partition and I saw the impact and dust. No measurement of reticle error. |
| Selection | Developer tested. Key 2 changed from pistol to pump shotgun by tick 91. I fired at 115 and reloaded to 7 by 127. |
| Interactions | Not tested with live keys. |
| Cutscenes | Developer tested for the direct ending. See the tower comparison below. The earlier rooftop sample showed the cup at the ledge. No full-game transition test. |
| Progression | The previous dynamic beacon started lift on eight. Explicit placement on five passed both direct-start cases. The same fault in look put a fresh player back inside, where collapse would endanger them. The ending now starts outside, with an exit cue for anybody who re-enters. |

### Bus Loop

| Fundamental | Observation |
| --- | --- |
| Physics | The earlier 8.12 m bus jump did not repeat. Boarding still needs a continuous seat transition. The old airborne tower soldier needs revalidation. |
| Locomotion | Needs revalidation. I observed the recorded player's climb onto the garage and descent to the bus. Manual traversal unchecked. |
| Driving | Direct out, boarded and drove into the first fight with steering and brakes. Camera cut obscures the transition into the seat. Full route and reverse unchecked on the new vehicles. |
| Animation | Failed for the airborne tower soldier. The earlier paired recording showed students following one another down Jackson's stairs. |
| Camera | Failed. A post obscured the player around ticks 14–50 and the view cut away at the bus door. |
| Aiming | Not tested for reticle alignment. The recorded game registered aiming and shots with the battle rifle and pistol. |
| Selection | Not tested for the selection UI. The recording registered a battle rifle swap in queue. |
| Interactions | The player now walks around to the door on E. The actual seat entry was obscured. |
| Cutscenes | Developer tested for the rain opening including the driver and returning player. The direct counted film started before the bus arrived, so the street and lobby were empty. It cannot verify disembarkation. |
| Progression | Needs revalidation. The seed 1 solo bot progressed through queue at 2265, tower at 11312, out at 14639 and counted at 18397, ending at 18428. A manual full game is unchecked. |

## Evidence limits

I reviewed sampled frames, including the 01 wake and title, 05 still and lamp, 09 roof and down, and 13 rain and counted scenes. The direct ending probes do not establish the transition from ordinary play. The wet bank was inspected from the player view and from the lake. The lift and lake keyboard probes each ran for about six seconds. I have no continuous real-time capture proving timing, animation continuity, input latency, handling feel or audio sync. I did not run independent comparison, blind review, adversarial review, a four-player clip pass, save and reconnect permutations, or transitions across all four missions. All remain open.

### Local evidence for the next reviewer

Earlier checks are under reports/p3 in the implementation worktree. These files are local to the Mac and are not tracked by Git.

- quiet, tower and shore contain input logs and contact sheets from the direct 01 drive, 09 lift and 05 lake sessions. For the pickup, see quiet/0004-sheet.jpg (ticks 270–553) and quiet/0005-sheet.jpg (through 698). For the two weapon changes, see tower/0002-sheet.jpg and shore/0002-sheet.jpg.
- The scene names identify the other sheets. For the wade, see k3-ferry.jpg. The sampled shots show staging, not continuous motion.
- k3-01.json and k3-13.json contain the two full-game contact summaries. The matching input tapes are under reports/k3-01 and reports/k3-13. The soldier 293 trace is k3trace2.log. The first divergent fingerprint was null through step 14455. No pre-jump save exists.
- k3-full5.log, k3-later.log, k3-aside2.log and k3resume2.log contain the test results below. The two fresh-start cases check the mission's initial location before the test moves the player into the lift.

## Automated checks

All 106 cases in tests/missions/still-water.test.ts passed on the merged c7f024a8d starting point, with no skips and no forced ticks. After the scene changes and c90f76f22, ten focused cases passed with no forced ticks. They covered the bridge handrail, guard climb, roof ropes, boardwalk and ferry. The nine Quiet Hours crowd tests also passed. Both direct lift-start tests passed after d9e8e8e5a’s change on the merge of 223dcda05. The full mission 01 counter run began before the runner change, and reproduced the two reported overlaps. The repeat covered the first 6300 ticks only. The 13 counter run on the 11e744285 engine completed with the two shared-system jumps on that build. No zero-clip or complete co-op claim is implied.
