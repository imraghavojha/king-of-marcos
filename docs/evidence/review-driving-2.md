# Driving, second independent review

Driving reviewer 2. Attack and compare. Build `463728cca`. **Verdict: refused, for one fault above all.**

Films lie in `reports/driving-2/<session>/<order>.mp4` (not in git), orders in `log.jsonl` beside them. *Seen*: on film. *Measured*: the same simulation without a picture. All began with `--beside <vehicle>`.

## 1. What breaks it, most serious first

**1. One crash is paid again and again, down to 1 health.** Paid once holds at a flat wall, not where the vehicle stays in contact and judders.
- Seen, 11 `chase`, suburban: `e; wait 2; w+a 0.8; w 2.2; w+d 1.5; w 2.7`. At 59 km/h into a parked pickup. `pays/0003`, tick 254–264: at 9 km/h he still has 92, a sixth of a second later 41. A plain wall at 60 costs about 20. [Picture](driving-2/paid-again-and-again.jpg)
- Seen, 4 (start), golf cart: `wait 9`, `e; wait 2; w+a 4`, `w 4.4; w+d 0.9; w 2.2`. It stands at the wall of the stand with W held. `cart2/0005`, tick 529–704: the hit costs 18, then he loses 12 more in five seconds at 0 to 3 km/h, nobody near. [Picture](driving-2/cart-drains-at-the-wall.jpg)
- Measured, flat ground: a pickup pushing a parked dirt bike: 30 payments, 100 to 1. Bus against a parked sedan: 52 payments, 100 to 1, never above 23 km/h. In random drives, 29 of 46 with a crash paid more than once.
- Likely cause: `blow` in `src/sim/bed.ts` adds every change of speed, also speeding up.

**2. A car pushes people of the story ahead of it like a snow plough, on their feet.** 1 `drive`, pickup, at the start: `e; wait 2; w+d 1.0; w 0.2; w+a 0.2; w 0.4; w+d 0.4; w 0.4; w+a 0.2; w+d 1.0; w+a 0.6; w 1.5`. `father/0003`, tick 165–205: the father slides along at the bumper at 31 km/h, standing, then runs off on the other side; in the simulation 18 m. [Picture](driving-2/father-pushed-standing.jpg) Measured with a prisoner on flat ground: at 60 km/h pickup, sedan, suburban and bus move him 31 m and lose nothing, he never falls and is never hurt. In the [Kingmakers trailer](https://store.steampowered.com/app/2109770) (1:46) people hit by a car are thrown.

**3. A motorbike does not fall unless it breaks.** Seen, 11 `chase`, `wait 0.5; e; wait 2.5; w 5`, `mile/0002`, tick 176–236: he flies off at 70 km/h, the bike stays standing by itself and offers "Get in". In [GTA V](https://www.youtube.com/watch?v=NNF7nz09-gs) (6:16) and the [Kingmakers trailer](https://store.steampowered.com/app/2109770) (4:04) it falls. [Picture](driving-2/bike-stays-upright.jpg)

**4. A motorbike goes through cavalry.** Measured: at 71 to 79 km/h into a horse with its rider it loses 8 km/h, its own rider nothing. Into thirty soldiers: 79 to 34 km/h, he never falls. In the Kingmakers trailer (4:04–4:06) such a hit throws the rider off.

**5. The driver is set on his feet when his vehicle breaks.** Measured, seven land vehicles, health set to 0 at 47 to 61 km/h: he stands beside it at 0 km/h, unhurt, while the wreck rolls on 18 to 30 m. A dirt bike into concrete at 75, 110 and 130 km/h does the same by itself. On film the bike threw him properly both times. So nobody can stay in a burning car.

**6. The camera, for its team.**
- Bus into a building, 13 `out`, `coach/0007`, tick 1319–1399: 2.7 s of rooms, neither bus nor driver. [Picture](driving-2/bus-camera-in-the-house.jpg)
- 5 `lake`, `boat/0004`, about tick 545–590: the enemy boat's cabin passes through the camera. [Picture](driving-2/camera-through-enemy-boat.jpg)

**7. He slides through his own open door.** Seen, 11 `chase`, sedan, `s 3; w 4; w+d 1; e; wait 3`, `sed/0006`, tick 983–1023: out at 54 km/h beside a house, the door leaf cuts through body and legs. [Picture](driving-2/through-open-door.jpg)

**8. A car on its side stands up by itself.** Seen, 11 `chase`, sedan, `e; wait 2; s 1.4; w+a 2.7; w 1.7; w+d 0.1; w 2.3`, `side/0003`, tick 232–290: at 29 km/h over a planter onto its side, level again 1.5 s later without a key for it, driver unhurt. Measured from side and roof: all in 1.5 to 3.1 s. In GTA V the player rocks it over [with the stick](https://gtaforums.com/topic/595128-just-dislike-this-feature-in-cars-flipping-the-car-back/). [Picture](driving-2/car-rights-itself.jpg)

**9. Smaller.**
- Off a dirt bike walled in on four sides (0.5 m): in or behind the wall in 58 of 945 tight places (measured).
- Lamp posts stand like rock. In GTA V they [give way](https://www.gamedeveloper.com/game-platforms/grand-theft-game-design-part-1---props).
- A bare young tree stops the bus from 57 km/h (`coach/0005`). GTA V's trees [do the same](https://www.inverse.com/gaming/gta-6-release-date-features-theory-battlefield). [Picture](driving-2/bus-stopped-by-sapling.jpg)
- An empty pickup brakes itself, 25 km/h to 0 in 1.2 s (measured).

## 2. The first review's findings, same orders

| | Now |
|---|---|
| 1 Horse at a wall (15) | **Gone.** Brakes, turns where it stands (`hz/0001–0003`) |
| 2 Getting out at 78 km/h (2) | **Gone.** Rolls 9 m, 100 to 56, up after 3.5 s ([picture](driving-2/bail-out-78.jpg)); close to [GTA V](https://www.youtube.com/watch?v=NNF7nz09-gs) 2:33 |
| 3 Bike burns in the hedge (11) | **Gone**, but see 3 |
| 4 Boat camera (5) | **Better.** Under the awning for half a second in turns; the other boat unchanged |
| 5 Reverse camera (2) | **Gone** (`road/0003, 0004`) |
| 6 Driver untouched (11) | **Gone.** 37 km/h costs 4, 45 costs 12 |
| 7 Suburban cut open (11) | **Gone** (`sub/0004`) |
| 8 Bus roof hides the road (13) | **Same** |
| 8 Second `e` cancels | **Gone** (measured) |

## 3. What the first could not test

- **Two players** (11, `pair1/003–005`): a second page joins. Both get in, each by his own door; the passenger bails out at speed, rolls, loses 10, the driver drives on. Enemies downed him before he could stand in the way, so that is only measured: cars knock a friend down without hurting him, 14 m at 60 km/h; a horse at 47 only pushes him 3 m, standing.
- **Crowd**, thirty soldiers (measured): pickup 73 to 25 km/h, 13 to 18 dead; bus 71 to 57.
- **Hard crashes:** bus 57 km/h into a tree costs 16 (seen); 74 into concrete 30 (measured). Suburban above.
- **Lean:** none visible on either boat in full turns; bike and horse 0° in the simulation.
- **Lake, 7:** holds. The boat stops at bridge and bank (16), he climbs over its side.

## 4. The builder's hypotheses

- Nobody ends in a wall or car: **holds** in 25 minutes of random play (121 times in, 97 out), except 9.
- A crash is paid once: **broken** (1).
- What stands beside the way stops nothing: **holds** for the bus; for the others my test proves nothing, they drifted.
- Horse, boat hull, broken bike on its side (`wreck/0003`): **hold**.
- From 20 km/h he falls and is hurt: **holds** when he gets out, not when the vehicle breaks (5).

**Played:** 8 missions (1, 2, 4, 5, 7, 11, 13, 15), all eight kinds of vehicle: 48 minutes on screen, 19 of them aboard, plus 25 minutes and the measurements without a picture. **Not tested:** sound, feel in the hand, stairs, a fall from a bridge, the horse in 7, a long line with two players. Mission 7 gets no line in the matrix: nothing failed there, but two minutes in a boat certify no mission. I found no damage figures and watched no footage of Red Dead 2, so I do not compare with it.

## 5. Where the builder claims more than I saw

Read after the verdict. [Audit](../audit/physics-driving.md): a crash is "paid once for the whole of it" (see 1); who loses 25 km/h on a bike "goes over the bars, is hurt and lives" (not when the bike breaks, 5). Commit `3d84cd351`: "the road shows over the bus" (the far road does, the road just ahead does not).
