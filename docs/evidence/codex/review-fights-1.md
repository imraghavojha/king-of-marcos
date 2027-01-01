# Refused · Fights and the army · 1 January

Build `948060b03749fb449dcdf103aaaeab497b33446b`. Independent review, solo.

| Acceptance line | Verdict on this build |
|---|---|
| 6 Aiming, recoil and hits | **Refused.** Shots aimed at empty steps kill two men left of the cross. An accurate mounted hit gives little immediate feedback. |
| 7 Selection and reload | **Accepted in the filmed changes only.** Slot 2 interrupts five reloads, including 03 at 5.20 under fire. In 12, slot 3 at 3.40 cancels the empty crossbow reload, Pump Shotgun and seven shells by 3.53. Lever reload interrupts on fire. Mounted, in-car and controller cases untested here. |
| Throwing, 6 and 7 | **Refused.** Two presses lost during pumping. A successful throw leaves without a readable release. |
| 1 Physics, 4 Animation, 5 Camera in combat | **Refused.** The downed player covers his sight, the Herald snaps back, a melee hit reads short and the camera loses the player at the court bench (10, 9.35, backing into the plant at −175.4, −25.34, 722.4). |
| 2 Movement, 8 Interactions, 10 Progression in combat | **Refused for sign-off, incomplete.** The rig gives a timely prompt. Solo E recovery works but a fresh hit lands as he stands. No full route, death through restart or co-op rescue tested. |
| Army, allies and bosses | **Refused.** The mounted warning can play entirely behind cover. See the individual judgments below. |
| 3 Driving, 9 Cutscenes | Outside this combat review. |

My comparison from memory, no reference clips measured. Left 4 Dead 2 lets me read a weapon change and a crowd breaking around bodies, both good here. I miss The Last of Us’ clear contact between a hand, a weapon and the person hit. Against Kingmakers the failure that matters is losing the one dangerous horse among scenery.

## What I saw

**03 house, collapsed booths (2660.31, −32.29, −335.30).** Strafe and throw indoors. The grenade downs me at 7.87. Back up holding aim and fire. At 9.40–10.50 [my own body fills the cross](fights/down.jpg) as I twist over the rubble. I hear muffled reports, spend all seven pistol rounds and cannot see a useful target. The first round hits the floor at (2664.33, −32.29, −333.33). No soldier hits in this burst. Even when down I need a clear line of sight to use the sidearm.

**03 house, facing the counter (2660.35, −32.29, −331.84).** At 2.17–2.28 the cross touches the upper right of a round shield, clear of its wearer’s helmet to the left. One pistol round kills him with a logged head hit at (2661.53, −30.76, −329.98). His head kicks back and the shield tips. The sight and hit points are close in the simulation, but the visible shield suggests a block. Check the shield and head pose against the hit test.

**12 dark, fifth-floor stacks (−397.90, 17.40, 68.65) toward (−400.26, 17.40, 65.18).** Fire the crossbow into the shelf, switch to the pump and blast through it. A voice is still explaining how the Archivist listens when the subtitle changes to “He’s going for the rope” by 5.52. The call requested at 4.90 only starts playing at 6.85. At 7.60 the alarm triggers, at 7.63 the bell cuts across the end of the first warning. The whole repeat comes after the alarm. The subtitle stays through 9.41. Give the urgent call priority so a listener can turn and stop the runner, and stop calling once the bell rings.

Good in 12. A red × warns about rubble at 7.95. From (−400.23, 17.40, 65.83) firing again at 9.00 hits an arm across the stacks. The man with the staff closes through the broken shelves as I back up, in my light at 12.40–13.20.

**06 keys, mess table (606, −36.05, 80.35).** Aim slightly down into the gap to the right of the diners. Hold fire without moving. [At 0.80 the cross is on empty steps](fights/aisle.jpg). No obstruction sign. At 0.83 the requested point is (586.58, −35.42, 79.67), 19.44 m away, but the shot hits 212 in the chest 4.50 m away, left of the cross. At 1.03 he dies. At 1.20 and 1.40 the same happens to 210 farther down the bench. The over-shoulder shot can meet someone before it reaches the cross. Show this on the sight just as for a wall. Inferred cause in `src/client/core/aim.ts`, soldierRay checks the camera ray but barrelBlock only tests scenery.

**06 keys, beside the broken pen (601.55, −36.05, 78.52).** Get surrounded, back off, stop, then hold E when down. At 14.77 he drops the pump, draws a pistol and “Get up” appears. Four men wait in a line by 16.36. At 19.27 he is still on one knee in the picture, E completes, health 57, pump recovered. At 19.37, before he finishes straightening, 205 staggers him to 54. I hear the thump and see the red arc at 19.40. He can run through at 20.00. Allow a visible opportunity to react as he stands. This checks self-revival only.

Good in 06 at the table. The first shot brings the diners up, a horn sounds and men come around the table and over the bench. At (597.71, −36.05, 78.43) G with the pump ready launches at 7.63 and blows the pen open at 8.07 with a sharp report, debris and a clear change in the route.

**16 quad, cart beside the tents (−259.78, −9.94, 21.29).** Second lost throw. Sprint while changing out of a rifle reload, fire the pump twice, let go and press G at 5.30, half a second after the second shot. Even holding it until 5.60, past the nominal pump interval, gets no throw, no click, no message and no projectile. The same input fails again in the court below.

**10 court, beside the bench at (−175.39, −25.34, 722.45).** G can be lost. Shotgun at 8.20, release aim and trigger, G alone at 8.50 for 0.27. [His hand comes off the pump](fights/pump.jpg), a red shell spins up. I hear the rack. No grenade, refusal or delayed throw by 10.13. Measured no projectile event. Compare 08 after the pump has settled. Inferred from `src/sim/players.ts` fire and line 496, the press must fall outside the gun cooldown and is forgotten even with a grenade in inventory. Accept the command as soon as the hand is free or signal the refusal. The judge had yet to arrive. This is an extra weapon check, excluded from fight count.

**16 quad, bin by the tree (−262.30, −9.94, 19.49).** Let a shield and a man in a broad hat close, advance and shoot. At 12.63 the shield bearer takes pellets and falls. At 12.70 the man to the right takes 17 health from me (83 → 66, same attacker 1419 as at 10.67). At [12.73](fights/swing.jpg) the red arc is already there, but his weapon is still over the falling man. The downswing crosses that body and finishes low. I cannot see it reach me. Make the impact read on the body it hurts. This is a visual judgment, not a measured collision gap.

Good in 16 at (−264.36, −9.93, 21.82). The crowd is already running before the shot. At 0.97 the rifle hits the head at the sight point 8.65 m out. At 1.3–1.8 men fold into the lane, a shield tumbles and others run past. I hear a cry, the burst and a heavier collapse. At 12.63 the sight points between the two attackers well beyond them, the spread hits the nearer shield bearer at 1.92 m. Spread and the offset between lens and gun could both explain this.

**15 duel, field at (−1270, 21.76, −12).** Turn right across the sheds and fire through the tree as the captain rides in. At [3.20–3.27](fights/arm.jpg) the sight point (−1307.62, 23.40, −40.52) agrees with a piercing arm hit (−1307.62, 23.32, −40.52), the only soldier hit in the clip. I see the muzzle lift. I hear a shot under the first line, cannot separate the hit from a miss. His legs keep moving under the leaves. Measured `hit.punch` at 3.24, but `rider/hurt` only at 8.70, after he rode behind the yellow house at 6.68. Inferred from `field.ts` captain, the boss update waits until after his approach and pause. Give an immediate distinct answer even during the entrance.

**Same duel (−1274.8, 21.96, −15.53).** The horse lesson fires out of sight. `rider/rears` at 8.70, voice at 8.92. I hear the warning clearly. I cannot count four shotgun reports under it, though ammo and flashes show 10 → 6 at 9.27–10.07. Wood hits at the tree, no hit on him. Each shot should still have a distinct crack under speech. `rider/first/pass` at 11.63 with no lance in sight. Require a visible or directionally clear first demonstration. This angle is a placed start.

Good at 15, same field. At 4.27 R begins feeding the lever action one round at a time. 4 → 8, four insertions, aim works while loading. Firing interrupts at 6.23 and leaves seven. 2 at 7.50 brings up Auto Shotgun with ten, runs and fires.

**08 herald, turntable at (144.17, −33.67, 260.38).** Shoot, reload, switch to the pump, sidestep left while swapping shoulders and shoot as he closes. At 4.00 the Herald’s red cloak is across my backpack. At [4.300](fights/staff.jpg) I see his staff and impact sparks but no head or torso. At [4.333](fights/return.jpg), one frame later, his head, torso, cape and open book are upright against the barrel. The cross is still over the exit. I cannot read a block versus a stagger from this. Keep him and the book together through the recoil. Cause unproved.

**08 herald, stage edge (144.34, −33.67, 261.92).** Strafe right, G at 5.27. The pump flicks upright then down. At 5.30 a grenade is already behind his head, at [5.37](fights/grenade.jpg) it crosses the red post while the muzzle goes down toward the lights. No hand carries it through release. It flies toward the sight while he faces the audience. Show the arm and release in the direction of the throw.

Good in 08 at (144.41, −33.67, 260.72). Pistol 15 → 11 in the first burst, visible lift and settle. R at 1.80, 2 + aim at 2.27. At 2.40 both the name and the gun say Pump Shotgun, seven shells, then six and five. No wait for the pistol reload.

## How the ranks respond

* Seen in 06 keys, back along the pen from (601.25, −36.05, 78.95). At 3.80 a shield and raised sword come from the left. At 4.80–5.47 a man takes the high route over the table, shield up. At 10.20–12.70 the stop sign comes up the middle, another man cuts in from the broken pen and the bench side fills too. I can see the encirclement. I cannot tell whether an order or individual pursuit caused it. The open lane closes where I chose to stop.
* Heard in the same room, the horn at 0.87 is immediate. The alarm in 12 gives less usable information. In 16 at 0.97 I can see who is running away and by 9.00 who is coming back at me. I could not identify a particular leader causing the rout or a particular ally scoring a hit.
* Inferred in 16 quad. `friends.ts` excludes bosses and usually skips targets near a player. The `friends/1` event at 0.43 in the camp is evidence of a stage change only. I cannot certify help or passage around friends from this angle.

## Bosses across the sixteen missions

Can I work it out without being told? Is it fair? These are inferences from the campaign rules unless a film is named. A fair rule still needs a visible warning. Paths below start at `content/missions/NN-*/`.

| Mission and opponent | Readable unaided? | Fair? |
|---|---|---|
| 03 house · Quartermaster | No in the opening. At 7.0 “Five left in that one” matches the pump but I could not identify the speaker among the men rushing the counter or infer the reload bait. | Yes on paper. Walking in, waiting and dropping the cases also work. He pauses after swinging. See `boss.ts`, rise and HIDES through DUST. |
| 04 The bowl · Champion | Partly. Dodge the lowered lance, hit him when spent. Nothing in the shield tells a second shooter whose angle counts. | No in co-op by inspection. In `champion.ts` blow, damage is restored and the exposed side is tested against the **nearest** standing player. With shield chosen and no other opening, leave one at his front, shoot from his bare side with the other farther away, then trade distances. The same angle can count differently. Needs two-player film. |
| 08 herald · Herald | No. The diamond sat beside EXIT. The light drew him but the subtitle explained why. “Lure him into light” at 9.0 becomes “Use the rig now” and E, “Turn stage” at 9.6. | First opportunity seems fair, with a clear action when ready. The close clash above is unreadable. Later rigs unplayed. |
| 10 court · Pilgrim captain | Partly. A sword raised slowly and a knee down invite a dodge then a grab. | The first grab is unfair in the rules. `captain.ts` belt removes the active key on the first sustained attempt and stands him up. Later attempts work, repeated exhaustion also ends it. |
| 12 dark · Archivist | Partly. The cane taps and he approaches gunfire, but a voice tells me that he listens before I can see him clearly. The list can be taken without killing him. | Likely fair in the open. He commits to a spot. Check behind shelving since the final radius check omits cover. The campaign runs `blind.ts` via `life.ts` called. The book phases in the boss README do not describe this encounter. |
| 15 duel · Orsola captain | No from this side. His horse’s fear of noise is explained aloud while both are hidden. No obvious reason to stay by the loose horse. | First lesson unfair here. Alternatives look forgiving in `field.ts`, shoot him, keep his loose horse or survive until he leaves. Dodging the actual pass remains untested. |
| 16 quad · Pilgrim, Red Boar, Guild and Orsola captains | For each, yes to going past. The stockade is the job. None has a separate defeat condition here. | Fair to bypass each. `index.ts` sends surviving captains as guards from cover, and `king.ts` calls a truce. Return after defeat is already on the waiting list. |
| 16 king · King | His open hands suggest a truce. Rope versus bench needs the prompt. | Yes. No attack to dodge. Listening, sitting, helping and shooting all have a continuation in `king.ts`. |
| 01, 02, 05, 06, 07, 09, 11, 13, 14 | No dedicated boss fight found in campaign spawns or act gates. | Not applicable. |


## Repeat on the reviewed build

Six fights (03, 06, 08, 12, 15, 16), plus the empty court in 10. Direct act checks with human key sequences, no pilot or invulnerability. High, seed 1, 30 frames per game second. Local files in `reports/fights/`. Times start at each film’s first frame. These cannot establish wall-clock latency. Video Understanding frames, slow samples down to adjacent frames, audio separately. Photos link to details only.

08 is silent `tools/play/play.mjs`, 960×540, first order after opening, `king-of-marcos-play/f08/0001.mp4`. Others are `NN.mp4` plus `NN.json` from the shared `film-with-sound/sound.mjs` with the play tool’s placement command, extra startup wait and per-frame snapshot and event logging in a local copy. Muted offline mix, 832×468. Ignore the setup jump in the opening frames of those placed starts. 16 reported two Vite 504 dependency errors, effect unknown. No such errors in the other completed clips.

Use `--mission NN --act ACT` with the place below as `--at` in tools/play or `--place` in the local recorder. The following orders are in tools/play notation. Split at a semicolon if longer than its film limit.

* 06 keys (606,-36.04,80.35). `wait 0.45; rmb 0.35 turn 0 -4; rmb+lmb 0.7; w+shift 0.8; c+rmb 0.65; rmb+lmb 0.65 turn 0 -3; r 0.4; 2 0.65; w 1.1; f 0.3; wait 1.5; g 0.2 turn 0 -55; wait 2.2; wait 0.5 turn 0 48; s 1.25; wait 4; w 1.5; e 2.4; w+shift 1.1`
* 12 dark (-398,17.45,67.5). `wait 0.35; wait 0.65 turn 89 0; w+shift 0.9; rmb 0.45; rmb+lmb 0.4; s 0.6; 3+rmb 0.45; rmb+lmb 1.4 turn 0 -5; a 0.7; w 1.2; f 0.25; s+rmb 0.75; rmb+lmb 1.25; s 1.6; e 2.3`
* 03 house (2659.11,-32.29,-332.88). `wait 0.4; wait 0.75 turn -108 -3; w 0.55; rmb 0.5; rmb+lmb 0.5; s 0.5; rmb 0.5; rmb+lmb 0.8; r 0.65; 2+rmb 0.6; rmb+lmb 1.25; a 0.65; g 0.2; s 1.1; f 0.35; s+rmb+lmb 1.55; d+x 0.7`
* 08 herald, default. `wait 0.6; rmb 0.5; rmb+lmb 0.7; r 0.45; 2+rmb 0.5; rmb+lmb 0.7; a+rmb+q 0.45; rmb+lmb 0.8 turn 6 -2; d 0.6; g 0.35; s 1.2; w+shift 1.1; f 0.4; s+rmb 1.3`
* 10 court (-180.5,-25.34,720.5). `wait 0.45; w 0.65; rmb 0.45; rmb+lmb 0.6; s+rmb 0.45; r 0.5; 2+rmb 0.5; rmb+lmb 0.7; w+shift 0.85; a+x 0.65; f 0.3; e 1.2; s+rmb+lmb 1.1; g 0.25; s 1.4`
* 15 duel (-1270,22,-12). `wait 0.35; wait 0.85 turn 121 1; rmb 0.6; rmb+lmb 0.9; rmb 0.45; rmb+lmb 1.05; r 1.55; rmb 0.4 turn 0 1; rmb+lmb 1.25; 2 0.45; w+shift 1.3; rmb+lmb 1; d+x 0.7; s 0.8`
* 16 quad (-265,-9.96,22). `wait 0.4; w+rmb 0.55 turn 0 -2; rmb+lmb 0.85; d+rmb+lmb 0.6 turn 4 -2; r 0.35; w+shift+2 1.2; rmb+lmb 1.3; g 0.3; a 0.65; f 0.3; s 0.65; wait 2.9; e 2.5; w+rmb+lmb 1.5`


The agreed usage cutoff was reached while the last film was running. Remaining checks include stick input, calibrated 2/8/30 m marks, firing over a sill, riding, ladder climbs, sustained pressure on stairs and doorways, allied obstruction, death and return, the later boss phases, first-time discovery and multiplayer. No mission verified.
