"""The housing office: where every room on the hill is let, furnished and mended. python3 tools/city/heroes/west-housing-office/model.py

Building axes: x along the street in front, y toward it, z up from the origin. The hill falls five metres from the corner of the two streets to the
yard behind, so the corner door stands one storey over the stores.
  G  -0.40  stores, workshop, locksmith, lost property; level with the yard and with the low hall in the east (mattresses, beds, desks)
  F1  4.12  the corner door, the foyer, the court with the wall of keys, offices; three steps up to the roof of the low hall
  F2  7.55  galleries and offices
  F3 10.98  galleries, map room, the director
  RF 14.30  the flat roof behind a skirt of clay tiles
`frame.py` outer walls, floors, stairs, roofs; `walls.py` inner walls; `court.py` foyer, keys, galleries; `rooms.py` the offices; `stores.py` the lowest
floor and the low hall; `yard.py` the ground; `places.py` lamps, places, routes, the occupation."""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "west-kit"))
from dorm import *  # noqa: E402,F403
from works import cabinets  # noqa: E402

G, F1, F2, F3, RF, TOP = -0.40, 4.12, 7.55, 10.98, 14.30, 15.55
UP = [G, F1, F2, F3, RF]
WRF, WTOP, THEAD = 4.55, 5.30, 7.35  # the low hall's roof and parapet, the little tower's eaves
STUC, BASE, STONE, TILES_ = "stucco#dfcfb0@0.35", "brickTan#b88c66@0.4", "stucco#ece1c9@0.35", "clayTile#c4764a@0.35"
WALLC, OFFICE, LOB = "paint#e2dccb@0.12", "paint#dcd4c0@0.12", "paint#ebe3d0@0.1"
BLOCK, SASH, REDROOF, CEILP = "brickPainted#d6d1c2@0.3", "paint#4f5a50@0.2", "membrane#b0705f@0.5", "paint#e6e2d6@0.12"
RED, BLUE, GREEN, ORANGE, YELLOW, GREY = "paint#a92d22@0.25", "paint#2f6d9e@0.25", "paint#3f7f5a@0.25", "paint#c8762f@0.25", "paint#dba92a@0.25", "paint#7d8486@0.3"
BRASS, IRONB, GALVA, WALNUT = "steel#b8934a@0.12", "paint#2c2e30@0.2", "steel#9a9d9b@0.35", "planks#7a5334@0.12"
h = Hall(HERE, Looks(WALLC, None, None, CASING, DOORW, "paint#5a4a3e@0.15")); kit, b, s = h.kit, h.inside, h.street
O = Frame(0, 0, 0.0); land = terrain(HERE); W = Grounds(h, land)
X = Wing(h, "p", O, UP, {"plinth": BASE, "stone": STONE, "corridor": WALLC, "room": OFFICE})
Y = Wing(h, "q", O, [G, WRF], {"plinth": BASE, "stone": STONE, "corridor": BLOCK, "room": BLOCK})
Z = Wing(h, "t", O, [G, WRF, THEAD], {"plinth": BASE, "stone": STONE, "corridor": BLOCK, "room": BLOCK})
# The outer faces of the main block, of its cut corner, of the low hall and of the little tower.
X0, X1, Y0, Y1 = -21.443, 6.72, -21.18, 19.556
B0, B1, B2, B3 = (-17.821, 19.556), (-20.994, 22.67), (-25.071, 18.525), (-21.443, 14.955)
HX1, HY0, HY1 = 26.26, -11.1, 18.94
TX0, TX1, TY0, TY1 = 20.39, 27.342, 13.29, 20.25
# The inner grid: two ranks of corridor walls each way, a core between them.
IX0, IX1, IY0, IY1 = X0 + 0.3, X1 - 0.3, Y0 + 0.3, Y1 - 0.3
W0, W1, E0, E1, N0, N1, S1_, S0_ = -14.6, -12.6, -2.1, -0.1, 11.0, 13.0, -12.6, -14.6
KEY = 1.5  # the north face of the wall of keys
for part in ("frame", "walls", "roof", "court", "rooms", "stores", "yard", "places"):
    if (HERE / f"{part}.py").exists(): exec(compile((HERE / f"{part}.py").read_text(), f"{part}.py", "exec"))
def far(m):
    X.far(m); Y.far(m); Z.far(m); [m.face(c, o, n) for c, o, n in kit.sheets]; m.box((X0, Y0, RF - 0.3), (X1, Y1, RF), REDROOF, "z-"); m.box((X1, HY0, WRF - 0.3), (HX1, HY1, WRF), REDROOF, "z-")
kit.far.append(far); kit.write()
