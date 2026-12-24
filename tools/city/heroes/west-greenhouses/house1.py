"""House 1, c64502: propagation, the violet room, the drought trial and the warm house, one behind the other under one glass roof."""
from glass import *


def everything():
    z, r = F1, ROOM1
    for i in range(4):
        KIT.slab(f"a.floor{i}", *H1(r * i, 0.1), *H1(r * (i + 1), W1 - 0.1), z, 0.3, "slab", 0, SLAB, None)
    f = lambda a, b: Facade(KIT, "a", H1(*a), H1(*b))
    wall(f((L1, 0), (0, 0)), "a.s", z, E1, doors=[(L1 - d, 1.3, 2.25, 1) for d in DOORS1])
    wall(f((0, W1), (L1, W1)), "a.n", z, E1)
    wall(f((0, 0), (0, W1)), "a.w", z, E1, R1, doors=[(W1 / 2, 1.6, 2.35, 1)]); wall(f((L1, W1), (L1, 0)), "a.e", z, E1, R1, doors=[(W1 / 2, 1.6, 2.35, 1)])
    for i in (1, 2, 3): wall(f((r * i, 0.2), (r * i, W1 - 0.2)), f"a.x{i}", z, E1, R1 - 0.12, doors=[(W1 / 2 - 0.2, 1.4, 2.25, 1)], thick=0.12, low=z - 0.3, bars=0)
    global POSTS
    POSTS = posts = frames(H1, "a", L1, W1, z, E1, R1, 8); roof(H1, "a.r", L1, W1, E1, R1, 8, posts)
