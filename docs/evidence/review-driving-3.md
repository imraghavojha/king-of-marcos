# Driving, third independent review

Driving reviewer 3. Attack and compare. Build `be6e5eab6`. 64 minutes alone in missions 1, 2, 4, 5, 7, 11, 13 and 15, 25 of them aboard, all eight kinds of vehicle; four short runs for two.

**Verdict: refused. Much better than the second time, not yet beside GTA V and Red Dead 2.** The gravest old faults are gone. But a shallow ditch holds the pickup, thin and parked things stand like rock, and the boat sheds whoever is hasty.

Films lie in `reports/driving-3/<session>/<order>.mp4` (not in git). *Seen*: on my own film, in time order; `m02`, `m02b`: on pictures every 2 s. *Measured*: the simulation without a picture. Films outside mission 2 began with `--beside <vehicle>`.

## 1. What breaks it, most serious first

**1. In mission 2 the pickup does not climb a gentle slope.** Seen, 2 `line`, `ditch/0006–0009`, tick 2871–3323: at 70 km/h it runs into an open grass ditch, far bank a metre high, stops dead and costs him 11. Then W for 8 s: one metre, at 1 km/h. In the long play (`m02b`) it held him over three minutes; he was killed three times and every restart put him back into it. Reversing for 5 s brought it out. [Picture](driving-3/11-pickup-in-the-ditch.jpg) Measured: an undamaged one is held too. From rest on open slopes of 16 to 24 % it came less than 3 m in 3 s in 27 of 29 tries, below 8 % in 16 of 75; in missions 1 and 11 in 2 of 125.

**2. Whoever presses W too early walks off the boat into the water.** Seen, 7 `lake`, `e; wait 2; w 8`, `gl/0003`, tick 355–380; 5 `lake`, `bo/0002`, tick 105–136. He needs about 3 s from the side to the wheel. On the way the camera turns astern; W now means that way, and he walks overboard. Looking ahead he arrives (measured). In the second review the same order drove the boat. [Picture](driving-3/09-w-cancels-boarding.jpg) From the stern E does nothing though the boat is offered (measured).

**3. Thin things stand like rock.**
- Seen, 1 `drive`, pickup, `fa/0002`, tick 218–228: a thin arrow sign stops it from 34 to 3 km/h. [Picture](driving-3/02-sign-stops-pickup.jpg)
- Seen, 13 `out`, `w+d 2; w 8`, `bu/0004`, tick 640–656: a bare young tree stops the bus from 58 to 3 km/h and costs him 15. [Picture](driving-3/05-young-tree.jpg)
- Seen, 2 `line`, pickup, `m02/0010–0014`, tick 4544–5018: 15 s of full throttle against a row of parked cars, and nothing moves. Real vehicles are shoved 4 to 60 m (measured); these only look like them. [Picture](driving-3/10-parked-cars-rock.jpg)
- In [GTA IV, V and VI](https://www.youtube.com/watch?v=NNF7nz09-gs) (6:39–7:06) posts break off and the car drives on.

**4. Reverse does not always free a car.** Seen, 11 `chase`, suburban: `w 4; s 3; w+d 4`, `s+a 2; s+d 2; w+a 2; s 3` (`sub/0003–0004`). Between planter, sign, lamp post and parked pickup it moves less than a metre in 20 s. [Picture](driving-3/01-suburban-wedged.jpg) ACCEPTANCE names this. Measured: 4 of 44 crashes held for 16 s of every combination. Getting out always works.

**5. Nobody learns how to right a car.** Seen, 11 `chase`, sedan, `sd/0002–0004`: W, S and Space do nothing, only "Get out" is offered. Holding A or D lifts it up in 1.3 s; short taps never do (measured). [Picture](driving-3/03-on-its-side.jpg)

**6. Jumping out at speed, he is outside before the door opens.** Seen, 11 `chase`, sedan, `s 3; w 4; w+d 1; e; wait 3`, `se/0005`, tick 977–983, 53 km/h: one picture on the seat, the next upright by the rear wheel, door shut; it opens in the next five. The roll is good. [Picture](driving-3/08-out-before-the-door.jpg) In [GTA IV and V](https://www.youtube.com/watch?v=NNF7nz09-gs) (2:35–2:45) the door opens first.

**7. A burning car kills him sitting still.** Seen, 4, golf cart, `g2/0004–0005`, tick 818–1193: he loses 4 every half second until he is down after 12 s, without moving, and no "Get out" appears. [Picture](driving-3/06-burning-with-him.jpg)

**8. Cavalry never falls.** Measured: a horse at 47 km/h into a rider stops dead, nobody falls. In [Red Dead 2](https://www.youtube.com/watch?v=70wkohUVlXo) (1:42–2:08) both horses go down and both riders fly.

**9. Smaller.**
- People of the story fall and rise in step like copies (`fb/0002`).
- A bike at 41 km/h pushes a friend 3.8 m, standing and unhurt (measured).

**For the camera team:** the bus in a house; every jump on the boat's deck throws the view through the awning onto its roof (`pd/003`).

## 2. The second review's findings, same orders

| | Now |
|---|---|
| 1 One crash paid again and again | **Gone.** 61 km/h into the pickup costs 4, once (`sub/0002`); the cart at the wall 1, then 5 s nothing (`gc/0003–0004`). |
| 2 Father pushed standing | **Gone.** At 28 km/h two are thrown aside, lie, walk on after 3 s (`fa/0002`, `fb/0002`, [picture](driving-3/07-people-down.jpg)) |
| 3 Bike does not fall | **Gone** (`bk/0002`). The broken one lies and burns (`bb/0003`) |
| 4 Bike through cavalry and crowd | **Better.** A rider throws him at 45 to 79 km/h, thirty men at 79, not at 63 (measured). Seen: one soldier hardly slows it (`bc/0002`) |
| 5 Set on his feet when it breaks | **Gone.** He rolls on inside; off bike and horse he falls (measured; `g2`, `bc`) |
| 6 Camera: bus in a house | **Same.** 2.8 s of rooms (`bu/0006`, [picture](driving-3/04-bus-camera.jpg)) |
| 6 Camera: the other boat | **Not seen again** |
| 6 Bus roof hides the road ahead | **Same** (`bu/0003`) |
| 7 Through his own door | **Better**, see 6 |
| 8 Car rights itself | **Gone**, see 5 |
| 9 Off a walled-in bike | **Gone.** 0 of 945 in or behind a wall (measured) |
| 9 Posts, young tree | **Same**, see 3 |
| 9 Empty pickup brakes | **Gone.** Left at 25 km/h it rolls 11 m (measured) |
| New: boarding | **Worse**, see 2 |

## 3. What holds although I tried to break it

- **Two players, 150 ms, 1 % loss** (11, `pa`, `pb`): a friend in front of the suburban flies aside and is up after 3 s, on both screens alike. Both get in by their own doors; one jumps out at speed, the other drives on. Two who press the key on deck together both sit (5, `pd/002`). Jumping at full speed he stays aboard; over the side he swims.
- **Boat:** from the side and the bow he climbs in and walks to the wheel (`bw/0002`, `bu2/0002`). Reverse frees it from the bank.
- **Horse** (15, `ho`): brakes at the wall from 47 km/h, turns where it stands.
- **Jumping out** at 80 km/h (2, `ro/0003`): rolls 23 m, 100 to 53, up again.
- **Crowd** (measured): it slows the pickup from 73 to 25 km/h; nobody living in the hull.
- **Riders among trees** (2, 15): none in a trunk, none stuck at one (measured).

## 4. What I could not test

- A swimming horse: the one in 7 cannot be ridden.
- Mission 3: both sedans refuse him at the start.
- Cavalry hit by the bike, prisoners, crossing horses, boarding from the stern: measured only.
- Story people through a whole mission, any mission to its end, sound, feel in the hand.
- I found no published figures for GTA V or Red Dead 2; I compared pictures only. For Kingmakers I had only its trailer: no comparison.

## 5. Where the builder claims more than I saw

Read after the verdict: `docs/audit/physics-driving.md` and the commit messages.

- "Young trees break under a car again": the one in 13 stops the bus. The simulation counts it 58 cm thick, the eye does not.
- "Over the stern" to the wheel in two seconds: from there E did nothing.
- Who keeps W down "still gets to the wheel": only looking ahead.
- "Comes out behind the open leaf": the door was shut.
- "Rocks it over": it is lifted evenly.
- Pickup in 2, still open: "none seen". See 1.

The audit itself admits that no hint shows how to right a car, that lamps stop a bus, and that many repairs were never filmed.
