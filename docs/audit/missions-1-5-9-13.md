# Gameplay audit for Quiet Hours, Still Water, Top Down and Bus Loop

**Developer tested. Independent review is pending.** The lead supplied the baseline full solo contact runs on seed 1. Times are simulation ticks at 30 Hz, measured from the start of that game. A different route or a direct act start gives different ticks. The audit started on c7f024a8d. The Quiet Hours and Bus Loop recordings predate the support change in c90f76f22. I used tools/play on 1b4678c07 for Quiet Hours and on 4fdd92654 for Still Water and Top Down. I did not set a seed for direct keyboard starts. These observations need revalidation on the integrated build.

## Shared-system findings

| Mission and act | When and where | Observed and expected behaviour | Where to look |
| --- | --- | --- | --- |
| 01 Quiet Hours, run | 4577–5326, car park near (3599, −31.8, −319.5) | The empty suburban v17 settled a quarter metre inside parked car 1648. The loose car should stop at the parked body. In my replay left/stone stayed at (3582.60, −31.76, −331.40) through 4500, moved to (3583.97, −31.68, −329.09) by 4560 and stayed at (3599.03, −31.83, −319.31) from 4620 to 5460. It has no route or driver. | Vehicle contacts during and after a shove, src/physics/driver.ts and src/sim/vehicles.ts. The lamps, stone and arrows now follow the vehicle in the mission. No local repositioning. |
| 09 Top Down, drive | 20445–21951, mason at (136.52, −7.39, 62.50) | After the rescue the mason finishes his errand. He remains at eighth-floor height when the floor goes, 10.98 m above support. An idle person should begin falling with the loss of support. | src/sim/authority.ts checks unsupported soldiers in poses separately from s.people. src/physics/bodies.ts starts a descent when a lower height is requested. Check the case where no further errand requests one. The shared support check changed in c90f76f22. The old case still needs a new end-to-end count. |
| 13 Bus Loop, out | 16162, player at (−593.66, 13.62, −44.89) | The player changed position by 8.12 m in a tick at the bus. Reproduced on 11e744285 at 17012, 7.83 m from (−590.16, 13.55, −37.89) to (−593.66, 13.62, −44.89) as vehicle became 0. The counter reports 17013 because the next tick confirms the jump. Boarding should move the player through the door and preserve continuity. | Check the reach accepted by src/sim/vehicles.ts enter and the following assignment of an occupant's position. No mission-specific input gate was added. |
| 13 Bus Loop, tower | 14452, man-at-arms 293, (−601.50, 18.67, −55.55), 13.9 m from the player | The bridge crew member changed position 12.66 m in a tick after the winch sequence. He should stay with his support or retain its speed as he falls. | A replay without fingerprint divergence traced both horizontal writes to src/sim/authority.ts:85, columns 12 and 44, on 1b4678c07. At recording step 14450→14451, simulation tick 10980 after a retry, slot 292 moved from (−610.505, 18.911, −64.457) to (−601.501, 18.671, −55.554). src/sim/slabs.ts:64 applied only the 0.24 m descent. The contact counter confirms a jump one step later. The replay traced the writes with the original engine code. The support rules changed in c90f76f22 and need a fresh check. I did not save a game state at frame 14450. |

### Ownership and reproduction

- **Physics and driving** own the car overlap in src/physics/driver.ts, loss of support under the mason in src/sim/authority.ts and the shared solver writeback for soldier 293. The vehicle in the first case is the suburban, the parked object is car 1648.
- **Driving and interactions** own the boarding snap. Check the use range in src/sim/vehicles.ts and seat placement after the E press.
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

## Play coverage

“Developer tested” covers only the specified action. “Failed” records at least one observed fault. “Not tested” includes recorded inputs without a verified result. “Needs revalidation” covers observations on an earlier build or a repaired case still awaiting a repeat in play. Act starts are indicated explicitly. The tick numbers of a direct act start do not match the full campaign.

### Quiet Hours

| Fundamental | Observation |
| --- | --- |
| Physics | Failed. The shove in the lot leaves v17 inside car 1648. On foot after exiting the pickup I could jump beside its front corner without passing through to the other side. |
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
| Cutscenes | Developer tested in the sampled roof and down sequences. The cup was visible at the ledge and the car-park shot showed the tower falling behind the crowd. The latter was triggered directly with the film tool. |
| Progression | Failed on direct lift start. At ticks 9–197 it spawned me at (139.2, −7.39, 59.87) on floor eight, asking for the load at (142.38, −18.37, 64.06) three storeys below. The mission inherited a changing descent beacon for its start. Set resumeAt to the existing fifth-floor loom. Both direct-start regression cases now report floor five. No post-change keyboard retest. The previous two-player run finished on 7d340c200. |

### Bus Loop

| Fundamental | Observation |
| --- | --- |
| Physics | Failed at bus entry and on the falling tower. The new seed 1 run did not repeat the runner's jump to the handrail. |
| Locomotion | Needs revalidation. I observed the recorded player's climb onto the garage and descent to the bus. Manual traversal unchecked. |
| Driving | Failed on entry. The recorded player nevertheless drove from the loop to Tower Hall. Braking, reversing and the new tyre model unchecked. |
| Animation | Failed for the airborne tower soldier. The earlier paired recording showed students following one another down Jackson's stairs. |
| Camera | Developer tested on the rain opening and return. On-road occlusion and full rotations unchecked. |
| Aiming | Not tested for reticle alignment. The recorded game registered aiming and shots with the battle rifle and pistol. |
| Selection | Not tested for the selection UI. The recording registered a battle rifle swap in queue. |
| Interactions | Failed on entering the bus from its end. Use was registered during the tower sequence. |
| Cutscenes | Developer tested for the rain opening including the driver and returning player. The direct counted film started before the bus arrived, so the street and lobby were empty. It cannot verify disembarkation. |
| Progression | Needs revalidation. The seed 1 solo bot progressed through queue at 2265, tower at 11312, out at 14639 and counted at 18397, ending at 18428. A manual full game is unchecked. |

## Evidence limits

I reviewed sampled frames, including the 01 wake and title, 05 still and lamp, 09 roof and down, and 13 rain and counted scenes. The direct ending probes do not establish the transition from ordinary play. The wet bank was inspected from the player view and from the lake. The lift and lake keyboard probes each ran for about six seconds. I have no continuous real-time capture proving timing, animation continuity, input latency, handling feel or audio sync. I did not run independent comparison, blind review, adversarial review, a four-player clip pass, save and reconnect permutations, or transitions across all four missions. All remain open.

### Local evidence for the next reviewer

The implementation worktree retains the following evidence under reports/p3. These files are local to the Mac and are not tracked by Git.

- quiet, tower and shore contain input logs and contact sheets from the direct 01 drive, 09 lift and 05 lake sessions. For the pickup, see quiet/0004-sheet.jpg (ticks 270–553) and quiet/0005-sheet.jpg (through 698). For the two weapon changes, see tower/0002-sheet.jpg and shore/0002-sheet.jpg.
- The scene names identify the other sheets. For the wade, see k3-ferry.jpg. The sampled shots show staging, not continuous motion.
- k3-01.json and k3-13.json contain the two full-game contact summaries. The matching input tapes are under reports/k3-01 and reports/k3-13. The soldier 293 trace is k3trace2.log. The first divergent fingerprint was null through step 14455. No pre-jump save exists.
- k3-full5.log, k3-later.log, k3-aside2.log and k3resume2.log contain the test results below. The two fresh-start cases check the mission's initial location before the test moves the player into the lift.

## Automated checks

All 106 cases in tests/missions/still-water.test.ts passed on the merged c7f024a8d starting point, with no skips and no forced ticks. After the scene changes and c90f76f22, ten focused cases passed with no forced ticks. They covered the bridge handrail, guard climb, roof ropes, boardwalk and ferry. The nine Quiet Hours crowd tests also passed. Both direct lift-start tests passed after d9e8e8e5a’s change on the merge of 223dcda05. The full mission 01 counter run began before the runner change, and reproduced the two reported overlaps. There is no post-change full count for 01. The 13 counter run on the 11e744285 engine completed with the two shared-system jumps listed above. No zero-clip or complete co-op claim is implied.
