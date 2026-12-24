"""The car park between buildings 1 and 2. Its subject is the hedge, where a war horse stands eating at 6:41: everything else stays grey and low.

Axes of building 2: the park lies towards -y. The hedge follows areas.hedge of mission 1, the horse stands at its +x end."""
import math
import random

from dress import Dress

HEDGE = (3503.7, -318.4)  # areas.hedge of mission 1. The horse beside it shows between carport roof and tree from the home balcony
DRAINS = ((3508.0, -326.0), (3489.5, -309.5))  # the same as in src/client/world/terrain/lots.ts, where the water stands
SOIL, KERB = "teddy", "concrete#aaa59a@0.6"


def grid(X, Z):
    """The joints of the cast panels run along whole multiples of 2.25 of these two numbers (terrain/land.ts, `rotated`)."""
    return X - 0.14 * Z, Z + 0.14 * X


def ungrid(u, v):
    return (u + 0.14 * v) / 1.0196, (v - 0.14 * u) / 1.0196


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


# Rows of bays in building 2's axes, read off the parked cars: y of the middle, first bay, last bay, metres a bay, where the noses point.
ROWS = [("facade", -30.0, -9.5, 34.0, 2.82, 1), ("aisle", -44.0, -3.0, 28.6, 2.71, -1), ("carport 2", -60.0, -21.6, 43.6, 2.72, -1), ("carport 1", -37.1, -12.7, 0.7, 4.44, 1),
        ("hedge north", -40.6, -29.2, -23.4, 2.8, -1), ("hedge south", -50.6, -30.6, -5.0, 2.8, 1)]


def paving(b, d, put, hedge):
    """A car park in December, twelve years old. Marks lie on the slab, the slab itself and its water belong to terrain/lots.ts."""
    from marks import Marks
    r = random.Random(4)
    cx, cy = hedge
    number = 201
    ponds = [b.local(X, Z) for X, Z in DRAINS]
    horse = lambda x, y, m=2.6: math.hypot(x - cx - 3.3, y - cy) < m
    wet = lambda x, y, m=3.7: min(math.hypot(x - p, y - q) for p, q in ponds) < m
    for title, y, x0, x1, step, nose in ROWS:
        k = Marks(d, "hedge.island")
        n = round((x1 - x0) / step) + 1
        deep = 5.0
        for i in range(n + 1):
            x = x0 + (i - 0.5) * step
            if r.random() > 0.06:
                k.add(f"mark_line_{r.randrange(2)}", x, y, 0.11, deep + r.uniform(-.1, .1), r.uniform(-.004, .004))
        for i in range(n):
            x = x0 + i * step
            head = y + nose * (deep / 2)
            if title != "carport 1":
                k.number(number, x, y - nose * (deep / 2 - 0.42), math.pi if nose < 0 else 0.0)  # read by whoever drives in
                put("wheel_stop", x, head - nose * 0.35, r.uniform(-.03, .03), depth="big")
            number += 1
            # An engine has stood over the front half of every bay for twelve years
            for _ in range(r.choice((1, 1, 2, 3))):
                q = r.uniform(0.5, 1.25)
                k.add(f"mark_oil_{r.randrange(3)}", x + r.gauss(0, 0.22), y + nose * r.uniform(0.3, 1.7), q, q * r.uniform(1, 1.35), r.uniform(0, 6.28))
            if not wet(x, y):
                k.add("mark_dirt", x, y + nose * 0.4, step * 1.15, deep * 0.95, 0.0, r.random() < 0.5)
            # Tyres turning out into the aisle
            if r.random() < 0.55 and not wet(x, y - nose * 4.8, 5.5):
                side = r.choice((-1, 1))
                out = y - nose * (deep / 2 + 2.3)
                k.add("mark_arc", x + side * 1.7, out, 4.7, 4.7, 0.0 if nose < 0 else math.pi, side * nose > 0)
        k.done()
    # Where everybody drives: two bands along each aisle, and the turn at its end
    k = Marks(d, "hedge.island")
    for y, x0, x1 in ((-33.5, -17.0, 36.0), (-54.6, -33.0, 40.0), (-48.6, 0.0, 34.0)):
        for off in (-0.78, 0.78):
            x = x0
            while x < x1:
                L = r.uniform(7, 11)
                if not horse(x + L / 2, y + off, 5.5) and not wet(x + L / 2, y + off, 5):
                    k.add("mark_tread", x + L / 2, y + off + r.uniform(-.12, .12), 0.62, L * 1.12, math.pi / 2 + r.uniform(-.012, .012), r.random() < .5)
                x += L
    for x, y, t in ((-31.5, -36.0, 0.5), (-31.0, -56.4, 2.0), (35.0, -36.5, -1.0), (36.5, -53.0, 3.6), (-14.0, -54.0, 1.1), (6.5, -34.4, 2.6)):
        k.add("mark_arc", x, y, 7.5, 7.5, t, r.random() < .5)
    for _ in range(26):
        x, y = r.uniform(-34, 38), r.uniform(-64, -28)
        if not horse(x, y, 4.5) and not wet(x, y, 5.5):
            q = r.uniform(2.4, 5.5)
            k.add("mark_dirt", x, y, q, q * r.uniform(.6, 1.3), r.uniform(0, 6.28), r.random() < .5)
    for x, y, t in ((-19.5, -54.6, math.pi / 2), (20.0, -33.5, -math.pi / 2)):
        k.add("mark_arrow", x, y, 0.95, 2.4, t)
    # Silt along the kerb of the island and along the lawn
    x0, x1, y0, y1 = cx - 2.55, cx + 2.15, cy - 0.95, cy + 0.75
    k.add("mark_edge", (x0 + x1) / 2, y1 + 0.24, x1 - x0, 0.5, 0.0)
    k.add("mark_edge", (x0 + x1) / 2, y0 - 0.24, x1 - x0, 0.5, math.pi)
    k.add("mark_edge", x0 - 0.24, cy - 0.1, 1.7, 0.5, math.pi / 2)
    for i in range(9):
        k.add("mark_edge", -11.0 + i * 5.1, -27.0, 5.2, 0.7, math.pi, i % 2 == 0)
    k.done()
    # Things
    for X, Z in DRAINS:
        put("drain", *b.local(X, Z), 0.0, depth="big")
    for x, y, t in ((cx + 7.5, cy + 7.6, 0.0), (cx + 14.5, cy - 9.6, 0.0)):
        put("tar_patch", x, y, t, depth="big", scale=1.1)
    for x, y, t in ((cx + 6.6, cy + 10.6, 0.35), (cx + 11.0, cy + 1.6, 1.2), (cx - 5.0, cy - 8.8, 0.3), (cx + 22.0, cy - 5.0, 2.6), (cx + 33.0, cy + 9.6, 0.6)):
        put("tar_seam", x, y, t, depth="big", scale=r.uniform(0.9, 1.5))
    put("speed_bump", -32.6, -53.0, math.pi / 2, h=-0.004, depth="big")
    put("shopping_cart", cx - 4.0, cy + 1.2, 2.0, depth="big")
    # Leaves: on the lee side of kerbs, in corners, under the carport
    put("leaves_line", (x0 + x1) / 2 - 0.9, y1 + 0.02, 0.0)
    put("leaves_line", (x0 + x1) / 2 - 1.2, y0 - 0.02, math.pi)
    put("leaves_line", x0 - 0.02, cy - 0.1, math.pi / 2, scale=0.8)
    for i in range(13):
        put("leaves_line", -9.0 + i * 3.1 + r.uniform(-.5, .5), -26.95, math.pi, scale=r.uniform(0.8, 1.2))
    for title, y, xa, xb, step, nose in ROWS:
        n = round((xb - xa) / step) + 1
        for i in range(n):
            if title != "carport 1" and r.random() < 0.6:
                put("leaves_line", xa + i * step + r.uniform(-.3, .3), y + nose * 2.06, math.pi if nose > 0 else 0.0, scale=r.uniform(0.7, 0.95))
    joints(b, put, r, horse)


def joints(b, put, r, horse):
    """Weeds in the joints of the cast panels, 2.25 m apart, on the grid the terrain draws."""
    made = 0
    for _ in range(4000):
        if made >= 70:
            break
        x, y = r.uniform(-34, 38), r.uniform(-64, -27)
        X, _, Z = b.world(x, y)
        u, v = grid(X, Z)
        u, v = round(u / 2.25) * 2.25, v + r.uniform(-1, 1)
        X, Z = ungrid(u, v)
        x, y = b.local(X, Z)
        # In the wheel tracks nothing grows
        if horse(x, y, 3) or min(math.hypot(x - p, y - q) for p, q in (b.local(*w) for w in DRAINS)) < 3.8 or min(abs(y + 33.5), abs(y + 54.6), abs(y + 48.6)) < 1.6:
            continue
        ax, ay = b.local(*ungrid(u, v + 1))
        put("weed_joint", x, y, math.atan2(ay - y, ax - x), depth="home" if made % 3 else "big", scale=r.uniform(0.7, 1.4))
        made += 1


def lamp(b, d):
    """The one lamp of the car park that burns: in front of the hedge, on the side away from the horse, so its light crosses the picture."""
    import grounds as g
    cx, cy = b.local(*HEDGE)
    x, y = cx - 4.6, cy + 3.4
    g.lamp_post(b, "hedge lamp", x, y, 6.2, 1, math.atan2(cy - y, cx + 2.0 - x), candela=9000)
    t = math.atan2(cy - y, cx + 2.0 - x)
    hx, hy, hz = x + 0.75 * math.cos(t), y + 0.75 * math.sin(t), b.ground(x, y) + 6.2 - 0.25
    # Down and a little forwards, over the hedge to the horse
    aim = (0.42 * math.cos(t), 0.42 * math.sin(t))
    b.lights.pop()
    # The sky at 6:41 already gives some 25 lux. A street lamp's pool has to be several times that to be one.
    b.lamp(hx, hy, hz, 9000, 0xffb469, 24, "hedge lamp", False, direction=(*aim, -0.9), angle=0.98, softness=0.7, far=70, shadow=True)
    b.lights[-1]["face"] = [0.17, 0.08]
    b.mark("Mission", "Lamp post at the hedge", x, y, b.ground(x, y) + 5.9, "burns before dawn and goes out with the power")


def awake(b, d):
    """In one of the cars by the hedge somebody left the inside light on."""
    x, y = -26.4, -40.6
    z = b.ground(x, y)
    b.lamp(x, y + 0.1, z + 1.16, 16, 0xffd9a0, 3.2, "hedge.island", False, far=60)
    d.raw("dome_light", x, y + 0.1, z + 1.30, 0.0, "hedge.island", depth="big")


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
    paving(b, d, put, hedge)
    lamp(b, d)
    awake(b, d)
    bins(b)
