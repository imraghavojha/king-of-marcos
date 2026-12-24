# Office Hours: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, what the gun can hit, and small structures: McCoy's porch, the gun's bed, every railing on Sima Hall's open stair |
| `crane.ts` | The big moment: mast, arm, load, the twenty-four seconds of its way, and the six steps. `loadAt(t, p)` says where any point of the load is |
| `works.ts` | The machines: doors, bell, boiler, store, gun. All memory is in saved counters |
| `index.ts` | The six acts: site, forge, store, gun, learned, last |
| `bench.ts` | The workshop rule: the talk with weapons down, see below |
| `lines.ts` | What is said |
| `src/client/stage/missions/14.ts` | Forge light, printers, yellow smoke, gun, hoist, porch |
| `src/client/stage/workshops.ts` | Models: cannon, carriage, hoist, drums, kegs, printer, firing pins |
| `src/client/stage/film/scenes/office-hours.ts` | Opening, the gun's shot, ending |
| `tests/missions/office.test.ts` | One test for each way it can be played wrongly |

**The crane** (act `site`). Up the open stair of Sima Hall, onto the load, once round the mast, through the porch and the roll-up door into the forge.
- No drop is faster than 15 m/s. Above 16.5 the game leaves whoever stands on the load behind in the air.
- A passenger does not see what is under the load. Everything they are to see is ahead on the arc, about 50 m away.
- Until the second drop the load stays above the trees (tops at 18.4). Two trees still stand in its last stretch: a live oak at (-670, 320.6) and an elm at (-649.5, 252.5).
- It goes when all are on it, when somebody has stood on it for five seconds, or after 13 s. Whoever is left on the floor is pulled on.
- Without the railings people fall off the stair half a storey at a time. With them everybody is up in about 35 s. The building itself should have them.
- An act with a big moment does not end by walking into the next one. The beat `opposite` lets people go to the store or the gun first.

**Built differently from the plan, because Mitte and McCoy were shells then**
- The store is the aquarium hall in Supple, behind its real windows. The gun stands on the lawn south-east of Mitte, not in a bay. McCoy has a brick porch.
- Mitte's walls do not come in. Attacks come from four sides instead.
- The gun's three targets are powder wagons, the camp and the watchtower.
- *Drop it!* and *their shield* do not exist in the engine yet, so they are not used.

**The prisoner** is drawn with the `student` model, so no line and no goal says he or she. PLAN.md still says she.

## The workshop rule

A talk of 40 to 80 s in the act `forge`, on the crane's heels or for whoever comes to the bench on foot. The model is the supper of mission 3, whose nod and shake it uses. **Cause:** there is powder on the shelf, so nobody draws in the shop, neither they nor we. The prisoner is not sure about leaving: here thirty people write down every word. What changes that lies on the table to the right, with nine notches in its stock.

| What somebody does | What follows |
|---|---|
| answers, lays the gun on the bench in front of the prisoner, nods | **won**: the shop empties, the printers are dead, no bell, the usual time to get out |
| looks at the green tank for a second while the master watches | he asks what there is to see. A second look: **caught**, he opens the valve himself, 3.3 s less to get out |
| works at the chain while he watches | he says it once, then **silent**. While his back is turned the chain is free |
| three questions without an answer, or walks out | **silent**: the prisoner is to go on the wagon, and the bell rings |
| "somebody has noticed" (kind, not true), and no nod at the end | **stays**: like silent |
| draws | **drawn**: the fight as it was before, with the bell |

His back is turned for 9.5 s after "Has somebody sent you", and once more for 5 s if nobody brings the gun. All ways lead to `boiler()`, so the act ends as before. `bell()` keeps quiet as soon as the talk has begun. The talk holds the act only once it runs: on foot one may walk past it, by crane one is in it at once. Test: `tests/missions/office-bench.test.ts`, one for each way.

**Rules that are easy to break**
- `road` belongs to every act. Otherwise somebody who strolls to McCoy skips the mission.
- `store` is done only while it is the current act: a stray shot must not skip Ingram.
- Props with `work` need a clear line from the chest to their point. Put them a metre above the floor.
- `last` is one second in which nobody can fight, so that nobody dies during the ending.
- Panel numbers of Ingram change with every build. `doors` finds them by place.
- The barrel's direction reaches the client as the place of the inactive prop `aim`.
- What still works makes later fights worse: forge (knights, porters), printers (crossbows, more guns), store (pots, liquid fire).
