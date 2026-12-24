## What is documented

- **Plot and outline:** the city survey, building c289924. Corners were moved by less than a metre so that walls meet at right angles.
- **From the brief, which sums up photographs of 2026:** eight storeys counting those in the slope, a two-storey base with a five-storey tower, tan brick panels in two tones, pale bands, punched windows on the two lower tower floors, tall slots on the two upper ones, the recessed slot between two blocks, the lower block to the north, the curved terrace on round columns, the hall under it, the free arch in front.
- **The state this December:** grey sheathing with dull grey-blue tape, lime green sheathing round the corner and in the slot, open window holes, yellow rails, the retaining wall being cast, the green steel form, blue skips, orange loader, green generator, camera trailer. Also from the brief. I saw no photographs myself.
- **Ground:** the project's own height map. The hill falls about seven metres from north-west to south-east.

## What is inferred

- **Everything inside.** No plan is public. Two stair cores, two lift shafts, the 7.8 m column grid, all rooms and all their uses are invented.
- **The plant room (B) as the eighth storey.** The five tower floors and the two of the base make seven; the brief says eight counting those in the slope.
- **Floor area.** The slabs add up to about 143,000 sq ft, 15 % under the published 168,000. The outline and 4.4 m a storey leave no room for more. A larger cellar would close the gap, and nobody would see it.
- Which windows are open, framed, sheeted or glazed. It is drawn by a fixed rule, not by chance at build time.
- The timber centring for the arch, the open stair in the slot, the barrow ramp to the terrace, the goods hoist, the rubbish chute, and the scaffold stair at the north-west corner. The big crane is gone since summer.
- The planters that will step down to the street are part of the finished building. This winter there is only the wall being cast.
- **James Street:** the brief puts it at the north-east corner. In `data/geo` it passes the north-west one, and Vista Street meets North Street at the north-east. The model follows the data.
- The site board, its wording and the opening year.

## Ways through

- **Up from the ground:** north core, south core, open stair in the slot (levels 1 to 7), ramp in the hall (1 to 2), barrow ramp outside (to 3), scaffold stair outside (3 to 7 and the lower roof).
- **Across:** every floor has at least three separate ways from north to south, measured with the simulation's own collision.
- **Down fast:** lift shafts, the pipe riser with climbing boards (4 to 7), the hole over the plant room, a gap in the slot rail on level 5.
- Doorways inside are 1.4 m clear. They have no doors yet.

## Kept open to the eye

People on the open floors should be seen from the street. So nothing hangs in the opening of the slot, the loading deck is a grating, the fence before the hall is bare wire, and lamps hang near the slot edges on levels 3 to 7. `look.ts --people people.json` measures it.

## For mission 14

- Level 7 is bare on purpose. A loading deck, 3.1 by 3.1 m, hangs in the slot at y 25 and is open toward North Street. The run-up is free for 24 m. Whatever hangs on the crane can come in there.
- The hoist deck on the west wall is at level 4 and has one door.
- Losing one column takes only the columns above it. Losing four in a line takes the bays on every floor above. The walls tried, an outer, a core and a partition one, took no floor with them.
- `occupied` is a set, shown until somebody hides it: two watch posts on level 7, beds on level 3, horses and breastworks in the hall, two banners on the side walls of the slot, a standard on the terrace, a fire in the blue skip. Nothing else rests on it.
- Lamps are in `lights.json` with circuits `plant`, `level1` to `level7`, `stairs`, `hall`, `terrace`, `site` and `occupied`. The six `occupied` lamps are fires and lanterns; they should follow the set, not the power.

## Checks in this folder

`clash.py` finds things that stand in walls, doorways or over holes. `look.ts` draws a plain picture without a graphics chip. `walks.py` writes the routes for `walk.ts`.

## After the first pictures in the game
- Large pale surfaces outside do not use the layer `paint` (rough 0.5): it mirrors the sky and turns blue. Sheathing is `drywall`, tape `canvas`, the bands `stucco`.
- No `glass` material: the game hangs curtains and rooms behind it. New panes are frame, tape cross and label; the panel is still glass.
- `roof.py`: the roof as a job stopped halfway. How far it is, and every machine on it, is a guess. The heads of the two stairs and of the lift stand where the shafts come up.
- `work.py`: three places of work on the sixth floor. The floor between them stays bare on purpose.
- Old Main lies at x -290, y 787 in these axes: over North Street, not over James Street.
- Both budgets are nearly used up: whoever adds something has to take something away.
