"""The car park between buildings 1 and 2. Its subject is the hedge, where a war horse stands eating at 6:41: everything else stays grey and low.

Axes of building 2: the park lies towards -y. The hedge follows areas.hedge of mission 1, the horse stands at its +x end."""
import math
import random

from dress import Dress

HEDGE = (3503.7, -318.4)  # areas.hedge of mission 1. The horse beside it shows between carport roof and tree from the home balcony
SOIL, KERB = "teddy", "concrete#aaa59a@0.6"


def ground_spot(b, d, on):
    """Puts pieces on the paving. They belong to the panel `on`."""
    def put(name, x, y, turn=0.0, h=0.0, **kw):
        return d.raw(name, x, y, b.ground(x, y) + h, turn, on, **kw)
    return put


def island(b):
    from lib import M
    cx, cy = b.local(*HEDGE)
    x0, x1, y0, y1 = cx - 2.55, cx + 2.15, cy - 0.95, cy + 0.75
    z = sum(b.ground(x, y) for x in (x0, x1) for y in (y0, y1)) / 4 + 0.09
    b.slab("hedge.island", (x0, y0), (x1, y1), z, 0, "carpet#40352a@0.6", KERB, 0.5, "slab", sides=KERB)
    m = M()
    w = 0.15
    for lo, hi in (((x0, y0), (x1, y0 + w)), ((x0, y1 - w), (x1, y1)), ((x0, y0 + w), (x0 + w, y1 - w)), ((x1 - w, y0 + w), (x1, y1 - w))):
        m.box((lo[0], lo[1], z - 0.3), (hi[0], hi[1], z + 0.045), KERB, skip="b")
    b.attach("hedge kerb", m, "hedge.island", inside=False)
    d = Dress(b, "car park", 0).room(yard=True)
    put = ground_spot(b, d, "hedge.island")
    # Four metres of box: three whole, the last one half gone. Each metre is a panel, so a truck or a blast takes it out.
    for i, (name, x) in enumerate((("hedge_a", cx - 1.85), ("hedge_b", cx - 0.87), ("hedge_a", cx + 0.11), ("hedge_eaten", cx + 1.09))):
        h = 0.8 if i < 3 else 0.45
        b.low(f"hedge.{i}", (x - 0.49, cy - 0.42), (x + 0.49, cy + 0.22), z, 0, h, supports="hedge.island", health=60, inside=0)
        d.raw(name, x, cy - 0.1, z - 0.02, math.pi if i == 2 else 0.0, f"hedge.{i}", depth="big")
    for x, y in ((cx - 2.2, cy + 0.42), (cx + 0.4, cy - 0.72)):
        d.raw("weed_plant_02", x, y, z, 1.0, "hedge.island")
    # What the horse did: sprigs under its nose, prints where it stands, the way it came, and dung.
    nose = (cx + 1.85, cy - 0.05)
    put("leaves_torn", nose[0] + 0.45, nose[1] + 0.35, 0.4, depth="big")
    put("leaves_torn", nose[0] + 0.9, nose[1] - 0.8, 2.2)
    put("hoof_stand", cx + 3.3, cy - 0.1, math.pi / 2 - 0.1, depth="big")
    put("dung", cx + 5.1, cy - 0.5, 0.0)
    put("dung", cx + 5.5, cy - 0.15, 2.0, scale=0.8)
    a, p = math.radians(-118), (cx + 4.2, cy - 0.9)  # it came from the road, past carport 2
    for i in range(3):
        put("hoof_trail", p[0] + math.cos(a) * (4 + 8 * i), p[1] + math.sin(a) * (4 + 8 * i), a + math.pi - math.pi / 2, depth="home" if i else "big")
    b.mark("Mission", "Hedge: where the horse eats", cx + 1.7, cy - 0.1, z + 0.35, "the eaten end; 4 m are free on this side, towards building 1's far corner. The horse stands 1.6 m further and faces the hedge")
    return d, put, (cx, cy)


def paving(b, put, hedge):
    """Repairs and leaves, away from the horse. Few, large and dark: they give the paving a scale."""
    r = random.Random(4)
    cx, cy = hedge
    for x, y, t in ((cx + 7.5, cy + 7.4, 0.2), (cx - 5.5, cy + 6.2, 1.4), (cx + 14.5, cy - 7.5, 0.1), (cx - 1.0, cy + 13.6, 0.05)):
        put("tar_patch", x, y, t, depth="big", scale=r.uniform(0.9, 1.3))
    for x, y, t in ((cx + 3.0, cy + 10.0, 0.5), (cx + 6.6, cy + 11.4, 0.35), (cx - 6.0, cy + 1.5, 1.9), (cx + 10.0, cy + 1.0, 1.2), (cx - 3.0, cy - 7.0, 0.3), (cx + 18.0, cy + 4.0, 2.6)):
        put("tar_seam", x, y, t, depth="big", scale=r.uniform(0.9, 1.5))
    # Leaves in the lee of the kerb and of the carport's posts
    put("leaves", cx - 2.6, cy + 0.85, 0.0)
    put("leaves", cx - 2.7, cy - 1.0, math.pi)
    for x, y in ((cx + 6.9, cy + 9.5), (cx + 16.3, cy + 9.4)):
        put("leaves", x, y, r.uniform(0, 6))
    put("shopping_cart", cx + 5.4, cy + 11.9, 2.3, depth="big")


def bins(b):
    """At the far end of the building, out of the picture from the balcony: a skip that is full, and what no longer fits."""
    x, y = 34.6, -25.6
    d = Dress(b, "car park bins", 0).room(yard=True)
    z = b.ground(x, y)
    b.low("skip", (x - 0.95, y - 1.4), (x + 0.95, y), z, 0, 1.4, health=900, inside=0, build="steelDeck", supports=b.under(x, y, 0, ("wall",), 1))
    put = ground_spot(b, d, "skip")
    put("dumpster", x, y, math.pi, depth="big")
    for i, (u, v, h, t) in enumerate(((-0.5, -0.6, 1.02, 0), (0.05, -0.75, 1.10, 1.5), (0.55, -0.55, 1.0, 3), (-1.5, -0.7, 0, 2), (-1.65, -1.3, 0, 4), (1.45, -1.0, 0, 1))):
        put("trashbag", x + u, y + v, t, h, depth="big" if i < 4 else "home")
    put("cardboard_box_01", x + 1.7, y - 0.35, 0.5)
    put("mattress_leaning", x - 2.7, y + 0.3, math.pi, depth="big")
    put("pizza_box", x + 1.3, y - 1.9, 0.8)
    put("leaves", x + 1.0, y + 0.1, math.pi)


def build(b):
    d, put, hedge = island(b)
    paving(b, put, hedge)
    bins(b)
