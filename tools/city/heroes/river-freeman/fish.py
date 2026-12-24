"""Things of a fish laboratory: fish, jars, aquariums, hatching jars, grow tables, boats. All drawn from memory of such places."""
import random
from works import *  # noqa: F403

SPIRIT, LID, PINE, WATER, DEEP = "paint#c8a86a@0.05", "paint#25282a@0.1", "planks#a07b4f@0.2", "paint#3b6a66@0.03", "paint#27474a@0.04"
SILVER, OLIVE, BELLY, SAND = "paint#8f9a98@0.15", "paint#5c6442@0.2", "paint#cfc9b0@0.1", "gravelRoof#a99c80@0.4"


def fish(m, at, way_, long, back=OLIVE, belly=BELLY, fat=0.13, tail=0.2, whiskers=False, armour=False, n=9, sides=8):
    """A fish whose nose points along `way_` from its middle `at`."""
    d = unit(way_); r = unit(cross3(d, (0, 0, 1))); u = cross3(r, d); at_ = lambda t, a, e: add(at, add(mul(d, (0.5 - t) * long), add(mul(r, a), mul(u, e))))
    wide = lambda t: long * fat * (math.sin(math.pi * min(1, t * 1.02 + 0.06) ** 0.75)) ** 0.8 * 0.62 + long * 0.008; rows = []
    for i in range(n + 1):
        t = i / n * 0.9; w = wide(t); rows.append([at_(t, w * 0.8 * math.cos(k * 2 * math.pi / sides + math.pi / sides), w * 1.15 * math.sin(k * 2 * math.pi / sides + math.pi / sides)) for k in range(sides + 1)])
    mid = [at_(i / n * 0.9, 0, 0) for i in range(n + 1)]
    for i in range(n):
        for k in range(sides):
            q = [rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]]; c = tuple(sum(p[j] for p in q) / 4 for j in range(3)); m.face(q, back if k < sides / 2 else belly, sub3(c, mid[i]))
    def fin(pts, mat=back):
        for o in (1, -1): m.face([at_(*p) for p in (pts if o > 0 else pts[::-1])], mat, None)
    h_ = tail * long
    fin([(0.86, 0, 0.02 * long), (1.0, 0, h_ * (0.75 if not armour else 1.0)), (0.95, 0, 0), (0.98, 0, -h_ * 0.55), (0.86, 0, -0.02 * long)]); fin([(0.5 if not armour else 0.7, 0, wide(0.5) * 0.95), (0.58 if not armour else 0.76, 0, wide(0.5) * 1.15 + 0.07 * long), (0.7 if not armour else 0.84, 0, wide(0.72))])
    for o in (1, -1): p = [at_(0.27, o * wide(0.27) * 0.7, -wide(0.27) * 0.6), at_(0.4, o * (wide(0.3) + 0.1 * long), -wide(0.3) * 1.1), at_(0.36, o * wide(0.36) * 0.7, -wide(0.36) * 0.7)]; m.face(p, back, (0, 0, 1)); m.face(p[::-1], back, (0, 0, -1)); e = at_(0.09, o * wide(0.09) * 0.75, wide(0.09) * 0.35); m.lathe([(0.011 * long, -0.006 * long), (0.011 * long, 0.008 * long), (0, 0.01 * long)], e, "paint#16181a@0", 6)
    if whiskers: [m.beam(at_(0.04, a * long, -0.02 * long), at_(0.03, a * long * 1.3, -0.075 * long), 0.006 * long, 0.006 * long, belly, caps=False) for a in (-0.02, -0.007, 0.007, 0.02)]
    if armour:  # the bony plates of a sturgeon
        for i in range(11): t = 0.17 + i * 0.062; w = wide(t); m.face([at_(t - 0.02, -0.012 * long, w * 1.1), at_(t - 0.005, 0, w * 1.15 + 0.022 * long), at_(t - 0.02, 0.012 * long, w * 1.1)], BELLY, d); [m.face([at_(t - 0.022, o * w * 0.8, 0.01 * long), at_(t + 0.02, o * w * 0.79, 0.0), at_(t - 0.022, o * w * 0.8, -0.012 * long)], BELLY, mul(r, o)) for o in (1, -1)]


def shoal(m, x, y, z, r, n, seed=1, long=0.3, mat="paint#1f3436@0.05"):
    """Dark backs just under the surface of a tank, swimming round."""
    q = random.Random(seed)
    for i in range(n):
        a, k = i * 2 * math.pi / n + q.uniform(-0.3, 0.3), r * q.uniform(0.35, 0.85); c = (x + k * math.cos(a), y + k * math.sin(a)); w = a + math.pi / 2 + q.uniform(-0.2, 0.2); l = long * q.uniform(0.75, 1.2); put = lambda u, v: (c[0] + u * math.cos(w) - v * math.sin(w), c[1] + u * math.sin(w) + v * math.cos(w), z + 0.005)
        m.face([put(0.5 * l, 0), put(0.2 * l, 0.1 * l), put(-0.3 * l, 0.045 * l), put(-0.5 * l, 0.12 * l), put(-0.44 * l, 0), put(-0.5 * l, -0.12 * l), put(-0.3 * l, -0.045 * l), put(0.2 * l, -0.1 * l)], mat, (0, 0, 1))


def jar(m, x, y, z, r, high, kind, q, out=(0, -1), whole=False):
    """A preserving jar seen from `out`: spirit, a lid, and what floats in it as a silhouette on the glass. On a shelf only its front half is drawn."""
    n_ = 7 if whole else 4; t0 = math.atan2(out[1], out[0]) - (math.pi if whole else math.pi / 2); k_ = 2 * math.pi / n_ if whole else math.pi / n_; p = [(math.cos(t0 + i * k_), math.sin(t0 + i * k_)) for i in range(n_ + 1)]
    glass = q.choice((SPIRIT, "paint#d3bf90@0.05", "paint#b9a878@0.05", "paint#bfc7a8@0.05")); at_ = lambda e, f, h_: (x + e[0] * r * f, y + e[1] * r * f, z + high * h_)
    for a, b in zip(p, p[1:]): o = (a[0] + b[0], a[1] + b[1], 0); m.quad(at_(a, 1, 0), at_(b, 1, 0), at_(b, 1, 0.88), at_(a, 1, 0.88), glass, o); m.quad(at_(a, 0.9, 0.88), at_(b, 0.9, 0.88), at_(b, 0.9, 1), at_(a, 0.9, 1), LID, o)
    m.face([at_(e, 0.9, 1) for e in (p[:-1] if whole else p)], LID, (0, 0, 1)); m.face([at_(e, 1, 0.88) for e in (p[:-1] if whole else p)], glass, (0, 0, 1))
    n = (*out, 0); s_ = (-out[1], out[0]); put = lambda a, e: (x + s_[0] * a + out[0] * (r + 0.003), y + s_[1] * a + out[1] * (r + 0.003), z + e)
    if kind == "fish": w, l = r * 0.32, high * 0.7; m.face([put(0, high * 0.08 + l), put(-w, high * 0.08 + l * 0.72), put(-w * 0.45, high * 0.08 + l * 0.2), put(-w, high * 0.08), put(w, high * 0.08), put(w * 0.45, high * 0.08 + l * 0.2), put(w, high * 0.08 + l * 0.72)], q.choice(("paint#6f6a50@0.1", "paint#8a8570@0.1", "paint#4d4a3a@0.1")), n)
    elif kind == "eyes":
        for i in range(7): a, e = (i % 3 - 1) * r * 0.5 + q.uniform(-0.1, 0.1) * r, high * (0.12 + 0.2 * (i // 3) + q.uniform(0, 0.04)); k = r * 0.24; m.face([put(a + k * math.cos(j * math.pi / 3), e + k * math.sin(j * math.pi / 3)) for j in range(6)], "paint#efeadc@0", n); g = lambda f, o: [(p[0] + n[0] * o, p[1] + n[1] * o, p[2]) for p in (put(a + k * f * math.cos(j * math.pi / 2 + 0.4), e + k * f * math.sin(j * math.pi / 2 + 0.4)) for j in range(4))]; m.face(g(0.62, 0.002), q.choice(("paint#c9962a@0", "paint#8a5a22@0", "paint#4f6d4a@0")), n); m.face(g(0.3, 0.004), "paint#101112@0", n)
    m.face([put(-r * 0.4, high * 0.02), put(r * 0.4, high * 0.02), put(r * 0.4, high * 0.12), put(-r * 0.4, high * 0.12)], "paint#ece6d4@0.1", n)


def jars(h, name, F, u, v, z, storey, w=2.4, high=2.1, d=0.5, seed=1, both=True, kind="fish", wood="paint#6a7268@0.2", full=0.9):
    """Shelves of specimens, seen from both sides."""
    q = random.Random(seed)
    def draw(m, w, d, t):
        n = 5; e = t / n; [m.box((x, -d / 2, -t / 2), (x + 0.04, d / 2, t / 2), wood, "z-") for x in (-w / 2, w / 2 - 0.04, -0.02)]
        for i in range(n + 1): m.box((-w / 2 + 0.04, -d / 2 + 0.02, -t / 2 + e * i + (0.04 if i == 0 else 0) - (0.03 if i == n else 0)), (w / 2 - 0.04, d / 2 - 0.02, -t / 2 + e * i + (0.07 if i == 0 else 0.03) - (0.03 if i == n else 0)), wood, "x- x+")
        if not both: m.upright([(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], d / 2 - 0.02, wood, -1)
        for i in range(n):
            for o in ((-1, 1) if both else (-1,)):
                x = -w / 2 + 0.12
                while x < w / 2 - 0.12:
                    r = q.uniform(0.055, 0.095); k = min(e - 0.06, q.uniform(2.6, 4.2) * r)
                    if abs(x + r) > 0.1 and q.random() < full: jar(m, x + r, o * (d / 2 - 0.12), -t / 2 + e * i + (0.07 if i == 0 else 0.03), r, k, kind, q, (0, o))
                    x += 2 * r + q.uniform(0.015, 0.05)
    return solid(h, name, F, u, v, z, w, d, high, storey, draw=draw)


def aquarium(h, name, F, u, v, z, storey, w=1.8, tiers=2, seed=1, glow=0.4, d=0.55):
    """Lit tanks on a steel stand: green water, gravel, weed, a few fish near the glass."""
    q = random.Random(seed); high = 0.3 + tiers * 0.72
    def draw(m, w, d, t):
        b = -t / 2; [m.box((x, y, b), (x + 0.05, y + 0.05, t / 2 - 0.02), CHAR, "z-") for x in (-w / 2, w / 2 - 0.05) for y in (-d / 2, d / 2 - 0.05)]
        for i in range(tiers):
            e = b + 0.26 + i * 0.72; m.box((-w / 2, -d / 2, e - 0.05), (w / 2, d / 2, e), CHAR); n = max(1, round(w / 0.9))
            for j in range(n):
                x0, x1 = -w / 2 + 0.07 + (w - 0.14) * j / n + 0.02, -w / 2 + 0.07 + (w - 0.14) * (j + 1) / n - 0.02; tone = q.choice(("#4f8f86", "#5b9a74", "#4a7f96")); m.box((x0, -d / 2 + 0.03, e), (x1, d / 2 - 0.03, e + 0.42), f"paint{tone}@0!{glow}", "z-"); m.box((x0 - 0.01, -d / 2 + 0.02, e + 0.42), (x1 + 0.01, d / 2 - 0.02, e + 0.47), BLACK)
                for o in (-1, 1):
                    y = o * (d / 2 - 0.027); m.upright([(x0, e), (x1, e), (x1, e + 0.05), (x0, e + 0.04)], y, SAND, o)
                    for k in range(5): a = q.uniform(x0 + 0.06, x1 - 0.06); m.face([(a - 0.012, y + o * 0.001, e + 0.04), (a + 0.012, y + o * 0.001, e + 0.04), (a + q.uniform(-0.05, 0.05), y + o * 0.001, e + q.uniform(0.18, 0.36))], "paint#2e5f3a@0", (0, o, 0))
                    for k in range(q.randint(1, 3)): a, c, l, s_ = q.uniform(x0 + 0.12, x1 - 0.12), e + q.uniform(0.12, 0.34), q.uniform(0.05, 0.1), q.choice((-1, 1)); m.face([(a + s_ * l, y + o * 0.002, c), (a, y + o * 0.002, c + l * 0.35), (a - s_ * l * 0.7, y + o * 0.002, c + 0.004), (a - s_ * l, y + o * 0.002, c + l * 0.3), (a - s_ * l, y + o * 0.002, c - l * 0.3), (a, y + o * 0.002, c - l * 0.35)], q.choice(("paint#b9b39a@0", "paint#2a2f2c@0", "paint#b9683a@0")), (0, o, 0))
        m.tube((-w / 2, d / 2 - 0.08, t / 2 - 0.03), (w / 2, d / 2 - 0.08, t / 2 - 0.03), 0.02, WHITE, 6)
    return solid(h, name, F, u, v, z, w, d, high, storey, "metalSheet", draw=draw)


def jarbank(h, name, F, u, v, z, storey, w=2.8, n=9, seed=1):
    """Hatching jars on two steps over a trough: water comes in from the pipe on top, runs over the lip and down."""
    q = random.Random(seed)
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, b + 0.42), (w / 2, d / 2, b + 0.72), "paint#4c6f73@0.25", "z+"); m.face([(-w / 2 + 0.04, -d / 2 + 0.04, b + 0.66), (w / 2 - 0.04, -d / 2 + 0.04, b + 0.66), (w / 2 - 0.04, d / 2 - 0.04, b + 0.66), (-w / 2 + 0.04, d / 2 - 0.04, b + 0.66)], WATER, (0, 0, 1)); [m.box((x - 0.04, y - 0.04, b), (x + 0.04, y + 0.04, b + 0.42), STEEL, "z- z+") for x in (-w / 2 + 0.1, 0, w / 2 - 0.1) for y in (-d / 2 + 0.08, d / 2 - 0.08)]
        for o in (-1, 1):
            y = o * 0.17; m.box((-w / 2, y - 0.02, b + 0.72), (w / 2, y + 0.02, b + 0.76), STEEL)
            for i in range(n):
                x = -w / 2 + w * (i + 0.5) / n; r = min(0.085, w / n * 0.42); e = b + 0.78; full = q.random() < 0.8; m.lathe([(r * 0.35, 0), (r, 0.12), (r, 0.36)], (x, y, e), "paint#a8c6bd@0.02", 8); m.lathe([(r, 0.36), (r, 0.44), (r + 0.012, 0.45), (r * 0.85, 0.45), (r * 0.85, 0.42), (0, 0.42)], (x, y, e), "paint#c9dcd5@0.02", 8)
                if full: m.tube((x, y, e + 0.12), (x, y, e + q.uniform(0.17, 0.27)), r + 0.003, q.choice(("paint#c98a3a@0.02", "paint#b9793a@0.02", "paint#d1a860@0.02")), 8, caps=False)
                m.tube((x, y, e + 0.4), (x, y, t / 2 - 0.08), 0.009, WHITE, 4, caps=False); m.box((x - 0.02, y - 0.02, t / 2 - 0.16), (x + 0.02, y + 0.02, t / 2 - 0.1), "paint#a33a2c@0.1")
        m.tube((-w / 2, 0, t / 2 - 0.05), (w / 2, 0, t / 2 - 0.05), 0.05, PIPE["cold"], 8); [m.beam((x, 0, b + 0.72), (x, 0, t / 2 - 0.05), 0.05, 0.05, STEEL, caps=False) for x in (-w / 2 + 0.03, w / 2 - 0.03)]; m.tube((w / 2 - 0.12, -d / 2 + 0.1, b + 0.42), (w / 2 - 0.12, -d / 2 + 0.1, b), 0.05, WHITE, 6)
    return solid(h, name, F, u, v, z, w, 0.75, 1.75, storey, "metalSheet", draw=draw)


def growtable(h, name, F, u, v, z, storey, w=3.0, d=1.2, seed=1, lit=True, circuit="grow"):
    """River grass in shallow water under a violet lamp."""
    q = random.Random(seed); high = 0.8
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, t / 2 - 0.32), (w / 2, d / 2, t / 2), "paint#d8d6cc@0.25", "z+"); m.face([(-w / 2 + 0.05, -d / 2 + 0.05, t / 2 - 0.04), (w / 2 - 0.05, -d / 2 + 0.05, t / 2 - 0.04), (w / 2 - 0.05, d / 2 - 0.05, t / 2 - 0.04), (-w / 2 + 0.05, d / 2 - 0.05, t / 2 - 0.04)], "paint#3f5d4e@0.03", (0, 0, 1)); [m.box((x - 0.05, y - 0.05, b), (x + 0.05, y + 0.05, t / 2 - 0.32), PINE, "z- z+") for x in (-w / 2 + 0.1, w / 2 - 0.1) for y in (-d / 2 + 0.1, d / 2 - 0.1)]
        for i in range(60):
            x, y, a, l = q.uniform(-w / 2 + 0.15, w / 2 - 0.15), q.uniform(-d / 2 + 0.12, d / 2 - 0.12), q.uniform(0, 6.28), q.uniform(0.18, 0.42); c, s_ = math.cos(a), math.sin(a); g = q.choice(("paint#5f8f3e@0.05", "paint#78a24a@0.05", "paint#4a7a3a@0.05")); p = [(x - s_ * 0.012, y + c * 0.012, t / 2 - 0.04), (x + s_ * 0.012, y - c * 0.012, t / 2 - 0.04), (x + c * l * 0.45, y + s_ * l * 0.45, t / 2 + l)]; m.face(p, g, (s_, -c, 0.2)); m.face(p[::-1], g, (-s_, c, 0.2))
        for x in (-w / 2 + 0.03, w / 2 - 0.03): m.beam((x, 0, t / 2), (x, 0, t / 2 + 0.95), 0.04, 0.04, STEEL, caps=False)
        for y in (-0.22, 0.22): m.box((-w / 2, y - 0.05, t / 2 + 0.92), (w / 2, y + 0.05, t / 2 + 0.98), CHAR, "z-"); m.face([(-w / 2, y - 0.05, t / 2 + 0.92), (w / 2, y - 0.05, t / 2 + 0.92), (w / 2, y + 0.05, t / 2 + 0.92), (-w / 2, y + 0.05, t / 2 + 0.92)], "paint#e79ae0@0!0.9" if lit else WHITE, (0, 0, -1))
    p = solid(h, name, F, u, v, z, w, d, high, storey, "woodDoor", draw=draw)
    if lit: h.kit.light((*F(u, v), z + 1.6), "#e6a0f0", 520, 6, circuit)
    return p


def scope(m, x, y, z, turn=0.0):
    """A microscope with its back to +y before the turn."""
    G = Frame(x, y, turn); G.box(m, (-0.07, -0.1, z), (0.07, 0.1, z + 0.03), WHITE, "z-"); G.box(m, (-0.025, 0.05, z + 0.03), (0.025, 0.1, z + 0.27), WHITE, "z-"); G.box(m, (-0.06, -0.08, z + 0.12), (0.06, 0.05, z + 0.135), BLACK); m.tube(G(0, 0.0, z + 0.17), G(0, 0.0, z + 0.29), 0.028, WHITE, 7); [m.tube(G(a, -0.02, z + 0.29), G(a, -0.1, z + 0.36), 0.013, BLACK, 5) for a in (-0.025, 0.025)]


def glassware(m, x, y, z, n, q, spread=0.5):
    for i in range(n):
        a, c, r = x + q.uniform(-spread, spread), y + q.uniform(-0.12, 0.12), q.uniform(0.025, 0.05); t = q.choice(("paint#bcd2cf@0", "paint#9fbfa8@0", "paint#d0b070@0", "paint#8fb0c4@0")); m.lathe([(r, 0), (r, r * 1.6), (r * 0.35, r * 2.8), (r * 0.35, r * 3.6), (0, r * 3.6)], (a, c, z), t, 7)


def boat(h, name, F, u, v, z, storey, long=4.2, colour="paint#6d7a5a@0.3", trailer=True, set_=None):
    """A flat river boat of aluminium, on its trailer. Bow toward -v."""
    def draw(m, w, d, t):
        b = -t / 2 + (0.55 if trailer else 0.03); hull = [(-w / 2 + 0.12, -d / 2 + 0.7), (0, 0)]; T0, T1 = b, b + 0.5; out = [(-w / 2, d / 2), (-w / 2, -d / 2 + 0.95), (-w * 0.3, -d / 2), (w * 0.3, -d / 2), (w / 2, -d / 2 + 0.95), (w / 2, d / 2)]; bot = [(x * 0.78, y * 0.95 + (0.25 if y < -d / 2 + 0.5 else 0)) for x, y in out]
        for i in range(6): j = (i + 1) % 6; a, c, e, g = out[i], out[j], bot[j], bot[i]; n = (c[1] - a[1], a[0] - c[0], 0); n = n if n[0] * (a[0] + c[0]) + n[1] * (a[1] + c[1]) > 0 else (-n[0], -n[1], 0); m.quad((*g, T0), (*e, T0), (*c, T1), (*a, T1), colour, n); m.quad((g[0] * 0.95, g[1] * 0.97, T0 + 0.05), (e[0] * 0.95, e[1] * 0.97, T0 + 0.05), (c[0] * 0.95, c[1] * 0.98, T1), (a[0] * 0.95, a[1] * 0.98, T1), "steel#8f958c@0.3", mul(n, -1)); m.quad((*a, T1), (*c, T1), (c[0] * 0.95, c[1] * 0.98, T1), (a[0] * 0.95, a[1] * 0.98, T1), STEEL, (0, 0, 1))
        m.face([(x * 0.95, y * 0.97, T0 + 0.05) for x, y in bot], "steel#7f857c@0.4", (0, 0, 1)); m.face([(x, y, T0) for x, y in bot], colour, (0, 0, -1)); [m.box((-w * 0.42, y - 0.14, T1 - 0.16), (w * 0.42, y + 0.14, T1 - 0.11), "planks#8a7250@0.3") for y in (-d * 0.2, d * 0.08, d * 0.34)]
        m.box((-0.13, d / 2 - 0.02, T1 - 0.05), (0.13, d / 2 + 0.24, T1 + 0.36), "paint#1f2a33@0.15"); m.box((-0.05, d / 2 + 0.05, T0 - 0.3), (0.05, d / 2 + 0.14, T1), CHAR); m.lathe([(0.0, 0.0), (0.03, 0.02), (0.0, 0.04)], (0, d / 2 + 0.2, T0 - 0.2), STEEL, 6)
        if trailer:
            for x in (-w * 0.3, w * 0.3): m.beam((x, d * 0.42, -t / 2 + 0.45), (0, -d / 2 - 0.35, -t / 2 + 0.42), 0.07, 0.09, ZINC)
            m.beam((-w / 2 - 0.05, d * 0.18, -t / 2 + 0.36), (w / 2 + 0.05, d * 0.18, -t / 2 + 0.36), 0.07, 0.07, ZINC); [wheel_(m, (x, d * 0.18, -t / 2 + 0.3), 0.3, 0.18) for x in (-w / 2 - 0.02, w / 2 + 0.02)]; m.tube((0, -d / 2 - 0.2, -t / 2), (0, -d / 2 - 0.2, -t / 2 + 0.45), 0.03, STEEL, 6)
    return solid(h, name, F, u, v, z, 1.5, long, 1.1 if trailer else 0.55, storey, "metalSheet", draw=draw, set_=set_)


def waders(m, F, u, v, z, n, seed=1, mats=("canvas#4a5438@0.3", "canvas#5a5344@0.3", "canvas#2f3a3a@0.3")):
    """Chest waders hung by the boots on a rail at the wall."""
    q = random.Random(seed); F.box(m, (u - n * 0.2 - 0.05, v - 0.12, z + 1.95), (u + n * 0.2 + 0.05, v, z + 2.0), PINE)
    for i in range(n):
        x, c = u - n * 0.2 + 0.2 + i * 0.4, mats[i % len(mats)]; [F.box(m, (x + o * 0.09 - 0.07, v - 0.16, z + 1.2), (x + o * 0.09 + 0.07, v - 0.03, z + 1.72), c) for o in (-1, 1)]; [F.box(m, (x + o * 0.09 - 0.065, v - 0.3, z + 1.72), (x + o * 0.09 + 0.065, v - 0.03, z + 1.95), "paint#2a2b28@0.4") for o in (-1, 1)]; F.box(m, (x - 0.19, v - 0.17, z + 0.55), (x + 0.19, v - 0.02, z + 1.2), c)


def net(m, F, u, v, z, high=1.9, hoop=0.22, lean=0.12):
    """A long-handled dip net leaning on the wall at v."""
    a, c = F(u, v - lean - 0.25, z), F(u, v - 0.05, z + high - 2 * hoop); m.tube(a, c, 0.015, PINE, 5, caps=False); ring = [F(u + hoop * math.cos(i * math.pi / 5), v - 0.05, z + high - hoop + hoop * math.sin(i * math.pi / 5)) for i in range(10)]; [m.beam(p, q, 0.015, 0.015, STEEL, caps=False) for p, q in zip(ring, ring[1:] + ring[:1])]; m.face(ring, "canvas#3b5148@0.3", F.way(0, -1)); m.face(ring[::-1], "canvas#3b5148@0.3", F.way(0, 1))
