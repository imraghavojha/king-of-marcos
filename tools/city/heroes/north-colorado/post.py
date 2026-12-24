"""The tube post: an exchange like an organ in the front hall, and its brass pipes under the ceiling through every room of the archive.
Then what makes the rooms round it full: oak panels on the outer walls, a river in the floor, maps drying on lines. All of it is invented."""
from base import *
from stacks import BLUEB, FILES, GREEN, GREYS, INK, PAPERW, RED, XC
import shell

COPPER, OLDB, LEATHER, FELT = "steel#b07a4a@0.25", "steel#93743c@0.35", "canvas#6e3f28@0.3", "canvas#7d2a2a@0.15"
Z, R0 = 3.45, 0.055  # height and thickness of the lines


def rounded(points, r=0.32, n=4):
    """The same way with its corners bent round."""
    out = [points[0]]
    for a, p, c in zip(points, points[1:], points[2:]):
        la, lc = math.dist(a, p), math.dist(p, c); t = min(r, la * 0.45, lc * 0.45); s0, s1 = (tuple(p[i] + (q[i] - p[i]) * t / l for i in range(3)) for q, l in ((a, la), (c, lc)))
        out += [tuple((1 - k / n) ** 2 * s0[i] + 2 * (k / n) * (1 - k / n) * p[i] + (k / n) ** 2 * s1[i] for i in range(3)) for k in range(n + 1)]
    return out + [points[-1]]


def capsule(q, a, c, tone): q.tube(a, c, 0.036, tone, 7); d = [(c[i] - a[i]) / math.dist(a, c) for i in range(3)]; [q.tube(p, tuple(p[i] + d[i] * 0.03 for i in range(3)), 0.046, FELT, 7) for p in (a, tuple(c[i] - d[i] * 0.03 for i in range(3)))]


def pipe(points, tone=BRASS, cage=None, seed=1):
    """A line. Every length hangs on the piece of ceiling above it. `cage` is the straight part that is open, with a capsule stuck in it."""
    way = rounded(points)
    for k, (a, c) in enumerate(zip(way, way[1:])):
        long = math.dist(a, c)
        if long < 1e-4: continue
        n = max(1, round(long / 1.7)); at = lambda t: tuple(a[i] + (c[i] - a[i]) * t for i in range(3))
        for j in range(n):
            p, e = at(j / n), at((j + 1) / n); mid = at((j + 0.5) / n); m = b.above(mid[0], mid[1], G)
            if cage is not None and long > 1.2 and (k + j) % 5 == cage:
                d = tuple((e[i] - p[i]) / math.dist(p, e) for i in range(3)); side = (-d[1], d[0], 0) if abs(d[2]) < 0.5 else (1, 0, 0); up = (0, 0, 1) if abs(d[2]) < 0.5 else (0, 1, 0)
                [m.tube(add(p, add(mul(side, R0 * math.cos(w)), mul(up, R0 * math.sin(w)))), add(e, add(mul(side, R0 * math.cos(w)), mul(up, R0 * math.sin(w)))), 0.007, tone, 4, caps=False) for w in (0.3, 1.35, 2.4, 3.45, 4.5, 5.55)]
                capsule(m, add(p, mul(d, 0.5)), add(p, mul(d, 0.78)), (LEATHER, BLUEB, GREEN)[seed % 3]); [m.tube(add(p, mul(d, o)), add(p, mul(d, o + 0.04)), R0 + 0.012, OLDB, 8) for o in (0.0, math.dist(p, e) - 0.04)]
            else: m.tube(p, e, R0, tone, 8, caps=False)
            if long > 1.2:  # a collar where two lengths meet and the hook it hangs by
                d = tuple((e[i] - p[i]) / math.dist(p, e) for i in range(3)); m.tube(p, add(p, mul(d, 0.05)), R0 + 0.012, OLDB, 8)
                if abs(d[2]) < 0.5: m.tube((mid[0], mid[1], mid[2] + R0), (mid[0], mid[1], C), 0.008, IRON, 3, caps=False)


def station(x, y, face, words, seed=1):
    """Where a line comes down a wall: an oak board, the mouth with its flap, a wire basket, a rack of capsules, a name."""
    m = b.on(x + face[0] * 0.3, y + face[1] * 0.3, G); q = Prop(m, x, y, G, math.atan2(face[0], -face[1])); q.box((-0.3, -0.03, 0.75), (0.3, 0.0, 2.05), OAKY, "y+"); q.box((-0.33, -0.05, 2.05), (0.33, 0.0, 2.1), OAKY, "y+")
    q.lathe([(0.1, 1.28), (0.062, 1.42), (0.062, 1.5)], BRASS, (0, -0.16, 0), 9); q.quad((-0.09, -0.27, 1.25), (0.09, -0.27, 1.25), (0.1, -0.08, 1.3), (-0.1, -0.08, 1.3), OLDB, (0, 0, -1)); [q.box((s_ * 0.075 - 0.01, -0.16, 1.55), (s_ * 0.075 + 0.01, -0.03, 1.6), IRON) for s_ in (-1, 1)]
    [q.beam((-0.2, -0.04 - v, z), (0.2, -0.04 - v, z), 0.012, 0.012, IRON) for v in (0.0, 0.26) for z in (0.86, 1.06)]; [q.beam((u, -0.04, z), (u, -0.3, z), 0.012, 0.012, IRON) for u in (-0.2, 0.2) for z in (0.86, 1.06)]; [q.beam((-0.2 + 0.08 * i, -0.3, 0.86), (-0.2 + 0.08 * i, -0.3, 1.06), 0.007, 0.007, IRON, caps=False) for i in range(6)]; q.quad((-0.2, -0.3, 0.862), (0.2, -0.3, 0.862), (0.2, -0.04, 0.862), (-0.2, -0.04, 0.862), OLDB, (0, 0, 1))
    capsule(q, (-0.14, -0.2, 0.91), (0.12, -0.13, 0.91), (LEATHER, BLUEB, GREEN)[seed % 3]); q.tube((0, -0.16, 1.76), (0, -0.16, 1.9), 0.07, OLDB, 8); q.box((-0.27, -0.25, 1.72), (0.27, -0.235, 1.94), PAPERW); q.text(words, (0, -0.251, 1.79), 0.085, INK, 0.001, fit=0.5); q.lathe([(0.03, 0), (0.028, 0.03), (0, 0.04)], RED, (0.2, -0.05, 1.5), 7)
    return (x + face[0] * 0.16, y + face[1] * 0.16, G + 1.5)


# ---- The exchange: thirteen mouths in a case of oak, as an organ has its pipes, and the lines that leave it like a fan.
OX, OY = 7.4, MY + 0.42
NAMES_ = ("1899", "1939", "1979", "ATTIC", "MAPS", "READERS", "WHISPER", "DEAN", "KITCHEN", "LOST", "THE LUNGS", "TOO LATE", "SORTING")
def mouth(i): return OX + (i - 6) * 0.23
def console(q):  # drawn from the front: the wall is at +y
    w = 1.68; q.box((-w, -0.25, 0), (w, 0.4, 0.86), OAKY, "z- y+"); q.box((-w - 0.04, -0.42, 0.86), (w + 0.04, 0.4, 0.92), OAKY, "y+")
    for s_ in (-1, 1): a, c = sorted((s_ * w, s_ * (w - 0.16))); q.box((a, 0.0, 0.92), (c, 0.4, 3.02), OAKY, "z- y+"); q.box((a - 0.03, -0.04, 2.9), (c + 0.03, 0.4, 3.08), OAKY, "y+"); q.lathe([(0.0, 3.08), (0.09, 3.1), (0.05, 3.16), (0.1, 3.24), (0.05, 3.33), (0, 3.36)], BRASS, (s_ * (w - 0.08), 0.14, 0), 9)
    q.quad((-w + 0.16, 0.3, 0.92), (w - 0.16, 0.3, 0.92), (w - 0.16, 0.3, 2.9), (-w + 0.16, 0.3, 2.9), "canvas#6d2430@0.15", (0, -1, 0)); arc = [(-w + 0.16 + (2 * w - 0.32) * i / 10, 2.62 + 0.3 * abs(i - 5) / 5 * abs(i - 5) / 5) for i in range(11)]
    for (u0, z0), (u1, z1) in zip(arc, arc[1:]): q.quad((u0, 0.02, z0), (u1, 0.02, z1), (u1, 0.02, 3.0), (u0, 0.02, 3.0), OAKY, (0, -1, 0)); q.quad((u0, 0.02, z0), (u1, 0.02, z1), (u1, 0.1, z1), (u0, 0.1, z0), OAKY, (0, 0, -1))
    q.box((-w + 0.16, 0.0, 2.98), (w - 0.16, 0.1, 3.04), OAKY); q.text("POST FOR EVERY ROOM", (0, 0.012, 2.76), 0.15, BRASS, 0.012, fit=1.7)
    q.quad((-w + 0.16, 0.02, 0.92), (w - 0.16, 0.02, 0.92), (w - 0.16, 0.26, 1.16), (-w + 0.16, 0.26, 1.16), OAKY, (0, -1, 1))  # the sloping board with the names
    for i in range(13):  # seen from the front the first line is on the right
        u = -(mouth(i) - OX); p = R.sub(q, u, 0.13, 1.03, 0.0, math.pi / 4); p.box((-0.1, -0.045, 0.0), (0.1, 0.045, 0.012), PAPERW, "z-"); p.m.text(NAMES_[i], p.at((0, -0.02, 0.014)), 0.04, INK, 0.001, right=p.way((1, 0, 0)), up=p.way((0, 1, 0)), fit=0.185); p.lathe([(0.016, 0.0), (0.016, 0.02), (0, 0.03)], (RED, "paint#e0b84a@0!0.9", GREEN)[(i * 5 + 1) % 3], (0, 0.085, 0), 6)
        v = u; q.box((v - 0.105, -0.262, 0.42), (v + 0.105, -0.25, 0.8), PINE, "y+")  # pigeon holes with what is waiting
        q.box((v - 0.09, -0.264, 0.44), (v + 0.09, -0.262, 0.78), INK, "y+"); [q.tube((v - 0.04 + 0.08 * (k % 2), -0.262, 0.5 + 0.075 * k), (v - 0.04 + 0.08 * (k % 2), -0.3, 0.5 + 0.075 * k), 0.036, (LEATHER, BLUEB, GREEN, FELT)[(i + k) % 4], 7) for k in range((i * 7) % 5)]
    openpage = [((-0.5, -0.3), (-0.2, -0.1)), ((-0.19, -0.3), (0.11, -0.1))]; [q.box((*a, 0.92), (*c, 0.945), PAPERW, "z-") for a, c in openpage]; [q.box((-0.47 + 0.31 * k, -0.27 + 0.025 * j, 0.945), (-0.25 + 0.31 * k, -0.263 + 0.025 * j, 0.946), "paint#6f6a60@0.1", "z-") for k in range(2) for j in range(6)]
    for u in (-1.25, 0.85): q.lathe([(0.09, 0.92), (0.07, 0.94), (0.012, 0.95), (0.012, 1.3)], BRASS, (u, -0.2, 0), 9); q.box((u - 0.17, -0.31, 1.3), (u + 0.17, -0.13, 1.36), "paint#2f6b4a@0.1!0.25"); q.quad((u - 0.16, -0.3, 1.299), (u + 0.16, -0.3, 1.299), (u + 0.16, -0.14, 1.299), (u - 0.16, -0.14, 1.299), "paint#ffe9bd@0!0.9", (0, 0, -1))
    [capsule(q, (0.3 + 0.02 * k, -0.33 + 0.1 * k, 0.957), (0.6 + 0.03 * k, -0.3 + 0.08 * k, 0.957), (LEATHER, GREEN)[k]) for k in range(2)]; q.lathe([(0.05, 0.92), (0.045, 0.97), (0, 0.99)], BRASS, (1.35, -0.25, 0), 9); R.papers(q, -0.85, -0.2, 0.92, 7, 3, 0.16, 0.12)
solid("exchange", OX, OY, G, 3.4, 0.82, 3.1, console, math.pi, build="woodPost"); R.swivel(prop(7.5, OY + 1.05, G, 0.25), "canvas#6d2430@0.2"); [lamp_light(OX + o, OY + 0.35, 1.7, "hall", 230, 3.6) for o in (-1.05, 1.05)]; lamp_light(OX, OY + 1.1, 3.1, "hall", 420, 5)
W_, S_ = 4.05, -1  # lines run to the west beside each other, then each turns off to its room
ends = {0: station(XC[3], Y0, (0, 1), "1979 TO 2014", 1), 1: station(XC[2], Y0, (0, 1), "1939 TO 1974", 2), 2: station(XC[1], Y0, (0, 1), "1899 TO 1934", 3), 3: station(XC[0], Y0, (0, 1), "NOT YET 1899", 4), 4: station(-9.35, HY + 0.2, (0, 1), "MAPS", 5), 5: station(-3.5, NN - 0.4, (0, -1), "READERS", 6), 6: station(2.75, HY + 0.2, (0, 1), "WHISPER HERE", 7),
        7: station(7.1, Y1, (0, -1), "THE DEAN", 8), 8: station(10.17, Y1, (0, -1), "KITCHEN. COLD", 9), 9: station(X1, 2.55, (-1, 0), "LOST", 10), 12: station(11.85, Y0, (0, 1), "SORTING", 11)}
lanes = {0: -1.05, 1: -0.6, 2: -0.15, 3: 0.3, 4: 0.6, 5: 1.4, 6: 2.0}
for i in range(13):
    x = mouth(i); top = (x, OY + 0.02, Z); foot = (x, OY + 0.02, 1.62 + 0.035 * abs(i - 6)); m = b.above(x, OY, G); m.lathe([(0.1, foot[2] - 0.12), (0.066, foot[2]), (R0 + 0.012, foot[2] + 0.02), (R0 + 0.012, foot[2] + 0.07)], (x, foot[1], 0), OLDB, 10); tone = (BRASS, COPPER)[i in (2, 7, 11)]
    if i in lanes:
        e = ends[i]; y = lanes[i]; way = [foot, top, (min(x - 0.3, 5.6 + 0.12 * i), y, Z), (e[0], y, Z), (e[0], e[1], Z), e]
    elif i in (7, 8, 9): e = ends[i]; way = [foot, top, (e[0], e[1], Z), e]
    elif i == 12: e = ends[12]; way = [foot, top, (9.6, -1.0, Z), (e[0], -1.0, Z), (e[0], e[1], Z), e]
    else: k = 12.2 if i == 11 else 12.9; way = [foot, top, (9.9 - 0.3 * (i == 11), -0.55 + 0.4 * (i == 10), Z), (k, -0.55 + 0.4 * (i == 10), Z), (k, MY - 0.62, Z), (k, MY - 0.62, 1.9)]
    pipe(way, tone, cage=i % 3 if i in (0, 2, 5, 9, 11, 12) else None, seed=i)
for i, (x, y, along) in enumerate([(HX + 0.1, v, 0) for v in lanes.values()] + [(ends[4][0], HY + 0.1, 1), (ends[5][0], HY + 0.1, 1), (ends[6][0], HY + 0.1, 1), (11.85, MY, 1), (12.2, MY, 1), (12.9, MY, 1)]):  # a ring on both sides of every wall a line goes through
    t = 0.14; m = b.above(x + (0 if along else 0.3), y + (0.3 if along else 0), G); m.tube((x - (0 if along else t), y - (t if along else 0), Z), (x + (0 if along else t), y + (t if along else 0), Z), R0 + 0.035, OLDB, 10)

# ---- The lungs: the blower that breathes for all of it, behind the wall in receiving.
def lungs(q):
    q.box((-1.05, -0.5, 0), (1.05, 0.5, 0.12), CONC, "z-"); n = 18; r = 0.52; c = (-0.3, 0.62 + 0.12)
    for v in (-0.2, 0.24): q.face([(c[0] + r * math.cos(TAU * i / n), v, c[1] + r * math.sin(TAU * i / n)) for i in range(n)], GREEN, (0, v, 0))
    for i in range(n):
        a, e = TAU * i / n, TAU * (i + 1) / n; q.face([(c[0] + r * math.cos(t), v, c[1] + r * math.sin(t)) for t, v in ((a, -0.2), (e, -0.2), (e, 0.24), (a, 0.24))], GREEN, (math.cos((a + e) / 2), 0, math.sin((a + e) / 2)))
        if i % 3 == 0: q.tube((c[0] + 0.45 * math.cos(a), -0.2, c[1] + 0.45 * math.sin(a)), (c[0] + 0.45 * math.cos(a), -0.225, c[1] + 0.45 * math.sin(a)), 0.022, OLDB, 6)
    q.ring((c[0], -0.24, c[1]), 0.22, 0.03, IRON, (0, 1, 0), 14, 4); [q.beam((c[0] - 0.2 + 0.08 * k, -0.24, c[1] - 0.14), (c[0] - 0.2 + 0.08 * k, -0.24, c[1] + 0.14), 0.012, 0.012, IRON, caps=False) for k in range(6)]; q.box((-0.72, -0.22, 0.12), (0.12, 0.26, 0.24), IRON, "z-")
    q.tube((0.42, 0.02, 0.55), (0.95, 0.02, 0.55), 0.24, "paint#5f6a72@0.35", 12); q.box((0.44, -0.2, 0.12), (0.93, 0.24, 0.34), IRON, "z-"); [q.tube((0.5 + 0.09 * k, 0.02, 0.55), (0.52 + 0.09 * k, 0.02, 0.55), 0.255, IRON, 12) for k in range(5)]; q.tube((0.2, 0.02, 0.55), (0.42, 0.02, 0.55), 0.045, STEEL, 7); q.lathe([(0.17, 1.1), (0.17, 1.35), (0.11, 1.5), (0.075, 1.62)], GREEN, (0.35, 0.12, 0), 11); q.lathe([(0.17, 1.1), (0.17, 1.35), (0.11, 1.5), (0.075, 1.62)], GREEN, (-0.35, 0.12, 0), 11); q.box((-0.55, -0.05, 1.0), (0.55, 0.3, 1.14), GREEN)
    for k, u in enumerate((-0.12, 0.12)): q.tube((u, -0.07, 1.36), (u, -0.02, 1.36), 0.085, BRASS, 12); q.tube((u, -0.073, 1.36), (u, -0.07, 1.36), 0.072, PAPERW, 12); q.beam((u, -0.076, 1.36), (u + 0.045 * (1 - 2 * k), -0.076, 1.4), 0.008, 0.004, RED, up=(0, 1, 0), caps=False)
    q.box((-0.2, -0.045, 1.14), (0.2, 0.0, 1.46), OAKY); q.box((0.4, -0.206, 0.86), (0.98, -0.2, 1.08), PAPERW); q.text("THE LUNGS", (0.69, -0.207, 0.98), 0.07, INK, 0.001, fit=0.5); q.text("DO NOT HOLD YOUR BREATH", (0.69, -0.207, 0.9), 0.034, INK, 0.001, fit=0.54); [q.beam((u, -0.19, 0.12), (u, -0.19, 1.08), 0.02, 0.02, IRON) for u in (0.42, 0.96)]
solid("lungs", 12.55, MY - 0.66, G, 2.1, 1.0, 1.62, lungs, 0.0, build="metalSheet")
def train(q):  # a trolley with the post of three weeks
    q.box((-0.85, -0.42, 0.22), (0.85, 0.42, 0.27), PINE); [q.tube((u, v - 0.02, 0.1), (u, v + 0.02, 0.1), 0.1, INK, 9) for u in (-0.65, 0.65) for v in (-0.36, 0.36)]; [q.beam((s_ * 0.83, v, 0.27), (s_ * 0.83, v, 1.15), 0.03, 0.03, IRON) for s_ in (-1, 1) for v in (-0.38, 0.38)]; [q.beam((s_ * 0.83, -0.38, z), (s_ * 0.83, 0.38, z), 0.025, 0.025, IRON) for s_ in (-1, 1) for z in (0.7, 1.15)]; r = Dice(15)
    for k in range(3):
        u = -0.78
        while u < 0.6: w = r(0.24, 0.46); hh = r(0.2, 0.3); p = R.sub(q, u + w / 2, r(-0.06, 0.06), 0.27 + 0.29 * k, r(-0.09, 0.09)); d = r(0.26, 0.36); p.box((-w / 2, -d, 0), (w / 2, d, hh), r.pick(("canvas#b9a37c@0.3", "canvas#a8895f@0.3", "canvas#cbb993@0.25", "canvas#8f9a8e@0.3")), "z-"); p.box((-0.012, -d - 0.004, 0), (0.012, d + 0.004, hh + 0.004), "canvas#e3d9bd@0.2", "z-"); p.box((-w * 0.36, -d - 0.004, hh * 0.4), (-0.03, -d, hh * 0.8), PAPERW, "y+"); u += w + 0.02
solid("train.0", 8.95, -3.95, G, 1.7, 0.85, 1.2, train, 0.12, build="woodPost"); b.cork(8.0, MY - 0.08, G, (0, -1), 1.5, 1.0, 13)
for a, c in (((X1 - 0.1, -3.6), (11.0, -3.75)), ((X1 - 0.1, -6.35), (11.2, -6.2))): s_ = 4; [b.on(a[0] + (c[0] - a[0]) * (i + 0.5) / s_, a[1], G).beam((a[0] + (c[0] - a[0]) * i / s_, a[1] + (c[1] - a[1]) * i / s_, G + 0.003), (a[0] + (c[0] - a[0]) * (i + 0.86) / s_, a[1] + (c[1] - a[1]) * (i + 0.86) / s_, G + 0.003), 0.09, 0.004, "paint#d9a92f@0.45", up=(0, 0, 1), caps=False) for i in range(s_)]

# ---- The front hall: the river in the floor, a table for request slips, stools.
def river(t): return (15.2 - 10.3 * t, 1.55 + 0.75 * math.sin(t * 9.2 + 0.5) - 0.9 * t + 0.3 * math.sin(t * 21))
N_ = 46
for i in range(N_):
    a, c = river(i / N_), river((i + 1) / N_); m = b.on((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, G)
    def edge(t, o): p, q_ = river(max(t - 0.01, 0)), river(min(t + 0.01, 1)); l = math.dist(p, q_); r_ = river(t); w = (0.2 + 0.16 * t + 0.04 * math.sin(t * 31)) * o; return (r_[0] - (q_[1] - p[1]) / l * w, r_[1] + (q_[0] - p[0]) / l * w, G + 0.004)
    m.face([edge(i / N_, -1), edge((i + 1) / N_, -1), edge((i + 1) / N_, 1), edge(i / N_, 1)], "tileFloor#2f6079@0.2", (0, 0, 1)); m.face([edge(i / N_, -0.35), edge((i + 1) / N_, -0.35), edge((i + 1) / N_, 0.3), edge(i / N_, 0.3)], "tileFloor#4b8398@0.2", (0, 0, 1)) if i % 4 else None
    [m.beam(edge(i / N_, o), edge((i + 1) / N_, o), 0.022, 0.006, BRASS, up=(0, 0, 1), caps=False) for o in (-1, 1)]
for t, words, o in ((0.08, "HERE IT SPRINGS", 1), (0.36, "HERE IT FLOODS", -1), (0.63, "HERE IT IS OFTEN LATE", 1), (0.9, "THE SEA. NOT SHOWN", -1)): p = river(t); m = b.on(*p, G); m.lathe([(0.05, G + 0.004), (0.05, G + 0.009), (0, G + 0.009)], (p[0], p[1] + o * 0.42, 0), BRASS, 10); m.text(words, (p[0], p[1] + o * 0.42 - 0.17, G + 0.004), 0.075, BRASS, 0.001, right=(-1, 0, 0), up=(0, -1, 0), fit=1.5)
for low, high in (((HX + 0.35, MY + 0.2), (X1 - 0.2, MY + 0.32)), ((HX + 0.35, Y1 - 0.32), (X1 - 0.2, Y1 - 0.2))): n = 4; [b.on(low[0] + (high[0] - low[0]) * (i + 0.5) / n, low[1], G).quad((low[0] + (high[0] - low[0]) * i / n, low[1], G + 0.003), (low[0] + (high[0] - low[0]) * (i + 1) / n, low[1], G + 0.003), (low[0] + (high[0] - low[0]) * (i + 1) / n, high[1], G + 0.003), (low[0] + (high[0] - low[0]) * i / n, high[1], G + 0.003), "tileFloor#6a2a30@0.25", (0, 0, 1)) for i in range(n)]
def slips(q):
    q.box((-1.2, -0.42, 0.98), (1.2, 0.42, 1.04), OAKY); [q.box((s_ * 1.02 - 0.07, -0.32, 0), (s_ * 1.02 + 0.07, 0.32, 0.98), OAKY, "z- z+") for s_ in (-1, 1)]; q.box((-0.95, -0.03, 0.3), (0.95, 0.03, 0.42), OAKY); q.box((-1.1, -0.09, 1.04), (1.1, 0.09, 1.2), OAKY, "z-")
    for i in range(6): u = -0.9 + 0.36 * i; q.box((u - 0.12, -0.092, 1.07), (u + 0.12, -0.09, 1.17), INK, "y+"); R.papers(q, u, -0.25 if i % 2 else 0.26, 1.04, 3, i, 0.14, 0.1); q.tube((u + 0.13, -0.2, 1.045), (u + 0.02, -0.33, 1.045), 0.005, (RED, BLUEB, IRON)[i % 3], 4, caps=False)
    q.lathe([(0.1, 1.2), (0.03, 1.23), (0.03, 1.5), (0.0, 1.5)], BRASS, sides=9); q.box((-0.24, -0.02, 1.42), (0.24, 0.02, 1.62), PAPERW); [q.text(w, (0, -0.022, z), 0.045, INK, 0.001, fit=0.44) for w, z in (("ONE SLIP, ONE WISH", 1.54), ("NO WISHES BEFORE 1899", 1.46))]
solid("slips", 11.7, 1.55, G, 2.4, 0.84, 1.2, slips, 0.0, build="woodPost"); [R.stool(prop(x, y, G), 0.7) for x, y in ((13.3, 1.75), (10.05, 1.8))]
b.clock(HX + 0.22, 2.5, G, (1, 0), 2.6, 0.24)

# ---- Oak panels along the outer walls, below the windows and between them.
HIGH = 1.1
for run, f in walls.facades.items():
    for p in [q for q in kit.panels if q.name.startswith(f.name + ".") and q.kind == "wall"]:
        c, w = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1], p.props["size"][0]; mid = p.center[2]; s0, s1 = max(c - w / 2, 0.4 if f.mitre0 > 0 else 0), min(c + w / 2, f.length - (0.4 if f.mitre1 > 0 else 0)); hole = p.props.get("opening"); parts = [(s0, s1, G + HIGH)]
        if hole:
            a, z0, e = c + hole[0], mid + hole[1], c + hole[2]
            if z0 < G + 0.2: parts = [(s0, a - 0.02, G + HIGH), (e + 0.02, s1, G + HIGH)]
            elif z0 < G + HIGH + 0.1: parts = [(s0, a, G + HIGH), (a, e, z0 - 0.05), (e, s1, G + HIGH)]
        m = f.mesh(p, True); y = -0.4
        for u, v, top in parts:
            if v - u < 0.06: continue
            m.box((u, y - 0.02, G), (v, y, top), OAKY, "x- x+ y+ z- z+"); m.box((u, y - 0.055, top), (v, y, top + 0.05), OAKY, "x- x+ y+"); m.box((u, y - 0.035, G), (v, y, G + 0.16), "planks#5d422b@0.25", "x- x+ y+ z-"); n = max(1, round((v - u) / 0.62)); g = (v - u) / n
            if v - u > 0.3: [m.box((u + g * i + 0.05, y - 0.034, G + 0.22), (u + g * (i + 1) - 0.05, y - 0.02, top - 0.07), "planks#8b6843@0.2", "y+") for i in range(n)]

# ---- Readers: a rug, two sofas in the light, papers on poles. Maps: washed sheets drying on lines over the table.
def rug(x, y, w, d, tone, rim): m = b.on(x, y, G); m.box((x - w / 2, y - d / 2, G), (x + w / 2, y + d / 2, G + 0.012), rim, "z-"); m.quad(*[(x + a * (w / 2 - 0.14), y + c * (d / 2 - 0.14), G + 0.013) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], tone, (0, 0, 1)); [m.face([(x + u + 0.16 * a, y + 0.24 * c, G + 0.0135) for a, c in ((-1, 0), (0, -1), (1, 0), (0, 1))], rim, (0, 0, 1)) for u in [-w / 2 + 0.5 + 0.5 * i for i in range(int((w - 0.7) / 0.5) + 1)]]
rug(-1.35, 9.6, 2.3, 3.0, "carpet#6d2a30@0.2", "carpet#2f3f52@0.2"); solid("sofa", 3.03, 8.5, G, 1.9, 0.85, 0.8, lambda q: R.sofa(q, 1.9, "canvas#6d2430@0.25"), -math.pi / 2, build="woodPost")
def poles(q): [q.box((s_ * 0.62 - 0.03, -0.2, 0), (s_ * 0.62 + 0.03, 0.2, 1.3), OAKY, "z-") for s_ in (-1, 1)]; [(q.beam((-0.7, v, z), (0.7, v, z), 0.025, 0.025, PINE), q.sheet([(-0.5, v, z), (0.5, v, z), (0.5, v - 0.03, z - 0.34), (-0.5, v - 0.03, z - 0.34)], PAPERW, (0, -1, 0)), [q.box((-0.46 + 0.32 * i, v - 0.034, z - 0.3), (-0.2 + 0.32 * i, v - 0.031, z - 0.06), "paint#b9b3a2@0.1", "y+") for i in range(3)]) for z, v in ((1.24, 0.1), (0.98, -0.02), (0.72, -0.14))]
solid("poles", XA + 0.75, 9.3, G, 1.4, 0.5, 1.3, poles, math.pi / 2, build="woodPost")
for j, (y, off) in enumerate(((6.35, 0.0), (8.75, 0.5))):
    z = 3.05; ends_ = (X0 + 0.02, XA + 0.24); nn = 6; [b.above((ends_[0] + ends_[1]) / 2, y, G).tube((ends_[0] + (ends_[1] - ends_[0]) * i / nn, y, z - 0.1 * math.sin(math.pi * i / nn)), (ends_[0] + (ends_[1] - ends_[0]) * (i + 1) / nn, y, z - 0.1 * math.sin(math.pi * (i + 1) / nn)), 0.006, IRON, 3, caps=False) for i in range(nn)]
    for i in range(5):
        x = X0 + 1.0 + off + 1.25 * i; m = b.above(x, y, G); w, hh = (0.5, 0.62) if (i + j) % 2 else (0.42, 0.5); t = z - 0.08; tone = ("paint#ddd0ab@0.2", "paint#d8d6c4@0.2", "paint#c9d3cf@0.2")[(i + 2 * j) % 3]; q = Prop(m, x, y, 0, 0.0); q.sheet([(-w, 0, t), (w, 0, t), (w, 0.05 * (-1) ** i, t - hh), (-w, 0.03, t - hh)], tone, (0, -1, 0)); [q.box((u - 0.012, -0.012, t - 0.03), (u + 0.012, 0.012, t + 0.05), PINE) for u in (-w + 0.08, w - 0.08)]
        for s_ in (-1, 1):
            line = [(-w * 0.85 + 1.7 * w * k / 6, s_ * 0.012 + 0.012, t - hh * (0.5 + 0.3 * math.sin(k * 1.1 + i * 2 + j))) for k in range(7)]; [q.beam(a, c, 0.014, 0.003, "paint#3f6f8a@0.1", up=(0, 1, 0), caps=False) for a, c in zip(line, line[1:])]; [q.quad((u - 0.06, s_ * 0.012 + 0.012, v), (u + 0.06, s_ * 0.012 + 0.012, v), (u + 0.06, s_ * 0.012 + 0.012, v + 0.07), (u - 0.06, s_ * 0.012 + 0.012, v + 0.07), RED if k else "paint#7f9a6a@0.1", (0, s_, 0)) for k, (u, v) in enumerate(((-0.2, t - 0.2), (0.25, t - hh + 0.1)))]
def relief(q):  # the valley in plaster, five times too steep
    q.box((-1.25, -0.45, 0.74), (1.25, 0.45, 0.8), OAKY); [q.box((a * 1.16 - 0.05, c * 0.37 - 0.05, 0), (a * 1.16 + 0.05, c * 0.37 + 0.05, 0.74), OAKY, "z- z+") for a in (-1, 1) for c in (-1, 1)]; nx, ny = 34, 13
    bed = lambda u: 0.13 * math.sin(u * 3.1) + 0.05 * math.sin(u * 8)
    def high(u, v): d = abs(v - bed(u)); return 0.82 + min(0.3, 0.75 * max(d - 0.035, 0) ** 1.25) * (0.75 + 0.25 * math.sin(u * 6 + v * 5)) + 0.02 * math.sin(u * 17 + v * 11) * min(d * 6, 1)
    at = lambda i, j: (-1.19 + 2.38 * i / nx, -0.39 + 0.78 * j / ny, high(-1.19 + 2.38 * i / nx, -0.39 + 0.78 * j / ny))
    for i in range(nx):
        for j in range(ny):
            a, c, d, e = at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1); z = (a[2] + c[2] + d[2] + e[2]) / 4; wet = abs((a[1] + e[1]) / 2 - bed((a[0] + c[0]) / 2)) < 0.04; tone = "paint#3f6f8a@0.1" if wet else "paint#7f8f5e@0.2" if z < 0.89 else "paint#a99a6a@0.2" if z < 0.98 else "paint#c9b98e@0.2"
            for t in ((a, c, d), (a, d, e)): u, v = [t[1][k] - t[0][k] for k in range(3)], [t[2][k] - t[0][k] for k in range(3)]; n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); l = math.hypot(*n); q.face(list(t), tone, tuple(k / l for k in n))
    for j, y in ((0, -0.39), (ny, 0.39)): [q.quad((at(i, j)[0], y, 0.8), (at(i + 1, j)[0], y, 0.8), at(i + 1, j), at(i, j), "plaster#d8d0ba@0.2", (0, y, 0)) for i in range(nx)]
    for i, x in ((0, -1.19), (nx, 1.19)): [q.quad((x, at(i, j)[1], 0.8), (x, at(i, j + 1)[1], 0.8), at(i, j + 1), at(i, j), "plaster#d8d0ba@0.2", (x, 0, 0)) for j in range(ny)]
    for u, v in ((-0.8, -0.2), (-0.15, 0.24), (0.35, -0.16), (0.85, 0.25)): z = high(u, v); q.tube((u, v, z), (u, v, z + 0.13), 0.004, IRON, 4, caps=False); q.sheet([(u, v, z + 0.13), (u + 0.07, v, z + 0.11), (u, v, z + 0.085)], RED, (0, -1, 0))
    q.box((-0.5, -0.462, 0.6), (0.5, -0.45, 0.73), PAPERW); q.text("HILLS FIVE TIMES TOO HIGH, AS TOLD", (0, -0.463, 0.645), 0.045, INK, 0.001, fit=0.94)
solid("relief", -11.0, 9.62, G, 2.5, 0.9, 1.15, relief, 0.0, build="woodPost")
RX, RY, RR = -12.4, 5.55, 0.95; rose = b.on(RX, RY, G); disc = lambda r, z, tone: rose.face([(RX + r * math.cos(TAU * i / 32), RY + r * math.sin(TAU * i / 32), G + z) for i in range(32)], tone, (0, 0, 1)); disc(RR, 0.003, "tileFloor#2f3f52@0.2"); disc(RR - 0.07, 0.0045, "tileFloor#cfc6ad@0.2")
for i in range(8):  # a rose of the winds in the floor, turned to the real north
    a = TAU * i / 8 + math.pi / 2 - kit.info["yaw"]; r = 0.84 if i % 2 == 0 else 0.55; tip = (RX + r * math.cos(a), RY + r * math.sin(a), G + 0.006)
    for s_ in (-1, 1): e = a + s_ * TAU / 16; rose.face([(RX, RY, G + 0.006), tip, (RX + 0.2 * math.cos(e), RY + 0.2 * math.sin(e), G + 0.006)], ("tileFloor#6a2a30@0.2" if i == 0 else "tileFloor#2f5f73@0.2") if s_ > 0 else "tileFloor#9a8a5f@0.2", (0, 0, 1))
