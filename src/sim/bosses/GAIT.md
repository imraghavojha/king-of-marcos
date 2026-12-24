# The bosses beside a player who moves like a person

`src/shared/gait.ts`: jog 3.5 and sprint 6 m/s instead of 4.8 and 7.65, and a second to get there. Every attack of everybody at the head of the army, measured by
`tests/sim/boss-dodge.ts` (`LAB_GAIT=1`: the old way of moving). The attack is the real one, on regular; the player's body is the real one, on flat ground.

**How to read it.** Seconds. "Sign to blow" is the warning. The other columns are **what is left for seeing it and deciding**: the latest moment after the sign at which somebody who
stands, holds W at him or sprints straight at him still gets out unhurt, by the best way there is. "At a sound": he strikes where he hears somebody going, so there they walk past him and not at him.
A person needs 0.25 s at best, 0.4 as a rule, 0.6 when surprised. "Never": nobody gets out.
On foot, except for the last column. Nobody runs through him.

## Before: old / new with what cloud/moving-bodies has done (c386eed1: ten ticks more for every warning)

| Attack | Sign at | Sign to blow | Stands | W at him | Sprints at him | With a dive, worst of the three |
|---|---|---|---|---|---|---|
| archivist staff, at a sound | 2.4 m | 0.60 / 0.93 | – / – | 0.60 / 0.93 | 0.60 / 0.93 | 0.60 / 0.93 |
| archivist staff, at a sound | 1.6 m | 0.60 / 0.93 | – / – | 0.40 / 0.30 | 0.43 / 0.40 | 0.43 / 0.73 |
| archivist staff, stood still | 1.4 m | 0.60 / 0.93 | 0.30 / 0.20 | 0.60 / 0.93 | 0.60 / 0.93 | 0.37 / 0.63 |
| herald staff | 2.3 m | 0.63 / 0.97 | 0.50 / 0.57 | 0.30 / 0.03 | 0.30 / 0.07 | 0.60 / 0.93 |
| herald staff | 1.5 m | 0.63 / 0.97 | 0.40 / 0.33 | 0.30 / 0.07 | 0.30 / 0.17 | 0.60 / 0.93 |
| herald light | 9 m | 1.00 / 1.00 | 0.73 / 0.30 | 1.00 / 1.00 | 1.00 / 1.00 | 0.80 / 0.73 |
| herald light, knows | 9 m | 1.00 / 1.00 | 1.00 / 1.00 | 1.00 / 1.00 | 1.00 / 1.00 | 1.00 / 1.00 |
| rider pass | 25 m | 4.03 / 6.53 | 2.67 / 4.47 | 1.90 / 3.10 | 1.60 / 2.40 | 1.63 / 2.80 |
| rider pass | 12 m | 2.93 / 5.13 | 1.60 / 3.00 | 1.10 / 1.80 | 0.93 / 1.23 | 1.00 / 1.60 |
| rider pass | 45 m | 5.70 / 8.67 | 4.33 / 6.60 | 3.07 / 4.70 | 2.63 / 3.87 | 2.67 / 4.23 |
| rider pass, falcon | 25 m | 3.83 / 6.33 | 2.47 / 4.27 | 1.73 / 2.97 | 1.47 / 2.30 | 1.53 / 2.70 |
| rider pass, falcon | 12 m | 2.73 / 4.93 | 1.40 / 2.80 | 0.97 / 1.67 | 0.83 / 1.13 | 0.87 / 1.53 |
| rider cut, in the house | 5.2 m | 0.93 / 0.93 | 0.73 / 0.93 | 0.93 / 0.17 | 0.93 / 0.93 | 0.90 / 0.90 |
| rider cut, in the house | 3.5 m | 0.93 / 0.93 | 0.93 / 0.43 | 0.93 / 0.70 | 0.93 / 0.93 | 0.93 / 0.90 |
| rider sabre, on foot | 2.1 m | 0.57 / 0.90 | 0.43 / 0.50 | 0.27 / 0.20 | 0.27 / 0.07 | 0.53 / 0.87 |
| rider sabre, on foot | 1.4 m | 0.57 / 0.90 | 0.33 / 0.30 | 0.27 / 0.07 | 0.27 / 0.13 | 0.53 / 0.87 |
| study pass | 25 m | 4.17 / 6.63 | 2.77 / 4.50 | 1.93 / 3.10 | 1.63 / 2.40 | 1.67 / 2.80 |
| study pass | 12 m | 3.03 / 5.17 | 1.63 / 3.00 | 1.13 / 1.80 | 0.93 / 1.23 | 1.00 / 1.60 |
| study swing | 2.5 m | 0.60 / 0.93 | 0.50 / 0.57 | 0.27 / 0.27 | 0.27 / 0.07 | 0.57 / 0.90 |
| study swing | 1.5 m | 0.60 / 0.93 | 0.37 / 0.27 | 0.27 / 0.03 | 0.27 / 0.10 | 0.57 / 0.90 |
| study late | 2.5 m | 1.13 / 1.47 | 1.00 / 1.03 | 0.77 / 0.60 | 0.77 / 0.60 | 0.83 / 1.07 |
| study late | 1.5 m | 1.13 / 1.47 | 0.87 / 0.77 | 0.77 / 0.60 | 0.77 / 0.60 | 0.83 / 1.07 |
| study shove | 2 m | 0.50 / 0.83 | 0.40 / 0.50 | 0.23 / 0.00 | 0.23 / 0.03 | 0.30 / 0.57 |
| study shove | 1.3 m | 0.50 / 0.83 | 0.30 / 0.27 | 0.23 / 0.13 | 0.23 / 0.13 | 0.30 / 0.57 |
| study rush | 6 m | 0.80 / 1.13 | 0.50 / 0.37 | 0.80 / 1.13 | 0.80 / 1.13 | 0.57 / 0.80 |
| study rush | 8.5 m | 0.80 / 1.13 | 0.50 / 0.37 | 0.67 / 1.13 | 0.80 / 1.13 | 0.57 / 0.80 |
| M10 captain sword | 4 m | 0.90 / 0.90 | 0.67 / 0.30 | 0.70 / never | 0.70 / 0.37 | 0.87 / 0.87 |
| M10 captain sword | 2.5 m | 0.90 / 0.90 | 0.47 / never | 0.70 / 0.37 | 0.70 / 0.33 | 0.87 / 0.87 |
| M12 Archivist staff | 2.2 m | 0.47 / 0.47 | – / – | 0.23 / never | 0.27 / never | 0.27 / 0.23 |
| M12 Archivist staff | 1.2 m | 0.47 / 0.47 | – / – | 0.23 / never | 0.27 / never | 0.27 / 0.23 |
| M4 Champion charge | 34 m | 4.00 / 4.67 | 3.33 / 3.93 | 2.17 / 2.43 | 1.80 / 1.83 | 1.87 / 2.37 |
| M4 Champion charge | 20 m | 2.83 / 3.63 | 1.83 / 2.03 | 1.20 / 1.30 | 0.97 / 1.07 | 1.03 / 1.40 |
| M4 Champion sword | 2.3 m | 0.73 / 1.07 | 0.63 / 0.67 | 0.53 / 0.50 | 0.53 / 0.50 | 0.70 / 1.03 |
| M4 Champion sword | 1.5 m | 0.73 / 1.07 | 0.53 / 0.50 | 0.53 / 0.50 | 0.53 / 0.50 | 0.70 / 1.03 |
| M3 Quartermaster ladle | 2.3 m | 0.73 / 1.07 | 0.63 / 0.73 | 0.53 / 0.50 | 0.53 / 0.50 | 0.70 / 1.03 |
| M3 Quartermaster ladle | 1.5 m | 0.73 / 1.07 | 0.53 / 0.50 | 0.53 / 0.50 | 0.53 / 0.50 | 0.70 / 1.03 |
| any horseman | 3.6 m | 0.50 / 0.83 | 0.37 / 0.43 | 0.33 / 0.37 | 0.33 / 0.50 | 0.47 / 0.80 |

Openings: how long he can do nothing after the blow, and when somebody who got out 0.4 s after the sign is beside him with a knife, and out of his reach again. Seconds after the blow.

| After | Open | On foot: beside him | On foot: out of reach again | After a dive: beside him |
|---|---|---|---|---|
| archivist staff, stood still | 1.40 / 1.40 | – / – | – / – | – / 1.63 |
| herald staff | 1.50 / 1.50 | 0.33 / 0.77 | 0.83 / 2.07 | 1.03 / 1.60 |
| rider pass | 1.60 / 1.60 | 3.17 / 4.10 | 3.50 / 4.57 | 3.20 / 4.30 |
| rider pass, falcon | 1.60 / 1.60 | 1.47 / 3.97 | 1.80 / 4.47 | 1.50 / 4.17 |
| rider sabre, on foot | 1.20 / 1.20 | 0.23 / 0.80 | 0.70 / 2.10 | 1.10 / 1.63 |
| study pass | 1.67 / 1.67 | 2.47 / 4.17 | 2.73 / 4.63 | 2.80 / 4.37 |
| study swing | 1.60 / 1.60 | 0.33 / 0.83 | 0.83 / 2.17 | 1.07 / 1.63 |
| study late | 1.83 / 1.83 | 0.33 / 0.70 | 0.80 / 2.10 | 0.60 / 1.17 |
| study shove | 1.00 / 1.00 | 0.17 / 0.83 | 0.63 / 2.10 | 1.27 / 1.67 |
| study rush | 2.20 / 2.20 | 0.27 / – | 0.77 / – | 0.83 / 1.70 |
| M10 captain sword | 1.13 / 1.13 | 0.57 / – | 1.07 / – | 0.87 / 1.77 |
| M4 Champion charge | 2.80 / 2.80 | 0.13 / 0.23 | 0.60 / 0.77 | 0.20 / 0.53 |
| M4 Champion sword | 2.00 / 2.00 | 0.27 / 0.67 | 0.77 / 2.00 | 0.93 / 1.50 |
| M3 Quartermaster ladle | 1.23 / 0.90 | 0.40 / 1.03 | 0.93 / 2.50 | 1.37 / 2.07 |

### Unfair now

- **Mission 10, the captain's sword.** 5.3 m of reach and the old 0.9 s: whoever stands 2.5 m from him never gets out on foot, whoever walks at him from 4 m neither. It has a clock of its own, so the ten ticks never reached it.
- **Mission 12, its own Archivist.** 0.47 s for 1.9 m: whoever walks beside him is hit, whatever he does on foot. Same reason.
- **The Herald's light.** 0.30 s instead of 0.73: the time for which it stands still is no warning in the sense of the army, so nobody made it longer.
- **Every short blow, for whoever comes at him:** the Herald's staff, the captain's sabre, the study's swing and shove leave 0.00 to 0.20 s instead of 0.23 to 0.30. Ten ticks fit a step aside of 1.5 m from standing; these reach 2.4 to 3 m.
- **The study's rush**: 0.37 instead of 0.50, and he does not even arrive: he strikes the place from five metres away, because his run now needs time.
- **The cut in the house** from the saddle: 0.17 instead of 0.93 for whoever walks at her, because she rides by more slowly and is beside him for longer.
- **Openings after a dive are gone.** By the time whoever dived is beside him again, the Herald (1.60 s of 1.50), the captain (1.63 of 1.20), the study's swing and mission 10's captain are ready.

### Too easy now

- **Every ride**, the captain's and the study's: the horse needs a second and a half to get going and then goes at 9.4 instead of 12 m/s. From 12 m there are 3.0 s instead of 1.6 for one step aside. She stands as long as ever at the end of it, so the fight gets slow, not safe.
  The Champion's in mission 4 was the worst of all (4.4 s instead of 1.8 from 20 m, and he never arrived); the gallop that cloud/moving-bodies has given to all riders since has mended it.
- **A dive** is worth more than it was: it takes hold at once, and all warnings are longer. It gets one out in the last tick, as before. Its price is the opening, see above.

### Just as it was

- **Mission 3, the Quartermaster**, and **mission 4, the Champion's sword**, nearly: the army moves them, and ten ticks are right for 2.5 m if one does not have to turn first. Whoever walks at them and needs 0.4 s is hit more often (24 of 69 instead of 2 of 83). And the Quartermaster is open for 0.90 s after a blow instead of 1.23, because the army takes the longer warning out of the pause, and a knife is beside him after 1.03.
- **Mission 5, the hook under the lake**: 2.2 s after the pole can be heard, and a head is under water one tick after the key, old and new. Under water one swims as fast as before. Nothing to do.

## The rule

`way.ts`: **a warning is longer by as many ticks as today's player needs more than the one before to cover the way out of the blow, from standing.** Nobody writes that number down. `more(reach)` works it out:
11 ticks for 1.2 m, 13 for 1.9, 15 for 2.9, 16 for 3.2. It takes the place of the ten ticks for everybody at the head of the army, wherever a blow has a `reach`; `b.warned(ticks)` without a way still gives the ten.

* **Openings get the same ticks**, because whoever got away has to come back over the same way.
* **What is not a blow follows it too**: the light stands still for longer, the line of a ride as well, and the sabre from the saddle begins from further off, so that he is beside them when it comes down.
* **A horse in a ride goes as fast as ever** (12 m/s), but gathers herself: 10 m/s more every second. That can be seen, so it is part of the warning (`later`), and the line stands still for so much less.
* **The rush of the study** begins sooner and arrives in the same moment as the blow.
* The first time stays as it was: 1.8 times the warning, never under 40 ticks, and at least 25 health are left. The new ticks come on top of that.
* No single number was changed. Without the new gait everything is the same to the last digit: both tools print the same with and without the rule.

### Afterwards: old / new without the rule / new with it

| Attack | Sign at | Sign to blow | Stands | W at him | Sprints at him | With a dive, worst of the three |
|---|---|---|---|---|---|---|
| archivist staff, at a sound | 2.4 m | 0.60 / 0.93 / 1.03 | – / – / – | 0.60 / 0.93 / 1.03 | 0.60 / 0.93 / 1.03 | 0.60 / 0.93 / 1.03 |
| archivist staff, at a sound | 1.6 m | 0.60 / 0.93 / 1.03 | – / – / – | 0.40 / 0.30 / 0.40 | 0.43 / 0.40 / 0.50 | 0.43 / 0.73 / 0.83 |
| archivist staff, stood still | 1.4 m | 0.60 / 0.93 / 1.03 | 0.30 / 0.20 / 0.30 | 0.60 / 0.93 / 1.03 | 0.60 / 0.93 / 1.03 | 0.37 / 0.63 / 0.73 |
| herald staff | 2.3 m | 0.63 / 0.97 / 1.13 | 0.50 / 0.57 / 0.73 | 0.30 / 0.03 / 0.23 | 0.30 / 0.07 / 0.33 | 0.60 / 0.93 / 1.10 |
| herald staff | 1.5 m | 0.63 / 0.97 / 1.13 | 0.40 / 0.33 / 0.50 | 0.30 / 0.07 / 0.33 | 0.30 / 0.17 / 0.33 | 0.60 / 0.93 / 1.10 |
| herald light | 9 m | 1.00 / 1.00 / 1.43 | 0.73 / 0.30 / 0.73 | 1.00 / 1.00 / 1.43 | 1.00 / 1.00 / 1.43 | 0.80 / 0.73 / 1.17 |
| herald light, knows | 9 m | 1.00 / 1.00 / 1.43 | 1.00 / 1.00 / 1.43 | 1.00 / 1.00 / 1.43 | 1.00 / 1.00 / 1.43 | 1.00 / 1.00 / 1.43 |
| rider pass | 25 m | 4.03 / 6.53 / 4.40 | 2.67 / 4.47 / 2.63 | 1.90 / 3.10 / 1.97 | 1.60 / 2.40 / 1.63 | 1.63 / 2.80 / 2.00 |
| rider pass | 12 m | 2.93 / 5.13 / 3.30 | 1.60 / 3.00 / 1.57 | 1.10 / 1.80 / 1.13 | 0.93 / 1.23 / 0.87 | 1.00 / 1.60 / 1.27 |
| rider pass | 45 m | 5.70 / 8.67 / 6.07 | 4.33 / 6.60 / 4.30 | 3.07 / 4.70 / 3.27 | 2.63 / 3.87 / 2.73 | 2.67 / 4.23 / 3.10 |
| rider pass, falcon | 25 m | 3.83 / 6.33 / 4.27 | 2.47 / 4.27 / 2.50 | 1.73 / 2.97 / 1.87 | 1.47 / 2.30 / 1.53 | 1.53 / 2.70 / 1.90 |
| rider pass, falcon | 12 m | 2.73 / 4.93 / 3.17 | 1.40 / 2.80 / 1.43 | 0.97 / 1.67 / 1.03 | 0.83 / 1.13 / 0.80 | 0.87 / 1.53 / 1.17 |
| rider cut, in the house | 5.2 m | 0.93 / 0.93 / 1.40 | 0.73 / 0.93 / 0.77 | 0.93 / 0.17 / 1.40 | 0.93 / 0.93 / 1.40 | 0.90 / 0.90 / 1.37 |
| rider cut, in the house | 3.5 m | 0.93 / 0.93 / 1.40 | 0.93 / 0.43 / 0.80 | 0.93 / 0.70 / 1.40 | 0.93 / 0.93 / 1.40 | 0.93 / 0.90 / 1.37 |
| rider sabre, on foot | 2.1 m | 0.57 / 0.90 / 1.07 | 0.43 / 0.50 / 0.67 | 0.27 / 0.20 / 0.27 | 0.27 / 0.07 / 0.30 | 0.53 / 0.87 / 1.03 |
| rider sabre, on foot | 1.4 m | 0.57 / 0.90 / 1.07 | 0.33 / 0.30 / 0.47 | 0.27 / 0.07 / 0.30 | 0.27 / 0.13 / 0.30 | 0.53 / 0.87 / 1.03 |
| study pass | 25 m | 4.17 / 6.63 / 4.53 | 2.77 / 4.50 / 2.73 | 1.93 / 3.10 / 2.00 | 1.63 / 2.40 / 1.67 | 1.67 / 2.80 / 2.03 |
| study pass | 12 m | 3.03 / 5.17 / 3.40 | 1.63 / 3.00 / 1.60 | 1.13 / 1.80 / 1.13 | 0.93 / 1.23 / 0.90 | 1.00 / 1.60 / 1.27 |
| study swing | 2.5 m | 0.60 / 0.93 / 1.13 | 0.50 / 0.57 / 0.77 | 0.27 / 0.27 / 0.30 | 0.27 / 0.07 / 0.30 | 0.57 / 0.90 / 1.10 |
| study swing | 1.5 m | 0.60 / 0.93 / 1.13 | 0.37 / 0.27 / 0.47 | 0.27 / 0.03 / 0.30 | 0.27 / 0.10 / 0.30 | 0.57 / 0.90 / 1.10 |
| study late | 2.5 m | 1.13 / 1.47 / 1.67 | 1.00 / 1.03 / 1.23 | 0.77 / 0.60 / 0.80 | 0.77 / 0.60 / 0.80 | 0.83 / 1.07 / 1.27 |
| study late | 1.5 m | 1.13 / 1.47 / 1.67 | 0.87 / 0.77 / 0.97 | 0.77 / 0.60 / 0.80 | 0.77 / 0.60 / 0.80 | 0.83 / 1.07 / 1.27 |
| study shove | 2 m | 0.50 / 0.83 / 1.00 | 0.40 / 0.50 / 0.67 | 0.23 / 0.00 / 0.20 | 0.23 / 0.03 / 0.30 | 0.30 / 0.57 / 0.73 |
| study shove | 1.3 m | 0.50 / 0.83 / 1.00 | 0.30 / 0.27 / 0.43 | 0.23 / 0.13 / 0.30 | 0.23 / 0.13 / 0.30 | 0.30 / 0.57 / 0.73 |
| study rush | 6 m | 0.80 / 1.13 / 1.27 | 0.50 / 0.37 / 0.50 | 0.80 / 1.13 / 0.80 | 0.80 / 1.13 / 0.73 | 0.57 / 0.80 / 0.93 |
| study rush | 8.5 m | 0.80 / 1.13 / 1.27 | 0.50 / 0.37 / 0.50 | 0.67 / 1.13 / 0.90 | 0.80 / 1.13 / 0.87 | 0.57 / 0.80 / 0.93 |

| After | Open | On foot: beside him | On foot: out of reach again | After a dive: beside him |
|---|---|---|---|---|
| archivist staff, stood still | 1.40 / 1.40 / 1.83 | – / – / – | – / – / – | – / 1.63 / 1.53 |
| herald staff | 1.50 / 1.50 / 2.00 | 0.33 / 0.77 / 0.67 | 0.83 / 2.07 / 2.03 | 1.03 / 1.60 / 1.43 |
| rider pass | 1.60 / 1.60 / 1.60 | 3.17 / 4.10 / 3.20 | 3.50 / 4.57 / 3.57 | 3.20 / 4.30 / 3.37 |
| rider pass, falcon | 1.60 / 1.60 / 1.60 | 1.47 / 3.97 / 3.13 | 1.80 / 4.47 / 3.53 | 1.50 / 4.17 / 3.30 |
| rider sabre, on foot | 1.20 / 1.20 / 1.70 | 0.23 / 0.80 / 0.63 | 0.70 / 2.10 / 1.93 | 1.10 / 1.63 / 1.50 |
| study pass | 1.67 / 1.67 / 1.67 | 2.47 / 4.17 / 3.30 | 2.73 / 4.63 / 3.67 | 2.80 / 4.37 / 3.43 |
| study swing | 1.60 / 1.60 / 2.13 | 0.33 / 0.83 / 0.70 | 0.83 / 2.17 / 2.10 | 1.07 / 1.63 / 1.47 |
| study late | 1.83 / 1.83 / 2.37 | 0.33 / 0.70 / 0.67 | 0.80 / 2.10 / 2.03 | 0.60 / 1.17 / 1.10 |
| study shove | 1.00 / 1.00 / 1.50 | 0.17 / 0.83 / 0.67 | 0.63 / 2.10 / 1.90 | 1.27 / 1.67 / 1.57 |
| study rush | 2.20 / 2.20 / 2.67 | 0.27 / – / 0.60 | 0.77 / – / 1.73 | 0.83 / 1.70 / 1.43 |

On hard, old / new with the rule:

| Attack | Sign at | Sign to blow | Stands | W at him | Sprints at him | With a dive, worst of the three |
|---|---|---|---|---|---|---|
| archivist staff, at a sound | 2.4 m | 0.47 / 0.90 | – / – | 0.47 / 0.90 | 0.47 / 0.90 | 0.47 / 0.90 |
| archivist staff, at a sound | 1.6 m | 0.47 / 0.90 | – / – | 0.27 / 0.27 | 0.30 / 0.37 | 0.30 / 0.70 |
| archivist staff, stood still | 1.4 m | 0.47 / 0.90 | 0.17 / 0.17 | 0.40 / 0.90 | 0.47 / 0.90 | 0.23 / 0.60 |
| herald staff | 2.3 m | 0.47 / 0.97 | 0.33 / 0.57 | 0.17 / 0.03 | 0.13 / 0.07 | 0.43 / 0.93 |
| herald staff | 1.5 m | 0.47 / 0.97 | 0.23 / 0.33 | 0.13 / 0.07 | 0.13 / 0.17 | 0.43 / 0.93 |
| herald light | 9 m | 1.00 / 1.43 | 0.73 / 0.73 | 1.00 / 1.43 | 1.00 / 1.43 | 0.80 / 1.17 |
| herald light, knows | 9 m | 1.00 / 1.43 | 1.00 / 1.43 | 1.00 / 1.43 | 1.00 / 1.43 | 1.00 / 1.43 |
| rider pass | 25 m | 4.03 / 4.40 | 2.67 / 2.63 | 1.90 / 1.97 | 1.60 / 1.63 | 1.63 / 2.00 |
| rider pass | 12 m | 2.93 / 3.30 | 1.60 / 1.57 | 1.10 / 1.13 | 0.93 / 0.87 | 1.00 / 1.27 |
| rider pass | 45 m | 5.70 / 6.07 | 4.33 / 4.30 | 3.07 / 3.27 | 2.63 / 2.73 | 2.67 / 3.10 |
| rider pass, falcon | 25 m | 3.83 / 4.27 | 2.47 / 2.50 | 1.73 / 1.87 | 1.47 / 1.53 | 1.53 / 1.90 |
| rider pass, falcon | 12 m | 2.73 / 3.17 | 1.40 / 1.43 | 0.97 / 1.03 | 0.83 / 0.80 | 0.87 / 1.17 |
| rider cut, in the house | 5.2 m | 0.93 / 1.40 | 0.73 / 0.77 | 0.93 / 1.40 | 0.93 / 1.40 | 0.90 / 1.37 |
| rider cut, in the house | 3.5 m | 0.93 / 1.40 | 0.93 / 0.80 | 0.93 / 1.40 | 0.93 / 1.40 | 0.93 / 1.37 |
| rider sabre, on foot | 2.1 m | 0.47 / 0.97 | 0.33 / 0.57 | 0.17 / 0.23 | 0.17 / 0.20 | 0.43 / 0.93 |
| rider sabre, on foot | 1.4 m | 0.47 / 0.97 | 0.23 / 0.37 | 0.17 / 0.20 | 0.17 / 0.20 | 0.43 / 0.93 |
| study pass | 25 m | 4.17 / 4.53 | 2.77 / 2.73 | 1.93 / 2.00 | 1.63 / 1.67 | 1.67 / 2.03 |
| study pass | 12 m | 3.03 / 3.40 | 1.63 / 1.60 | 1.13 / 1.13 | 0.93 / 0.90 | 1.00 / 1.27 |
| study swing | 2.5 m | 0.47 / 1.00 | 0.37 / 0.63 | 0.17 / 0.27 | 0.13 / 0.10 | 0.43 / 0.97 |
| study swing | 1.5 m | 0.47 / 1.00 | 0.23 / 0.33 | 0.13 / 0.10 | 0.13 / 0.17 | 0.43 / 0.97 |
| study late | 2.5 m | 0.80 / 1.33 | 0.67 / 0.90 | 0.43 / 0.37 | 0.43 / 0.47 | 0.50 / 0.93 |
| study late | 1.5 m | 0.80 / 1.33 | 0.53 / 0.63 | 0.43 / 0.47 | 0.43 / 0.47 | 0.50 / 0.93 |
| study shove | 2 m | 0.47 / 0.97 | 0.37 / 0.63 | 0.20 / 0.17 | 0.20 / 0.27 | 0.27 / 0.70 |
| study shove | 1.3 m | 0.47 / 0.97 | 0.27 / 0.40 | 0.20 / 0.27 | 0.20 / 0.27 | 0.27 / 0.70 |
| study rush | 6 m | 0.57 / 1.03 | 0.27 / 0.27 | 0.57 / 0.60 | 0.57 / 0.60 | 0.33 / 0.70 |
| study rush | 8.5 m | 0.57 / 1.03 | 0.27 / 0.27 | 0.47 / 0.70 | 0.57 / 0.70 | 0.33 / 0.70 |

### Bots

`tests/sim/boss-react.ts`: they stand, walk at him, walk round him, run past him, stab him when he is open, and when he gives a sign they do the obvious thing after 0.25, 0.4 or 0.6 s, on foot. Ten minutes for each number.
**Of a hundred attacks, how many hit?** Old / new without the rule / new with it.

| Attack | 0.25 s | 0.4 s | 0.6 s | 0.4 s, with a dive |
|---|---|---|---|---|
| archivist staff, at a sound | 2 / 36 / 9 | 17 / 65 / 35 | 78 / 78 / 41 | 12 / 1 / 0 |
| archivist staff, stood still | 48 / 60 / 38 | 43 / 62 / 35 | 78 / 65 / 36 | 29 / 25 / 21 |
| herald staff | 11 / 27 / 13 | 44 / 35 / 29 | 72 / 35 / 52 | 0 / 0 / 0 |
| herald light | 13 / 16 / 3 | 22 / 23 / 3 | 12 / 45 / 17 | 18 / 6 / 7 |
| herald light, knows | 10 / 32 / 9 | 16 / 38 / 15 | 35 / 40 / 9 | 8 / 24 / 10 |
| rider pass | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| rider pass, falcon | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| rider cut, in the house | 12 / 38 / 15 | 13 / 46 / 12 | 5 / 42 / 12 | 0 / 0 / 4 |
| rider sabre, on foot | 0 / 13 / 3 | 3 / 18 / 26 | 4 / 41 / 26 | 0 / 0 / 0 |
| study pass | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| study swing | 44 / 29 / 4 | 34 / 31 / 25 | 87 / 22 / 38 | 0 / 0 / 0 |
| study late | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 15 / 0 | 0 / 0 / 0 |
| study shove | 40 / 56 / 3 | 90 / 65 / 38 | 80 / 100 / 71 | 90 / 0 / 0 |
| study rush | 0 / 0 / 0 | 0 / 24 / 1 | 47 / 33 / 24 | 0 / 0 / 0 |

What is left: whoever walks past the Archivist and needs 0.4 s has it a little harder than before, because he is still rolling out his last step. Whoever needs 0.6 s is hit by short blows, as before. For them 0.6 s on foot was not enough before either.
The sabre hits more often than it did, because the bots used to be out of its reach nearly always when it came. Of those who walk at him it hits 32 of 72 at 0.4 s, before it was 7 of 8.

### Whole fights

`boss-fair.ts` in the yards on the real map, 8 fights each, regular. Seconds, the middle one; old / new without the rule / new with it. Eight fights are few: ten seconds more or less mean nothing.

| | plain, one | plain, four | poor, one | poor, four |
|---|---|---|---|---|
| Archivist | 90 / 118 / 85 | 51 / 79 / 79 | 103 / 119 / 117 | 112 / 92 / 64 |
| Captain | 76 / 60 / 58 | 59 / 72 / 72 | 79 / 82 / 73 | 67 / 90 / 89 |

Won: 59 of 64 with the old gait (four lost, one not over in 240 s), 61 without the rule (three not over), 59 with it (three lost, two not over).

## The bosses of the missions, with the patches

`hooks/03-gait.patch`, `04-`, `10-` and `12-gait.patch`, one for each author. Old / new without them / new with them.

| Attack | Sign at | Sign to blow | Stands | W at him | Sprints at him | With a dive, worst of the three |
|---|---|---|---|---|---|---|
| M10 captain sword | 4 m | 0.90 / 0.90 / 1.53 | 0.67 / 0.30 / 0.93 | 0.70 / never / 0.97 | 0.70 / 0.37 / 0.97 | 0.87 / 0.87 / 1.50 |
| M10 captain sword | 2.5 m | 0.90 / 0.90 / 1.53 | 0.47 / never / 0.60 | 0.70 / 0.37 / 0.97 | 0.70 / 0.33 / 0.97 | 0.87 / 0.87 / 1.50 |
| M12 Archivist staff | 2.2 m | 0.47 / 0.47 / 0.90 | – / – / – | 0.23 / never / 0.20 | 0.27 / never / 0.30 | 0.27 / 0.23 / 0.63 |
| M12 Archivist staff | 1.2 m | 0.47 / 0.47 / 0.90 | – / – / – | 0.23 / never / 0.23 | 0.27 / never / 0.37 | 0.27 / 0.23 / 0.63 |
| M4 Champion charge | 34 m | 4.00 / 4.67 / 4.67 | 3.33 / 3.93 / 3.93 | 2.17 / 2.43 / 2.43 | 1.80 / 1.83 / 1.83 | 1.87 / 2.37 / 2.37 |
| M4 Champion charge | 20 m | 2.83 / 3.63 / 3.63 | 1.83 / 2.03 / 2.03 | 1.20 / 1.30 / 1.30 | 0.97 / 1.07 / 1.07 | 1.03 / 1.40 / 1.40 |
| M4 Champion sword | 2.3 m | 0.73 / 1.07 / 1.23 | 0.63 / 0.67 / 0.83 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.70 / 1.03 / 1.20 |
| M4 Champion sword | 1.5 m | 0.73 / 1.07 / 1.23 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.70 / 1.03 / 1.20 |
| M3 Quartermaster ladle | 2.3 m | 0.73 / 1.07 / 1.23 | 0.63 / 0.73 / 0.90 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.70 / 1.03 / 1.20 |
| M3 Quartermaster ladle | 1.5 m | 0.73 / 1.07 / 1.23 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.53 / 0.50 / 0.67 | 0.70 / 1.03 / 1.20 |

| After | Open | On foot: beside him | On foot: out of reach again | After a dive: beside him |
|---|---|---|---|---|
| M10 captain sword | 1.13 / 1.13 / 1.77 | 0.57 / – / 1.17 | 1.07 / – / 2.27 | 0.87 / 1.77 / 1.27 |
| M4 Champion charge | 2.80 / 2.80 / 2.80 | 0.13 / 0.23 / 0.23 | 0.60 / 0.77 / 0.77 | 0.20 / 0.53 / 0.53 |
| M4 Champion sword | 2.00 / 2.00 / 2.00 | 0.27 / 0.67 / 0.60 | 0.77 / 2.00 / 1.90 | 0.93 / 1.50 / 1.37 |
| M3 Quartermaster ladle | 1.23 / 0.90 / 1.73 | 0.40 / 1.03 / 0.97 | 0.93 / 2.50 / 2.70 | 1.37 / 2.07 / 1.87 |

Of a hundred attacks, how many hit the bots:

| Attack | 0.25 s | 0.4 s | 0.6 s | 0.4 s, with a dive |
|---|---|---|---|---|
| M10 captain sword | 0 / 79 / 0 | 18 / 78 / 32 | 16 / 90 / 45 | 0 / 0 / 0 |
| M12 Archivist staff | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 99 / 100 / 2 |
| M4 Champion charge | 0 / 0 / 0 | 0 / 0 / 0 | 3 / 4 / 4 | 0 / 0 / 0 |
| M4 Champion sword | 0 / 0 / 0 | 1 / 23 / 0 | 32 / 31 / 34 | 0 / 0 / 0 |
| M3 Quartermaster ladle | 0 / 0 / 0 | 3 / 13 / 0 | 49 / 44 / 14 | 0 / 0 / 0 |

- **Mission 10**: the captain takes 19 ticks more for the way out of 5.3 m, before the blow and after it, and stays on his knees for as much longer. With an allowance for 2.8 m only (from where he usually catches one) the bots were hit 36 times in a hundred at 0.25 s, because many stand right in front of him.
- **Mission 12**: the same as before. That was hard before: he strikes where somebody is going, and nobody on foot who needs more than 0.23 s ever got out. Now a dive gets them out. If it should be possible on foot, that is a number for the author (`lifts`), or `12-archivist.patch`.
- **Mission 3**: the ladle gets the time for its own 2.5 m instead of the ten ticks, and he is open for 1.73 s instead of 0.90.
- **Mission 4**: the sword gets the time for its 2.5 m as well. The charge is right as it is, it only gets the lesson.
- **The first time** he meets somebody, the captain in 10, the Champion's charge in 4 and the Archivist in 12 leave 25 health, as all my bosses do. This holds with both ways of moving, and it is the only thing in the patches that does. The Champion's sword (4) and the Quartermaster's ladle (3) are blows of the army and have no lesson. Neither kills anybody who is above half.
