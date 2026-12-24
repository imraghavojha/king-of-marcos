## What is sure and what is guessed

Sure, from the survey and the aerial photograph of August 2024 (`data/geo/ortho`):
- The outline, the fall of the ground from the forecourt to the yard, the roof of the main block at 21.7 m over the building's zero, the blank block at 26 m, the roof of the northern part at about 7 m.
- Three rows of eleven windows on the yard side over the northern roof, red membrane roofs, the lines of grey pipe and the places of the plant on them, the link with blue panes on the half toward the twin and a grey deck on the other, a low part on each side of the link.
- From the brief: tan brick, brown coping, four glass fields at the corner, the slot, the heights of the windows from floor to floor.

Guessed: every room. The entrance floor lies one storey over the yard, so the works (forge, gun bay, testing laboratory, bolt store) are at yard level and open to it. The sunken court, the porch and the terrace beside the link are read from shadows. The outside stairs at Comanche Street and in the garden are there because the doors need them.

## How it is made
- `python3 tools/city/heroes/landmark-roy/model.py` writes everything. `model.py` is structure, floors, stairs and walls; `roof.py`, `dress.py`, `outside.py`, `places.py` say what they are; `bearing.py` decides what each slab rests on.
- `collapse.ts` shows what falls: one wall or column takes at most a few slabs with it, a row of columns on the entrance floor takes its strip down through every floor to the roof.
- `walks.json` has the routes for `quad-kit/walk.ts`. Nine doors stand open, so all floors can be reached without breaking anything except the clean room.
- The link ends exactly on the shared line with the western twin. Its end wall has a pair of glass doors on each floor, 2.2 m wide and 2.4 high, middle at building (-41.96, -7.0), floors at world y 17.8, 22.6, 27.4 and 32.2.
- The name on the building differs from the real one by one letter, as the brief asks: MITTE becomes MITTA.
