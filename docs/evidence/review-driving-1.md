# Driving, getting in, crashing: review 1

Driving reviewer 1. Attack and Compare. **Verdict: refused.** Getting in works. Crashing, bailing out, the horse at a wall and the view from the boat fall short of the named games.

Builds: **old** `dde8085ad`, **new** `37c4b1f2c`. Films are in this worktree, not in git: `reports/driving-1/<session>/<order>.mp4`; all orders are in `log.jsonl` beside them. Seen: on film. Measured: log or flat test plane. Inferred: my conclusion. I read the code difference before the second round, the audit after writing sections 1 to 3.

## 1. What breaks it, most serious first

**1. The horse sticks in a wall and the rider dies there.** New, seen and measured. M15 `field` `--beside horse` (starts mounted): `wait 0.5; w 1; w+shift 4; w+shift+a 1.5; wait 0.5; s 2`, then `w+shift 5; wait 1; w 3 turn 180 0; w 2`. Film `new-nh2/0002`, tick 127–137: 42 to 0 km/h, a hole as wide as a room in the house, the horse rears. In `0003`, tick 532–622, he looks round with W held: the horse does not turn, and the camera sits 0.84 m from his face. Health 100, 66, 21, down. `s` frees it. Old: wedged between soldiers and a ledge (`drh/0004`, tick 813–938). RDR2 [throws the rider](https://www.rdr2.org/forums/topic/1522-my-horse-caused-me-to-face-plant-a-tree-again). [Picture](driving-1/new-horse-wall-wedge.jpg), [old](driving-1/old-horse-stuck.jpg)

**2. Stepping out at 77 km/h costs nothing.** Both builds, seen and measured. M2 `line` `--beside pickup`: `space 1.5; wait 0.3; w 4.2; w+d 1; s 3.2; wait 1.4`, then `w 7; e; wait 3`. `new-np2/0003`, tick 565–584: from 77 km/h to standing in 0.6 s and about 4 m, upright, pistol out, health 100. In GTA V he [keeps the speed, slides and is hurt](https://gta.wiki/w/Bail_Out). [Picture](driving-1/new-bail-out-72kmh.jpg)

**3. The dirt bike burns in a hedge and the rider sits in the fire.** New, seen and measured. M11 `chase` `--beside dirtBike`: `wait 0.5; e; wait 2.5; w 5`, then `wait 3; s 2 turn 180 0; w 3`. `new-nbi/0002`, tick 141–221: in the hedge the speed jumps from 32–34 to 3–5 km/h every 1.3 s. `0003`: on the next knock the bike burns; he sits in the flames for about 6 s, rides on, health 100. Old: at 80 km/h it threw him and exploded (`drb/0002`, tick 186–211). In GTA bushes [slow a vehicle](https://gta.wiki/w/Flora). [Picture](driving-1/new-bike-burning-rider.jpg)

**4. From the boat you see the boat.** New, seen. M5 `lake` `--beside glassBoat`: `space 1.5; e; wait 1.5; w 5; w+d 2`, then `w+a 3; w 1; s 5; w+d 2`. The camera stands under the awning; roof and hull fill most of the picture. At `new-nb2/0003`, tick 541–589, an enemy boat's cabin passes through the camera and its roof through ours. Ramming the bank at 51 km/h (tick 316–346) shows no jolt. For The Last of Us II I found only its [controls](https://game8.co/games/Last-of-Us-2/archives/290804). [Picture](driving-1/new-boat-camera-and-bank.jpg), [the other boat](driving-1/new-boat-through-boat.jpg)

**5. The camera whips round in reverse.** Both, seen and measured. First order of 2. `new-np2/0002`, tick 323–343: about 1.3 s after reversing begins it turns 138° in 0.7 s, at up to 360°/s, to face the nose. Old: up to 540°/s (`drv/0004`, tick 719–734). Again in M1 (`new-nc2/0004`, tick 736–766). No source found for GTA. [Picture](driving-1/new-reverse-camera-whip.jpg)

**6. A crash does not reach the driver.** Both, seen. Old: about 80 km/h into a tree (`drv/0008`, tick 1808–1853). New: sedan, M11 `chase` `--beside sedan`, `w+d 3; w 6; c+a 1.5; wait 1`: 51 to 2 km/h in five ticks at a porch (`new-ns2/0003`, tick 516–521). Health unchanged, no visible jolt. GTA IV [throws him through the windscreen](https://gta.wiki/w/Involuntary_Ejection).

**7. The camera cuts the suburban open on getting out.** Both, seen. M11 `chase` `--beside suburban`: `w+shift 0.6; e; wait 2; w 3; w+d+c 1.5; w 2`, then `s 1; w+a 1.5; w 5; wait 0.5; e; wait 2`. `new-nsu/0003`, last second: roof and side gone, seats visible. [Picture](driving-1/new-camera-through-suburban.jpg)

**8. Smaller.**
- Old: a parked sedan beside the player vanishes for about 0.2 s (`drc/0004`, 5.1 s). [Picture](driving-1/old-parked-car-gone.jpg)
- Old: at full throttle from rest the pickup moves a parked sedan 0.13 m in 3 s (`drv/0006`, tick 1060–1160).
- New: a second `e` during the walk to the door cancels it silently (`new-ns2/0004`, tick 838).
- New: the roof of the bus hides the road just ahead (`new-nbu`).

### Old faults on the new build

| Fault | On `37c4b1f2c` |
|---|---|
| Horse stuck | remains; it now rears at the wall |
| Bail-out, reverse camera, camera through suburban | remain |
| Driver untouched by a crash | remains at 51 km/h; 80 not repeated |
| Bike burns at a hedge | remains; new: it burns at 34 km/h with the rider aboard |
| Vanishing car, shoving a parked car | not reproduced, so not cleared |

## 2. What holds

New build unless noted.
- He walks to the right door by himself: bus, pickup, boat from the water.
- The golf cart goes through the levy at 33 km/h and people are knocked aside (`new-ngc`).
- Handbrake turns, kerbs, broken walls, dents, lost lamps (partly old).

## 3. Numbers

Measured on a flat plane; `car.ts` and `vehicle.ts` are the same in both builds. Boarding: films. No published figures found for the named games.

| | pickup | sedan | suburban | bus | golf cart | dirt bike | horse | boat |
|---|---|---|---|---|---|---|---|---|
| 0–60 km/h, s | 4.1 | 4.2 | 4.7 | 9.4 | 0–30: 3.1 | 2.1 | 0–30: 1.9 | 0–30: 2.4 |
| Top, km/h | 121 | 142 | 118 | 88 | 46 | 140 | 47 | 50 |
| Stop, m (from km/h) | 15.6 (60) | 14.7 (60) | 16.3 (60) | 18.2 (60) | 10.3 (41) | 16 (60) | 9.8 (42) | 2.7 (45) |
| Turning circle, m | 11.5 | 9.3 | 11.5 | 18.3 | 5.8 | 2.3 | 32 at a gallop | 7 |
| Lean at 50 km/h | 6.6° | 5.5° | 7.0° | 4.0° | 4.2° | – | – | – |
| Getting in, s | 0.3 at the door | under 1 | – | 3, round the nose | 1.7 | under 1.5 | 1 | 1; 2 from water |
| Camera | whips in reverse | no whip in 1 s of reverse | cuts body open | roof hides road | roof in view | far enough, steady | in his face at a wall | under the awning |
| Impact | dents, no jolt | dents, no jolt | – | – | people fly | burns | rears, sticks | none seen |

A bus of 12.5 t stopping within 3 m of a pickup, and a boat stopping from 45 km/h in 2.7 m, look too short to me (inferred).

## 4. What could not be tested

- Rolling a car over, and staying in a burning car.
- A dense crowd above 40 km/h.
- A bus or suburban crash at speed; lean of bike, horse and boat.
- M7 lake; playing together.
- Sound and the feel of the controls: I play by orders.
- The named games: wikis and forums, not footage.

## 5. Where the [audit](../audit/physics-driving.md) claims more than I saw

| It says | I saw |
|---|---|
| Bike: "Who loses 25 km/h in one blow goes over the bars" | 27 and 31 km/h lost within five ticks, rider still seated (`new-nbi/0002`, tick 141–146, 181–186) |
| A crash is "paid once" | The hedge strikes again and again until the bike burns |
| Suburban, 11 `chase`: out good, open "none seen" | The camera cuts it open, on both builds |
| Pickup: open "none seen" | Findings 2, 5 and 6 |
| Horse, 15 `field`: drive good | Finding 1 |
| Boat, 5 `lake`: drive good; out "over the side with a jump" | Finding 4; on `e` at the bank he only stood up at the helm (`new-nbo/0004`, once) |

It calls itself developer tested only.
