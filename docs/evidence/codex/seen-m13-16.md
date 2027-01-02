# Missions 13–16, picture and sound

Independent review of `948060b03749fb449dcdf103aaaeab497b33446b`, solo, High, 832×468, seed 1. No game changes.
Local films and matching input, position and sound logs in `reports/seen1316/<name>.mp4` and `.json` in this checkout. Times in seconds from film start, positions are the player.
Recorded using the shared `film-with-sound/sound.mjs` with `--keys`. Offline game mix, 30 steps/s. Reviewed with Video Understanding, sampled across each film, then closely around faults. No wall-clock timing or whole-game sign-off.

## Retest status on fetched `build` at `3fdd7e0891ef65fd700275543897576c86388305`

**Needs revalidation for all three.** No new film establishes whether the raised rifle in 16, wall in the lens in 15 or high shoe in 13 survived the repairs. The first rifle launch failed because my temporary snapshot initially omitted the root credits file. Restored from that commit, the retry was still waiting for the GPU at the second cutoff. I withdrew it before the ride and drop could start. No jobs remain.
Next, replay the exact `m16wall`, `m15ride` and `m13rain` orders below on the integrated game, in that order. Record the lens direction at the first shot. The original footage establishes the side and target, not numerical camera angles. Code changes alone cannot establish what the player sees.

## First round, original captures

Six films with sound. All four openings, the crane ride and the indoor horse ride. The first cutoff cancelled the bus recording.
The table covers these six recordings only. No ending or complete fight in this set. Firing at scenery only tests the response of the weapon. Room-to-room guidance, full climbs and every other unsampled sequence remain open.
To repeat either positioned shot, the local recording helper is `reports/seen1316/near.mjs`. Run from the worktree with the five comma-separated values in `PLACE` (x,y,z,yaw,pitch), and the mission, act and keys below.

| Mission | Seen and heard | Not covered |
|---|---|---|
| 13 Bus Loop | rain, including sprint, aim, fire, reload and drop | queue, tower, out, counted |
| 14 Office Hours | site opening, yard, firing, jump, crane ride and 6 s into forge | stair ascent, forge direct start and bench, store, gun, learned, last |
| 15 Open Gym | stable opening, ride from saddle through glass, first 9.5 s of field | ready, stampede, field direct start and charge, duel, officers, ridge, last |
| 16 First Day | wall, including gate approach, jump, firing and reload | breach, quad, hill, king, class |

## Follow-up verdict on game `948060b03`

**Refuse bus boarding and the endings of 13, 14 and 16.** The camera enters the bus too soon, Tower Hall blacks out, the shot of the student is empty and the classmate hovers over the chair. **15’s ending reads clearly on foot.** These are picture judgments on the original recordings. No sound in the four ending files.

**13 out · camera goes through the bus before boarding.** Original `948060b03`, Low, seed 1. Reviewed the driving reviewer’s `reports/dr4/coach/bus3.mp4` and `bus4.mp4` with sound (audio matched from the logged ticks). Start at left (−594.86,13.45,−43.52), wait 9, E, wait 3, W 8.
At 1.57 in `bus3` the camera follows him outside along the driver’s side. At 1.75–2.35 it crosses the bodywork, looks past the steering wheel at him still running outside (−597.82,13.38,−50.58), then passes back through the door frame. He reaches the steps at 3.15. Keep the lens outside with him until he boards.
The driver’s view settles high behind the roof. In `bus4`, W+D 2 then W 8, two near-identical short squeals accompany one turn. I could not see the tyres to connect them with a skid. Only the start and first bend reviewed. No arrival.

## Additional scene coverage

I watched the silent films under `reports/review-scenes-1/` from the scene reviewer’s worktree (branch tip `6991b97f2`, game `948060b03`). Direct entries, 768×432 at 12 fps. These corroborate `review-scenes-1.md`. They do not test the approach, sound or later fixes.

| Mission, act, film | Seen on a full sampling pass and closer inspection |
|---|---|
| 13 counted, `counted`, 25 s | Wait at (−420,−4.55,225). The Tower Hall lobby fades completely black at 10.93–12.27, then the same framing returns by 12.60. Keep the room visible through the count. The bus arrival was skipped. |
| 14 last, `pins`, 25 s | Wait at the table (−579.6,2.2,142.8). From 5.17 to 8.43 the lantern, shrub and rail get the close-up during the student’s subtitle. Nobody there to deliver it. Frame her at the table. |
| 15 last, `holland`, 24 s | On foot near (−1472,26.3,−186.5). The turn of his head at 6–8 and rise over the street at 10–18 lead the eye straight to the fires. |
| 15 stampede, `stampede`, 13 s | Use alarm (−1125.23,21.09,72). At 3.83–4.17 pale horse outlines overlap the left row before a dark cut. Separate 3 s silent repair clip `m15-court` on `addc73782`, staged in ready at (−1096.81,21.09,85.86), gets back behind the player at 2.25. It does not show the running herd. |
| 16 class, `swords`, 37 s | Opening overhead shot to corridor works. Lab placement by seat at 16.83, use at 18. Near (−16.6,6.02,−16.22), the man in blue jumps upright on top of a chair at 25.65 and sits high above it at 25.98–26.32. Keep the feet on the floor as he lowers into the seat. |

## Three priorities per mission, worst first

| Mission | First | Second | Third |
|---|---|---|---|
| 13 | Leg and camera on landing | Camera crosses bus | Lobby blacks out |
| 14 | Missing student at the table | Horn covers shots and speech | Trunk crosses camera |
| 15 | Camera misses pool approach | “Won’t start” on moving horse | Interrupted first line |
| 16 | Muzzle and hit disagree | Classmate above chair | Diamond leads away from basket |

## Findings and film times

- **15 ride · the one turn I needed to see is a brick wall.** `m15ride` 14.27–17.86, (-1163.18, 21.27, 53.08). Mount, hands off. The view swings back through the doorway at the trailing horses. As Mohit calls “That’s the pool!” at 14.62 it sweeps along blank masonry, losing rider and route entirely around 15.00–15.50. It recovers behind the rider by 16, but I see the pool only after the line. Keep the turn and breach ahead in view through the bend.

- **15 ride · “Won’t start” on a moving horse.** `m15ride` 29.67–31.33, (-1251.23, 21.98, -1.20) at 30. Press W as the horse reaches open grass. Seen, the warning appears over the galloping horse while it carries me another ten metres. The script still holds the reins (`ride.ts:192,252`). `src/sim/offers.ts:368` maps forward input under that lock to the vehicle failure prompt. Keep the horse running without telling me it needs an engine. [30.00](m15-start.jpg)

- **16 wall · rifle fires upward but punches holes below the barrel.** `m16wall` 21.00–22.00, (-318.89, -6.59, 40.16). The shooter is the solo player, Raghav (default player 0 in the fresh profile, `src/client/core/save.ts:19`), with the **battle rifle** (`battleRifle`, confirmed by `gun.battleRifle.close` at 21.10). Sprint to the palisade on the left of the opening. The camera looks forward past his left shoulder. Raghav is on screen right. The cross is level on a vertical log beside the north post, gate leaf to screen right, looking approximately toward +X and slightly −Z (inferred from `postN` at −318.28,−5.98,40.08 and approach). No turn during the burst. Hold aim for one second, then hold fire too. Seen at 21.10 and 21.23, the flash is high at the gap, but splinters and holes appear down and right under the white cross. Eight rounds leave the magazine with the rifle still tilted up. Either bring the muzzle into line or visibly signal that there is no shot. [Flash and impact](m16-muzzle.jpg)

- **13 rain · shoe kicks up beside his head.** `m13rain` 25.9–26.27, (-506.48, 4.83, 32.31). Sprint off the paving by the tree into the covered walk, release W and press Tab. Seen frame by frame. At 26.00 the paving hides everything below his neck. At 26.03 the camera jumps close, then a trouser leg and shoe swing up beside the pack to ear height, drop, rise again and disappear. He stays upright throughout. Unlike the earlier turn report, this happens on landing as forward input ends. Camera and animation should follow the drop with both feet below his hips. [26.13](m13-drop.jpg)

- **15 stable · the first line gets cut off mid-question.** `m15stable` 14.21–17.50, (-1084.02, 18.77, 6.09). Let the opening run and sprint from 14.8. Heard “Is that… does” then a flutter and footsteps. The full question stays on screen. The original 2.206 s clip (`farm-source.mp4`, voice.bin offset 3094462, 11524 bytes) audibly finishes “the gym smell like a farm?” Let the player hear that too. Likely shared cause, inferred. At a normal ending `stage/film/film.ts:298,207` sends the same null as skip. `client/audio/film.ts:106` cuts every `line.` within 40 ms. Here the opening finishes at 14.9 while Dhruv is still speaking.

- **16 wall · the cue sends me away from the basket.** `m16wall` 15.90–17.57 at (-324.45, -5.76, 41.47). Run down the left of the centre rail. As the mechanic says “Basket by the gate”, the white diamond jumps from 5 m above the gate to 1 m over the bystander on the left, then 2 m on the rail. The basket and its small use ring are clearly visible on the right. The word “Light” stays on while I pass it. Keep the actionable cue on the visible basket. Have the man carry a taper across to the right rail or gesture there. [16.23](m16-basket.jpg)

- **13 rain · the first burst sounds like one shot.** `m13rain`, 16.50–17.50, (-488.18, 6.75, 38.15). Hold both mouse buttons on the tree. Seen, the counter steps from 20 to 12. Heard, one thump, then a sustained horn covers the rifle and the end of “driving a bus”. Measured, eight rifle starts from 16.53 to 17.47, `horn.pilgrims` at 16.57. The second burst at 18.53 has a clear rhythm. Keep that rhythm audible through the call.

- **14 site · another burst lost under another horn.** `m14site` 17.89–19.03 at (-769.93, -1.97, 282.27). Aim against the cement wall and hold fire for one second. Seen, the counter drops from 20 to 12, cases fly and concrete chips. Heard, Raghav starts “Every door”, a horn dominates his words and I cannot pick out the eight shots. Measured, the rifle cues run 18.03–18.97 and `horn.guild` starts at 18.07. Preserve the local rifle rhythm and let the line finish clearly.

- **14 site · a tree flashes over the camera handover.** `m14site`, (-745, -4.28, 296). No input. At 8.03–8.20 a stippled, see-through trunk sweeps from right across the centre to the left. It briefly masks the lit tower and the yard before control returns. Keep a clear line of sight as the camera pulls back. [8.07](m14-tree.jpg)

- **14 site · the shop assembles in view.** `m14site`, first camera near (-648.3, -3.33, 218.95). Trees and daylight fill the space behind the forge. A wall and columns materialise by 0.33. Show the enclosed room from the first visible frame. Seen in a direct recording, loading behaviour in ordinary play unconfirmed. [0.10](m14-room.jpg) and [0.40](m14-solid.jpg)

- **15 stable · hands off the broom.** `m15stable`, player (-1084, 18.77, 6), gym close-up. Seen at 1.5–1.9 and 3.9, the sweeper pushes with both palms open, lower hand clear of the handle, then pulls it back with fingers still spread. At 6.6 a foreground weapon hides his face. Give the broom weight through closed fingers and keep the practice swings out of this shot. [1.80](m15-broom.jpg)

- **13 rain · weather cuts in at handover.** `m13rain`, wait through opening, (-466.17, 4.43, 51.87). Rain visibly streaks the bus, face and walk. Listen at 7.7–10.5. A faint patter becomes a roar in one step as control returns on the same wet path. Both rain beds start at 9.70 in the log. Carry the storm under the shots and ease up to play level.

## Coverage and repeat

- `m14crane` 0–43. Direct `--act site`, local recorder copy with lab placement on the beams at (-785.85,25.1,266.20), yaw −1.57, pitch −0.09. `wait 9.5; wait 27; w 2.5; w+space 1; w 3`. Exclude the first nine seconds because the opening and ride overlap under this setup.
- Heard the same low rasp repeatedly over the swing at 11.83 (−772.20,22.57,294.95), 14.13 and 18.83, logged as `heave.creak.wood`. It competes with the cable warning at 15.02. Vary it with the strain and leave a gap for the call. The porch impact reads well at 28.5. The grab, debris and dropping rail are all visible. He walks into `forge` at 37.

- `m15ride` 0–42.6. Direct `--act ride`, using a local recorder copy with the play tool’s lab placement beside the first saddle at (-1090.54,21.2,92.33), yaw −0.78, pitch 0. Exclude the setup jump at the head. `wait 1; e 0.6; wait 28; w 6; w+shift 4; w 3`.
- The pool steps and glass exit cleared here. From 33.10 in `field`, the view settles facing the gym. At 36.45 “There’s a line of them” and 39.85 “Here they come” play over empty grass at (-1250.69, 21.94, -1.64). No cavalry visible through 42.6. Let the approaching hooves draw my attention to their side and have the rider look that way.

- `m14site` 0–30 from start. The high load is clear. Sprint past the blue container toward that light and at 24.92 the call for outside stairs plays over a blank wall. Mark the turn at ground level with matching light on the first tread and the side of the container.
- `wait 9; w+shift 5; w+space 1; w+shift 2; rmb 1; rmb+lmb 1; a+rmb 1 turn -22 1; rmb+lmb 1; r 2; tab 1; w+shift 4 turn 30 2; w+space 1; w 1`.

- `m16wall` 0–30 from start. The gate is easy to spot against the fire. At 0–4.4 the framing crops out the cook's work as the spoon clinks. The cook's line at 7.19 comes over the view of the wall after he is out of shot. Start it on him so I can place the speaker.
- `wait 11.4; w+shift 4; w 1.2 turn -8 -3; w+space 1; w 1; e 1.4; rmb 1; rmb+lmb 1; d+rmb 1.5 turn 28 3; rmb+lmb 1.5; r 2; tab 1; w+shift 2`. The shot at the logs coincides with the switch to holding the wall. Cannot credit E from there. Noise can also start it (`night.ts:285`).

- `m15stable` 0–30 from start. The gym entrance reads well on the right. Heard the same hollow clatter in close pairs outdoors at 10.69/12.19 and 19.51/21.01 (`tell.hooves`). It sounds like knocking on a hollow tube. A moving, uneven series of hoof strikes inside the entrance would help me place it.
- `wait 14.8; w+shift 6; w 1 turn 18 3; rmb 1; rmb+lmb 1; a+rmb 1 turn -30 0; rmb+lmb 1; r 2; w+shift 2.2`.

- `m13rain` 0–30 from mission start. The opening shows the bus clearly, but at 9.5 the cross points up two retaining walls and the usable stair runs away at far left. A warm pool at the rail and somebody hurrying up it would connect the views.
- `wait 9.5; w+shift 5.5; w 1.5 turn -28 0; rmb+lmb 1; rmb 1 turn 25 4; rmb+lmb 1.5; r 2; w+shift 4 turn -20 -2; tab 1; w 3`.
