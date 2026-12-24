state: ready
step: 1 of 4 done (structure, floors, stairs, cores, ways in); 2 of 4 in work (the outside)
## Take over
`tools/city/heroes/landmark-supple/`: `model.py`, `rooms.py`, `outside.py`, `places.py`, `hero.json` (now with two `cuts`), `ground.json`, `walks.json`, `falls.ts`, `NOTES.md`, `PLACES.md`. Run `python3 tools/city/heroes/landmark-supple/model.py` for `model.glb`. It is enterable, but the rooms are still empty.
## Tested
- Setup: Ready in 116 s (types, sim tests, lab 01).
- Staged: 2076 panels, 20957 triangles outside, 40668 inside. One note is left, about paving and garden beds that rightly stay when the ground storey is gone.
- `science-kit/walk.sh`: all named places reached, with doors open and with doors shut. Seven ways in, three stairs. With `--ways` four places have a single door: the brick fin (levels 2 and 3), a store behind the end stair, the upper roof. Every other room has two or more.
- `quad-kit/walk.ts` with the game's movement: all three routes in `walks.json`, from the street over each stair to the roof.
- `falls.ts`: no single wall takes more than its own neighbours with it (at most 10 panels for one column, 19 for a stair landing). All columns of level 1: 96 panels fall, 55 of them floors.
- Not tested: how it looks in the game (no GPU here), a mission in it.
## Pictures, please
None yet, they come with step 2.
## Needs from others
Nothing yet.
## Open
Steps 2 to 4.
