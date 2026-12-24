"""Agriculture Building with its yard shed and pavilion, 1972. python3 tools/city/heroes/north-agriculture/model.py

x falls to the street, +y runs down the hill to the pavilion. The parts: base (levels and colours), shell, then the rooms, the glasshouses,
the machine hall, the yard and the pavilion file by file."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import wing  # noqa: E402,F401
import glass  # noqa: E402,F401
import machines  # noqa: E402,F401
import yard  # noqa: E402
import pavilion  # noqa: E402
import outside  # noqa: E402,F401
from base import E, G, G1, G2, G3, HE, HERE, HW, N0, N1, PAV, RX, SS, W, X0, X1, Y0, Y1, YARD, YS, finish, h, kit  # noqa: E402

at = pavilion.Q.at; shed = yard.Q.at
for name, p, note in (("Street door", (-14.4, -15.6, G), "steps up from the west"), ("Stair house", (-21.4, 16.9, -3.75), "lowest door on the street side"), ("Yard", (12.0, 10.0, YARD), "between the wing and the machine hall"), ("Cattle chute", shed(17.5, 9.2, YARD), "holding pen, round tub, race, squeeze"), ("Shed", shed(12.0, 2.6, YARD), "six open bays against the bank"), ("Stock barn", shed(29.0, 7.0, YARD), "east end of the shed"), ("Pavilion, upper door", at(15.0, -1.4, -3.4), "from the hillside"), ("Pavilion, truck ramp", at(38.5, 10.2, -5.2), "")):
    kit.place("Agriculture, outside", name, p, note)
for name, p, note in (("Entrance hall", (-9.0, -14.6, G), ""), ("Seed bank", (-7.4, 1.0, G), "wall of jars"), ("Lecture room", (-3.6, -44.0, G), "wall of cattle brands"), ("Club room", (3.0, -14.0, G), "saddles and a trophy case"), ("Seedling house", (0.6, 24.2, G1), "pink lamps"), ("Warm house", (-1.6, 35.6, G2), "round basin"), ("Kitchen garden", (0.6, 46.0, G3), "lowest of the three"), ("Machine hall", (24.0, 26.0, G), "tractor under repair"), ("Cold store", (15.0, 38.0, G), "white room behind plastic strips"), ("Hay loft", (24.0, 39.0, 3.95), "two stairs, wheel of a town well"), ("Sale ring", at(17.5, 10.3, PAV), "rows of planks on the uphill side"), ("Covered way", at(-5.0, 19.5, PAV), "from the lower lobby")):
    kit.place("Agriculture, inside", name, p, note)

ring = lambda u0, v0, u1, v1, p=yard.Q: [p.at(u, v)[:2] for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
low = G - 0.5
finish(h, HERE,
       [(W, YS, E, N0, low), (HW, SS, HE, YS, low), (-13.2, N0, X0, N1, low), (X0, Y0, X1, Y1, low), (X1, 18.3, X1 + 2.0, 21.2, 0.0), (-22.7, N0, -13.2, N1, -4.3), (HW - 2.1, -38.4, HW, -35.8, 0.0), (RX, N1, X0, 22.4, low), (RX, 22.4, X0, 26.0, G1 - 0.5), (ring(1.9, 0, 27.5, 3.8), YARD - 0.4), (ring(27.5, 2.1, 35.2, 11.6), YARD - 0.4)] + yard.CUT + pavilion.CUT,
       [(-23, -53, 9, 19.5), (9, -36, 13, 18), (12, 17, 36, 46), (-13, 18, 17, 57.5), ring(0, -1.5, 36.5, 13), ring(-15, 17, 1, 22, pavilion.Q), ring(-2, -4, 42, 25, pavilion.Q)], 1,
       {"glass": (-11, 19.5, -2.9, 7, 50, 3.5), "hall": (13, 18.4, 0.5, 32, 44, 8.0), "ring": (*map(min, zip(*ring(9, 5, 27, 18, pavilion.Q))), -4.9, *map(max, zip(*ring(9, 5, 27, 18, pavilion.Q))), 0.5)}, keep=("ring", "race", "tub", "hold"))
