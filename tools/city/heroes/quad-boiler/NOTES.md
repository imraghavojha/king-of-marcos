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
