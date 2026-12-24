"""Paint and wear on the decks: bays, arrows, words, columns in the colour of the car park with their corners rubbed off, tyre marks, oil, cracks, drains, puddles, leaves."""
from core import *

LINE, WORN = "paint#cfcdc2@0.45", "concrete#b3afa4@0.4"
STAIN, RUBBER, SEAL, WATER, LIME, RAW = "concrete#6b675d@0.6", "concrete#6f6b61@0.45", "slate#2f3031@0.2", "granite#34393a@0", "concrete#c9c5b8@0.2", "concrete#a8a396@0.35"
LEAVES = ("canvas#7a5a2c@0.4", "canvas#8b6a30@0.4", "canvas#5f4523@0.4")
H = {"stain": 0.004, "rubber": 0.007, "line": 0.011, "water": 0.015}


def flat(G, k, pts, material, lift=0.011, shown=None):
    """A flat piece of paint over deck k or its ramp, given by points on the plan."""
    c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)); q = G.surface(k, *c); shown = k == len(G.Z) - 1 if shown is None else shown
    q.mesh(shown).face([(x, y, q.z(x, y) + lift) for x, y in pts], material, (0, 0, 1))


def bar(G, k, a, b, w=0.1, material=LINE, lift=0.011):
    """A painted line, cut where it passes from one piece of deck to the next so that it breaks with them."""
    l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1] * w / 2, d[0] * w / 2); cuts = {0.0, l}
    for axis, marks in ((0, G.cuts_x()), (1, G.cuts_y())):
        if abs(d[axis]) > 1e-3: cuts |= {t for v in marks if 0.05 < (t := (v - a[axis]) / d[axis]) < l - 0.05}
    c = sorted(cuts)
    for s, t in zip(c, c[1:]): p, q = (a[0] + d[0] * s, a[1] + d[1] * s), (a[0] + d[0] * t, a[1] + d[1] * t); flat(G, k, [(p[0] + n[0], p[1] + n[1]), (p[0] - n[0], p[1] - n[1]), (q[0] - n[0], q[1] - n[1]), (q[0] + n[0], q[1] + n[1])], material, lift)


def bays(G, k, line, side, a, b, wide=2.6, deep=5.1, stops=True, gone=0.16, free=(), along="y"):
    """A row of parking bays with their heads on a line: x = `line` (bays follow each other along y from a to b), or y = `line` with along="x".
    `side` is where the bays lie. Returns their middles. `free` are stretches without bays."""
    P = (lambda u, v: (u, v)) if along == "y" else (lambda u, v: (v, u))
    n = max(1, round((b - a) / wide)); w = (b - a) / n; out = []; blocked = lambda v: any(c - 0.05 <= v <= d + 0.05 for c, d in free); key = (G.label, k, line, side)
    for i in range(n + 1):
        v = a + w * i
        if (blocked(v - 0.3) or i == 0) and (blocked(v + 0.3) or i == n): continue
        r = roll(*key, i, "line")
        if r < gone * 0.35: continue  # worn away
        far = deep * (0.55 + r) if r < gone else deep; bar(G, k, P(line + side * 0.25, v), P(line + side * far, v), 0.1, WORN if r > 0.86 else LINE)
    for i in range(n):
        v = a + w * (i + 0.5)
        if blocked(v): continue
        out.append(P(line + side * (deep / 2 + 0.25), v)); r = roll(*key, i, "stop")
        if stops and r > 0.12:  # a concrete stop at the head of the bay, some of them knocked askew
            u0 = line + side * 0.72; q = G.surface(k, *P(u0, v)); m = q.mesh(k == len(G.Z) - 1); t = (r - 0.5) * (0.9 if r > 0.9 else 0.06); c, s = math.cos(t), math.sin(t); f = lambda e, o, h: (lambda x, y: (x, y, q.z(x, y) + h))(*P(u0 + e * 0.85 * s + o * 0.085 * c, v + e * 0.85 * c - o * 0.085 * s))
            for o in (-1, 1): m.face([f(-1, o, 0), f(1, o, 0), f(1, o * 0.6, 0.12), f(-1, o * 0.6, 0.12)], RAW, (*P(o * c, -o * s), 0.3))
            m.face([f(-1, -0.6, 0.12), f(1, -0.6, 0.12), f(1, 0.6, 0.12), f(-1, 0.6, 0.12)], G.colour if r > 0.3 else RAW, (0, 0, 1)); [m.face([f(e, -1, 0), f(e, 1, 0), f(e, 0.6, 0.12), f(e, -0.6, 0.12)], RAW, (*P(e * s, e * c), 0)) for e in (-1, 1)]
        if roll(*key, i, "oil") < 0.34: blot(G, k, *P(line + side * (1.6 + 1.6 * roll(i, k, "u")), v + 0.5 * (roll(i, k, "v") - 0.5)), 0.22 + 0.4 * roll(i, k, "r"), STAIN, H["stain"], 9, i + k)
    return out


def hatch(G, k, x0, y0, x1, y1, step=0.9, material=None):
    """Slanted lines in a box: nobody may stand here."""
    m = material or YELLOW; bar(G, k, (x0, y0), (x1, y0), 0.1, m); bar(G, k, (x1, y0), (x1, y1), 0.1, m); bar(G, k, (x1, y1), (x0, y1), 0.1, m); bar(G, k, (x0, y1), (x0, y0), 0.1, m); t = step
    while t < (x1 - x0) + (y1 - y0) - 0.2:
        a = (x0 + min(t, x1 - x0), y0 + max(0, t - (x1 - x0))); b = (x0 + max(0, t - (y1 - y0)), y0 + min(t, y1 - y0)); bar(G, k, a, b, 0.09, m); t += step


def blot(G, k, x, y, r, material, lift, n=11, seed=0, stretch=1.0, turn=0.0):
    c, s = math.cos(turn), math.sin(turn); pts = []
    for i in range(n): a = 2 * math.pi * i / n; e = r * (0.82 + 0.3 * roll(G.label, "blot", seed, round(x, 1), round(y, 1), i)); u, v = e * math.cos(a) * stretch, e * math.sin(a); pts.append((x + u * c - v * s, y + u * s + v * c))
    q = G.surface(k, x, y); x0, y0, x1, y1 = q.rect; q.mesh(k == len(G.Z) - 1).face([(min(max(a, x0), x1), min(max(b, y0), y1), q.z(min(max(a, x0), x1), min(max(b, y0), y1)) + lift) for a, b in hull(pts)], material, (0, 0, 1))


def hull(p):
    """The convex outline of some points."""
    p = sorted({(round(a, 3), round(b, 3)) for a, b in p})
    def run(q):
        o = []
        for v in q:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (v[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (v[0] - o[-2][0]) <= 0: o.pop()
            o.append(v)
        return o
    a, b = run(p), run(p[::-1]); return a[:-1] + b[:-1]


def arrow(G, k, x, y, way, kind="ahead", size=1.0):
    """`way` in degrees, 90 points along +y. 'ahead', 'left', 'right'."""
    a = math.radians(way - 90); c, s = math.cos(a) * size, math.sin(a) * size; put = lambda ring: flat(G, k, [(x + u * c - v * s, y + u * s + v * c) for u, v in ring], LINE)
    if kind == "ahead": put([(-0.09, -1.5), (0.09, -1.5), (0.09, 0.55), (-0.09, 0.55)]); put([(-0.36, 0.5), (0.36, 0.5), (0.0, 1.5)])
    else:
        t = 1 if kind == "right" else -1; put([(-0.09, -1.5), (0.09, -1.5), (0.09, 0.3), (-0.09, 0.3)]); put([(-0.09, 0.3), (0.09, 0.3), (t * 0.5, 0.75), (t * 0.5, 0.95)] if t > 0 else [(0.09, 0.3), (-0.09, 0.3), (t * 0.5, 0.75), (t * 0.5, 0.95)]); put([(t * 0.45, 0.5), (t * 0.45, 1.2), (t * 1.2, 0.85)])


def words(G, k, x, y, text, high=0.7, way=90, fit=4.0):
    """Stencilled on the floor, to be read by a driver who goes that way."""
    q = G.surface(k, x, y); a = math.radians(way - 90); r, u = (math.cos(a), math.sin(a), 0), (-math.sin(a), math.cos(a)); d = 0.5; slope = q.z(x + u[0] * d, y + u[1] * d) - q.z(x, y); side = q.z(x + r[0] * d, y + r[1] * d) - q.z(x, y); n = math.hypot(d, slope); e = math.hypot(d, side)
    q.mesh(k == len(G.Z) - 1).text(text, (x, y, q.z(x, y)), high, LINE, 0.011, right=(r[0] * d / e, r[1] * d / e, side / e), up=(u[0] * d / n, u[1] * d / n, slope / n), fit=fit)


def tyres(G, k, pts, w=0.2, apart=1.5, material=RUBBER):
    """Two dark tracks along a line of points."""
    for s in (-1, 1):
        side = []
        for i, p in enumerate(pts): a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; l = math.dist(a, b); side.append((p[0] - (b[1] - a[1]) / l * apart / 2 * s, p[1] + (b[0] - a[0]) / l * apart / 2 * s, -(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2))
        for i, (p, q) in enumerate(zip(side, side[1:])):
            if roll(G.label, "tyre", k, i, s, round(p[0], 1)) > 0.12: flat(G, k, [(p[0] + p[2], p[1] + p[3]), (p[0] - p[2], p[1] - p[3]), (q[0] - q[2], q[1] - q[3]), (q[0] + q[2], q[1] + q[3])], material, H["rubber"])


def turn(cx, cy, r, a0, a1, n=8): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def crack(G, k, a, b, seed=0, sealed=True, n=9):
    """A crack across the deck, painted over with tar, or white with lime where water comes through."""
    pts = [(a[0] + (b[0] - a[0]) * i / n + (roll(seed, i, "cx") - 0.5) * 0.4, a[1] + (b[1] - a[1]) * i / n + (roll(seed, i, "cy") - 0.5) * 0.4) for i in range(n + 1)]
    for p, q in zip(pts, pts[1:]): l = math.dist(p, q); w = 0.035 if sealed else 0.05; u = (-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w); flat(G, k, [(p[0] + u[0], p[1] + u[1]), (p[0] - u[0], p[1] - u[1]), (q[0] - u[0], q[1] - u[1]), (q[0] + u[0], q[1] + u[1])], SEAL if sealed else LIME, H["stain"])


def leak(G, k, x, y, seed=0):
    """Water comes through the deck over k: lime hangs under it, a pale ring and a puddle lie below."""
    from parts import above
    q = above(G, k, x, y)
    if not q: return
    m = q.mesh(); z = q.z(x, y) - SLAB; pts = [(x + (0.3 + 0.35 * roll(seed, i)) * math.cos(i * 0.8), y + (0.25 + 0.3 * roll(i, seed)) * math.sin(i * 0.8)) for i in range(8)]; m.face([(a, b, z - 0.004) for a, b in hull(pts)], LIME, (0, 0, -1))
    for i in range(6): a, b, l = x + 0.5 * (roll(seed, i, "sx") - 0.5), y + 0.5 * (roll(seed, i, "sy") - 0.5), 0.05 + 0.13 * roll(seed, i, "sl"); m.tube((a, b, z), (a, b, z - l), 0.012, LIME, 4, 0.004, False)
    blot(G, k, x, y, 0.75, LIME, H["stain"], 10, seed); blot(G, k, x + 0.1, y - 0.05, 0.5, WATER, H["water"], 10, seed + 1, 1.3)


def drain(G, k, x, y, r=0.16):
    q = G.surface(k, x, y); m = q.mesh(k == len(G.Z) - 1); z = q.z(x, y); ring = [(x + r * math.cos(math.pi * i / 5), y + r * math.sin(math.pi * i / 5)) for i in range(10)]; m.face([(a, b, q.z(a, b) + 0.005) for a, b in ring], BLACK, (0, 0, 1))
    for i in range(-2, 3): l = math.sqrt(max(0, r * r - (i * 0.055) ** 2)); m.quad((x - l, y + i * 0.055 - 0.012, z + 0.012), (x + l, y + i * 0.055 - 0.012, z + 0.012), (x + l, y + i * 0.055 + 0.012, z + 0.012), (x - l, y + i * 0.055 + 0.012, z + 0.012), GALV, (0, 0, 1))
    blot(G, k, x + 0.2, y + 0.1, r * 2.6, STAIN, 0.003, 9, int(x * 10))


def grate(G, k, x0, x1, y, w=0.3):
    """A drain across the lane at the foot of a ramp."""
    q = G.surface(k, (x0 + x1) / 2, y)
    for i in range(round((x1 - x0) / 1.0)):
        a, b = x0 + i * 1.0, min(x1, x0 + i + 1.0); q = G.surface(k, (a + b) / 2, y); m = q.mesh(False); z = q.z((a + b) / 2, y); m.quad((a, y - w / 2, z + 0.004), (b, y - w / 2, z + 0.004), (b, y + w / 2, z + 0.004), (a, y + w / 2, z + 0.004), BLACK, (0, 0, 1))
        for j in range(8): u = a + (b - a) * (j + 0.5) / 8; m.quad((u - 0.022, y - w / 2, z + 0.012), (u + 0.022, y - w / 2, z + 0.012), (u + 0.022, y + w / 2, z + 0.012), (u - 0.022, y + w / 2, z + 0.012), GALV, (0, 0, 1))


def pipe(G, k, x, y, r=0.06, material="paint#6a6d6b@0.4", side=(1, 0)):
    """A drain pipe down a column, with its stain on the floor."""
    c = min((p for p in G.columns if p.at[0] == k), key=lambda p: math.dist(p.at[1:3], (x, y))); w, d = c.at[3], c.at[4]; px, py = c.at[1] + side[0] * (w / 2 + r + 0.02), c.at[2] + side[1] * (d / 2 + r + 0.02); m = c.mesh((0, 0, 0), True); z0, z1 = G.Z[k], c.center[2] + c.props["size"][1] / 2; m.tube((px, py, z0 + 0.02), (px, py, z1), r, material, 7, caps=False)
    for h in (0.5, 2.0): m.tube((px, py, z0 + h), (px, py, z0 + h + 0.09), r + 0.018, material, 7)


def columns(G, letters="ABCDEFGHJKLM", names=True):
    """Bands in the colour of the car park, corners rubbed down to the concrete, black rubber at bumper height, and where you stand: 3 C 5."""
    for p in G.columns:
        k, x, y, w, d = p.at
        if w < 0.45: continue
        m, o_ = p.mesh((0, 0, 0), True), p.mesh((0, 0, 0)); z = round(G.surface(k, x, y).z(x, y), 4); r = lambda *a: roll(G.label, k, round(x, 1), round(y, 1), *a); hi = 1.32
        if p.center[2] + p.props["size"][1] / 2 < z + 1.9: continue  # it ends under a ramp
        for sx, sy, ax in ((1, 0, d), (-1, 0, d), (0, 1, w), (0, -1, w)):  # the band, short of the corners
            e = 0.003; n = (sx, sy, 0); t = (-sy, sx); half = ax / 2; o = (x + sx * (w / 2 + e), y + sy * (d / 2 + e)); at = lambda u, h: (o[0] + t[0] * u, o[1] + t[1] * u, z + h); f = lambda u0, u1, h0, h1, mat, m=m, at=at, n=n: m.face([at(u0, h0), at(u1, h0), at(u1, h1), at(u0, h1)], mat, n)
            cut = 0.05 + 0.03 * r("cut", sx, sy); f(-half + cut, half - cut, 0.1, hi, G.colour, o_)
            for s in (-1, 1):  # corners: whole paint high up, bare lower down where doors and bumpers touch
                bare = r("bare", sx, sy, s) * 0.5 + 0.35; a, b = sorted((s * (half - cut), s * half)); f(a, b, bare + 0.12, hi, G.colour); f(a, b, 0.0, bare * 0.55, YELLOW if r("y", s) > 0.6 else G.colour)
            q = r("rub", sx, sy)
            if q > 0.45: u = (q - 0.72) * ax; f(max(-half, u - 0.16), min(half, u + 0.16), 0.42 + 0.12 * q, 0.5 + 0.16 * q, RUBBER, at=lambda u, h, at=at, n=n: tuple(v + n[i] * 0.002 for i, v in enumerate(at(u, h))))
        if names:
            i = min(range(len(G.xs)), key=lambda i: abs(G.xs[i] - x)); j = min(range(len(G.ys)), key=lambda j: abs(G.ys[j] - y)); tag = f"{k + 1}{letters[i]}{j + 1}"
            for s in (1, -1): m.text(tag, (x, y + s * (d / 2 + 0.002), z + 1.62), 0.2, G.colour, 0.004, right=(-s, 0, 0), fit=w)


def drift(G, k, x, y, r=0.8, n=16, seed=0):
    """Leaves blown into a corner."""
    for i in range(n):
        a, b, t = x + r * (roll(seed, i, "lx") - 0.5) * 2, y + r * (roll(seed, i, "ly") - 0.5) * 2, 6.28 * roll(seed, i, "lt"); s = 0.05 + 0.04 * roll(seed, i, "ls"); c, e = s * math.cos(t), s * math.sin(t); q = G.surface(k, a, b)
        if q.gap(a, b) > 0: continue
        z = q.z(a, b) + 0.012 + 0.02 * roll(seed, i, "lz"); q.mesh(k == len(G.Z) - 1).face([(a - c, b - e, z), (a + e * 0.5, b - c * 0.5, z + 0.012), (a + c, b + e, z), (a - e * 0.5, b + c * 0.5, z + 0.006)], LEAVES[i % 3], (0, 0, 1))


def paper(G, k, x, y, n=6, r=1.2, seed=0, mats=("paint#d9d4c4@0.3", "paint#cfc9b6@0.35", "paint#b9a27a@0.3")):
    """Tickets and paper on the floor."""
    for i in range(n):
        a, b, t = x + r * (roll(seed, i, "px") - 0.5) * 2, y + r * (roll(seed, i, "py") - 0.5) * 2, 3.1 * roll(seed, i, "pt"); w, h = (0.03, 0.045) if i % 3 else (0.1, 0.14); c, s = math.cos(t), math.sin(t); q = G.surface(k, a, b)
        if q.gap(a, b) <= 0: q.mesh(k == len(G.Z) - 1).face([(a + u * c - v * s, b + u * s + v * c, q.z(a, b) + 0.014) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))], mats[i % 3], (0, 0, 1))
