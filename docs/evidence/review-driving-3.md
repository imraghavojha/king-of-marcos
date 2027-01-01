# Driving, third independent review

Driving reviewer 3. Attack and compare. Build `be6e5eab6`. 62 minutes alone in missions 1, 2, 4, 5, 7, 11, 13 and 15, 23 of them aboard, all eight kinds of vehicle; four short runs for two.

**Verdict: refused. Much better than at the second review, not yet beside GTA V and Red Dead 2.** The gravest old faults are gone: crashes are paid once, people and bikes fall, nobody is set through a wall. But a whole pickup cannot climb out of a shallow ditch, thin and parked things stand like rock, and boarding the boat fails whoever is hasty.

Films lie in `reports/driving-3/<session>/<order>.mp4` (not in git). *Seen*: on my own film, in time order; `m02`, `m02b`: on pictures every 2 s. *Measured*: the simulation without a picture. Films outside mission 2 began with `--beside <vehicle>`.

## 1. What breaks it, most serious first

**1. A pickup does not climb a gentle slope.** Seen, 2 `line`, `ditch/0006–0009`, tick 2871–3323: at 70 km/h it runs into an open grass ditch, far bank a metre high, stops dead and costs him 11. Then W for 8 s: one metre, at 1 km/h. In the long play (`m02b`) this took over three minutes, soldiers killed him three times, and every restart put him back into the ditch. Only reversing for 5 s brought it out. [Picture](driving-3/11-pickup-in-the-ditch.jpg) Measured with an undamaged pickup: the same. From rest on open slopes of 16 to 24 % it came less than 3 m in 3 s in 27 of 29 tries; below 8 % in 16 of 75.

**2. Whoever presses W too early walks off the boat into the water.** Seen, 7 `lake`, `e; wait 2; w 8`, `gl/0003`, tick 355–380; 5 `lake`, `bo/0002`, tick 105–136. He needs about 3 s from the side to the wheel. W during that walk cancels it without a word, and he walks overboard. The same order drove the boat in the second review. [Picture](driving-3/09-w-cancels-boarding.jpg) From the stern E does nothing though the boat is offered (measured; an enemy boat spoiled both films).

**3. Thin things stand like rock.**
- Seen, 1 `drive`, pickup, second review's order, `fa/0002`, tick 218–228: a thin arrow sign stops it from 34 to 3 km/h. [Picture](driving-3/02-sign-stops-pickup.jpg)
- Seen, 13 `out`, `w+d 2; w 8`, `bu/0004`, tick 640–656: a bare young tree stops the bus from 58 to 3 km/h and costs him 15. [Picture](driving-3/05-young-tree.jpg)
- Seen, 2 `line`, pickup, `m02/0010–0014`, tick 4544–5018: 15 s of full throttle against a row of parked cars, and nothing moves. Real vehicles are shoved 4 to 60 m (measured); these only look like them. [Picture](driving-3/10-parked-cars-rock.jpg)
- In [GTA IV, V and VI](https://www.youtube.com/watch?v=NNF7nz09-gs) (6:39–7:06) posts break off and the car drives on.

**4. Reverse does not always free a car.** Seen, 11 `chase`, suburban: after the second review's crash `w 4; s 3; w+d 4`, then `s+a 2; s+d 2; w+a 2; s 3` (`sub/0003–0004`). Held between planter, sign, lamp post and parked pickup, it moves less than a metre in 20 s. [Picture](driving-3/01-suburban-wedged.jpg) ACCEPTANCE names this. Measured: 4 of 44 crashes held for 16 s of every combination. Getting out always works.

**5. Nobody learns how to right a car.** Seen, 11 `chase`, sedan, `sd/0002–0004`: on its side it stays; W, S and Space do nothing, and only "Get out" is offered. Holding A or D, no matter which, lifts it up in 1.3 s, without rocking. Short taps never work (measured). [Picture](driving-3/03-on-its-side.jpg)

**6. Jumping out at speed, he is outside before the door opens.** Seen, 11 `chase`, sedan, `s 3; w 4; w+d 1; e; wait 3`, `se/0005`, tick 977–983, 53 km/h: one picture on the seat, the next upright beside the rear wheel, door shut; it opens during the next five. The roll after it is good. [Picture](driving-3/08-out-before-the-door.jpg) In [GTA IV and V](https://www.youtube.com/watch?v=NNF7nz09-gs) (2:35–2:45) the door opens first and he leaves through it.

**7. A burning car kills him sitting still.** Seen, 4, golf cart, `g2/0004–0005`, tick 818–1193: he loses 4 every half second until he is down after 12 s. He does not move or call, and no "Get out" appears. [Picture](driving-3/06-burning-with-him.jpg)

**8. Cavalry never falls.** Measured: a horse at 47 km/h into a rider stops dead, nobody falls, nobody is hurt. In [Red Dead 2](https://www.youtube.com/watch?v=70wkohUVlXo) (1:42–2:08) both horses go down and both riders fly.

**9. Smaller.**
- People of the story fall in one and the same pose and rise in step like copies (`fb/0002`). At 60 km/h they land no further than at 20 (measured).
- A bike at 41 km/h pushes a friend 3.8 m, standing and unhurt (measured).
- An empty pickup brakes itself, 25 km/h to 0 in 1.2 s (measured).

**For the camera team:** the bus in a house (see table); every jump on the boat's deck throws the view through the awning onto its roof (`pd/003`).

## 2. The second review's findings, same orders

| | Now |
|---|---|
| 1 One crash paid again and again | **Gone.** 61 km/h into the pickup costs 4, once (`sub/0002`); the cart at the wall 1, then 5 s nothing (`gc/0003–0004`). Concrete at 80: 28, once (measured) |
| 2 Father pushed standing | **Gone.** At 28 km/h two are thrown aside, lie, go on hands and knees, walk on after 3 s (`fa/0002`, `fb/0002`, [picture](driving-3/07-people-down.jpg)) |
| 3 Bike does not fall | **Gone** (`bk/0002`). The broken one lies and burns (`bb/0003`) |
| 4 Bike through cavalry and crowd | **Better.** Into a rider at 45 to 79 km/h he is thrown, −18 to −21; into thirty men at 79 thrown, at 63 not (measured). Seen: one soldier at 53 hardly slows it (`bc/0002`) |
| 5 Set on his feet when it breaks | **Gone.** He rolls on inside 23 to 31 m; from bike and horse he falls (measured; `g2`, `bc`) |
| 6 Camera: bus in a house | **Same.** 2.8 s of rooms (`bu/0006`, [picture](driving-3/04-bus-camera.jpg)) |
| 6 Camera: the other boat | **Not seen again** |
| 6 Bus roof hides the road ahead | **Same** (`bu/0003`) |
| 7 Through his own door | **Better**, see 6 |
| 8 Car rights itself | **Gone**, see 5 |
| 9 Off a walled-in bike | **Gone.** 0 of 945 in or behind a wall (measured) |
| 9 Posts, young tree, pickup's brake | **Same** |
| New: boarding | **Worse**, see 2 |

## 3. What holds although I tried to break it

- **Two players, 150 ms, 1 % loss** (11, `pa`, `pb`): a friend in front of the suburban flies aside, lies, is up after 3 s, on both screens alike. Both get in by their own doors; the passenger jumps out at speed and the driver drives on. Two who press the key on deck together both sit down (5, `pd/002`). Three jumps on deck at full speed keep him aboard; over the side he swims.
- **Boat:** from the side and the bow he climbs in and walks to the wheel (`bw/0002`, `bu2/0002`). The bank stops it, reverse frees it.
- **Horse** (15, `ho`): brakes at the wall from 47 km/h, turns where it stands.
- **Jumping out** at 80 km/h (2, `ro/0003`): rolls 23 m, 100 to 53, up again.
- **Crowd** (measured): pickup 73 to 25 km/h, 10 to 18 dead; nobody living in the hull.
- **Riders among trees** (2, 15): none in a trunk, none stuck at one (measured).

## 4. What I could not test

- A swimming horse, and a hull against it: the horse in 7 belongs to the story, he cannot ride it.
- Mission 3: both sedans refuse him at the start.
- Cavalry hit by the bike, prisoners at 60 km/h and crossing horses: measured only, never on film.
- Story people who must follow through a whole mission, and any mission to its end.
- Sound, and how it feels in the hand.
- No published speeds or damage figures for GTA V or Red Dead 2 found; I compared pictures only.
