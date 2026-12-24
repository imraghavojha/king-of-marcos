"""The morning when it is over: set `after`. A few things people brought to put the house in order. Shown when `court` has been taken away.

Nothing here stands in anybody's way, and nothing stands where `court` stands, because a mission that knows neither set shows both.
"""

import math

from props import CARD, DARKWOOD, GOLD, INK, LUMBER, PAPER, RED, T3, WOOLS, Pen
from inside import STEEL
from shell import F0, F1, F2

N, S, E, W = (0, -1), (0, 1), (-1, 0), (1, 0)
A = "after"


def furled(q, long, r=0.07):
    """A banner of the king's, rolled up on its pole and tied."""
    q.bar((-long / 2, 0, r), (long / 2, 0, r), 2 * r, 2 * r, RED, caps=True); q.rod((-long / 2 - 0.12, 0, r), (long / 2 + 0.12, 0, r), 0.022, LUMBER, 4)
    for u in (-0.35, 0.35): q.bar((u * long, 0, r), (u * long + 0.04, 0, r), 2 * r + 0.012, 2 * r + 0.012, GOLD, caps=True)


def broom(q, lean=0.2):
    q.rod((0, lean, 0.12), (0, 0, 1.4), 0.013, LUMBER, 4); q.box(-0.14, lean - 0.03, 0, 0.14, lean + 0.04, 0.13, "canvas#b79a5c@0.4")


def after(kit, b):
    # West foyer: two banners down, a broom, and a sheet on the paper rack.
    z = F0; m = b.rug("after.foyer", 19.75, -2.2, 20.4, -1.95, z, 0, A, "carpet#29272a@0.4"); furled(Pen(m, 20.0, 2.0, z), 2.0); furled(Pen(m, 20.05, 1.8, z, 0.06), 2.0); broom(b.wall(22.45, -2.74, z, S, m)); w = b.wall(20.9, -2.68, z, S, m); w.note(0, 1.12, ("CLASSES MEET", "TODAY"), 0.5, 0.32, PAPER, 0.0, INK, 0.10)
    # Cross hall: coffee, and who made it.
    t = b.trestle("after.coffee", -1.98, 2.3, -1.42, 3.6, z, 0, A, 0.74); t.cyl(-0.35, 0, 0, 0.38, 0.13, "steel#b9bcbd@0.15", 8, 0.13, top="steel#8f8f8c@0.2"); [t.mug(0.05 + 0.12 * (i % 4), -0.12 + 0.14 * (i // 4), 0, i) for i in range(7)]; Pen(t.m, -1.41, 2.95, z + 0.45, -math.pi / 2).note(0, -0.05, ("TAKE ONE",), 0.5, 0.2, PAPER, 0.0, INK, 0.09)
    # East stair: what was put down, in a crate by the wall, for whoever wants it back.
    l = b.crate("after.sticks", -15.6, -4.6, -15.0, -4.05, z, 0.5, 0, A, mark="YOURS"); [l.stick((-0.15 + 0.1 * i, 0.05 * (i % 2), -0.4), (-0.25 + 0.16 * i, -0.12 + 0.1 * (i % 2), 0.72), WOOLS[i]) for i in range(4)]
    z = 3.33; m = b.rug("after.landing", -24.0, -2.6, -23.4, -2.0, z, 1, A, "carpet#51606a@0.4"); q = Pen(m, -23.7, -2.3, z + 0.022); q.cyl(0, 0, 0, 0.28, 0.13, "paint#c9a24a@0.2", 8, 0.16, top="paint#7d8786@0.1"); q.rod((0.02, 0, 0.05), (-0.45, 0.05, 1.45), 0.013, LUMBER, 4)
    # Second floor: a note at 201, and the great room swept, its flags in a row under the board.
    z = F1; m = b.rug("after.door", 12.2, -1.75, 12.9, -1.5, z, 1, A, "carpet#29272a@0.4"); w = b.wall(12.95, -1.22, z, S, m); w.note(0, 1.5, ("ENGLISH", "9:40", "YES, TODAY"), 0.3, 0.32, "paint#ece6d6@0.05", 0.0, INK, 0.07)
    m = b.rug("after.great", -2.6, 1.75, -1.7, 2.0, z, 1, A, "carpet#29272a@0.4"); [furled(Pen(m, -1.35, 1.62 + 0.17 * i, z, 0.03 * i), 1.5) for i in range(3)]; broom(b.wall(-0.3, 1.46, z, S, m).at(-0.6, 0.0))
