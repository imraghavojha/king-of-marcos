# Driving, second independent review

Driving reviewer 2. Attack and compare. Build `463728cca`. **Verdict: refused, for one fault above all.**

Films lie in `reports/driving-2/<session>/<order>.mp4` (not in git), orders in `log.jsonl` beside them. *Seen*: on film. *Measured*: the same simulation without a picture. All sessions began with `--beside <vehicle>`.

## 1. What breaks it, most serious first

**1. One crash is paid again and again, down to 1 health.** The builder says a crash is paid once. That holds at a flat wall. It does not hold where the vehicle stays in contact and judders.
- Seen, 4 (start), golf cart: `wait 9`, `e; wait 2; w+a 4`, `w 4.4; w+d 0.9; w 2.2`. The cart stands at the wall of the stand with W held. Film `cart2/0005`, tick 529–704: the hit costs 18, then he loses 12 more in five seconds at 0 to 3 km/h, nobody near. Later in the session it goes on to 1; there a peasant hits him too. [Picture](driving-2/cart-drains-at-the-wall.jpg)
- Seen, 11 `chase`, suburban: `e; wait 2; w+a 0.8; w 2.2; w+d 1.5; w 2.7`. At 59 km/h into a parked pickup. `pays/0003`, tick 254–264: at 9 km/h he still has 92, a sixth of a second later 41. A plain wall at 60 costs about 20. [Picture](driving-2/paid-again-and-again.jpg)
- Measured, flat ground: pushing a parked dirt bike with a pickup: 30 payments, 100 to 1. Bus against a parked sedan from 6 m: 52 payments, 100 to 1, never above 23 km/h. In random drives through 1, 4 and 11, 29 of 46 runs with a crash paid more than once.
- Cause, as I read it: `blow` in `src/sim/bed.ts` adds every change of speed, also speeding up, and forgets slowly. While two bodies judder, the sum never ends.

**2. Motorbikes do not fall.** Seen, 11 `chase`, dirt bike, `wait 0.5; e; wait 2.5; w 5`, `mile/0002`, tick 176–236: he flies off at 70 km/h, the bike stays standing by itself and offers "Get in". In [GTA V](https://www.youtube.com/watch?v=NNF7nz09-gs) (6:16) and in the [Kingmakers trailer](https://store.steampowered.com/app/2109770) (4:04) it falls. [Picture](driving-2/bike-stays-upright.jpg)

**3. A motorbike goes through cavalry.** Measured: at 71 to 79 km/h into a horse with its rider it loses 8 km/h at most, its own rider nothing. Into thirty soldiers: 79 to 34 km/h, six dead, he never falls. In the Kingmakers trailer (4:04 to 4:06) the same hit throws the rider off for two seconds.

**4. The driver is set on his feet when his vehicle breaks.** Measured, all seven land vehicles, health set to 0 at 47 to 61 km/h: he stands beside it at 0 km/h, unhurt, while the wreck rolls on 18 to 30 m. A dirt bike into concrete at 75, 110 and 130 km/h breaks at once and does the same; at 58 he pays 21, at 90 he pays 29. In 37 random rides through 11 I never met it at speed. So nobody can stay in a burning car: he is put out at once.

**5. The camera, for its team.**
- Bus into a building, 13 `out`, `coach/0007`, tick 1319–1399: for 2.7 s only rooms are seen, neither bus nor driver. [Picture](driving-2/bus-camera-in-the-house.jpg)
- Boat, 5 `lake`, `boat/0004`, about tick 545–590: the enemy boat's cabin still passes through the camera. [Picture](driving-2/camera-through-enemy-boat.jpg)

**6. He rolls through his own open door.** Seen, 11 `chase`, sedan, last order `s 3; w 4; w+d 1; e; wait 3`, `sed/0006`, tick 983–1023: out at 54 km/h while the car scrapes a house; both slide on together, the door leaf cuts through his body and legs. The simulation counts it as clean. [Picture](driving-2/through-open-door.jpg)

**7. Smaller.**
- Getting off a dirt bike walled in on four sides (0.5 m) ends in or behind the wall in 58 of 945 tight places (measured).
- Lamp posts stop cars and stand like rock. In GTA V they [give way](https://www.gamedeveloper.com/game-platforms/grand-theft-game-design-part-1---props).
- A bare young tree stops the bus from 57 km/h (`coach/0005`, tick 640–659). GTA V's trees [do the same](https://www.inverse.com/gaming/gta-6-release-date-features-theory-battlefield). [Picture](driving-2/bus-stopped-by-sapling.jpg)
- An empty pickup brakes itself: from 25 km/h to 0 in 1.2 s (measured).
- With W alone the golf cart drifts 3.1 m to the left in 60 m (measured).

## 2. The first review's findings, same orders

| | Now |
|---|---|
| 1 Horse at a wall (15) | **Gone.** 38 to 0 km/h before the house, turns where it stands, rides off (`hz/0001–0003`) |
| 2 Getting out at 78 km/h (2) | **Gone.** Falls, rolls 9 m, 100 to 56, up after 3.5 s ([picture](driving-2/bail-out-78.jpg)); close to [GTA V](https://www.youtube.com/watch?v=NNF7nz09-gs) 2:33 |
| 3 Bike burns in the hedge (11) | **Gone**, but see finding 2 |
| 4 Boat camera (5) | **Better.** Beside the hull on a straight course, under the awning for half a second in turns; the other boat unchanged. The bank costs 16 now |
| 5 Reverse camera (2) | **Gone** in 2.5 s and 1.5 s of reverse (`road/0003, 0004`) |
| 6 Driver untouched (11) | **Gone.** 37 km/h costs 4, 45 costs 12 |
| 7 Suburban cut open (11) | **Gone** (`sub/0004`); the roof hides his legs |
| 8 Bus roof hides the road (13) | **Same** |
| 8 Second `e` cancels | **Gone** (measured) |
