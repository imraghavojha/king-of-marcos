"""Pedernales, 1959: one storey under a low hipped roof. python3 tools/city/heroes/north-pedernales/model.py

x points east, y north. Outline, eaves and ridge are surveyed, every room is invented. Parts: base (levels and colours), shell, clocks (the rooms), outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import clocks  # noqa: E402,F401
import outside  # noqa: E402,F401
from base import CY, E, G, HERE, HX0, HX1, HY0, HY1, N, S, W, WE, WS, finish, h, kit  # noqa: E402

for name, p, note in (("Terrace", (4.4, -7.6, G), "sundial in the corner of the house"), ("Porch", (4.1, 11.9, G), "covered way from Pecos"), ("Bell apron", (-8.0, -12.8, G), "rolling door on the south"), ("East door", (15.4, CY, G), "steps down to the drive")): kit.place("Pedernales, outside", name, p, note)
for name, p, note in (("Hall of clocks", (0.5, -0.8, G), "a dial of five metres in the floor, a pendulum from the ridge"), ("Town clock", (-7.0, -7.0, G), "its works on trestles, its dial on the wall"), ("Gear cutters", (-8.0, -0.6, G), "two lathes"), ("Watch benches", (-9.4, 7.6, G), "five benches at the windows"), ("Sick clocks", (-0.6, 8.5, G), "shelves of clocks with tags"), ("Ticket desk", (7.4, 9.4, G), "clocks in, clocks out"), ("Time room", (12.0, 3.4, G), "six cities and the machine that tells the time by telephone"), ("Dial painter", (9.8, -3.8, G), "three easels")): kit.place("Pedernales, inside", name, p, note)
low = G - 0.5
finish(h, HERE, [(W - 1.1, WS - 0.2, W, N + 0.4, low), (W, WS, WE, N, low), (WE, S, E, N, low), (-10.4, -13.8, -5.2, WS, low), (WE, -11.1, 9.1, S, -0.75), (E, CY - 1.3, E + 1.4, CY + 1.3, -1.0)], [(W - 1.6, WS, E, N), (W - 1.6, -15, 10.9, S), (E, 0.4, 20, 4.4), (2, N, 6, 13)], 1,
       {"hall": (HX0 + 0.2, HY0 + 0.2, 0.5, HX1 - 0.2, HY1 - 0.2, 4.6), "south": (W + 0.6, WS + 0.6, 0.5, 1.8, HY0 - 0.3, 3.3)})
