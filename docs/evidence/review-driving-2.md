# Driving, second independent review (first version, work goes on)

Build `463728cca`. Driving reviewer 2. "Film" = made by me with `tools/play`; "measured" = the simulation without a picture.

## The first review, repeated so far
1. Horse at a wall (15 `field`, same order): **gone**. It brakes from 38 km/h to 0, turns where it stands, rides off.
2. Bail-out at 78 km/h (2 `line`, `w 7; e; wait 3`): **gone**. He falls, rolls 9 m, health 100 to 56, up after 3.5 s.
3. Dirt bike into an obstacle at 70 km/h (11 `chase`): **better**. He is thrown, 100 to 81, up after 2 s. But the bike stays standing by itself.
6. Crash without harm to the driver: measured **gone** (car at 50 km/h costs 13, at 80 costs 34).

## New faults so far
1. A dirt bike into concrete at 75, 110 and 130 km/h leaves its rider standing beside it, unhurt; at 58 it costs 21, at 90 it costs 29 and a fall (measured, three offsets each).
2. A vehicle whose health runs out while it drives at 50 to 60 km/h puts its driver on his feet at 0 km/h, unhurt, all kinds (measured).
3. A dirt bike at 79 km/h goes through a mounted rider and loses 3 to 8 km/h; its own rider feels nothing (measured). Kingmakers throws him off.
4. Getting off a dirt bike boxed in on four sides (0.5 m) ends inside or behind the wall in 58 of 945 cases (measured).
5. Boats and golf carts can jam so that nobody can board them again (7 at 494,114; 4 at 1307,-167; measured).

Held so far: 25 minutes of careless driving, 121 boardings, 97 exits: nobody in a wall or a car.

## Added at 12:30 (still a draft)
- **Pushing a parked motorbike or car kills the driver in small steps.** Measured on the test plane: pickup into a parked dirt bike, foot held down: the contact judders between 20 and 40 km/h and he pays 30 times, health 100 to 1. Bus into a sedan 6 m off: 52 payments, 100 to 1, never faster than 23 km/h. In mission 11 (`e; wait 2; w+a 0.8; w 2.2; w+d 1.5; w 2.7` in the suburban): 7 payments in 9 ticks, 100 to 41.
- A bare sapling stops the bus dead from 57 km/h and holds it for nine seconds (13 `out`, film `coach/0005`). Its trunk is 0.58 m thick in the simulation and about 0.2 m in the picture.
- Bus into the health centre at 52 km/h: for 2.7 s the camera is in the rooms behind the wall, neither bus nor driver to be seen (`coach/0007`).
- 5 `lake`: ramming the bank costs 16 now, but the enemy boat's cabin still passes through the camera (`boat/0004`).
- 11 `chase`: getting out at 54 km/h he rolls through his own open door (`sed/0006`).
- Gone: reverse camera (2 `line`), suburban cut open (11), driver unhurt in a crash (11).
