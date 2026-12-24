state: ready
step: mission 11, the wagons on foot: playable and measured. Open: `run` before it, for its author (Needs from others)
## Take over
Everything on this branch. New: `content/missions/11-last-mile/wagons.ts`, `src/client/stage/missions/11-wagons.ts`, `src/client/stage/missions/11-wagons-kit.ts`, `tests/missions/wagons-11.test.ts`. How it works and what was studied: NOTES.md, "The wagons".

Lines of mine in files of the author: `index.ts` (the act `wagons`, then `bed` and `ride`, their areas, props, structures, setup; `handed(c)` in the first tick of `gold`), `places.ts` (road `round`, one more single wagon in front of the wall, the wall's five at 1e7 instead of 130 and ten centimetres lower, so that one can climb them everywhere), `wall.ts` (the guards look out and wake by themselves, `wall/up` is gone), `lines.ts` ("Chained double. We walk."), `11.ts` and `last-mile-kit.ts` (three calls). `guest.ts`, `crew.ts`, `bed.ts` and `riders.ts` are untouched.
## Tested
`shape.ts 11`, one player of the lab, with the kinds of play I propose below:

| | before (f295c93c) | after, seeds 1 / 2 / 3 |
|---|---|---|
| length | 16:36 / not through in 20:00 | 10:30 / **not through in 20:00** / 9:55 |
| acts | 6 | 8 |
| kinds of play | 2 | 6: driving, rescue, sneaking, sabotage, escaping, holding |
| longest at the wheel | 16:20 / 19:47 | 7:19 / 19:30 / 5:50, all of it in `chase` and `run` |
| big moment | none | none, the author's comes in `run` |

- The tool as it is in the repository does not know `bed` and `ride` and counts 2 kinds.
- **Not reached:** 10 minutes in every game (9:55, and 6:51 to 9:51 one build earlier), and seed 2, which hangs in `run`. See below.
- My three acts: the wall 40 to 136 s, getting on 11 to 26 s (once 100 s, with a defeat in it), her minute 41 to 60 s. Two players 13:30, four 10:17, nobody helped on (one game each, before the last two small changes).
- `lab -- 11 --seeds 3` on the merged build: 34 of 34 games finished, nobody by accident, no rule broken. Quiet for 23 s at most, once, in the game of the pair (wanted: under 25).
- `lab -- moments 11`: "no big moment yet", as expected.
- wagons-11.test.ts 22 of 22: each way in, alone and with four, two far apart, somebody left behind on foot, late joiner and leaver, save and restore, she at the wheel. last-mile.test.ts 19 of 19, life-11.test.ts 21 of 21, b-game, stage and things green.
- Red, and not from here: c-signals.test.ts for missions 01, 02, 04, 12, 14 and 16 (rows missing in SIGNALS.md), speakers.test.ts (all missions, "149 m"), and one type error in tests/needs/speed/ways.ts.
- **Nobody has seen it.** There is no graphics chip here. Everything drawn is only checked by its types and tests.
## Pictures, please
Stills, High, from the eyes of a player: (1) behind the single wagon in front of the wall, looking up the street at the five wagons, the chains and the stakes; (2) from the gardens on the right, crouched, over the tents to the fire; (3) the three men on the beam and the two oxen in their yoke; (4) the pin with its red rag, close; (5) Mrs. Ybarra at the wheel, through the windscreen and from the bed.
Films: (6) the oxen, from the slap until the wagon has come apart, 6 s; (7) the truck through the loose wagon, seen from inside the camp, 6 s; (8) getting on while it rolls, 10 s; (9) from the wrong turn to the brake with a man on the bed, 20 s, the mare beside it.
To look at: do her hands and head sit right in the cab (`wheel()` in 11-wagons.ts), does the ox look like an ox, and do the tents cut into the lawn on the right?
## Needs from others
**The author, `guest.ts`:** line 246, `lines.drives` ("My husband drove worse. Not much."), 26 s after the trunk has opened. The same joke now belongs to the moment she takes the wheel. Please take it out there or give her another sentence. I only keep it quiet from `wagons` on.
**The author, `index.ts`, act `run`, the most important one:** the lab's player never drives through `run`. In all three games they get to the wall only because they go down: the engine then sets everybody on the ground of its `region`, and that is `before`, at the wall. Mrs. Ybarra stays behind in the street. If they are set down within 34 m, `run` is over, and my act picks her up. If it is 35 m, as in seed 2, they have to walk back half a kilometre for her, with riders after them, and the game hangs. Two things tried in a copy, neither of them is in:
- `c.near('before', 50)` instead of 34 in `done`: `run` ended in all three games, after 188, 348 and 310 s. One number, and I recommend it for now. (Seed 2 then hung in `gold`, see Lab.)
- ground along the street in `region` as well: worse. Two of three games were not through in 20 minutes. So the street itself is too hard for one alone on foot. That is the real thing to look at, together with your big moment.
**`crew.ts`, `bed.ts`, `riders.ts`:** nothing.
**`tools/lab/shape.ts`, KINDS['11-last-mile']:** `load -, chase driving, run driving+rescue, wagons sneaking+sabotage, bed escaping, ride holding, gold driving, porch -`.
**`src/client/vehicles/specs.ts`:** with four on the truck and her at the wheel there are five. The fifth is drawn on the same place as the fourth. A place `bedBack` in the middle of the tailgate would do.
**Lab:** without a car of their own in `gold`, its people stand beside the next one for up to two minutes and fight, although the goal points to it and "drive" is offered. Seen when I broke the truck on purpose, seeds 1 to 3. Seed 2 probably hangs there for the same reason; that very game I have not traced. Its people also never shoot from the bed, so `ride` is only measured as a ride. How hard the riders are there a person has to say.
**Voices:** thirteen new lines, `says` in `wagons.ts`, and "Chained double. We walk." **Sounds:** the rows from `wall/aims` to `hers/yours` in section 11 of SIGNALS.md.
## Open
Two men of the group `street` were once seen inside each other in `chase` (pacifist, seed 3), not in the last run. Not mine.
The wagon the oxen pull away is only drawn. Nobody can be hit by it. It is planks after two seconds, so there is nothing one could walk through.
