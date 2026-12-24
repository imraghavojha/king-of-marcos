"""Colorado, 1970: the archive of the university in rolling shelves. python3 tools/city/heroes/north-colorado/model.py

x points east, y north. Outline and heights are surveyed, every room is invented. Parts: base (levels and colours), shell, stacks (rolling shelves, front
hall, receiving), reading (reading room, maps and repairs), post (the exchange and its
brass tubes through every room, panelled walls), outside."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shell  # noqa: E402,F401
import stacks  # noqa: E402,F401
import reading  # noqa: E402,F401
import post  # noqa: E402,F401
import outside  # noqa: E402,F401
from base import E, G, HERE, HX, HY, MY, N, NN, NW_, S, W, XA, XB, finish, h, kit  # noqa: E402

for name, p, note in (("Porch", (9.6, 5.6, G), "under the grey roof"), ("Reader's door", (-1.7, 13.2, G), ""), ("Yard", (17.4, -3.8, G), "concrete, deliveries"), ("Map room door", (-15.8, 5.2, G), "")): kit.place("Colorado, outside", name, p, note)
for name, p, note in (("Front hall", (9.6, 0.8, G), "the exchange of the tube post, card drawers, four cases"), ("Rolling shelves, first aisle", (-11.3, stacks.YS + stacks.STEP * 3 + 0.62, G), "three banks, each open at another place"), ("Rolling shelves, second aisle", (-5.4, stacks.YS + stacks.STEP * 9 + 0.62, G), ""), ("Rolling shelves, third aisle", (0.5, stacks.YS + stacks.STEP * 5 + 0.62, G), ""), ("Reading room", (-1.4, 7.6, G), ""), ("Maps and repairs", (-9.6, 5.6, G), ""), ("Receiving", (12.0, -5.8, G), "film readers, pallets")): kit.place("Colorado, inside", name, p, note)
low = G - 0.5
finish(h, HERE, [(W, S, E, N, low), (W, N - 0.2, XA, NW_, low), (XA, N - 0.2, XB, NN, low), (XB, N, 13.2, 6.5, low), (E, -6.6, E + 2.2, 1.8, low), (W - 0.9, 4.5, W, 5.9, low)],
       [(W, S, E, N), (W, N, XB, NW_), (XA, N, XB, NN), (XB, N, 14, 9), (E, -7.2, 22, 2.4), (-4, NN, 1, 16)], 1,
       {"stacks": (W + 0.6, S + 0.6, 0.8, HX - 0.3, HY - 0.3, 3.6), "east": (HX + 0.3, S + 0.6, 0.8, E - 0.6, N - 0.6, 3.6), "reading": (XA + 0.6, HY + 0.4, 0.8, XB - 0.6, NN - 0.6, 3.6), "maps": (W + 0.6, HY + 0.4, 0.8, XA - 0.2, NW_ - 0.6, 3.6)})
