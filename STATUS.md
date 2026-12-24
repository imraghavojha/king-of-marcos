state: working
step: mission 11, the wagons on foot: playable and tested, the last lab run is going
## Take over
Everything on this branch. New: `content/missions/11-last-mile/wagons.ts`, `src/client/stage/missions/11-wagons.ts`, `src/client/stage/missions/11-wagons-kit.ts`, `tests/missions/wagons-11.test.ts`. How it works and what was studied: NOTES.md, "The wagons".

Lines of mine in files of the author: `index.ts` (the act `wagons`, then `bed` and `ride`, their areas, props, structures, setup; `handed(c)` in the first tick of `gold`), `places.ts` (road `round`, one more single wagon in front of the wall, the wall's five at 1e7 instead of 130 and ten centimetres lower, so that one can climb them everywhere), `wall.ts` (the guards look out and wake by themselves, `wall/up` is gone), `lines.ts` ("Chained double. We walk."), `11.ts` and `last-mile-kit.ts` (three calls). `guest.ts`, `crew.ts`, `bed.ts` and `riders.ts` are untouched.
## Tested
TABLE
## Pictures, please
Stills, High, from the eyes of a player: (1) behind the single wagon in front of the wall, looking up the street at the five wagons, the chains and the stakes; (2) from the gardens on the right, crouched, over the tents to the fire; (3) the three men on the beam and the two oxen in their yoke; (4) the pin with its red rag, close; (5) Mrs. Ybarra at the wheel, through the windscreen and from the bed.
Films: (6) the oxen, from the slap until the wagon has come apart, 6 s; (7) the truck through the loose wagon, seen from inside the camp, 6 s; (8) getting on while it rolls, 10 s; (9) from the wrong turn to the brake with a man on the bed, 20 s, the mare beside it.
To look at: do her hands and head sit right in the cab (`wheel()` in 11-wagons.ts), does the ox look like an ox, and do the tents cut into the lawn on the right?
## Needs from others
**The author, `guest.ts`:** line 246, `lines.drives` ("My husband drove worse. Not much."), 26 s after the trunk has opened. The same joke now belongs to the moment she takes the wheel. Please take it out there or give her another sentence. I only keep it quiet from `wagons` on.
**The author, `index.ts`, act `run`:** if everybody goes down in `run` with no ground of the act near, the engine puts them on the nearest ground of its `region`. That is `before`, at the wall, where `run` is already done. So a defeat in Holland Street skips the rest of the street and leaves Mrs. Ybarra behind (seen in the lab, seeds 1 and 3). From `wagons` on I catch it: she turns up. The rest needs the streets in `run`'s region.
**`crew.ts`, `bed.ts`, `riders.ts`:** nothing.
**`tools/lab/shape.ts`, KINDS['11-last-mile']:** `load -, chase driving, run driving+rescue, wagons sneaking+sabotage, bed escaping, ride holding, gold driving, porch -`.
**`src/client/vehicles/specs.ts`:** with four on the truck and her at the wheel there are five. The fifth is drawn on the same place as the fourth. A place `bedBack` in the middle of the tailgate would do.
**Lab:** its people never shoot from the bed, so `ride` is only measured as a ride. How hard the riders are there a person has to say.
**Voices:** thirteen new lines, `says` in `wagons.ts`, and "Chained double. We walk." **Sounds:** the rows from `wall/aims` to `hers/yours` in section 11 of SIGNALS.md.
## Open
The wagon the oxen pull away is only drawn. Nobody can be hit by it. It is planks after two seconds, so there is nothing one could walk through.
