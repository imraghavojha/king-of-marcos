state: working
step: quad-boiler is ready; now quad-hill, then chiller, info, mccarty, baptist, stops, stop-woods
## Take over
- `tools/city/heroes/quad-boiler` (ready): `python3 tools/city/heroes/quad-boiler/model.py` writes model.glb, lights.json, PLACES.md and the `cuts` in hero.json. Its helpers `shell.py`, `hillside.py` and `plant.py` are used by the other folders of this branch too, so take them together.
## Tested
- `tools/cloud/setup.sh`: Ready, types and sim tests pass, lab 01 played 16 games.
- quad-boiler: staged (792 panels); 9 of 9 routes of walks.json walk with the game's movement and with the occupation shown; 324000 rays from the named places reach the sky only through broken panes; looked at with a plain software renderer from 24 views, not in the game.
- The stager's note "195 panels still stand with the ground storey gone" is explained in quad-boiler/NOTES.md.
## Pictures, please
quad-boiler (camera -> target, world metres):
1. (-46.6, -15.5, -141.2) -> (-32.7, -14.5, -108.0), 9:00, clear: the yard front. Do the tall windows and the lantern read as a boiler house?
2. (4.0, -6.5, -62.0) -> (-24.9, -11.5, -94.4), 9:00, clear: State Street front. Is the brick right beside quad-brazos?
3. (-67.4, -7.5, -84.0) -> (-36.3, -12.5, -101.8), 17:00, clear: coal store from the west. Does the paving meet the grass without a gap?
4. (4.4, -12.5, -126.1) -> (-24.6, -14.5, -106.4), 21:00, set `occupied`: chimney and pump house at night.
5. (-38.2, -17.5, -117.2) -> (-27.6, -16.5, -106.3), 9:00, inside: hall and boilers. Too bright or too clean?
6. (-30.3, -17.5, -102.5) -> (-35.6, -18.3, -106.8), 21:00, inside, set `occupied`: the forge. Does the fire carry the room?
## Needs from others
- `src/client/stage/campus.ts`, in the line `circuit === 'camp' || circuit === 'chapel'`: add `|| circuit === 'occupied'`. Then fires and lamps on the circuit `occupied` burn exactly while the set `occupied` of that building is shown. Until then they follow the ordinary power.
- `docs/CAMPUS.md`: mark quad-boiler as built.
## Open
- The brief's lean-to on the south is on the west, where the survey has it (NOTES.md).
