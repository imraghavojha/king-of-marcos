# McCoy Hall (MCOY): notes

## What is documented

- **Outline:** city survey c37961, used corner by corner: 77 by 57 m with a curved end uphill and a small round bay downhill.
- **Outside:** light buff brick with calm surfaces, thin dark lines at the floors, a base with a line every 0.6 m, a dark patterned band above the first floor, flat red roofs with dark copings, windows in pairs with a pale post, bronze frames, the round canopy with the name in bronze capitals, the curved wall, the terrace, the barrel skylight. Five storeys on the street of about 4.3 m (ours are 4.4), parapets from 17.4 to 24 m, plant rooms up to 32 m.
- **A trading room, an atrium, lecture halls:** the building has them. Where and how they lie is not public.

## What is inferred

- **Everything about the plan.** Atrium 26 by 9 m through four floors, trading room on the street side, sunk lecture hall in the downhill wing, round lecture hall behind the curved wall, team rooms with glass walls, offices outside, coffee counter in the curve, the givers' wall by the door.
- The lowest floor, half in the hill: dock, mail, print shop, strong room, plant room, common room, a room with suits to borrow.
- All furniture, colours, texts and prices. The wall of givers names nobody. The gold discs under the skylight are our own piece.
- The town's existing footbridge deck is kept; girders, posts and rails under and beside it are ours.

## How to tell the floors apart

| Level | Floor | Colour | What you see |
|---|---|---|---|
| 1 | bare concrete, pipes under the ceiling | ochre | dock, strong room, plant room |
| 2 | pale stone | dark red | lobby, atrium, trading room, hall 1, coffee |
| 3 | oak | green | glass team rooms, balcony over the trading room, terrace, footbridge |
| 4 | blue carpet | blue | classrooms, reading room, hall 2 |
| 5 | dark red carpet | walnut | boardroom, dean, professors, two roof terraces |

The number of the floor stands two metres tall at the downhill end of the atrium, visible from every gallery.

## For mission 14

- **Ways in:** main entrance (three doors), street stair door, bay door, dock (roll door and side door), uphill door, corner door, turret door on the ground; footbridge and terrace on level 3; the canopy by the catwalk; two roof terraces on level 5 and two stair heads on the roof.
- **Stairs:** bus stair (level 1 to roof), hill stair in the turret (level 2 to roof), street stair (level 1 to 4), bay stair (1 to 2), three flights across the atrium (2 to 5), and the rows of both lecture halls, which can be walked: hall 1 joins levels 1 and 2, hall 2 joins levels 4 and 5.
- **Three routes across a floor:** the two galleries along the atrium and the corridor on the uphill side.
- **Set `occupied`:** the army's paymasters. In the trading room the machine that sorts coins, which nobody else has, with counting tables, chests, a scale and coin bags. A pay queue in the atrium, chests and bars in the strong room, the chief paymaster at the boardroom, sacks on galleries and canopy, flags. The ticker, the screens and the prices belong to the house and stay without the set. It holds up nothing else and every place is reached with and without it. It is shown until somebody hides it.
- **Light:** `trading` and `occupied` are separate circuits. Turn off `trading`, `atrium` and `level1` to `level5` and what is left is the white-blue of the laboratory's lamps and the flickering orange under the coin machine.
- **The ticker does not move.** It is drawn as lit letters on the balcony's edge and on the wall of screens. It would need a moving texture from the game.
- **Glass:** the walls to the trading room and the team rooms, and the entrance front, are clear panes: seen and shot through, and they break.
- **What falls:** one missing wall takes at most about 21 pieces with it; a whole row of atrium columns two storeys high brings down 40 to 63 more. Only when all of the two lowest storeys is gone does everything come down.

## Circuits in `lights.json`

`lobby`, `atrium`, `trading`, `hall1`, `hall2`, `level1` to `level5`, `stairs`, `roof`, `porch`, `terrace`, `walk`, `occupied`.

## Files

`model.py` structure and outer walls, then in this order `seats.py` (both halls), `dress.py` (rooms and lamps), `outside.py`, `occupied.py`, `walls.py` (hangs pictures and boards only where a wall is really blank), `places.py`. `supports.ts` takes walls and columns away and counts what falls. No outside source was used for art or code.
