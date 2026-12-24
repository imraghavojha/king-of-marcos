state: working
step: quad-boiler and quad-hill are ready; now quad-chiller, then info, mccarty, baptist, stops, stop-woods
## Take over
- `tools/city/heroes/quad-boiler` (ready): `python3 tools/city/heroes/quad-boiler/model.py` writes model.glb, lights.json, PLACES.md and the `cuts` in hero.json. Its helpers `shell.py`, `hillside.py`, `plant.py` and `modern.py` are used by the other folders of this branch too, so take them together.
- `tools/city/heroes/quad-hill` (ready): the same command in its folder.
## Tested
- `tools/cloud/setup.sh`: Ready, types and sim tests pass, lab 01 played 16 games.
- quad-boiler: staged (792 panels); 9 of 9 routes of walks.json walk with the game's movement and with the occupation shown; 324000 rays from the named places reach the sky only through broken panes; looked at with a plain software renderer from 24 views, not in the game.
- The stager's note "195 panels still stand with the ground storey gone" is explained in quad-boiler/NOTES.md.
- quad-hill: staged (570 panels or so); 8 of 8 routes walk with the occupation shown; 288000 rays from the named rooms, 39 single ones reach the sky; looked at from 30 software views, not in the game.
- After a repair in `hillside.py` (it had sunk hidden points under the boiler plant by up to 95 m; now 6.5 m below a floor at most) quad-boiler was staged and all 9 routes walked again.
## Pictures, please
quad-boiler (camera -> target, world metres):
1. (-46.6, -15.5, -141.2) -> (-32.7, -14.5, -108.0), 9:00, clear: the yard front. Do the tall windows and the lantern read as a boiler house?
2. (4.0, -6.5, -62.0) -> (-24.9, -11.5, -94.4), 9:00, clear: State Street front. Is the brick right beside quad-brazos?
3. (-67.4, -7.5, -84.0) -> (-36.3, -12.5, -101.8), 17:00, clear: coal store from the west. Does the paving meet the grass without a gap?
4. (4.4, -12.5, -126.1) -> (-24.6, -14.5, -106.4), 21:00, set `occupied`: chimney and pump house at night.
5. (-38.2, -17.5, -117.2) -> (-27.6, -16.5, -106.3), 9:00, inside: hall and boilers. Too bright or too clean?
6. (-30.3, -17.5, -102.5) -> (-35.6, -18.3, -106.8), 21:00, inside, set `occupied`: the forge. Does the fire carry the room?

quad-hill:
1. (69.0, -14.5, -24.5) -> (87.6, -15.5, -33.3), 9:00, clear: porch and red roofs from the Quad. Does it read as 1956?
2. (98.0, -15.5, -8.6) -> (98.2, -16.5, -26.7), 9:00, clear: the south court.
3. (124.0, -17.5, -39.1) -> (103.6, -18.5, -33.3), 21:00, set `occupied`: the wing from the slope, with the beacon.
4. (98.9, -17.5, -54.7) -> (99.0, -18.5, -40.6), 9:00, clear: lower door and paving from the north.
5. (82.6, -16.3, -23.6) -> (89.1, -17.2, -26.2), 9:00, inside: the model of the hill. Is the card too white?
6. (97.1, -16.3, -42.3) -> (102.5, -17.3, -31.4), 9:00, inside: the drawing office.
## Needs from others
- `src/client/stage/campus.ts`, in the line `circuit === 'camp' || circuit === 'chapel'`: add `|| circuit === 'occupied'`. Then fires and lamps on the circuit `occupied` burn exactly while the set `occupied` of that building is shown. Until then they follow the ordinary power.
- `docs/CAMPUS.md`: mark quad-boiler and quad-hill as built.
## Open
- The brief's lean-to on the south is on the west, where the survey has it (NOTES.md).
- quad-hill: the survey says one storey, eaves 3.3 m, highest point 8.1 m. I built two storeys on the north-west block and one on the rest (NOTES.md).
