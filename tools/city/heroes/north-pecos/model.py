"""Pecos, 1959: two storeys of offices round an open stair. python3 tools/city/heroes/north-pecos/model.py

x points east, y north. Outline and heights are surveyed, every room is invented. Parts: base (levels and colours), shell, river (the rooms), outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import river  # noqa: E402,F401
import outside  # noqa: E402,F401
from base import E, G, HERE, N, S, U, W, finish, h, kit  # noqa: E402

for name, p, note in (("Front door", (0.1, -10.6, G), "under the blue bay"), ("Covered way", (6.6, -12.0, G), "leads to Pedernales"), ("Boat yard", (-11.5, -11.5, 0.16), "cut into the bank"), ("East door", (14.6, 1.6, G), "steps down to the drive"), ("Laboratory door", (-9.1, 10.2, G), "to the grass on the north")): kit.place("Pecos, outside", name, p, note)
for name, p, note in (("River stair", (0.0, -3.0, G), "open steps, the river of tile behind them"), ("Boats", (-8.4, -4.6, G), "canoes on the wall"), ("Map room", (-9.5, 1.6, G), "the valley on a table"), ("Water laboratory", (-9.2, 7.6, G), "a year of bottles"), ("Permits", (9.4, 1.6, G), "counter"), ("Drawing room", (-10.0, -5.6, U), "eight boards"), ("Gauges", (-9.5, 7.6, U), "nine pens, nine creeks"), ("Long table", (0.0, 8.4, U), "over the hall"), ("Director", (-1.0, -5.2, U), "over the front door")): kit.place("Pecos, inside", name, p, note)
low = G - 0.5
finish(h, HERE, [(W, S, E, N, low), (-15.5, -14.2, W, 7.2, low), (W - 0.1, -14.2, -6.7, S, low), (E, 0.2, E + 1.4, 3.0, -0.75)], [(-16.2, -15, 8.5, S), (-16.2, S, 17.6, N), (-11, N, -7, 12.8)], 2,
       {"hall": (-5.0, -4.2, 0.5, 5.0, 4.3, 7.4), "west": (-13.2, -8.2, 0.4, -5.4, 9.0, 3.6)})
