"""The Quad between the buildings: paving, flights, walls, statues, furniture, and the army's camp.
python3 tools/city/heroes/quad-grounds/model.py

x runs up the walk toward Old Main, y points north, z is up from -10.3. ground.json holds the surveyed hill
(quad-kit/ground.ts), so everything sits on it. Bench and bin places come from the university's own space map.
Sets: `wall`, `camp`, `engines`, `horses`. Each can be hidden on its own when the area is freed.
"""

import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "quad-kit"))
from heraldry import standard  # noqa: E402
from kit import NAMES, Kit, add, mul  # noqa: E402
from statues import PAVERS, disc, ring  # noqa: E402
from street import BLACK, BRICKWALL, CAPSTONE, CONCRETE, Street  # noqa: E402

AGG, SEAL, JOINT = "gravelRoof#c9b9a0@0.3", "paint#5b2230@0.4", "concreteWorn#6f6455@0.7"
IVY, MULCH = "gravelRoof#46532f@0.5", "gravelRoof#5a4636@0.6"
kit = Kit(HERE); s = Street(kit); G = json.loads((HERE / "ground.json").read_text())


def H(x, y):
    u, v = (x - G["x0"]) / G["step"], (y - G["y0"]) / G["step"]; i, j = int(u), int(v); a, b = u - i, v - j; r = G["rows"]
    i, j = max(0, min(i, len(r[0]) - 2)), max(0, min(j, len(r) - 2))
    return (r[j][i] * (1 - a) + r[j][i + 1] * a) * (1 - b) + (r[j + 1][i] * (1 - a) + r[j + 1][i + 1] * a) * b


def L(x, z):
    (ox, _, oz), yaw = kit.info["origin"], kit.info["yaw"]; c, n = math.cos(yaw), math.sin(yaw)
    return ((x - ox) * c - (z - oz) * n, -((x - ox) * n + (z - oz) * c))


def top(x, y0, y1): return max(H(x, y0 + (y1 - y0) * t / 6) for t in range(7)) + 0.05


def walk(x0, x1, y0, y1, step=4.0, z0=None, z1=None, bands=3, lanes=3):
    """Exposed aggregate in saw-cut panels that follow the hill, with brick bands across and pale kerbs."""
    n = max(1, round((x1 - x0) / step)); xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]; zs = [top(x, y0, y1) for x in xs]
    if z0 is not None: zs[0] = z0
    if z1 is not None: zs[-1] = z1
    for i in range(n):
        a, b, za, zb = xs[i], xs[i + 1], zs[i], zs[i + 1]; run = b - a; long = math.hypot(run, zb - za); tilt = math.atan2(zb - za, run); w = (y1 - y0) / lanes
        for k in range(lanes):
            c = ((a + b) / 2, y0 + w * (k + 0.5), (za + zb) / 2); nrm = (-math.sin(tilt), 0, math.cos(tilt))
            deep = 0.3 if c[2] < 0.55 else c[2] - 0.2  # on the hill the panel reaches down to where the building's own ground is
            p = kit.panel(s.name("walk"), "floor", "slab", add(c, mul(nrm, -deep / 2)), math.pi / 2, tilt, (w, long, deep), 0); m = p.mesh(c)
            band = bands and i % (bands + 1) == 0; e = 0.3; lo, hi = -long / 2, long / 2; end = hi - (0.64 if band else 0)
            m.quad((-w / 2, lo, 0), (w / 2, lo, 0), (w / 2, end, 0), (-w / 2, end, 0), AGG, (0, 0, 1))
            for t in (1 / 3, 2 / 3, 1):  # saw cuts, about 1.3 m apart
                v = lo + (end - lo) * t; m.quad((-w / 2, v - 0.016, 0.003), (w / 2, v - 0.016, 0.003), (w / 2, v, 0.003), (-w / 2, v, 0.003), JOINT, (0, 0, 1))
                if t < 1: u = -w / 2 + w * t; m.quad((u - 0.008, lo, 0.003), (u + 0.008, lo, 0.003), (u + 0.008, end, 0.003), (u - 0.008, end, 0.003), JOINT, (0, 0, 1))
            if band:  # a band of real bricks: on end, two courses lying, on end
                m.quad((-w / 2, end, 0), (w / 2, end, 0), (w / 2, hi, 0), (-w / 2, hi, 0), JOINT, (0, 0, 1)); q = 0.004
                for r, (v0, v1, wide, shift) in enumerate(((end + 0.01, end + 0.21, 0.106, 0.0), (end + 0.21, end + 0.315, 0.212, 0.0), (end + 0.315, end + 0.42, 0.212, 0.5), (end + 0.42, hi - 0.01, 0.106, 0.0))):
                    for j in range(-1, round(w / wide) + 1):
                        u0, u1 = max(-w / 2, -w / 2 + (j + shift) * wide), min(w / 2, -w / 2 + (j + shift + 1) * wide)
                        if u1 - u0 > 0.02: m.quad((u0 + q, v0 + q, 0.004), (u1 - q, v0 + q, 0.004), (u1 - q, v1 - q, 0.004), (u0 + q, v1 - q, 0.004), PAVERS[(j * 7 + r * 3 + i + k * 2 + (j * j) % 3) % 5], (0, 0, 1))
            for side, on in ((-1, k == lanes - 1), (1, k == 0)):
                if not on: continue
                u = side * w / 2; m.quad((u - side * e, lo, 0.006), (u, lo, 0.006), (u, hi, 0.006), (u - side * e, hi, 0.006), CONCRETE, (0, 0, 1)); v = u + side * 0.03; m.quad((u, lo, 0.006), (u, hi, 0.006), (v, hi, -0.03), (v, lo, -0.03), CONCRETE, (side, 0, 1)); m.quad((v, lo, -0.03), (v, hi, -0.03), (v, hi, -0.45), (v, lo, -0.45), CONCRETE, (side, 0, 0))
    return zs


def bed(x0, x1, y0, y1, level, kerbs="NSEW", high=0.13, tufts=1.1):
    """A planting bed round tree trunks: kerb, mulch and liriope, so that no root has to come up through paving."""
    n = max(1, round((x1 - x0) / 3.6)); xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
    for i in range(n):
        a, b = xs[i], xs[i + 1]; za, zb = level(a) + high, level(b) + high; run = b - a; long = math.hypot(run, zb - za); tilt = math.atan2(zb - za, run); w = y1 - y0; c = ((a + b) / 2, (y0 + y1) / 2, (za + zb) / 2)
        deep = 0.45 if c[2] < 0.7 else c[2] - 0.2; p = kit.panel(s.name("bed"), "floor", "slab", add(c, mul((-math.sin(tilt), 0, math.cos(tilt)), -deep / 2)), math.pi / 2, tilt, (w, long, deep), 0, surface="dirt"); m = p.mesh(c); h, g = long / 2, 0.15
        m.quad((-w / 2, -h, -0.035), (w / 2, -h, -0.035), (w / 2, h, -0.035), (-w / 2, h, -0.035), MULCH, (0, 0, 1))
        for on, lo, hi in (("N" in kerbs, (-w / 2, -h), (-w / 2 + g, h)), ("S" in kerbs, (w / 2 - g, -h), (w / 2, h)), ("W" in kerbs and i == 0, (-w / 2, -h), (w / 2, -h + g)), ("E" in kerbs and i == n - 1, (-w / 2, h - g), (w / 2, h))):
            if on: m.box((*lo, -0.5), (*hi, 0.0), CONCRETE, "z-")
        for j in range(round(w * long * tufts)):  # liriope stays green all winter
            t = (i * 131 + j * 977 + round(x0) * 17) % 9973; u, v = -w / 2 + 0.3 + (t * 0.61803 % 1) * (w - 0.6), -h + 0.3 + (t * 0.75488 % 1) * (long - 0.6)
            if TRUNK(c[0] + v, c[1] - u): continue
            for q in range(7):
                e = q * 2.4 + t; r = 0.16 + 0.06 * (q % 3); tip = (u + r * math.cos(e), v + r * math.sin(e), 0.13 + 0.05 * (q % 2)); o = (-math.sin(e) * 0.014, math.cos(e) * 0.014, 0); f = (u + 0.03 * math.cos(e), v + 0.03 * math.sin(e), -0.035)
                for side in (1, -1): m.face([add(f, o), add(f, mul(o, -1)), tip], "paint#4b5f31@0.2" if q % 3 else "paint#5d7040@0.2", (-math.cos(e) * 0.7 * side, -math.sin(e) * 0.7 * side, 0.7 * side))


# Trunks as the vegetation places them, in these axes.
TREES = ((-97.4, -7.7), (-65.0, -5.0), (-40.9, -2.7), (-8.7, -5.3), (-4.4, -3.4), (16.3, -5.2), (32.0, -4.8), (46.3, -3.6), (60.8, -3.3), (67.0, -14.4), (81.8, -8.7), (93.2, -8.9))
TRUNK = lambda x, y: any(math.hypot(x - a, y - b) < 0.75 for a, b in TREES)
GAP = 53.5  # Comal's porch
ZP = 0.0  # the level of the stallions' plaza, set by paving()


def paving():
    global ZP
    # Low, wide middle of the Quad, under the big oaks.
    run = {}
    def lay(x0, x1, y0, y1, **k):
        zs = walk(x0, x1, y0, y1, **k); run.update({x0 + (x1 - x0) * i / (len(zs) - 1): z for i, z in enumerate(zs)})
    def level(x):
        ks = sorted(run); a = max([k for k in ks if k <= x + 1e-6], default=ks[0]); b = min([k for k in ks if k >= x - 1e-6], default=ks[-1]); return run[a] + (run[b] - run[a]) * ((x - a) / (b - a) if b > a else 0)
    lay(-80, 10.0, -14.9, -3.6); lay(10.0, 62.4, -12.8, -6.2, z0=top(10.0, -14.9, -3.6), z1=0.84); wz = walk(-100.2, -80, -25.5, -6.5, lanes=5, bands=0)
    sx = L(-305, 35)[0]; f = (sx + 100.2) / 20.2 * (len(wz) - 1); ZP = wz[int(f)] + (wz[int(f) + 1] - wz[int(f)]) * (f - int(f))
    # Beds hold every tree that stands in or beside the walk. The gap leads to Comal's porch.
    bed(-67.6, -62.4, -6.9, -2.9, level); bed(-11.4, -1.6, -6.8, -2.4, level); bed(10.0, GAP - 2.2, -6.2, -2.6, level, "SNEW"); bed(GAP + 2.2, 62.4, -6.2, -2.6, level, "SNEW"); walk(GAP - 2.2, GAP + 2.2, -6.2, -2.4, z0=level(GAP - 2.2), z1=level(GAP + 2.2), bands=0, lanes=1)
    bed(-99.0, -95.8, -9.3, -6.1, lambda x: wz[0]); bed(66.0, 68.4, -15.7, -13.3, lambda x: 1.62)
    # LBJ circle: a flight up from the west, a level plaza, then twin flights either side of a stepped planter.
    P = 1.62
    s.steps((62.4, -8.6, 0.84), (64.2, -8.6, P), 10.8, 5, "concrete#b7ab95@0.55", "concrete#a89c88@0.6")
    s.pad(64.2, -16.0, 80.0, 0.4, P, 1.1, AGG, CONCRETE, cut=4.1)
    cx, cy = L(-140.5, 6.6); m = min((p for p in kit.panels if p.name.startswith("pad") and p.kind == "floor"), key=lambda p: math.dist(p.center[:2], (cx, cy))).mesh((0, 0, 0))
    disc(m, cx, cy, P + 0.006, 3.6, "brickRed#86604f@0.4", 40); [ring(m, (cx, cy), r, r + 0.21, P + 0.010, seed=i) for i, r in enumerate((3.39, 2.2, 1.0))]
    for k, (y0, y1) in enumerate(((-13.6, -10.0), (-6.4, -2.8))):
        s.steps((80.0, (y0 + y1) / 2, P), (83.6, (y0 + y1) / 2, 3.18), y1 - y0, 10, "concrete#b7ab95@0.55", "concrete#a89c88@0.6")
        for y in (y0 + 0.12, y1 - 0.12): s.pipe_rail((80.0, y, P), (83.6, y, 3.18), 1.8, 0.95)
    for i in range(3): s.block(80.0 + i * 1.2, -9.7, 81.2 + i * 1.2 + (0.0 if i < 2 else 0.1), -6.7, 0.6, P + 0.55 + i * 0.5, BRICKWALL, top=IVY, build="brick")
    walk(83.6, 94.0, -13.4, -3.0, z0=3.18, z1=3.98); bed(91.6, 93.7, -10.0, -7.8, lambda x: 3.18 + (x - 83.6) * 0.8 / 10.4, high=0.22); s.steps((94.0, -8.2, 3.98), (95.2, -8.2, 4.44), 10.0, 3, "concrete#b7ab95@0.5"); walk(95.2, 108.6, -13.0, -3.4, z0=4.44)
    a = top(108.6, -13, -3.4); s.steps((108.6, -8.2, a), (109.8, -8.2, a + 0.46), 9.6, 3, "concrete#b7ab95@0.5"); walk(109.8, 150.0, -12.4, -4.0, z0=a + 0.46)
    b = top(150.0, -12.4, -4.0); e = max(top(152.0, -12.4, -4.0), b + 0.46); s.steps((150.0, -8.2, b), (151.4, -8.2, e), 8.4, 4, "concrete#b7ab95@0.5"); walk(151.4, 158.6, -12.6, -3.6, z0=e, bands=0)
    # Brick walls with pale caps that step up beside the flights, and the long one by the accessible ramp to Flowers.
    for y, x0, x1 in ((-14.1, 80.0, 93.6), (-2.3, 80.0, 93.6)): s.wall([(x0, y), (x0 + 4, y), (x1, y)], [0.3, 0.3, 0.3], [P + 1.05, 4.05, H(x1, y) + 1.0], 0.34, BRICKWALL, CAPSTONE, build="brick", step=3.0)
    s.wall([(61.6, -14.4), (65.4, -14.4), (65.4, -19.6)], [-0.4] * 3, [P + 1.1, P + 1.1, P + 0.9], 0.34, BRICKWALL, CAPSTONE, build="brick"); s.wall([(60.8, -17.2), (64.4, -17.2)], [-0.4] * 2, [1.45, 1.75], 0.34, BRICKWALL, CAPSTONE, build="brick")
    s.wall([(62.4, -2.8), (64.6, -2.8), (64.6, 1.0)], [-0.2] * 3, [P + 0.75] * 3, 0.34, BRICKWALL, CAPSTONE, build="brick")
    q = s.block(79.2, -16.6, 80.0, -14.9, 0.6, P + 1.0, BRICKWALL, top=CAPSTONE, build="brick"); m = q.mesh(); m.quad((-0.406, -0.45, -0.1), (-0.406, 0.45, -0.1), (-0.406, 0.45, 0.6), (-0.406, -0.45, 0.6), "steel#4a3a24@0.3", (-1, 0, 0))
    # West of the stallions: two flights between Derrick and Evans, up to the foot of the broad flight that belongs to Alkek.
    z = [top(-100.2, -24, -17)]; marks = ((-103.4, -106.0), (-109.6, -112.2)); x = -100.2; w0, w1 = -24.4, -17.0; goal = 4.93; rise = (goal - z[0]) / 2
    for a_, b_ in marks:
        walk(a_, x, w0, w1, z0=z[-1] + 0.02, z1=z[-1], bands=0, lanes=2); n = max(3, round(rise / 0.155)); s.steps((a_, (w0 + w1) / 2, z[-1] + 0.02), (b_, (w0 + w1) / 2, z[-1] + rise), w1 - w0, n, "concrete#b7ab95@0.5", "concrete#a89c88@0.6")
        for y in (w0 + 0.1, (w0 + w1) / 2 - 1.2, (w0 + w1) / 2 + 1.2, w1 - 0.1): s.pipe_rail((a_, y, z[-1]), (b_, y, z[-1] + rise), 1.7, 0.95)
        for y in (w0 - 0.25, w1 + 0.25): s.wall([(a_ + 0.6, y), (b_ - 0.6, y)], [min(0.3, z[-1] - 0.6)] * 2, [z[-1] + 0.95, z[-1] + rise + 0.95], 0.34, BRICKWALL, CAPSTONE, build="brick")
        z.append(z[-1] + rise); x = b_
    walk(-115.85, x, w0, w1, z0=goal, z1=z[-1], bands=0, lanes=2); kit.place("The walk", "Top of the west flights", (-114, -21, z[-1]), "Alkek's own broad flight starts here")
    # Seal covers.
    for i, x in enumerate((-66, -31, 2, 37, 58)):
        p = min((p for p in kit.panels if p.name.startswith("walk")), key=lambda p: math.dist(p.center[:2], (x, -6 - i % 3 * 2))); m = p.mesh(p.center, False, "seal"); disc(m, 0, 0, p.props["size"][2] / 2 + 0.008, 0.45, SEAL, 18); disc(m, 0, 0, p.props["size"][2] / 2 + 0.010, 0.36, "paint#6d3340@0.4", 18, 0.30)


def levels():
    """Where the statues stand, for the models that carry them."""
    out = {"yaw": kit.info["yaw"]}
    for name, x, z, h in (("stallions", -305, 35, ZP), ("student", -140.5, 6.6, 1.62), ("bobcat", -213, -10, None)):
        p = L(x, z); out[name] = kit.world((*p, H(*p) if h is None else h))
    (HERE / "levels.json").write_text(json.dumps(out) + "\n")


def furniture():
    at = lambda px, py: L(-258.6 + (px - 447) / 11.17, 8.7 + (py - 745) / 11.17)
    for px, py in ((343, 801), (438, 789), (583, 788), (756, 804), (843, 795), (1105, 770), (1210, 752), (1122, 807), (1187, 797), (1347, 733), (1404, 775), (1463, 767), (1500, 761), (1482, 721), (1543, 712)):
        x, y = at(px, py); lo, hi = (-14.9, -3.6) if x < 10 else (-12.8, -6.2); y = hi - 0.6 if y > -8 else lo + 0.6; s.bench(x, y, top(x, y - 0.4, y + 0.4) - 0.03, math.pi if y < -8 else 0.0)
    for px, py in ((378, 797), (406, 793), (632, 779), (724, 808), (787, 799), (814, 797), (1136, 766), (1155, 802), (1433, 770), (1513, 714), (1571, 703)): x, y = at(px, py); lo, hi = (-14.9, -3.6) if x < 10 else (-12.8, -6.2); y = hi - 0.6 if y > -8 else lo + 0.6; s.bin(x, y, top(x, y, y) - 0.03)
    for i in range(6): x = -4.5 + i * 2.6; s.bollard(x, 2.0, H(x, 2.0))
    # The terrain already lights the walk in pairs; these fill the student circle and the west flights.
    for x, y in ((57.6, -1.7), (90, -1.4), (104, -14.6), (-97, -16.6), (-107.8, -16.3)): s.lamp(x, y, H(x, y), 2 if x > 50 else 1, 1, circuit="walk")  # one flag each: a pair said the same words side by side
    # Brick planter before the History building, iron rails along the beds.
    x, y = L(-237, 13.0); r = 2.1; z = H(x, y); s.wall([(x + r * math.cos(math.pi / 3 * k), y + r * math.sin(math.pi / 3 * k)) for k in range(7)], z - 0.6, z + 0.62, 0.3, BRICKWALL, CAPSTONE, build="brick", step=3); s.pad(x - 1.4, y - 1.5, x + 1.4, y + 1.5, z + 0.42, 0.9, MULCH, MULCH)
    for (x0, y0), (x1, y1) in (((-14.5, 0.2), (-3.0, 0.2)), ((-12.0, -15.8), (-30.0, -15.8)), ((12, -16.0), (26.0, -16.0))):
        n = round(abs(x1 - x0) / 3.0)
        for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; s.pipe_rail((a, y0, H(a, y0)), (b, y1, H(b, y1)), 1.5, 0.95, picket=True)
    # Round raised bed on Old Main's west plaza, with its winter pansies.
    x, y = L(-53.0, -6.0); z = H(x, y); s.wall([(x + 4.5 * math.cos(math.pi / 8 * k), y + 4.5 * math.sin(math.pi / 8 * k)) for k in range(17)], z - 0.8, z + 0.42, 0.42, "concrete#c9bda6@0.45", None, step=3); p = s.pad(x - 3.1, y - 3.1, x + 3.1, y + 3.1, z + 0.30, 0.9, MULCH, MULCH, cut=7)[0]; m = p.mesh((x, y, z + 0.30), False, "bed")
    disc(m, 0, 0, 0.004, 4.3, MULCH, 24)
    for i in range(190):  # winter pansies: a low tuft of leaves and four or five open faces
        a, r = i * 2.39996, 4.05 * math.sqrt((i + 0.5) / 190); u, v = r * math.cos(a), r * math.sin(a); t = i * 37 % 97; tint = (("paint#e2bd2f@0.05", "paint#7d4a16@0.05"), ("paint#e8d04c@0.05", "paint#4b2a5e@0.05"), ("paint#5a3478@0.05", "paint#e0b93a@0.05"))[0 if (i * 7) % 10 < 6 else 1 if (i * 7) % 10 < 8 else 2]
        for q in range(5): e = q * 1.2566 + t; m.face([(u, v, 0.09), (u + 0.17 * math.cos(e), v + 0.17 * math.sin(e), 0.035), (u + 0.17 * math.cos(e + 0.9), v + 0.17 * math.sin(e + 0.9), 0.03)], "paint#465a2b@0.2" if q % 2 else "paint#55692f@0.2", (0, 0, 1))
        for q in range(4 + i % 2):
            e = q * 2.4 + t; c = (u + 0.095 * math.cos(e), v + 0.095 * math.sin(e), 0.115 + 0.02 * (q % 3)); n = (0.45 * math.cos(e), 0.45 * math.sin(e), 0.9); side = (-math.sin(e), math.cos(e), 0); up = (-0.9 * math.cos(e), -0.9 * math.sin(e), 0.45); w = 0.034
            m.face([add(c, add(mul(side, w * math.cos(k * 1.2566 + 0.3)), mul(up, w * math.sin(k * 1.2566 + 0.3)))) for k in range(5)], tint[0], n); d = add(c, mul(n, 0.003)); m.face([add(d, mul(side, -0.013)), add(d, mul(side, 0.013)), add(d, mul(up, -0.016))], tint[1], n)
    # Bike racks: steel waves near Flowers and Evans.
    for k, (x, y, t) in enumerate(((26.5, -20.5, 0.0), (-64.0, -24.5, 0.0))):
        z = max(H(x - 2, y), H(x + 2, y)) + 0.02
        def rack(m, w, d, h):
            pts = [(-w / 2 + w * i / 24, 0, -h / 2 + (0.06 if i in (0, 24) else 0.45 + 0.42 * math.cos(math.pi * i / 2.4))) for i in range(25)]
            for a, b in zip(pts, pts[1:]): m.tube(a, b, 0.03, "steel#5d6064@0.3", 6, caps=False)
        s.block(x - 2.2, y - 0.1, x + 2.2, y + 0.1, z, z + 0.9, BLACK, build="railing", kind="rail", draw=rack); kit.place("Street furniture", f"Bike rack {k + 1}", (x, y - 1.2, z), "horses tied here while the camp stands")
    # The maroon letters by the lower walk, one of them changed.
    x, y = L(-179, 84.5); z = H(x, y) if y > G["y0"] else -2.1; s.block(x - 3.7, y - 0.6, x + 3.7, y + 0.6, z - 0.2, z + 0.35, CONCRETE, top="concrete#cfc4ae@0.4"); p = kit.panel("letters", "parapet", "concrete", (x, y, z + 1.25), 0, 0, (6.6, 1.8, 0.5), 0, supports=f"block.{s.count}"); m = p.mesh((x, y, z + 0.35))
    m.text(NAMES["TXST"], (0, 0.24, 0.0), 1.8, "paint#5b2230@0.2", 0.0, right=(-1, 0, 0), fit=7.2, solid=0.48)


TIMBER, ROPE, STEELY, HAY = "lumber#7d6243@0.6", "canvas#a08a5c@0.4", "steel#5a5c5f@0.5", "gravelRoof#b89c55@0.4"


TURNED = []


def logs(p, origin, stakes):
    """Logs that stand. hero.ts lays the grain along a part's own x wherever a face looks sideways, so standing logs were ringed like a cake.
    They are drawn lying along x in a part of their own, and stand_up() turns that part upright: the same faces in the same places."""
    m = p.mesh(origin, tag="logs"); TURNED.append((p, m))
    for x, y, z, h in stakes: stake(m, x, y, z, h)


def boards(p, origin, parts):
    """The same for posts and boards that stand: (low, high, material, sides left out), given upright as everywhere else."""
    m = p.mesh(origin, tag="logs"); TURNED.append((p, m)); lies = {"x-": "z-", "x+": "z+", "y-": "y+", "y+": "y-", "z-": "x-", "z+": "x+"}
    for (x0, y0, z0), (x1, y1, z1), wood, skip in parts: m.box((z0, -y1, x0), (z1, -y0, x1), wood, " ".join(lies[k] for k in skip.split()))


def stake(m, x, y, z, h, r=0.13, point=0.35):
    """A pointed log, lying along x. hero.ts mirrors the picture between two kinds of faces; one that has a corner in each would be smeared, so it is cut there."""
    turn = lambda i: (0.0, math.cos(2 * math.pi * i / 7), math.sin(2 * math.pi * i / 7)); at = lambda up, n, q: (up, -y + n[1] * q, x + n[2] * q); mix = lambda n, o, t: tuple(i + (j - i) * t for i, j in zip(n, o))
    for i in range(7):
        n, o = turn(i), turn(i + 1); parts = [(n, o)]
        for k in (1, -1):
            g, e = n[1] + k * n[2], o[1] + k * o[2]; c = mix(n, o, g / (g - e)) if g * e < 0 else None
            if c and c[1] < 0 < k * c[2]: parts = [(n, c), (c, o)]
        for f, l in parts:
            steep = abs(f[1] + l[1]) > abs(f[2] + l[2]); lit = [(0, q[1] * (1 if steep else 0.999), q[2] * (0.999 if steep else 1)) if len(parts) > 1 and q is parts[0][1] else q for q in (f, l)]
            for z0, z1, r0, r1, wood in ((z - 0.4, z + h - point, r, r * 0.92, TIMBER), (z + h - point, z + h, r * 0.92, 0.01, "lumber#c2a06c@0.3")):
                m.face([at(z0, f, r0), at(z0, l, r0), at(z1, l, r1), at(z1, f, r1)], wood, add(f, l), [lit[0], lit[1], lit[1], lit[0]])


def stand_up():
    """The kit only moves its parts. This turns those of logs() upright, in the file it has just written."""
    names = {f"{p.name}:{list(p.meshes.values()).index(m)}" for p, m in TURNED}; out = HERE / "model.glb"; data = out.read_bytes()
    size = int.from_bytes(data[12:16], "little"); doc = json.loads(data[20:20 + size]); rest = data[20 + size:]; found = [n for n in doc["nodes"] if n.get("name") in names]
    assert len(found) == len(names), "a part of the palisade is missing"
    for n in found: n["rotation"] = [math.sqrt(0.5), math.sqrt(0.5), 0, 0]  # x goes up
    text = json.dumps(doc, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4)
    out.write_bytes(data[:8] + (20 + len(text) + len(rest)).to_bytes(4, "little") + len(text).to_bytes(4, "little") + b"JSON" + text + rest)


def timber_wall():
    """A log palisade and gate from Derrick to Evans, just above the stallions, with a fighting step behind it."""
    S = "wall"; X = -104.9; z = top(X, -31, -16) - 0.05; tall = 3.9
    def fence(y0, y1):
        n = max(1, round((y1 - y0) / 2.2))
        for i in range(n):
            a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; g = H(X, (a + b) / 2)
            def draw(m, w, d, h, a=a, b=b, g=g):
                for zz in (-h / 2 + 1.0, h / 2 - 0.9): m.box((-w / 2, -0.24, zz - 0.09), (w / 2, -0.12, zz + 0.09), TIMBER)
            c = (a + b) / 2; w, h = b - a, z + tall - g + 0.1; k = round(w / 0.27); p = s.block(X - (b - a) / 2, c - 0.14, X + (b - a) / 2, c + 0.14, g - 0.1, z + tall, TIMBER, kind="wall", build="woodPost", turn=math.pi / 2, set_=S, draw=draw)
            logs(p, (X, c, (g - 0.1 + z + tall) / 2), [(-w / 2 + w * (j + 0.5) / k, (j * 37 % 5 - 2) * 0.012, -h / 2, h - (j * 53 % 7) * 0.05) for j in range(k)])
    GATE = (-22.6, -18.8); fence(-31.6, GATE[0] - 0.5); fence(GATE[1] + 0.5, -15.9)
    zg = top(X, *GATE)
    for y in (GATE[0] - 0.25, GATE[1] + 0.25):  # gate towers' posts
        p = s.block(X - 0.25, y - 0.25, X + 0.25, y + 0.25, zg - 0.2, zg + 5.2, TIMBER, kind="column", build="woodPost", set_=S, draw=lambda m, w, d, h: (m.lathe([(0.34, h / 2), (0.0, h / 2 + 0.5)], (0, 0, 0), "lumber#5f4a33@0.6", 4),))
        boards(p, (X, y, zg + 2.5), [((-0.22, -0.22, -3.0), (0.22, 0.22, 2.7), TIMBER, "z-")])
    beam = kit.panel("gate.beam", "parapet", "woodPost", (X, sum(GATE) / 2, zg + 4.4), math.pi / 2, 0, (4.6, 0.4, 0.4), 1, set=S, supports=f"block.{s.count - 1},block.{s.count}"); beam.mesh().box((-2.3, -0.2, -0.2), (2.3, 0.2, 0.2), TIMBER)
    for k, (y, d) in enumerate(((GATE[0], 1), (GATE[1], -1))):  # two leaves, swung back so that a player can pass
        a = math.radians(68) * d; w = 1.85; c = (X - 0.5 * w * math.sin(abs(a)), y + d * 0.5 * w * math.cos(a), zg + 1.85)
        p = kit.panel(f"gate.leaf{k}", "door", "woodDoor", c, math.atan2(d * math.cos(a), -math.sin(abs(a))), 0, (w, 3.6, 0.16), 0, set=S, supports=f"block.{s.count - 1 + k}", health=900, surface="wood"); m = p.mesh()
        boards(p, c, [((-w / 2 + w * (j + 0.5) / 7 - 0.125, -0.05, -1.8), (-w / 2 + w * (j + 0.5) / 7 + 0.125, 0.05, 1.75 - (j * 29 % 5) * 0.03), "lumber#8a6d49@0.55", "") for j in range(7)])
        for zz in (-1.2, 1.1): m.box((-w / 2, 0.05, zz - 0.1), (w / 2, 0.12, zz + 0.1), TIMBER); m.box((-w / 2, -0.07, zz - 0.04), (w / 2, -0.05, zz + 0.04), STEELY)
        m.beam((-w / 2 + 0.1, 0.09, -1.1), (w / 2 - 0.1, 0.09, 1.0), 0.05, 0.16, TIMBER, up=(0, 1, 0))
    for y0, y1 in ((-30.4, -25.2),):  # fighting step on the west side
        zf = zg + 1.6; ps = []
        for x in (X - 0.5, X - 2.0):
            for y in (y0 + 0.2, y1 - 0.2):
                p = kit.panel(s.name("prop"), "column", "woodPost", (x, y, (0.2 + zf - 0.14) / 2), 0, 0, (0.18, zf - 0.34, 0.18), 0, set=S); ps.append(p.name); boards(p, (x, y, 0), [((-0.09, -0.09, H(x, y) - 0.4), (0.09, 0.09, zf - 0.14), TIMBER, "z- z+")])
        p = kit.slab(s.name("step"), X - 2.15, y0, X - 0.35, y1, zf, 0.14, "woodFloor", 1, "planks#8b6c47@0.6", "planks#6d5437@0.6", edge=TIMBER, inside=False, supports=",".join(ps), set=S)
        yc = (y0 + y1) / 2; g = H(X - 4.5, yc); s.steps((X - 2.15 - (zf - g) / 0.70, yc, g), (X - 2.15, yc, zf), 1.3, 8, "planks#8b6c47@0.6", TIMBER, set_=S)
    for y in (GATE[0] - 0.25, GATE[1] + 0.25): standard(kit, s, (X, y, zg + 5.1), 2.6, S, support="gate.beam")
    kit.place("Occupation: set `wall`", "Gate, east side", (X + 2.5, sum(GATE) / 2, zg), "3.8 wide between the posts, leaves stand open"); kit.place("Occupation: set `wall`", "Fighting step, south", (X - 1.3, -27.8, zg + 1.6), "log steps at the back")


def tent(x, y, r, tall, cloth, stripe, turn=0.0):
    z = H(x, y); n = 10
    def draw(m, w, d, h):
        b = -h / 2; wall = 1.75
        ring = lambda q, zz: [(q * math.cos(2 * math.pi * i / n), q * math.sin(2 * math.pi * i / n), zz) for i in range(n)]
        lo, mid, up = ring(r, b - 0.05), ring(r * 1.03, b + wall), ring(0.12, b + tall)
        for i in range(n):
            j = (i + 1) % n; c = cloth if i % 2 else stripe; o = (lo[i][0] + lo[j][0], lo[i][1] + lo[j][1], 0)
            if i != 0:
                m.quad(lo[i], lo[j], mid[j], mid[i], c, o); m.quad(lo[i], lo[j], mid[j], mid[i], c, mul(o, -1))
            else:  # the door flap, tied back
                f = tuple(lo[i][k] * 0.55 + lo[j][k] * 0.45 + (0.35 if k == 0 else 0) for k in range(3)); m.face([lo[i], f, mid[i]], c, o); m.face([lo[i], f, mid[i]], c, mul(o, -1))
            sag = tuple((mid[i][k] + up[i][k]) / 2 - (0.16 if k == 2 else 0) for k in range(3)); sag2 = tuple((mid[j][k] + up[j][k]) / 2 - (0.16 if k == 2 else 0) for k in range(3))
            for a_, b_, c_, d_ in ((mid[i], mid[j], sag2, sag), (sag, sag2, up[j], up[i])): m.face([a_, b_, c_], c, add(o, (0, 0, 2))); m.face([a_, c_, d_], c, add(o, (0, 0, 2))); m.face([a_, b_, c_], c, mul(add(o, (0, 0, 2)), -1)); m.face([a_, c_, d_], c, mul(add(o, (0, 0, 2)), -1))
            m.quad((*mid[i][:2], mid[i][2]), (*mid[j][:2], mid[j][2]), (mid[j][0] * 1.02, mid[j][1] * 1.02, mid[j][2] - 0.28), (mid[i][0] * 1.02, mid[i][1] * 1.02, mid[i][2] - 0.28), stripe if i % 2 else cloth, o)
            if i % 2: m.tube(mid[i], (mid[i][0] * 1.55, mid[i][1] * 1.55, b), 0.012, ROPE, 4, caps=False); m.tube((mid[i][0] * 1.55, mid[i][1] * 1.55, b - 0.1), (mid[i][0] * 1.58, mid[i][1] * 1.58, b + 0.18), 0.025, TIMBER, 5)
        m.tube((0, 0, b - 0.2), (0, 0, b + tall + 0.5), 0.05, TIMBER, 6); m.lathe([(0.0, tall + 0.48), (0.07, tall + 0.55), (0.0, tall + 0.64)], (0, 0, b), "paint#c9a24a@0.2", 6)
        m.box((-r * 0.6, -r * 0.55, b), (r * 0.1, -r * 0.15, b + 0.25), "canvas#6b5a3e@0.4", "z-"); m.box((-r * 0.6, r * 0.2, b), (-r * 0.1, r * 0.55, b + 0.5), TIMBER, "z-")
    # Only the pole and the back stop anyone. Cloth lets bullets through.
    kit_panel = kit.panel(s.name("tent"), "column", "woodPost", (x, y, z + tall / 2), turn, 0, (0.3, tall, 0.3), 0, set="camp", surface="cloth", health=120); draw(kit_panel.mesh(), 0, 0, tall)


def fire(x, y):
    z = top(x, y - 1, y + 1)
    def draw(m, w, d, h):
        b = -h / 2
        for i in range(11): a = 2 * math.pi * i / 11; m.lathe([(0.13, -0.03), (0.15, 0.08), (0.08, 0.17), (0.0, 0.18)], (0.62 * math.cos(a), 0.62 * math.sin(a), b), "concreteWorn#7d766a@0.9", 6)
        for i in range(6): a = i * 1.05; m.tube((0.42 * math.cos(a), 0.42 * math.sin(a), b + 0.05), (-0.08 * math.cos(a), -0.08 * math.sin(a), b + 0.32), 0.05, "charred#2c2622@0.9", 6)
        disc(m, 0, 0, b + 0.05, 0.36, "charred#ff7a2a@0.2!0.7", 9)
        for k in (-1, 1): m.tube((k * 0.95, 0.35, b), (k * 0.80, 0, b + 1.35), 0.03, TIMBER, 5); m.tube((k * 0.95, -0.35, b), (k * 0.80, 0, b + 1.35), 0.03, TIMBER, 5)
        m.tube((-1.0, 0, b + 1.33), (1.0, 0, b + 1.33), 0.03, TIMBER, 6); m.tube((0, 0, b + 0.95), (0, 0, b + 1.33), 0.012, STEELY, 4, caps=False); m.lathe([(0.0, 0.45), (0.17, 0.48), (0.25, 0.62), (0.24, 0.80), (0.27, 0.86), (0.22, 0.86), (0.20, 0.74)], (0, 0, b), "steel#26272a@0.7", 10)
        for a, l in ((0.7, 1.5), (2.6, 1.3), (4.4, 1.6)): c, q = math.cos(a), math.sin(a); m.tube((1.7 * c - q * l / 2, 1.7 * q + c * l / 2, b + 0.18), (1.7 * c + q * l / 2, 1.7 * q - c * l / 2, b + 0.18), 0.18, "lumber#6f5a41@0.7", 8)
    s.block(x - 0.6, y - 0.6, x + 0.6, y + 0.6, z, z + 0.5, TIMBER, build="woodPost", set_="camp", draw=draw); kit.light((x, y, z + 0.8), "#ff9a4a", 950, 13, "camp", flicker=0.4); kit.place("Occupation: set `camp`", "Cooking fire", (x + 2.6, y, z))


def camp():
    for i, (x, y, r, h, a, b, t) in enumerate(((-34, 0.4, 2.3, 3.9, "canvas#d8cdb4@0.4", "canvas#7a1f2a@0.3", -1.6), (-25.5, 1.2, 1.9, 3.3, "canvas#cfc3a6@0.5", "canvas#cfc3a6@0.5", -1.3), (-36, -19.0, 2.1, 3.6, "canvas#cfc3a6@0.5", "canvas#53653f@0.35", 1.4), (-24, -19.6, 1.9, 3.3, "canvas#c7b999@0.55", "canvas#c7b999@0.55", 1.8), (30, 0.6, 2.2, 3.8, "canvas#d8cdb4@0.4", "canvas#2f4a63@0.35", -1.8), (39.5, 0.8, 1.9, 3.3, "canvas#cfc3a6@0.5", "canvas#cfc3a6@0.5", -1.2), (40, -18.2, 2.1, 3.6, "canvas#d2c6aa@0.5", "canvas#8c6a2f@0.35", 1.5), (50, -17.6, 1.9, 3.3, "canvas#c7b999@0.55", "canvas#7a1f2a@0.3", 1.7))): tent(x, y, r, h, a, b, t)
    for x, y in ((-29.5, -5.8), (-6.0, -11.6), (34.5, -9.6)): fire(x, y)
    for x, gaps in ((-61.5, (-10.2, -6.0)), (59.0, (-10.6, -6.2))):  # lines of sharpened stakes with a way through
        for i in range(6):
            y0 = -14.6 + i * 2.2; c = y0 + 1.1
            if gaps[0] < c < gaps[1]: continue
            z = top(x, y0, y0 + 2.2); d = -1 if x > 0 else 1
            def draw(m, w, dd, h, d=d):
                for j in range(6): u = -w / 2 + w * (j + 0.5) / 6; m.tube((u, 0.35, -h / 2 - 0.1), (u + 0.04, -0.75, h / 2 + 0.15), 0.06, TIMBER, 6, 0.012)
                m.tube((-w / 2, -0.08, -0.05), (w / 2, -0.08, -0.05), 0.09, TIMBER, 7)
            s.block(x - 1.05, c - 0.3, x + 1.05, c + 0.3, z, z + 1.05, TIMBER, build="woodPost", turn=math.pi / 2 * d, set_="camp", draw=draw)
    for x, y, k in ((-31.5, -9.5, 0), (-10, -5.0, 1), (18, -11.8, 2), (43, -4.6, 0), (24, -4.0, 1)):  # barrels, crates, hay
        z = top(x, y - 0.6, y + 0.6) - 0.02
        if k == 0: [s.block(x + u - 0.33, y + v - 0.33, x + u + 0.33, y + v + 0.33, z, z + 0.92, TIMBER, build="woodPost", set_="camp", draw=lambda m, w, d, h: (m.lathe([(0.27, -h / 2), (0.34, -0.1), (0.34, 0.1), (0.27, h / 2)], (0, 0, 0), "planks#7a5b3a@0.5", 12), m.lathe([(0.345, -0.22), (0.35, -0.16)], (0, 0, 0), STEELY, 12), m.lathe([(0.345, 0.16), (0.345, 0.22)], (0, 0, 0), STEELY, 12), disc(m, 0, 0, h / 2 - 0.04, 0.26, "planks#8d6b45@0.5", 12))) for u, v in ((0, 0), (0.75, 0.2), (0.3, 0.72))]
        elif k == 1: s.block(x - 0.7, y - 0.5, x + 0.7, y + 0.5, z, z + 0.85, "planks#8a6a44@0.5", top="planks#9c7b52@0.5", build="woodFloor", set_="camp"); s.block(x + 0.8, y - 0.4, x + 1.6, y + 0.4, z, z + 0.6, "planks#7a5b3a@0.5", build="woodFloor", set_="camp")
        else: s.block(x - 1.0, y - 0.55, x + 1.0, y + 0.55, z, z + 1.0, HAY, build="woodFloor", set_="camp"); s.block(x - 0.5, y + 0.6, x + 0.6, y + 1.3, z, z + 0.5, HAY, build="woodFloor", set_="camp")
    standard(kit, s, (-1.0, -8.0, top(-1, -9, -7)), 6.2, "camp", ground=True); standard(kit, s, (-20.0, -3.0, top(-20, -4, -2)), 5.0, "camp", ground=True)


def engines():
    """Log platforms where the trebuchets and ballistas stand, with shot piled beside them. The engines themselves are the sim's."""
    for i, (x, y, w, turn, what) in enumerate(((10.0, -8.2, 5.2, 0.0, "trebuchet, throws west toward Alkek"), (-52.0, -8.2, 5.2, 0.0, "trebuchet, throws east toward Old Main"), (72.5, -3.6, 3.4, 0.0, "ballista on the student circle, down the Quad"))):
        z = (top(x, y - 2, y + 2) if i < 2 else 1.62) + 0.14; d = 3.4 if i < 2 else 2.6
        p = kit.panel(f"bed.{i}", "floor", "woodFloor", (x, y, z - 0.09), turn, 0, (w, d, 0.18), 0, set="engines"); m = p.mesh()
        for j in range(round(w / 0.3)): u = -w / 2 + 0.15 + j * 0.3; m.tube((u, -d / 2, 0), (u, d / 2, 0), 0.09, TIMBER, 7)
        for k in (-1, 1): m.box((-w / 2, k * (d / 2 - 0.3) - 0.09, 0.08), (w / 2, k * (d / 2 - 0.3) + 0.09, 0.2), "lumber#8a6d49@0.5")
        sx = x + (w / 2 + 0.9); zz = z - 0.1
        def pile(m, ww, dd, h):
            for a, b, c in ((-0.4, -0.35, 0.22), (0.05, -0.35, 0.22), (0.5, -0.35, 0.22), (-0.4, 0.1, 0.22), (0.05, 0.1, 0.22), (0.5, 0.1, 0.22), (-0.17, -0.12, 0.56), (0.28, -0.12, 0.56), (0.05, -0.12, 0.9)): m.lathe([(0.0, -0.22), (0.15, -0.16), (0.22, 0), (0.15, 0.16), (0.0, 0.22)], (a, b, -h / 2 + c), "concreteWorn#a49b8a@0.7", 8)
        s.block(sx - 0.65, y - 0.6, sx + 0.7, y + 0.35, zz, zz + 0.95, CONCRETE, build="limestone", set_="engines", draw=pile); kit.place("Occupation: set `engines`", f"Firing bed {i + 1}", (x, y, z), what)


def horses():
    coats = (("canvas#6a4530@0.3", "canvas#221a16@0.3"), ("canvas#3a2a20@0.3", "canvas#1d1714@0.3"), ("canvas#8f8578@0.3", "canvas#4a443d@0.3"), ("canvas#7b5238@0.3", "canvas#a88a5c@0.3"), ("canvas#b0a08a@0.3", "canvas#6b5f50@0.3"))
    for i, (x, y, t, cloth) in enumerate(((25.0, -18.75, math.pi / 2 * 3 - 0.05, "canvas#5c1c23@0.35"), (26.7, -18.85, math.pi / 2 * 3 + 0.06, None), (28.3, -18.7, math.pi / 2 * 3 - 0.02, "canvas#2f4a63@0.3"), (-65.4, -22.75, math.pi / 2 * 3 + 0.03, "canvas#5c1c23@0.35"), (-63.2, -22.85, math.pi / 2 * 3 - 0.06, None))):
        z = H(x, y); g = min(z + 0.3, 0.4); p = kit.panel(f"horse.{i}", "parapet", "woodPost", (x, y, (g + z + 1.6) / 2), t, 0, (1.9, z + 1.6 - g, 0.6), 0, set="horses", surface="flesh", health=260); m = p.mesh((x, y, z))
        m.figure("horse", (0, 0, 0), 0.0, coats[i][0]); m.figure("mane", (0, 0, 0), 0.0, coats[i][1])
        for a, b in (((1.40, -0.075, 1.36), (1.40, 0.075, 1.36)), ((1.40, 0.075, 1.36), (1.13, 0.085, 1.74)), ((1.40, -0.075, 1.36), (1.13, -0.085, 1.74))): m.beam(a, b, 0.022, 0.012, "canvas#4a3020@0.3", caps=False)  # halter
        m.tube((1.40, 0, 1.26), (1.62, 0, 0.75), 0.012, ROPE, 4, caps=False)
        if cloth:  # blanket and saddle
            arc = lambda r, drop: [(0.0, r * math.sin(a), 1.19 + r * 1.06 * math.cos(a)) for a in [math.radians(-drop + 2 * drop * k / 12) for k in range(13)]]
            for r, x0, x1, drop, c in ((0.300, -0.62, 0.28, 104, cloth), (0.322, -0.42, 0.14, 82, "canvas#4f3322@0.3")):
                m.grid([[(u, a[1] * (1 + 0.10 * abs(u + 0.15)), a[2] + 0.06 * (u + 0.15) ** 2) for a in arc(r, drop)] for u in (x0, (x0 * 2 + x1) / 3, (x0 + x1 * 2) / 3, x1)], c, (0, 0, 1)); m.grid([[(u, a[1] * (1 + 0.10 * abs(u + 0.15)), a[2] + 0.06 * (u + 0.15) ** 2 - 0.004) for a in arc(r, drop)] for u in (x0, x1)], c, (0, 0, -1))
            for u, h in ((0.12, 0.10), (-0.40, 0.13)): m.beam((u, -0.13, 1.51 + h * 0.4), (u, 0.13, 1.51 + h * 0.4), 0.05, h, "canvas#4f3322@0.3")
            for e in (-1, 1): m.tube((-0.05, e * 0.335, 1.10), (-0.03, e * 0.36, 0.72), 0.012, "canvas#3a2618@0.3", 4, caps=False); m.beam((-0.09, e * 0.36, 0.70), (0.03, e * 0.36, 0.70), 0.05, 0.025, "steel#5a5c5f@0.4")


def far(m):
    """Surfaces, walls and steps without their detail. Whatever the army brought is left out, because a far model cannot hide sets."""
    for p in kit.panels:
        if p.props.get("set") or p.kind in ("rail", "column") or not p.meshes: continue
        w, a, b = p.props["size"]; c, q = math.cos(p.yaw), math.sin(p.yaw); material = max(((v, k) for h in p.meshes.values() for k, v in ((k, len(v[2])) for k, v in h.parts.items())))[1]; ct, st = math.cos(p.tilt), math.sin(p.tilt)
        if material in PAVERS or material == JOINT or "paint#4b5f31" in material: material = MULCH if p.name.startswith("bed") else AGG
        at = lambda x, y, z: (p.center[0] + x * c - (y * ct + z * st) * q, p.center[1] + x * q + (y * ct + z * st) * c, p.center[2] - y * st + z * ct)
        if p.kind in ("floor", "stair"): m.quad(at(-w / 2, -a / 2, b / 2), at(w / 2, -a / 2, b / 2), at(w / 2, a / 2, b / 2), at(-w / 2, a / 2, b / 2), material, (0, 0, 1))
        else:
            for s_ in (-1, 1): m.quad(at(-w / 2, s_ * b / 2, -a / 2), at(w / 2, s_ * b / 2, -a / 2), at(w / 2, s_ * b / 2, a / 2), at(-w / 2, s_ * b / 2, a / 2), material, (-q * s_, c * s_, 0))


paving(); levels(); furniture(); timber_wall(); camp(); engines(); horses()
for n, (x, y), note in (("Middle of the Quad, low point", (0, -8), "flat, 12 wide"), ("Stallions plaza", (-86, -14), ""), ("Foot of the west flights", (-101.5, -22.5), "two flights up, then Alkek's"), ("Foot of the student circle steps", (60, -8.6), ""), ("Between the twin flights and Old Main", (100, -8), ""), ("Head of the walk, Old Main plaza", (156, -8), ""), ("Lane between History and Comal", (6, 10), "way north"), ("Gap between Evans and Flowers", (18, -30), "way south to the Bobcat Trail")): kit.place("The walk", n, (x, y, top(x, y - 0.5, y + 0.5)), note)
kit.far.append(far); kit.write(); stand_up()
