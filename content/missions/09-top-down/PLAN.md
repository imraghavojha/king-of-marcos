# 9 · Top Down · January 5, morning, wind

The army has decided to take J.C. Kellam down. You are on the roof. Three engines throw at it from the south-west, and it comes apart from the top, always one floor behind you.

**What you do here and nowhere else:** you use their engines. They throw at whatever hangs red. You hang something red.

![Section](section.png)

![The ground](plan.png)

**Look.** Cloud torn open, hard low sun from the south-east, wind. Two colours: concrete and embers. Every floor is half in black shade, half in burning light, with dust between. Everything loose moves in one direction.

## Acts

| | Place | The goal you see or hear | True when | Recreates |
|---|---|---|---|---|
| 1 Roof | roof, both plant rooms, floor 11 | a radio crackling in the plant room, its lamp on | somebody has called, or is below 11 | **Left 4 Dead, "No Mercy" 5, the rooftop.** You make the call yourself, and then you hold a roof with no cover. Turned round: nobody can land here. The answer is "come down" |
| 2 Knocking | floors 11 to 7 | somebody knocks on a pipe, three and three. You hear it through the stairwell, louder with every floor | he has been found, or everybody is below 7 | **Uncharted 2, the hotel in Nepal.** The room you fight in gives way during the fight. Floor tilts, furniture slides first, then you. What was the ceiling is daylight |
| 3 Red cloth | floors 6 to 4 | a red glow in the stairwell: a whole floor of standards, with the sun behind it | one of their stones has landed where you asked for it, or somebody is below 4 | **Kingmakers, calling the strike**, and *mechanics.md* 6. A sign, a horn, shadows, three stones, and what stood there is gone |
| 4 Out | floors 3 to 1, steps, hill, pond side | daylight, and a van's horn on the hill road | everybody alive is 25 m from the walls | **Battlefield 4, "Siege of Shanghai".** You leave a tower while it goes. It does not fall when you want it to, it falls when you are out, and you turn round in time |
| 5 Look back | the car park | none | 14 s | see the film |

**Ways down.** Two stairwells, always intact while anybody is above. Through the floor: from 10, 7 and 6 a stone has opened holes, one storey each, with rubble to land on. Outside: the Guild's climbing nets on the west face from 8 to 4, exposed, quick, with climbers on them who can be cut loose. So every act has stair A, stair B, a hole, and from 8 the nets.

**Ways out.** The hill bridge on 3, open and watched by crossbows. The front steps, where 180 men wait. The pond side: the ground floor is glass all round, break any pane and drop. All three are open from the first minute.

## The building falls behind you

This is kept from the old mission, because it works. Seven stages, taken from the real supports of the model. Each stage waits until the last living player is below it. Then: a stone hits, dust runs out of the ceiling for some seconds, that part goes. Nobody is killed by a clock, and nobody is ever ahead of it by more than a floor.

New: whoever stands still for longer than 40 s gets the next stone *beside* them. A window wall goes, wind comes in, papers fly. It costs nothing but nerve.

## The set piece you start

Floor 5 is where the Guild sews its standards. Any roll of red can be carried and hung from any broken window on 6, 5 or 4. A horn answers after 1.5 s. Three stones land at 5, 6 and 7 s **on the outside below that window**. What is below depends on the side:

| Window | What the stones take |
|---|---|
| south-west, over the front | the canopy and the front rank. The front way out is now a heap of rubble with 60 fewer men on it |
| west, over the nets | the nets, with everybody on them. No more climbers in this mission |
| north-west, over the hill bridge | the crossbows on the bridge. The bridge holds, its roof does not |

The rule is taught in act 1 without words: a red standard flies on the pond corner of the roof, and the first stone hits exactly that. In act 2 a banner man climbs in through a window, stands there, and is hit by his own side. Alone, the night guard hangs the second one.

The sling of the hill engine can still be shot from the west window on 6. It buys time on every stage after that.

## Floors, each known at a glance

| | Use | Damage | Light |
|---|---|---|---|
| 11 | banquet laid for forty, candles, a roast | corner gone, tablecloths out in the wind | sun straight through |
| 10 | the Guild's beds, boots in pairs | hole in the floor | from the west, low |
| 9 | never used, plastic on the chairs | none. It is quiet, and that is wrong | grey, one torch |
| 8 | barricaded with desks | one side open | only from the east |
| 7 | server racks | cables hanging, sparks, one rack on its side | blue leds, then none |
| 6 | offices | took the first stones: rubble, paper, open to the west | full sun, dust |
| 5 | sewing hall, all red | windows whole | red |
| 4 | stores, ammunition | shelves have slid to one end | from the south, in stripes |
| 3 | their hospital. Nobody here fights, and they need help to move | ceiling bags swinging | lamps |
| 2 | columns shored up, half sawn through | the whole floor groans | work lamps from below |
| 1 | lobby, kitchen, their mess | glass | daylight, outside, close |

## Who lives here

Climbers and hookmen on the nets. Sewers and a sergeant on 5, who leave when they see you. The wounded and one surgeon on 3: the surgeon asks for two minutes, and if nobody shoots here, neither do they. The saw crew on 2. Six at breakfast on 1. Outside 180 in ranks and the crews of three engines. The Director uses the stairs from below and the nets, never the floor that is about to go.

**Named people.** The night guard on 9, who has slept there since December 30, with a thermos and forty keys. His sister drives the van on the hill road.

## Film

**Opens, 10 s.** A paper cup of coffee on the roof's edge. Rings in it. Rings again, harder. The cup walks. A hand takes it. The camera looks over the edge with whoever took it: three engines, and one arm already on its way up. It ends in the shoulder camera, with four seconds to go until the corner is hit.

*How:* `opening('Top Down', …)` in `film/scenes/top-down.ts`: the cup close (`portrait`), then the edge, then behind the players with the stairs in the picture. The cup and its rings are props from `dress`. The hand needs a body that acts, so that take is made together with the staging author. The ending goes in `ENDS`: `ending()`, one take from the car park, black while the building still falls.

**During.** The stone you see coming through the window of the banquet hall, for a second and a half. On 9, after it has been quiet for a while, the guard pours the last of the coffee into the lid and gives it to you.

**Closes, 13 s.** From the car park. You have turned round. The floor on which you began passes your eye level. Then dust, and black before it reaches the ground. After two seconds one sheet of paper lands. No falling people and no faces in dust, anywhere in this mission.

## Somebody does the opposite

| They | Then |
|---|---|
| never touch the radio and go down at once | act 2, or whichever floor they are on. The radio calls after them down the stairwell |
| stay on the roof | the hill corner goes, then the crown is hit and holds. The stairs are always the way left |
| climb down the nets in one go | act 4 from the outside. Everything above starts to go when nobody is in it |
| leave the guard | he comes by himself, late, and says so in the van |
| shoot in the hospital | they defend themselves with what they have. Two of them join the ranks outside |
| go out and come back in | the lobby stands for as long as anyone is inside, plus 20 s |
| never hang anything red | the front stays 180 men strong. The hill and the pond side are still there |
| hang it over their own way out | then it is a heap of rubble. It can be climbed |

## Four players

Two stairwells: split up and call floors to each other. One hangs the cloth, one looks out of the other window and says when. A downed friend is dragged down a floor, not up.

## Stays, goes, needs

**Stays:** `stages.ts`, `floors.ts`, `tower.ts`, the sling, the thermos, the ranks. **Goes:** sixteen steps, every timer, "Hold the crossing", the wait for the keys. **Needs:** the red cloth as something to carry and hang (kept in this folder with ordinary `use` props unless the engine gets banners first), holes in three floors, nets as ladders on the west face. **To check first:** the drop from the broken ground-floor windows on the pond side, and whether the nets can be ordinary ladders eight metres long.
