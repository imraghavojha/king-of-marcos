# McCoy Hall (MCOY): notes

## What is documented

- **Outline:** city survey c37961, used corner by corner: 77 by 57 m with a curved end uphill and a small round bay downhill.
- **Outside:** warm tan brick with a little pink (`#bfa389` on the wall) and calm surfaces, thin dark lines at the floors, a base with a line every 0.6 m, a band of slightly darker brick in a diamond pattern above the first floor, flat red roofs with dark copings, windows in pairs with a pale post, bronze frames, the round canopy with the name in bronze capitals, the curved wall, the terrace, the barrel skylight. Five storeys on the street of about 4.3 m (ours are 4.4), parapets from 17.4 to 24 m, plant rooms up to 32 m.
- **A trading room, an atrium, lecture halls:** the building has them. Where and how they lie is not public.

## What is inferred

- **Everything about the plan.** Atrium 26 by 9 m through four floors, trading room on the street side, sunk lecture hall in the downhill wing, round lecture hall behind the curved wall, team rooms with glass walls, offices outside, coffee counter in the curve, the givers' wall by the door.
- The lowest floor, half in the hill: dock, mail, print shop, strong room, plant room, common room, a room with suits to borrow.
- All furniture, colours, texts and prices. The wall of givers names nobody. The gold discs under the skylight are our own piece.
- The town's existing footbridge deck is kept; girders, posts and rails under and beside it are ours.

## How to tell the floors apart

Every wall has a band up to a chair rail in the colour of its floor, in every room, so the answer is in sight from any door. The last column is the thing to tell a friend about.

| Level | Floor | Walls, band | What you see | The one thing |
|---|---|---|---|---|
| 1 | bare concrete, pipes under the ceiling | block, ochre | dock, mail, print shop, plant room, common room | a round vault door, two metres across, standing open, and a wall of deposit boxes behind it |
| 2 | pale stone | cream, stone; red cloth | lobby, atrium, trading room, hall 1, coffee | the trading room two floors high: a wall of screens, a lit ticker, and the machine that sorts coins |
| 3 | oak | sage, green | glass team rooms, balcony, terrace, footbridge | the bell that opens the trading day, hung over the trading room |
| 4 | blue carpet | pale blue, blue | classrooms, reading room, hall 2 | an abacus 2.3 m high behind the tall windows, set to 2026 |
| 5 | dark red carpet | sand, walnut | boardroom, dean, professors, two roof terraces | thirty gold coins hanging under the skylight, at eye level |

Bell, abacus and vault door are our own pieces; the firm on the vault door does not exist. They belong to the house and stay without the set `occupied`.

The number of the floor stands two metres tall at the downhill end of the atrium, visible from every gallery.

## Plants

`clear` in `hero.json` keeps the forecourt, the steps and all doors free. The survey oak that hid the name steps aside or goes; the one further down Comanche Street stays. A small oak and a yucca stand in the plant boxes right and left of the steps: they are part of the model.

## For mission 14

- **Ways in:** main entrance (three doors), street stair door, bay door, dock (roll door and side door), uphill door, corner door, turret door on the ground; footbridge and terrace on level 3; the canopy by the catwalk; two roof terraces on level 5 and two stair heads on the roof.
- **Stairs:** bus stair (level 1 to roof), hill stair in the turret (level 2 to roof), street stair (level 1 to 4), bay stair (1 to 2), three flights across the atrium (2 to 5), and the rows of both lecture halls, which can be walked: hall 1 joins levels 1 and 2, hall 2 joins levels 4 and 5.
- **Three routes across a floor:** the two galleries along the atrium and the corridor on the uphill side.
- **Set `occupied`:** the army's paymasters. In the trading room the machine that sorts coins, which nobody else has, with counting tables, chests, a scale and coin bags. A pay queue in the atrium, chests and bars in the strong room, the chief paymaster in the boardroom, sacks on galleries and canopy, flags. The ticker, the screens and the prices belong to the house and stay without the set. It holds up nothing else and every place is reached with and without it. It is shown until somebody hides it.
- **Light:** `trading` and `occupied` are separate circuits. Turn off every circuit but `occupied` and what is left is the white-blue of the laboratory's lamps and the flickering orange under the coin machine.
- **The ticker does not move.** It is drawn as lit letters on the balcony's edge and on the wall of screens. It would need a moving texture from the game.
- **Glass:** the walls to the trading room and the team rooms, and the entrance front, are clear panes: seen and shot through, and they break.
- **Office panes:** all other glass is written `glass#566468@0.6`. The number 0.6 is meant as "office" for the window shader (off-white blinds or nothing, never a curtain). Until the shader knows it, the panes behave like any other. The model has its own off-white blinds inside, on some windows.
- **What falls:** one missing wall takes at most about 21 pieces with it; a whole row of atrium columns two storeys high brings down 40 to 63 more. Only when all of the two lowest storeys is gone does everything come down.

## Circuits in `lights.json`

`lobby`, `atrium`, `trading`, `hall1`, `hall2`, `level1` to `level5`, `stairs`, `roof`, `porch`, `terrace`, `walk`, `occupied`.

## Files

`model.py` structure and outer walls, then in this order `seats.py` (both halls), `dress.py` (rooms and lamps), `marvels.py` (vault door, deposit boxes, bell, abacus), `outside.py`, `occupied.py`, `walls.py` (hangs pictures and boards only where a wall is really blank), `colours.py` (wall colours and bands per floor), `places.py`. `supports.ts` takes walls and columns away and counts what falls. No outside source was used for art or code.
