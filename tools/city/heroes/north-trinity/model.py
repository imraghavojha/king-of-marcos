"""Trinity, 1959: one deep hall under twelve skylights. python3 tools/city/heroes/north-trinity/model.py

x points east, y north. Outline, eaves, ridge and the skylights are surveyed, every room is invented. Parts: base (levels and colours), shell, parade (the rooms), outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import parade  # noqa: E402,F401
import outside  # noqa: E402,F401
from base import E, G, HERE, HN, N, NN, NX, S, W, finish, h, kit  # noqa: E402

for name, p, note in (("Covered yard", (-6.0, 18.4, G), "in the notch at the north-west"), ("Float door", (10.6, 3.0, G), "apron on the east"), ("Dock", (1.4, -23.8, G), "truck height, steps at its west end"), ("Side door", (-12.5, -9.0, G), "")): kit.place("Trinity, outside", name, p, note)
for name, p, note in (("Parade hall", (1.4, -3.0, G), "giants, a serpent of eighteen metres, twelve skylights"), ("Float", (1.2, -9.0, G), "half built, a sun behind the throne"), ("Paint wall", (6.6, -13.4, G), "ninety-six colours"), ("Wood shop", (5.2, -19.6, G), "saw, rack, bench"), ("Lobby", (-6.0, 14.6, G), ""), ("Office", (-9.0, 14.2, G), ""), ("Costumes", (0.6, 13.1, G), "four rails"), ("Sewing room", (6.0, 14.6, G), ""), ("Drawing room", (2.8, 21.6, G), "floats as models"), ("Masks", (6.6, 19.6, G), "")): kit.place("Trinity, inside", name, p, note)
low = G - 0.5
finish(h, HERE, [(W, -8.0, E, N, low), (NX, N, E, 21.0, low), (-8.8, N, NX, 20.2, low), (W - 0.8, -9.8, W, -8.2, -0.4), (E, 0.8, E + 1.8, 5.2, -0.4)], [(W - 2, S, E, N), (NX, N, E, NN), (-9.4, N, NX, 21), (E, -0.4, 14.2, 6.2), (-7.4, -32, 8.6, S)], 1,
       {"hall": (W + 0.6, S + 0.6, 0.6, E - 0.6, HN - 0.3, 3.5), "rooms": (NX + 0.6, N + 0.3, 0.6, E - 0.6, NN - 0.6, 3.0)})
