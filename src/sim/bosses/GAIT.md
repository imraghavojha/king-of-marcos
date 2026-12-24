# The bosses beside a player who moves like a person

`src/shared/gait.ts`: jog 3.5 and sprint 6 m/s instead of 4.8 and 7.65, and a second to get there. Every attack of everybody at the head of the army, measured by
`tests/sim/boss-dodge.ts` (`LAB_GAIT=1`: the old way of moving). The attack is the real one, on regular; the player's body is the real one, on flat ground.

**How to read it.** Seconds. "Sign to blow" is the warning. The other columns are **what is left for seeing it and deciding**: the latest moment after the sign at which somebody who
stands, holds W at him or sprints straight at him still gets out unhurt, by the best way there is. A person needs 0.25 s at best, 0.4 as a rule, 0.6 when surprised. "Never": nobody gets out.
On foot, except for the last column. Nobody runs through him.

## Before: old / new with what cloud/moving-bodies has done (ten ticks more for every warning)

| Attack | Sign at | Sign to blow | Stands | W at him | Sprints at him | With a dive, worst of the three |
|---|---|---|---|---|---|---|
| archivist staff, at a sound | 2.4 m | 0.60 / 0.93 | – / – | 0.50 / 0.73 | 0.60 / 0.93 | 0.53 / 0.90 |
| archivist staff, at a sound | 1.6 m | 0.60 / 0.93 | – / – | 0.60 / 0.93 | 0.60 / 0.93 | 0.60 / 0.93 |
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
| M12 Archivist staff | 2.2 m | 0.47 / 0.47 | – / – | 0.23 / never | 0.40 / never | 0.30 / 0.23 |
| M12 Archivist staff | 1.2 m | 0.47 / 0.47 | – / – | 0.37 / never | 0.47 / 0.47 | 0.40 / 0.30 |
| M4 Champion charge | 34 m | 4.00 / 6.67 | 3.33 / 5.87 | 2.17 / 3.27 | 1.80 / 2.40 | 1.87 / 2.87 |
| M4 Champion charge | 20 m | 2.83 / 6.53 | 1.83 / 4.37 | 1.20 / 2.00 | 0.97 / 1.37 | 1.03 / 1.83 |
| M4 Champion sword | 2.3 m | 0.73 / 1.07 | 0.63 / 0.70 | 0.53 / 0.50 | 0.53 / 0.50 | 0.70 / 1.03 |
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
| M10 captain sword | 1.13 / 1.13 | 0.67 / – | 1.13 / – | 0.87 / 1.77 |
| M4 Champion charge | 2.80 / 2.80 | 0.43 / 0.50 | 0.90 / 1.70 | 0.33 / 0.43 |
| M4 Champion sword | 2.00 / 2.00 | 0.27 / 0.67 | 0.77 / 1.97 | 0.93 / 1.50 |
| M3 Quartermaster ladle | 0.97 / 0.97 | 0.40 / 1.03 | 0.93 / 2.47 | 1.37 / 2.07 |

### Unfair now

- **Mission 10, the captain's sword.** 5.3 m of reach and the old 0.9 s: whoever stands 2.5 m from him never gets out on foot, whoever walks at him from 4 m neither. It has a clock of its own, so the ten ticks never reached it.
- **Mission 12, its own Archivist.** 0.47 s for 1.9 m: whoever walks beside him is hit, whatever he does on foot. Same reason.
- **The Herald's light.** 0.30 s instead of 0.73: the time for which it stands still is no warning in the sense of the army, so nobody made it longer.
- **Every short blow, for whoever comes at him:** the Herald's staff, the captain's sabre, the study's swing and shove leave 0.00 to 0.20 s instead of 0.23 to 0.30. Ten ticks fit a step aside of 1.5 m from standing; these reach 2.4 to 3 m.
- **The study's rush**: 0.37 instead of 0.50, and he does not even arrive: he strikes the place from five metres away, because his run now needs time.
- **The cut in the house** from the saddle: 0.17 instead of 0.93 for whoever walks at her, because she rides by more slowly and is beside him for longer.
- **Openings after a dive are gone.** Whoever dives gets up beside him when the Herald (1.60 s of 1.50), the captain (1.63 of 1.20), the study's swing or mission 10's captain are ready again.

### Too easy now

- **Every ride**, the captain's, the study's and the Champion's in mission 4: the horse needs a second and a half to get going and then goes at 9.4 instead of 12 m/s. From 12 m there are 3.0 s instead of 1.6 for one step aside, in mission 4 from 20 m 4.4 instead of 1.8.
  Her wheel does not get longer by that, so the fight gets slow, not safe.
- **A dive** is worth more than it was: it takes hold at once, and all warnings are longer. It gets one out in the last tick, as before. Its price is the opening, see above.

### Just as it was

- **Mission 3, the Quartermaster**, and **mission 4, the Champion's sword**: the army moves them, and ten ticks are right for 2.7 m if one does not have to turn first. But the Quartermaster draws back his arm again 0.97 s after a blow, and a knife is beside him after 1.03.
- **Mission 5, the hook under the lake**: 2.2 s after the pole can be heard, and a head is under water one tick after the key, old and new. Under water one swims as fast as before. Nothing to do.
