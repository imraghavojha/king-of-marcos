# Old Boiler Plant: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Old Boiler Plant: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Yard door | -33.62 | -19.35 | -120.54 | 2.8 m wide, sliding leaves pushed back; the ground is level here |
| Pump house door | -9.83 | -17.55 | -104.46 | double, on the east path |
| Coal store door | -51.1 | -13.5 | -101.02 | double, on the west side |
| Joiners' door | -34.27 | -11.15 | -80.64 | State Street, under the stone of 1915 |
| Stores door | -7.81 | -13.4 | -82.14 | State Street, under the tile hood |

## Old Boiler Plant: the hall

| Place | x | y | z | Note |
|---|---|---|---|---|
| Middle of the floor | -32.28 | -19.2 | -111.8 | boilers on the east, benches on the west |
| Firing floor | -29.94 | -19.2 | -113.04 | in front of boiler 2, its door open |
| Gallery, south | -34.21 | -13.4 | -99.88 | looks over the whole hall |
| Gallery, east | -25.31 | -13.4 | -114.4 | behind the boilers' drums |
| Loading door above | -36.77 | -11.3 | -97.43 | 3.4 m sill, 2.3 m above the gallery: a drop, no way back |
| Foot of the west stair | -41.56 | -19.2 | -117.49 |  |
| Ash pit | -38.88 | -22.4 | -104.62 | one stair; a dead end |
| End of the tunnel | -46.61 | -22.4 | -101.38 | bricked up, with a hole a hand wide |
| In the chimney | -21.68 | -19.2 | -101.59 | round, 13 m high, open to the sky; one door |

## Old Boiler Plant: the rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Pump house | -15.42 | -17.4 | -104.15 |  |
| Coal store | -46.27 | -13.4 | -100.69 | opens on the gallery |
| Stores | -26.77 | -13.4 | -90.68 | racks 2.1 to 2.5 m high |
| Dispatch | -15.52 | -13.4 | -88.31 | counter, keys, the plan of the tunnels |
| Crew room | -13.46 | -13.4 | -94.44 | tables, lockers, kitchen |
| Joiners' shop | -36.91 | -11.3 | -87.5 | 2.3 m above the stores |
| Key cutter's corner | -42.96 | -11.3 | -84.76 | behind a mesh wall |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Forge | -33.9 | -19.2 | -105.1 | hearth, anvil, trough, grindstone; fire 1.4 m above the floor at the hearth |
| Boiler 2, fire | -29.87 | -19.2 | -113.54 | the open fire door glows |
| Armoury | -27.15 | -13.4 | -97.27 | arrows and shields beside the stores |
| Yard post | -33.71 | -19.45 | -122.94 | sandbags, brazier, standard, two banners |
| Street post | -8.46 | -13.3 | -80.3 | sandbags, brazier, standard |
| West post | -53.49 | -13.6 | -100.89 | sandbags before the coal store |
| Quarters | -12.65 | -13.4 | -94.19 | straw beds in the crew room |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`coal` 1, `crew` 2, `dispatch` 3, `hall` 4, `joiners` 4, `occupied` 7, `pit` 3, `pumps` 3, `sky` 1, `stores` 4, `walk` 1

## Notes

**Documented.** The outline, eaves (5.4 m over the origin), ridge, roof colours, the 9 m of round chimney at (6.7, 1.3) and the year 1915 come from the survey (`data/geo/buildings.json`, c26313 and c64513). The ground comes from the height grid: State Street on the south is 6 to 8 m above the yard on the north. The brief gives the use, the material, the lantern and the lean-to.

**Guessed.** All fronts, every room, the pit and the tunnel. No photo was at hand. The survey shows a flat red roof on the whole south side, so the lean-to of the brief stands on the west, where the outline has a separate low part: the coal store under red tile. The south keeps a tile hood over the door to the stores. The tunnel is marked as running to Old Main; that is invented.

**What nobody else has.** The chimney can be entered from the firing floor: a round brick room, open to the sky.

**Levels** (building axes, x east, y north, z over the origin at -14.5 m): ash pit -7.9, hall and yard -4.7, pump house -2.9, gallery, stores, crew and coal store 1.1, joiners 3.2.

**Ways in:** yard door (north), pump house (east), coal store (west), joiners and stores (both State Street). **Ways through:** yard, west stair, gallery, coal store; pump house, hall, south stair, stores, dispatch, street; stores, inner stair, joiners, street. The loading door of the joiners drops 2.1 m onto the gallery, one way.

**The slope.** The ground grid has a point every 2 m, so a floor cut into the hill leaves a ditch outside the wall. `hillside.py` lowers only the points the floors need (`cuts` in hero.json) and lays paving along every wall at the old height. At doors it meets the sill. `nodes.json` holds the untouched heights; `nodes.ts` makes it again if the ground changes.

**Set `occupied`:** forge (hearth, bellows, anvil, trough, grindstone), a fire in boiler 2, racks of spears, a table of swords, arrows, shields, straw beds, five sandbag walls, four braziers, five banners, two standards. Its fires are on the circuit `occupied` and should burn only while the set is shown.

**Check note.** The stager says that some panels still stand with the ground storey gone. Those are the shops: their floors lie on the ground 6 m above the hall, so their walls count as the second storey and rest on slabs that the test keeps. Shooting the walls themselves brings the roof down.

**Files.** `model.py` shell, hall, pit, pump house, coal store; `shops.py` rooms on the street, yard, occupation, places; `plant.py` boilers, machines, tools; `shell.py` brick fronts and small-pane windows; `hillside.py` ground.

**View.** `clear` in hero.json keeps an opening of 20 degrees free from the walk in the north (47 m out) to the yard door, and 8 m more on both sides for the crowns. The oaks on the hill across State Street stay.
