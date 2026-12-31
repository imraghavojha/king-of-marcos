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
