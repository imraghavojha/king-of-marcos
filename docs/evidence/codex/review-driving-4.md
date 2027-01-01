# Driving review 4 — Refused

Attack review on `948060b03749fb449dcdf103aaaeab497b33446b`, seed 1. [Driving bar](../../ACCEPTANCE.md), [reference numbers](../../../src/shared/CAR.md).
The camera goes below the street, the bank cuts through the boat and the car you are pushing can vanish in front of you. **Refused for the whole driving line.** Accepted below applies only to the named manoeuvres in the films.

| Driving check | Verdict on this build |
|---|---|
| Enter from where I stand | Accepted in the filmed upright bus approaches, pickup, sedan, Suburban, bike, cart and boat entries. Unseen approaches stay open. |
| Leave safely, including at speed | Refused. Horse and bike skip straight from seat to ground. Reverse exit loses the driver behind the door. The fast pickup exit works. |
| Weight, grip, speed, steering, hard brake, handbrake | Accepted for the pickup bend, correction and stop. No impossible top speed or flat-road tip seen. Full speed across the fleet unproved. |
| Kerbs, walls, jumps, landing | Refused. The planter launches the sedan. The lake bank goes through the helm. |
| Sticking and reverse | Accepted for the café, yellow house, stadium parking row, bus trees and lake bank. No claim for every ditch or tight space. |
| Crashes, other cars and people | Refused. Two cars disappear. Crash damage reaches the driver. No repeated drain observed. Interpenetration of the two bodies unproved. |
| Rollover and passengers | Rollover open. Accepted for two-player entry and passenger bailout on the follow-up build below. |
| Chase camera | Refused. The bus exit fails even at rest. |
| Engine and tyres | Accepted for the pickup bend and Suburban approach. Refused for impact clarity in the mix. |

## Follow-up on build `3fdd7e089` — still refused

Checkout `fdd1c700e` has the fetched build plus this review, simulation `15e16fc4-592cb6ca`. Seed 1. The four earlier cases below use the same recorded keys and starting commands in a fresh Session. Positions in `reports/dr4/compare.log` and `<order>.new.json`. This is a new measurement alongside the original pictures. It cannot clear a rendering fault.
- **5, lake — shore penetration remains.** [Key tape](driving-4/lake/recording.json) · [New measurements](driving-4/lake/measured.json). At tick 710, matching the [2.30 s picture](driving-4/shore.jpg) in lake/0004, the standing player's feet are at (827.615, −38.270, −518.129). The world reports ground at −37.116 there, 1.15 m above his feet. Still 0.56 m above him at tick 745. The centre-only shore check is unchanged.
- **13, out — bus exit still open.** Same stationary bus, same exit to (−594.265, 13.401, −49.915) by tick 440 as in [coach/0010](driving-4/coach.jpg). I found no change to the boarding animation or camera that would explain a different result. No new view under the pavement confirmed.

- **11, chase — disappearing cars still open.** Same path through [road/0016](driving-4/cars.jpg). All ten player samples at ticks 576–623 match to within a centimetre, including (−235.64, −26.24, 730.80) at tick 607. The parked car renderer in `src/client/vehicles/parked.ts` is unchanged. The path alone cannot tell us whether the cars were drawn.
- **11, chase — launch at CYCLO remains.** [Key tape](driving-4/planter/recording.json) · [New measurements](driving-4/planter/measured.json). In [road/0007](driving-4/planter.jpg) the same keys again deliver 18.55° pitch at tick 227 then −45.59° at tick 242, driver health 100. This is the same physical motion, independently of the camera.

The lake and planter tapes keep their original fingerprints. On the new build, use the inputs and lab commands in a fresh Session, as in `reports/dr4/tool/compare.mjs`. Measurements list tick, player XYZ, vehicle ID, health, vehicle kind, vehicle XYZ, yaw, forward m/s, pitch in degrees and ground Y under the player for the boat. The pitch change is 64.14° in 0.5 s.

**Two players, 11 chase — accepted for the filmed passenger action.** [Two-player tape on the new build](driving-4/passenger/recording.json). Film `reports/dr4/latestpair/passenger.mp4`, 12 s, passenger view, Low. One local Session with two manually timed input tracks, played through the lab with `as=1` and recorded with the game mix. No bot, network or second client. The first 0.3 s include setup. Lab placed the players either side of the Suburban at (−159.64, −25.76, 687.63) and (−160.36, −25.76, 692.37).
- Driver E, wait 2, W+A 0.8, W 2.2, W+D 1.5, W 2.7, S 2. Passenger waits 0.3, E, waits 6.8, E, waits. Both doors open, both sit. Passenger door opens around 7.75 s before he falls at (−119.04, −27.71, 703.14), tick 238, 58 km/h, health 100 to 73. At 8.15–9.1 s he rolls away as the driver continues into the parked vehicles and reverses. No snap back into the seat. Heard the tyre squeal and impact. The first camera turn on sitting follows the recorded look, so this tape cannot judge automatic camera motion.

## Reproduce on the first build

Local films live in `reports/dr4/<name>/<four digits>.mp4`. Seconds from each film's start. Each folder has the keys in run.log, positions in log.jsonl and the input tape at each order in `<number>.json`.
I used the game's key listeners and clock in a local copy of tools/play, batched the orders, saved lab tapes and logged the vehicles. No pilot. Films at 30 fps, 768 × 432. Positions below are player coordinates in metres unless marked car. Speeds are from the snapshots alongside the films. Feel is judged from motion at game speed, without a physical controller or an input latency measurement.

### 13 Bus Loop, out — coach, Low

**The camera drops through the road when I get off. The gun is already outside.** [Six frames](driving-4/coach.jpg). Wait 9 s, approach the parked bus from behind (−588.74, 13.56, −39.19), E, wait 5, E, wait 2. No steering or camera input. In `0010` he runs round to the front door, climbs in and sits. At 5.40 s the view cuts through the seats. By 5.48 the rifle hangs in the air beyond the open door, while the man is still inside. At 5.67 his hands and the rifle are visibly apart. At 5.70–6.30 the street disappears, leaving a grey plane with the underside of the bus and the soles of his shoes above the camera. He stands at (−594.26, 13.40, −49.91). Keep the lens above ground and the gun with his hands.

- Repeated from the nose (−596.93, 13.38, −50.42), E, wait 4, E (`0012`, 4.67–5.56 s) and right door (−594.01, 13.40, −50.08), E, wait 2.5, E (`0014`, 3.13–4.38 s). All approaches got him in. The gun fix in the [audit](../../audit/physics-driving.md) does not cover this bus.
- From the left at (−594.86, 13.45, −43.52), wait 9, `0003` E, wait 3, W 8. Roof still obscures the road immediately ahead. `0004` W+D 2, W 8. At (−638.6, 10.2, −114.2) around 1.2 s the original thin tree gives way at 57 km/h. A second, leafy tree at (−634.2, 8.8, −173.4) stops it around 5 s from 62 and costs 19 once. `0005` S 3, W+A 3, W 5 frees it, then meets another tree. `0006` W 5, E, wait 3 repeats the grey view (5.63–6.30 s, −649.2, 8.5, −194.4). The old keys no longer go to the building.

### 5 Still Water, lake — lake, Low

**The bank comes into the boat up to his waist.** [Sequence](driving-4/shore.jpg). Starting beside glassBoat at (873.8, −39.3, −518.7), play these three orders in succession.
- `0002` Space 1.5, E, wait 1.5, W 5, W+D 2. `0003` W+A 3, W 1, S 5, W+D 2. `0004` W 2, E, wait 0.5, Space 0.3, wait 1.2, D+Space 0.8, wait 1, E, wait 4.
- At 2 s in `0004` he stands up at the wheel at 37 km/h. At 2.30 s (827.6, −38.3, −518.1), earth fills the bow. By 2.43 s the steering console, lower body and much of the lifebuoy are buried. Already visible before the jump. By 4.05 s the helm has come back out. The boat should ground bow first and keep soil below the deck. I suspect the shore check in [vehicle.ts](../../../src/shared/vehicle.ts#L398) because it samples the centre, with 4.7 m of bow ahead.
- **Improved** — W before reaching the helm works (`0002`, seated at 4.47 s). The first bank strike costs 14 health at 50 km/h, S frees it and the other boat passes on the left without swallowing the view (`0003`, 6–9 s). The view still crosses the canopy during turns. From 5.3 m aft along the centreline (877.4, −38.8, −520.4), E, wait 2, W 5, S 3 gets him in via the stern in 4.1 s but the roof hides him at 3 s (`0009`). From 5.3 m forward (868, −40, −515.6), E, wait 5, W 2, E, wait 2, he swims round and boards by 5.5 s, then stands on deck (`0014`).

### 11 Last Mile, chase — road, High

1. **Two parked cars disappear in one shove.** [Six frames](driving-4/cars.jpg). Sedan, left side at (−189.64, −24.92, 682.13). E, wait 2.5. `0015` W+D 3, W 6, C+A 1.5, wait 1. `0016` W 9, wait 1.
   At 4.95–5.05 s near (−234.8, −26.1, 728), the red car on the right disappears and comes back. At 5.60 s the muddy sedan on the left is pushing against a man in blue. At 5.63–5.90 s near (−235.6, −26.2, 730.8) the entire car is missing. You see him and the wagon behind. At 5.93 s it is back, closer. Keep both cars visible throughout contact. Reproduces review 1 §8 with different keys. No evidence here that the physical body went away.
2. **The sedan pitches 46° nose down after hitting a low planter.** [Sequence](driving-4/planter.jpg). Same start, `0007` E, wait 2, S 1.4, W+A 2.7, W 1.7, W+D 0.1, W 2.3.
   6.73–7.10 s, 29 km/h. The nose climbs the brick box outside CYCLO and smashes the window. Then the rear flies up to sign height and swings sideways, exposing the underside at 7.55–7.95. Car origin rises from (−189.8, −24.7, 674.7) to (−190.5, −22.9, 672.1). Matching input replay, all 322 ticks checked, gives 18.5° nose up at tick 227 and 45.6° nose down at 242, half a second apart. Driver stays at 100. At 8.35 it lands across the steps. Inferred against GTA V, the kick and rotation look far too large for that approach speed. It should catch, bounce or ride over with its weight still apparent. It did not land on its side as in reviews 2 and 3. S gets it out and E leaves room beside the planter (`0008` 3–9.4 s).
3. **The bike falls, but the rider skips the flight off the saddle.** [Consecutive frames at the top](driving-4/bike.jpg). Dirt bike, left side, `0011` wait 0.5, E, wait 2.5, W 5. Along the hedge at (−150.6, −26.1, 693.7), 5.667 s seated, 5.700 already on the other side of the hedge, upright with rifle in hand. Only then does he roll. Show the separation and carry his motion over the bars. The hedge no longer repeatedly burns the bike. He loses 19, the bike lies down, he gets back up.
4. **The open door sweeps across the driver backing out.** [Sequence](driving-4/reverse.jpg). Suburban, left at (−159.64, −25.78, 687.63). `0002` E, wait 2, W+A 0.8, W 2.2, W+D 1.5, W 2.7. `0003` W 4, S 3, W+D 4. `0004` S+A 2, S+D 2, W+A 2, S 3, E, wait 2.
   At 9.0 s, reversing at 18 km/h, he gets out at (−120.1, −27.9, 710.4). He stops by 9.3. At 9.4 the door is ahead of him, at 9.65 it covers him and by 10.15 the view is through the fading car. He never dodges or reacts. Keep him clear of the moving door and the view clear of the body. Seen in projection, exact depth of contact unmeasured.
   **Improved** — the first impact here is with the café planter beside the white pickup. 100 to 82 once, no drain while pushing. Reversing in `0003` 4–7 s frees it, with no camera whip. The empty Suburban rolls on about 5 m. In `0015` the lamp in the hedge still stops the sedan (5.4 s, 100 to 90), the parking row gives way (9.3 s, 90 to 88). A different pole falls in `0016` 8.3 s. The old fast exit keys in `0017` now hit a wall before E. He gets out without entering that wall.

### 2 Toll Road, line — truck, Low
- **Good brake, reverse and moving exit.** Pickup, Space 1.5, wait 0.3, W 4.2, W+D 1, S 3.2, wait 1.4. In `0002` at 6 s it reaches 60 km/h in about 4.2 s under power (CAR.md 4.1 dry). It takes a wet bend, leans, straightens and reverses without snapping the view. Car positions 7–9 s (2702.06, −27.18, −589.58) to (2687.57, −26.90, −583.44), 60 to just backwards in 15.7 m straight-line distance (dry reference 15.6 m). One run, road sloping, no claim of equal grip.
- `0003` W 8, E, wait 3. Down the bank at 4–6 s, it rolls with the slope and settles without tipping. At (2587.5, −31.3, −560.9), 85 km/h, door opens at 8.1 s, he comes out after it, rolls and loses 47 health. Truck keeps going. This addresses the door order and free exit in reviews 1–3 for this pickup.
- `0011`, from rolling at 28 km/h, W 1, A+C 1.1, W+D 0.75, S 3.5, W 2, E. At (2727.4, −27.3, −616) and 41 km/h the tail steps out promptly, the nose turns left, the opposite input catches it without a spin (1–3 s). Less obvious body movement than the big steering change suggests. No unexplained rollover.

### What I heard

- `truck/brake` and `truck/bail` are `0002–3` with the offline stereo replay of the same inputs, aligned at ticks 6 and 355. All 689 ticks passed the replay check. Approximate chase microphone and fallback contacts per [REPLAY](../../../tools/audio/listen/REPLAY.md). Never through the speakers.
- **Good in isolation.** On the wet road I hear cranking, a rising engine note, a dip then another rise, short squeal in the bend (brake 6–7 s), then the motor dies down as he slows. The event log has tire.skid at 6.33–7.40 s against steering at 6–7. On the bank the log changes from rolling to gravel (bail 5.1 s).
- **Weak in the action.** At the bailout (8–9.5 s) I hear the shouted order then the player's calm tactical line over the fall. The engine recedes but the door, landing and loss of almost half his health are hard to pick out. Hurt and slide are in the log. A distinct impact should survive the dialogue. Excluded sedan `road/15.json` from sound judgement because the replay diverged at tick 210.
- **The Suburban crash is audible** at 7.77 s in `road/cafe` (matching `0002`, start tick 11). Engine start and tyre squeals are audible among the voices.
- **Confusing second impact.** `lake/bank` is `lake/0003` with the matching replay from tick 310. I hear a thump and a high scraping sound at 0.33 s (log, car.crash), then a much louder clatter around 2 s while the boat is almost still against the bank at (821, −38, −513). The log puts two trunk.knock sounds at 2.03 and 2.38 s and a hull creak between them. I heard what sounded like another collision. I saw no corresponding second blow of that size. The motor is distinct as she backs away.
- **The bus squeals twice in a single bend.** `coach/bus3` and `bus4`, matching through tick 909, with audio from ticks 275 and 609. In `bus4` W+D 2, W 8. Between (−632, 10.6, −97) and (−639, 9.5, −127) I heard two very similar short high squeals about a second apart over steady rain. The log shows one continuous tire.skid loop 0.37–2.37 s. Inferred audible repetition. The thud at 4.97 matches the tree. While W stays down at the tree the engine settles to the lowest diesel loop alone by 7.67. I could hardly tell from the sound that I was still trying to drive.
- **Horse** — in `horse/wall` the irregular hoof beats and breathing build up to the halt, then recede behind dialogue. A loud whinny at 2.5 s in `horse/turn` comes as he stops again, the beat picks up as he leaves at 8–10 s. Other horses nearby, so I cannot isolate whose voice it is. Matching replay through tick 624, starting at ticks 9 and 294.
- **Bike** — `road/hedge` from tick 12, matched through 316. A sharp rush rises under the two voices as the bike picks up speed. The thud as he comes off (5.67 s) and the drop in motor sound line up. A second engine on the street makes judging the bike alone difficult. The log names the same car.crash cue on bike, bus, Suburban and boat.
- **Cart** — `cart/row` from tick 894, matched through 1209. The metallic clunk at 4.93 s fits contact with the parked car. Crowd, score and rattling dominate. I hear little tyre or motor feedback as I reverse and pull away. The log has engine.cart throughout that manoeuvre and no tyre cue.

- **Silent landing after the planter.** The separate `road/planter` replay of `0007` matched through tick 322, starting at tick 12. At 7.2 s I hear the collision and shattering glass. At 8.35 s the rear hits the steps with no distinct second thump. The log has break.glass and car.crash at 7.17 and 7.20, then glass.fall, wind, a voice and an engine start. No second impact cue accompanies the landing. It needs a sound for the weight coming down.

### 15 Open Gym, field — horse, Low

- Starts mounted at (−1258.1, 21.9, −7.8). `0002` wait 0.5, W 1, W+Shift 4, W+Shift+A 1.5, wait 0.5, S 2. `0003` W+Shift 5, wait 1, W 3 turning 180° right, W 2. Good at the yellow house. Stops short (−1275.4, 22.3, −24.8), turns in place, backs up and rides away. Review 1's fatal wedge did not recur.
- **The same jump as on the bike.** Next `0004` W+Shift 2, W+Shift+Space 1, W+Shift+D 2, E, wait 3. At the huts (−1212.3, 21.9, 27.5) [5.033 s to 5.067 s](driving-4/saddle.jpg), mounted to a wide squat at ground level facing the camera. At 5.10 s he faces away again. Then he rolls, health 86. Keep the rider moving out of the saddle through the fall. At a gallop I saw no jump from Space on the flat.
- **The dead horse says “Wrecked”.** Fresh field, wait 0.5, lab `spawn:cavalry*4:18`, W+Shift 5, wait 3, E. In `0008` he gets between the horses, stops at the house and the cavalry catch him. Mount health reaches zero and it falls. E at (−1276.7, 22.1, −22.9) gets the [motor vehicle refusal at 8.47 s](driving-4/wrecked.jpg). Use appropriate wording or let the dead animal speak for itself. No clean head-on hit here.

### 4 New Year, The bowl — cart, Low

- From (1315.17, −36.07, −163.45), wait 9, `0003` E, wait 2, W+A 4, W 3.9. Then `0004` and `0005` each S 1.5, W 3, S 1.5, W 3, S 1.5. Review 3's fire keys now take it up beside the stands, between supports and a tree, down the slope and into a parked vehicle. A strong lean at (1377, −31.4, −164) around 9 s in `0004`, then it settles without overturning. At (1404, −36.9, −172), `0005` 5–9 s, a glancing crash costs the cart 11, S frees it and it drives on. No fire here.
- **Fire exit improved in a staged wreck.** Reset, wait 9, left side. `0009` E, wait 2, W+A 4, then `0010` W 4.4, W+D 0.9, W 2.2, S 2. Again drove up beside the stand rather than into it. Lab wrecked vehicle 1 at (1370.3, −30.7, −162.4), then no keys for 6 s. In `0012` “Get out” is visible as the cart burns, he leaves automatically around 1.2 s and is safely beside it at 100 health. Does not establish a voluntary exit at speed or rule out damage while pinned against a wall.

### 1 Quiet Hours, drive — sign, Low

- Pickup, left at (3492.1, −32.3, −395.5). `0002` E, wait 2, W+D 1, W 0.2, W+A 0.2, W 0.4, W+D 0.4, W 0.4, W+A 0.2, W+D 1, W+A 0.6, W 1.5. At (3487.9, −32.7, −411.8) around 5.3 s both people fall away to the left. The pickup passes to the right of the arrow sign, so that hit stays open.
- Reset. Repeat through the second W 0.4 and instead brake with S for 1 s while turning the view 170° right. Wait 5. `0005` at (3487.1, −32.7, −412.5), 5–6.4 s, both down, both rise near the bumper at about 7–8 s, walk away by 10. The old prolonged upright shove did not recur. Their recovery is still conspicuously alike.

- `0010` entry only, lab alone, behind the pickup at (3496.16, −32.34, −394.18). E, wait 2.4, E, wait 1.5. He runs around the right side, sits and exits to the left. Both front doors are open briefly at 2.78 s, with no second player.

### Earlier footage checked separately

These are comparisons, **excluded from passes on this commit**. I looked at the films in the earlier reviewers’ reports folders and the driving builder’s `reports/driving-4`. The old [review 1](../review-driving-1.md) sedan blinks in `drc/0004` at 5.09, the camera cuts the Suburban open in `new-nsu/0003` at 9.17 and the second cabin crosses it in `new-nb2/0003` at 7.83.
[Review 2](../review-driving-2.md) shows the father upright at the bumper (`father/0003` 5–6.2), repeated damage flashes in `pays/0003` and `cart2/0005`. [Review 3](../review-driving-3.md) shows the fire in `g2/0005`, rooms in `bu/0006`, the wedge in `sub/0004` and going overboard in `bo/0002` and `gl/0003`, both people falling in `fb/0002` 5.23 and the unsupported sedan resting on its side with only “Get out” in `sd/0003`. Its passenger bails in `pb/003-1` and stands on deck in `pd/003-1`.
In the builder’s films the sedan shows A/D and rolls back (`11-rock-it-over` 3–8), the jump follows an open door (`11-jump-out-after` 8.2–8.7), the ditch is crossed from rest (`ditch/0016` 0–5) and two horses fall (`15-horses-fall-after/0004` 0.7–2). The pickup shoves the queue (`02-queue` 1–4) and tips the arrow sign (`01-sign` 7–7.5). Different takes and builds matter here.

I also watched and heard the mission reviewer's `reports/seen-m10-12/11garage.mp4` on simulation `1aebd74c-592cb6ca`. In 11 garage, wait through the departure from the roof, riding in the pickup bed. At (−672, 25.4, −71.2) the truck is airborne at 43.6 s. It holds nearly the same tilt until touching down by (−702, 11.1, −76.8) around 45.25 with dust, debris and an audible crash. The passenger stays aboard. This scripted jump does not establish how a free drive off a ramp lands.

Another reviewer’s `reports/seen1316/m15ride.mp4`, same earlier simulation, 15 ride. Wait 1, E 0.6 beside the horse in the gym (−1111.3, 21.1, 45.1). He mounts by 2.14 s. Wait 28, W 6. Already mounted in the field (−1251.2, 22, −1.2), he gets “Won’t start” at 29.83–30.50 s. Like “Wrecked”, the message sounds like a motor fault. The text still exists in prompts.ts on the follow-up build. I did not see the updated mission trigger it.

### Coverage limits and handoff

Stopped at the lead’s quota cutoff. No completed missions, separate clients or fresh reference footage. I judge the weight and timing against remembered GTA V. Not cleared by these films — every model from all sides in every mission, a clean full-speed run for each, a player recovery after overturning, the exact old house impact, the bike in a crowd or boxed between walls, the bike pushing a friend, the direct arrow sign impact, double E, the pickup ditch and roadblock, the lake in 7, a true ramp jump, cavalry head-on, damage when pinned and all other sound. At the café the planter stopped the Suburban before I could repeat the original pickup impact. Flat test-plane measurements from earlier reviews did not get a blanket pass.

The [one-page rule](../../audit/codex-round.md) excludes simultaneous browser clients. The follow-up above covers a passenger on a shared simulation only.

For recheck, start with the stationary bus exit, then the second lake impact and the two disappearing parked cars. Driving and physics own the contacts, camera owns the lost view, animation owns the rider and rifle transitions. Review only. No game changes. No sessions left open.
