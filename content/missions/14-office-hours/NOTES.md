# Office Hours: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, what the gun can hit, and three small structures: the store at Supple, McCoy's porch, the gun's bed |
| `works.ts` | The machines: doors, bell, boiler, store, gun. All memory is in saved counters |
| `index.ts` | The five acts |
| `lines.ts` | What is said |
| `src/client/stage/missions/14.ts` | Forge light, printers, yellow smoke, gun, hoist, porch |
| `src/client/stage/workshops.ts` | Models: cannon, carriage, hoist, drums, kegs, printer, firing pins |
| `src/client/stage/film/scenes/office-hours.ts` | Opening, the gun's shot, ending |
| `tests/missions/office.test.ts` | One test for each way it can be played wrongly |

**Built differently from the plan, because Supple, Mitte and McCoy are shells today**
- The store is a shed against Supple's wall. The gun stands on the lawn south-east of Mitte, not in a bay. McCoy has a brick porch.
- Mitte's walls do not come in. Attacks come from four sides instead.
- The gun's three targets are powder wagons, the camp and the watchtower.
- *Drop it!* and *their shield* do not exist in the engine yet, so they are not used.

**The prisoner** is drawn with the `student` model, so no line and no goal says he or she. PLAN.md still says she.

**Rules that are easy to break**
- `road` belongs to every act. Otherwise somebody who strolls to McCoy skips the mission.
- `store` is done only while it is the current act: a stray shot must not skip Ingram.
- Props with `work` need a clear line from the chest to their point. Put them a metre above the floor.
- `last` is one second in which nobody can fight, so that nobody dies during the ending.
- Panel numbers of Ingram change with every build. `doors` finds them by place.
- The barrel's direction reaches the client as the place of the inactive prop `aim`.
- What still works makes later fights worse: forge (knights, porters), printers (crossbows, more guns), store (pots, liquid fire).
