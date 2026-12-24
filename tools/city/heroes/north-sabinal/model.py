"""Sabinal, 1977: print shop and post office of the university. python3 tools/city/heroes/north-sabinal/model.py

x points east, y north. Outline and heights are surveyed, every room is invented. Parts: base (levels and colours), shell, press (press hall and the
rooms to the west), mail (mail room and post office), outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import press  # noqa: E402,F401
import mail  # noqa: E402,F401
import outside  # noqa: E402,F401
from base import E, G, HERE, HX, HY, N, NE, NN, NW_, NX, S, SE, SW, W, finish, h, kit  # noqa: E402

for name, p, note in (("Terrace", (2.7, -15.0, G), "white pergola, three tables"), ("Loading drive", (17.6, -4.6, G), "print shop to the south, mail to the north"), ("Porch of the post office", (7.0, 23.2, G), ""), ("Counter door", (-5.4, -21.4, G), "")): kit.place("Sabinal, outside", name, p, note)
for name, p, note in (("Press hall", (6.4, -6.4, G), "under the web of paper"), ("Folder", (8.0, -5.6, G), "where the web comes down"), ("Mail room", (4.6, 7.2, G), "sorting racks, belt, parcels"), ("Post office", (3.0, 12.4, G), "two hundred and twenty brass boxes"), ("Letterpress", (-9.6, -17.6, G), "type cases, hand press, counter"), ("Bindery", (-10.6, -10.4, G), ""), ("Plates and pages", (-8.0, -2.0, G), "light tables"), ("Paper store", (-11.2, 6.6, G), ""), ("Staff room", (-9.0, 13.2, G), "")): kit.place("Sabinal, inside", name, p, note)
low = G - 0.5
finish(h, HERE, [(W, SW, SE, NW_, low), (SE, S, E, N, low), (SE - 0.2, N, NE, NN, low), (SE, -20.1, 9.0, S, -0.4), (E, -8.0, E + 1.3, 7.0, -0.6)],
       [(W, SW, SE, NW_), (SE, S, E, N), (NX, N, NE, NN), (SE, -23, 10, S), (E, -9, 22, 8), (4, NN, 10, 26)], 1,
       {"press": (HX + 0.3, S + 0.6, 0.6, E - 0.6, HY - 0.3, 3.8), "mail": (HX + 0.3, HY + 0.3, 0.6, E - 0.6, N - 0.6, 3.8), "west": (W + 0.6, S + 0.3, 0.6, HX - 0.3, N - 0.3, 3.8)})
