# What is open after Alpha 1.1

2 January 2027, by the lead. Everything known to be wrong in the release and not in a page of its own. First the shared causes, then mission by mission. The release itself names what a player notices. Seen by: a player who knew nothing (Dan), reviewers who built none of it, the bot, the tests.

## Start here
1. **Goals that vanish.** `src/client/ui/index.ts:28` (`sameCue`) hides a goal when a spoken line on the screen shares one word of six letters or more with it. In 2 it swallowed "Get Harold out" and "Cart batteries to cars"; both are renamed there. Nobody has looked at the other fifteen missions. Repair the rule, then check every goal against every line.
2. **The camera and parked cars.** It passes through the inside of a car (3: 0.5 s without him). Crowd of 7: 1.2 s. Lying behind the hedge of 11: 2.7 s. [Camera, fourth review](../evidence/review-camera-4.md): 2, 5, 10, 12, 14 and 16 were not looked at.
3. **Limbs, clothes and weapons through things** in the picture: hardly fewer than before ([films](films.md), [pictures](picture.md)).
4. **The whole test run never reached its end** on the release. Red and known: see below.

## Everywhere
- A save from the middle of a fight: the next blows come a few ticks earlier or later (`saves-hold.test`:144).
- A line of 150 ms: running through a group sets him back by about 20 cm, several times.
- A room waits 45 s for everybody to load, then begins without whoever is missing.
- Low: letters on posters, a whiteboard and a shield fall apart (`tools/city/buildings/hero.ts:307`, `tools/lean/men.mjs`; needs new assets).
- Sliding along a wall turns the view by 60 to 110 degrees.
- On High the first picture of an act can show boards half transparent before the lens (12 `fire`). Cause unknown.

## Mission by mission
- **1** With his back to the truck the lens sits over the cab. A mechanic and a battery vanish in view at 347 s. The goal "Shutter under the white light!" comes with neither in sight. The mark is on the friend, not on the door. "Take rifle" gives a pump shotgun (2).
- **2** "E Push": no hand on the metal; from the side he walks sideways with the pistol out. After the knock at the walk-in nothing says to hold the soldiers off. Several riders in the second car sit in each other. Pushers walk through the kerb (`toll-push.ts`, 0.7 m for 0.6 s), two riders vanish in `out` and Teo in `fare`. The ramp costs 45 health before the drop. The lens stands in the big car at the clerk. A soldier stands on the counter. Bridge crowd goes down like a lift.
- **3** Parked car and lens, see above.
- **4** Golf cart between mast, basket and soldiers: hidden 4.5 s; lens leaps 4.3 m as he gets out. Followers walk close to the lens on the way home.
- **5** Head through the canvas of the boat when he jumps.
- **6** First blow of the spear passes over his head and hurts.
- **7, 9** Hands and shoes on the ladders; repair begun on `t3/fundamentals-interactions-ladders-7-9`.
- **7** "Men on the timber bridge": one of the lines is not said (`water-lake`). Horse in the water faster than allowed (`water.test`:519).
- **8** The red bar at the edge of the last film: material in `tools/models/vehicles/service.py`; the repair by `engine` was taken back. People in the bus sit by heading only, wrong on slopes.
- **9** White grain on floors. "Nothing loose hangs in the air" is red.
- **10** Gap under an arm in `houses`; the lens in the climber's face in `shot`.
- **11** Into a car on its side through its roof. Hidden behind the burning bike for more than 1 s. Needle of the gauge in two pieces.
- **12** One test of a co-op retry at the heap is red: 'hide' instead of 'run'.
- **13** In the bend below the loop the bus stays on garden walls for minutes. Back from the garage roof he walks through men and scaffolds. Passengers' hands through the side.
- **14** Four seats in 9 and 14 from which somebody does not get up.
- **15** A rider who hits hangs in the air beside his horse. Beside the timber they miss him. A cloth of orange on one rider.
- **16** Attackers appear in sight at the palisade. White blocks on the wall of the hall on Low. Under the boards he holds at one of five spots; any other way out works.

## Counts of the bot
Severe contacts in sight, one game each: 0, 8, 2, 4, 2, 3, 2, 1, 5, 2, 3, 0, 4, 0, 0, 5 for missions 1 to 16, each played to its end. Not all on the released commit: 2 on the released one, 1 on `2766e84873`, 7 and 8 on `7668d51e32`, 15 and 16 on `ce8e5eaa1f`, the rest on candidates of the evening (`034e64ecb`, `4e764e1a0`). **2 is over its limit of 6, so its gate is red** (5 and 2 earlier in the night): two pushers in the kerb in `stall`, one who climbs back in 0.4 m above the floor for 0.3 s (new with the seats of `fadf94fae7`), two riders gone at once in `out` at 625.7 s, Teo gone in `fare`, Ines in the pickup for 0.5 s, somebody stranded who appears in `strip`. The limit stays.

## Red tests we know
`life` (13), the road that gives way (2, the test is wrong), counts of `epiphany` (10), `set` of 12, 13 and 16, `moved-by-hand` (2, 9, 13, 16), `water-lake` and `water` (7), what hangs (9), the fight at 30 pictures a second, `getting-up`, `reach-floor` of 5 (the test holds the key too briefly), `keeps-11` (the test is wrong), `stage` of 12.

## Unfinished work
| What | Branch |
|---|---|
| Champion of 4, tower lanes of 16: red on purpose | `t3/4-and-16-unfinished` |
| Ladders of 7 and 9 | `t3/fundamentals-interactions-ladders-7-9` |
| Survey of the set of 13 | `t3/whatever-the-stage-draws-and-looks-solid` |
| Shoes that follow the slope | `t3/movement-shoes` |

**Not to be merged:** `8f9fef60f` (stage bodies) and `ef4db3c43d` (the red bar).
