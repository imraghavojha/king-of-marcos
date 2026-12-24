"""The army's arsenal: set `occupied`. Everything here goes away in one call and leaves a university building. Runs inside model.py.

One thing nobody else has: the great gun in the gun bay, cast in the forge next door and hanging in the chain hoist over its
carriage, aimed through the big north window at Old Main."""
from heraldry import FIELD, EDGE, POLE, device  # noqa: E402

OCC = "occupied"
TIMBER, DARKWOOD, IRONW, HEMP = "lumber#7d5f40@0.5", "lumber#5b432c@0.5", "steel#46433f@0.6", "canvas#b09a6c@0.4"
HOT, EMBER = "paint#ff8a2e@0!1.0", "paint#ff5a1e@0!0.8"


def nearest(p, kinds=("wall", "partition")):
    """The name of the permanent piece closest to a point."""
    def gap_(q):
        c, s_ = math.cos(q.yaw), math.sin(q.yaw); dx, dy, dz = (p[i] - q.center[i] for i in range(3)); w, hh, d = q.props["size"]; o = q.props.get("opening")
        u, v = dx * c + dy * s_, -dx * s_ + dy * c; r = math.hypot(max(abs(u) - w / 2, 0), max(abs(v) - (d if q.kind not in ("floor", "roof") else hh) / 2, 0), max(abs(dz) - hh / 2, 0)) if q.kind not in ("floor", "roof") else math.hypot(max(abs(u) - w / 2, 0), max(abs(v) - hh / 2, 0), max(abs(dz) - d / 2, 0))
        return r + (0.2 if o and o[0] < u < o[2] and o[1] < dz < o[3] else 0)
    q = min((q for q in kit.panels if q.kind in kinds and not q.props.get("set") and abs(q.tilt) < 0.01), key=gap_); assert gap_(q) < 0.35, (p, q.name, round(gap_(q), 2)); return q.name


def cloth(name, at, face, wide, tall, kinds=("wall", "partition"), inside=True, sun=True):
    """The king's banner from its top middle, looking along `face`: one light sheet with swallow tails, the sun over three waves on its front."""
    yaw = math.atan2(-face[0], face[1]); x, y, z = at
    p = kit.panel(name, "rail", "railing", (x, y, z - tall / 2), yaw, 0, (wide, tall, 0.05), 8, set=OCC, supports=nearest(at, kinds), surface="cloth", health=50); m = p.mesh((x, y, z), inside)
    us = [-0.5, -0.42, -0.15, 0.15, 0.42, 0.5]; foot = lambda u: tall * (0.88 + 0.24 * abs(u)); pos = lambda u, v, d=0.0: (u * wide, 0.05 + 0.05 * math.sin(math.pi * v / tall) + 0.03 * math.sin(u * 9 + v * 1.3) * v / tall + d, -v)
    m.tube((-wide / 2 - 0.1, 0.03, 0.02), (wide / 2 + 0.1, 0.03, 0.02), 0.025, POLE, 5)
    for i in range(5):
        for j in range(4): a, c = us[i], us[i + 1]; v = [foot(a) * j / 4, foot(c) * j / 4, foot(c) * (j + 1) / 4, foot(a) * (j + 1) / 4]; [m.quad(pos(a, v[0], 0.004 * o), pos(c, v[1], 0.004 * o), pos(c, v[2], 0.004 * o), pos(a, v[3], 0.004 * o), EDGE if i in (0, 4) else FIELD, (0, o, 0)) for o in (1, -1)]
    if sun: device(m, lambda u, v, d: pos(-u / wide, tall * 0.42 - v, 0.012 + d), min(wide * 0.8, tall * 0.5))


def fire(x, y, k=0, z=None, inside=True, strength=420, foot=None):
    """An iron basket on three legs with coals in it."""
    zz = L[k] if z is None else z; low = zz if foot is None else foot
    p = kit.panel(nm("basket"), "parapet", "steelColumn", (x, y, (low + zz + 1.05) / 2), 0, 0, (0.6, zz + 1.05 - low, 0.6), 0 if foot is not None else k, set=OCC); m = p.mesh((x, y, zz), inside)
    for i in range(3): a = 2 * math.pi * i / 3 + 0.4; m.beam((0.32 * math.cos(a), 0.32 * math.sin(a), 0), (0.16 * math.cos(a), 0.16 * math.sin(a), 0.62), 0.03, 0.03, IRONW, up=(1, 0, 0), caps=False)
    for i in range(8): a = 2 * math.pi * i / 8; m.beam((0.17 * math.cos(a), 0.17 * math.sin(a), 0.55), (0.29 * math.cos(a), 0.29 * math.sin(a), 1.0), 0.022, 0.022, IRONW, up=(0, 0, 1), caps=False)
    m.lathe([(0.27, 0.86), (0.29, 0.9)], (0, 0, 0), IRONW, 8); m.lathe([(0.16, 0.58), (0.24, 0.84)], (0, 0, 0), "paint#3a2620@0.3", 8); m.lathe([(0.25, 0.82), (0.14, 0.93), (0, 0.98)], (0, 0, 0), EMBER, 7)
    for i in range(4): a = 1.6 * i + x; m.face([(0.12 * math.cos(a) - 0.05, 0.12 * math.sin(a), 0.9), (0.12 * math.cos(a) + 0.05, 0.12 * math.sin(a), 0.9), (0.09 * math.cos(a), 0.09 * math.sin(a), 1.12 + 0.05 * (i % 2))], HOT, (math.cos(a), math.sin(a), 0.1)); m.face([(0.12 * math.cos(a) - 0.05, 0.12 * math.sin(a), 0.9), (0.12 * math.cos(a) + 0.05, 0.12 * math.sin(a), 0.9), (0.09 * math.cos(a), 0.09 * math.sin(a), 1.12 + 0.05 * (i % 2))], HOT, (-math.cos(a), -math.sin(a), 0.1))
    kit.light((x, y, zz + 1.35), "#ff8a3c", strength, 11, OCC, flicker=0.35)


def bolt(m, a, c, r=0.045, fins=True):
    """A siege bolt: a turned steel shaft with a point and three fins."""
    d = [c[i] - a[i] for i in range(3)]; l = math.sqrt(sum(v * v for v in d)); d = [v / l for v in d]; at = lambda t: tuple(a[i] + d[i] * t for i in range(3))
    m.tube(a, at(l - 0.28), r, "steel#8f9294@0.2", 5); m.tube(at(l - 0.28), c, r * 1.7, "steel#55575a@0.3", 5, r2=0.004, caps=False); up = (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)
    for u in () if not fins else (up, (d[1], -d[0], -0.6), (-d[1], d[0], -0.6)): m.beam(tuple(a[i] + d[i] * 0.02 + u[i] * 0.07 for i in range(3)), tuple(a[i] + d[i] * 0.3 + u[i] * 0.05 for i in range(3)), 0.008, 0.09, "paint#6f1a24@0.2", up=u, caps=False)


def kegs(x, y, k, n=3, rows=1, turn=0.0):
    """Powder kegs on a pallet, hooped with rope and copper: no iron near them."""
    m = thing("kegs", x, y, 0.5 * n, 0.55, 0.12 + 0.62 * rows, k, turn, build="woodPost", set_=OCC); m.box((-0.25 * n, -0.27, 0), (0.25 * n, 0.27, 0.1), TIMBER, "z-")
    for j in range(rows):
        for i in range(n): c = (-0.25 * n + 0.25 + 0.5 * i, 0, 0.1 + 0.62 * j); m.lathe([(0.19, 0), (0.235, 0.2), (0.235, 0.4), (0.19, 0.6)], c, ("lumber#8f6b47@0.4", "lumber#7d5a3a@0.4")[(i + j) % 2], 8); m.face([(c[0] + 0.19 * math.cos(v * math.pi / 4), 0.19 * math.sin(v * math.pi / 4), c[2] + 0.59) for v in range(8)], DARKWOOD, (0, 0, 1)) if j == rows - 1 else None; m.lathe([(0.232, 0.14), (0.243, 0.18)], c, "steel#a5703c@0.3", 8)


def plates(x, y, k, turn, w=1.6, z=None, inside=True, foot=None):
    """Cover for a doorway: boiler plate bolted on a trestle of beams."""
    zz = L[k] if z is None else z; low = zz if foot is None else foot
    p = kit.panel(nm("shield"), "partition", "steelColumn", (x, y, (low + zz + 1.25) / 2), turn, 0, (w, zz + 1.25 - low, 0.14), 0 if foot is not None else k, set=OCC); m = p.mesh((x, y, zz), inside)
    m.box((-w / 2, 0, 0.08), (w / 2, 0.06, 1.25), "rust#6c5040@0.5"); [m.beam((u, 0.0, 1.05), (u, -0.55, 0.02), 0.09, 0.09, TIMBER, up=(1, 0, 0)) for u in (-w / 2 + 0.2, w / 2 - 0.2)]; m.box((-w / 2, -0.07, 0.5), (w / 2, 0, 0.6), TIMBER); [m.box((u - 0.03, 0.06, v - 0.03), (u + 0.03, 0.08, v + 0.03), IRONW, "y-") for u in (-w / 2 + 0.15, w / 2 - 0.15) for v in (0.3, 1.05)]


def arms(x, y, k, turn, n=6):
    """A rack with pikes and shields. It looks toward -y before turning."""
    m = thing("arms", x, y, 1.9, 0.45, 1.5, k, turn, build="woodPost", set_=OCC); [m.box((u - 0.04, -0.2, 0), (u + 0.04, 0.2, 0.08), TIMBER) for u in (-0.9, 0.9)]; [m.box((u - 0.035, -0.035, 0.08), (u + 0.035, 0.035, 1.5), TIMBER, "z-") for u in (-0.9, 0.9)]; [m.box((-0.95, -0.05, v), (0.95, 0.05, v + 0.07), TIMBER) for v in (0.35, 1.3)]
    for i in range(n): u = -0.75 + 1.5 * i / (n - 1); m.beam((u, -0.16, 0.02), (u + 0.03, -0.06, 2.0), 0.03, 0.03, POLE, up=(1, 0, 0), caps=False); m.tube((u + 0.03, -0.06, 2.0), (u + 0.035, -0.045, 2.3), 0.035, "steel#9b9ea1@0.15", 4, r2=0.003, caps=False)
    for u in (-0.4, 0.45): c = (u, -0.22, 0.62); m.face([(c[0] + 0.3 * math.cos(i * math.pi / 5), c[1], c[2] + 0.3 * math.sin(i * math.pi / 5)) for i in range(10)], FIELD, (0, -1, 0)); m.face([(c[0] + 0.1 * math.cos(i * math.pi / 4), c[1] - 0.02, c[2] + 0.1 * math.sin(i * math.pi / 4)) for i in range(8)], "steel#c59a45@0.2", (0, -1, 0))


def sheet(name, x, y, z, w, hh, face, lines_, dots=()):
    """A drawing pinned to a wall. Lines run in metres from the lower left corner."""
    yaw = math.atan2(-face[0], face[1]); p = kit.panel(name, "rail", "railing", (x, y, z), yaw, 0, (w, hh, 0.03), 8, set=OCC, supports=nearest((x, y, z)), surface="cloth", health=20); m = p.mesh((x, y, z), True); q = lambda u, v, o=0.018: (w / 2 - u, o, v - hh / 2)
    m.quad(q(0, 0), q(w, 0), q(w, hh), q(0, hh), "paint#e4dcc6@0.15", (0, 1, 0)); draw(m, q, lines_, dots)
def draw(m, q, lines_, dots=(), thick=0.014):
    for col, pts in lines_:
        for a, c in zip(pts, pts[1:]): l = math.dist(a, c) or 1; nx, nz = -(c[1] - a[1]) / l * thick / 2, (c[0] - a[0]) / l * thick / 2; o = 0.023; m.face([q(a[0] + nx, a[1] + nz, o), q(c[0] + nx, c[1] + nz, o), q(c[0] - nx, c[1] - nz, o), q(a[0] - nx, a[1] - nz, o)], col, (0, 1, 0))
    for u, v, r in dots: m.face([q(u + r * math.cos(i * math.pi / 3), v + r * math.sin(i * math.pi / 3), 0.024) for i in range(6)], "paint#9d2b28@0.1", (0, 1, 0))
INK_, RED_I = "paint#2a3340@0.1", "paint#9d2b28@0.1"

# ================================================================ The great gun
AIM = (0.6332, 0.7740); GTURN = -math.atan2(AIM[0], AIM[1]); GX, GY = 2.5, 34.6; ELEV = math.radians(24.0); TZ = 2.5
cx, cy = GX - AIM[0] * 0.9, GY - AIM[1] * 0.9
m = thing("gun", cx, cy, 1.9, 4.0, 2.3, 0, GTURN, build="woodPost", set_=OCC, name="gun.carriage")
for s_ in (-1, 1):  # stepped cheeks
    x0, x1 = sorted((s_ * 0.5, s_ * 0.72))
    for y0, y1, z1 in ((0.2, 1.55, 2.28), (-0.6, 0.2, 1.8), (-1.3, -0.6, 1.35), (-1.95, -1.3, 0.95)): m.box((x0, y0, 0.4), (x1, y1, z1), TIMBER)
    for y in (1.05, -1.45): m.tube((s_ * 0.74, y, 0.42), (s_ * 0.94, y, 0.42), 0.42, IRONW, 14); m.tube((s_ * 0.94, y, 0.42), (s_ * 0.97, y, 0.42), 0.12, "steel#6d6a66@0.4", 8)
    m.box((x0 - 0.01, 0.72, 2.05), (x1 + 0.01, 1.1, 2.32), IRONW)
for y in (1.05, -1.45): m.tube((-0.8, y, 0.42), (0.8, y, 0.42), 0.09, IRONW, 8, caps=False)
for y, z in ((1.3, 0.75), (-0.2, 0.75), (-1.6, 0.6)): m.box((-0.5, y - 0.12, z - 0.12), (0.5, y + 0.12, z + 0.12), DARKWOOD, "x- x+")
m.tube((0, -0.85, 0.75), (0, -0.85, 1.62), 0.06, STEEL, 8); m.beam((-0.3, -0.85, 1.05), (0.3, -0.85, 1.05), 0.04, 0.04, STEEL)
m.text("KNOCK KNOCK", (0.725, -0.02, 1.0), 0.26, "paint#e4dcc4@0.3", 0.006, right=(0, 1, 0), fit=2.6)
# The barrel: 5.2 m of grey iron, still rough from the sand, a sun cast into its breech.
ce, se = math.cos(ELEV), math.sin(ELEV); bc = 1.05; along = lambda t: (GX + AIM[0] * ce * t, GY + AIM[1] * ce * t, L[0] + TZ + se * t)
q = kit.panel("gun.barrel", "rail", "steelColumn", (*along(bc)[:2], along(bc)[2]), GTURN, 0, (0.9, 5.2 * se + 0.8, 5.2 * ce), 0, set=OCC, supports="gun.carriage", need=1.0); g = q.mesh(along(0), True); v_ = lambda t, r=0.0: (0, ce * t - se * r, se * t + ce * r); GM = "steel#5c5a58@0.55"
for t0, t1, r0, r1 in ((-1.75, -1.6, 0.12, 0.13), (-1.6, -1.45, 0.3, 0.46), (-1.45, -0.2, 0.46, 0.44), (-0.2, -0.05, 0.48, 0.48), (-0.05, 1.0, 0.42, 0.39), (1.0, 1.12, 0.43, 0.43), (1.12, 3.2, 0.36, 0.28), (3.2, 3.45, 0.29, 0.36), (3.45, 3.6, 0.36, 0.34)): g.tube(v_(t0), v_(t1), r0, GM, 14, r2=r1, caps=t0 in (-1.75, -1.6, -0.2, 1.0))
ring_ = [(math.cos(2 * math.pi * i / 14), math.sin(2 * math.pi * i / 14)) for i in range(14)]
g.face([(0.13 * c, *v_(3.602, 0.13 * s_)[1:]) for c, s_ in ring_], "paint#0c0c0c@0.3", (0, ce, se)); [g.face([(0.34 * a[0], *v_(3.6, 0.34 * a[1])[1:]), (0.34 * c[0], *v_(3.6, 0.34 * c[1])[1:]), (0.13 * c[0], *v_(3.601, 0.13 * c[1])[1:]), (0.13 * a[0], *v_(3.601, 0.13 * a[1])[1:])], "steel#8a8886@0.3", (0, ce, se)) for a, c in zip(ring_, ring_[1:] + ring_[:1])]
g.tube((-0.78, 0, 0), (0.78, 0, 0), 0.12, GM, 10)
for s_ in (-1, 1): g.beam((s_ * 0.76, 0, 0.05), (s_ * 0.05, 0, 3.98), 0.035, 0.035, IRONW, up=(0, 1, 0), caps=False)  # chains up to the hoist
for i in range(3): m = thing("chock", cx + AIM[0] * (0.62 + 0.0) + (0.9, -0.9, 0)[i] * AIM[1], cy + AIM[1] * 0.62 - (0.9, -0.9, 0)[i] * AIM[0], 0.3, 0.3, 0.25, 0, GTURN, build="woodPost", set_=OCC) if i < 2 else None; m and m.box((-0.12, -0.12, 0), (0.12, 0.12, 0.22), DARKWOOD, "z-")
# Shells standing in a crate, the rammer on its trestles, powder in a chest with a wet hide over it, the table of ranges.
m = thing("shells", 1.0, 29.6, 2.0, 0.9, 1.1, 0, 0.1, build="woodPost", set_=OCC); m.box((-1.0, -0.45, 0), (1.0, 0.45, 0.35), TIMBER, "z-")
for i in range(10): u, v = -0.8 + 0.4 * (i % 5), -0.2 + 0.4 * (i // 5); m.lathe([(0.125, 0.35), (0.125, 0.8), (0.09, 0.97), (0.0, 1.1)], (u, v, 0), "steel#6d6a66@0.4", 8)
m = thing("rammer", -2.6, 32.9, 0.5, 3.4, 0.8, 0, 0.25, build="woodPost", set_=OCC); [m.box((-0.25, v - 0.04, 0.68), (0.25, v + 0.04, 0.76), TIMBER) for v in (-1.2, 1.2)]; [m.beam((u, v, 0), (u * 0.7, v, 0.7), 0.05, 0.05, TIMBER, caps=False) for u in (-0.24, 0.24) for v in (-1.2, 1.2)]; m.tube((-0.1, -1.7, 0.8), (-0.1, 1.5, 0.8), 0.03, POLE, 6); m.tube((-0.1, 1.5, 0.8), (-0.1, 1.75, 0.8), 0.11, DARKWOOD, 9); m.tube((0.12, -1.6, 0.8), (0.12, 1.4, 0.8), 0.03, POLE, 6); m.tube((0.12, 1.4, 0.8), (0.12, 1.75, 0.8), 0.12, "canvas#cfc6b0@0.6", 9)
bench(-3.3, 37.0, 2.2, 1.0, 0, TIMBER, 0.85, 0.15, set_=OCC, body=DARKWOOD, stuff=lambda m, w, d, z: (m.box((-0.9, -0.4, z), (0.5, 0.4, z + 0.01), "paint#e4dcc6@0.15", "z-"), m.tube((0.75, 0.1, z), (0.75, 0.1, z + 0.14), 0.05, "steel#c59a45@0.2", 8), [m.beam((-0.8, -0.3, z + 0.014), (0.4, 0.1 * i, z + 0.014), 0.012, 0.004, RED_I if i == 2 else INK_, caps=False) for i in range(4)]))
sheet("plan.gun", NX0 + 0.42, 30.0, L[0] + 2.2, 2.2, 1.3, (1, 0), [(INK_, [(0.15, 0.25), (0.6, 0.27), (1.2, 0.42), (1.7, 0.62), (2.05, 0.6)]), (RED_I, [(0.3, 0.32), (0.6, 0.72), (0.95, 0.98), (1.3, 1.0), (1.6, 0.86), (1.76, 0.72)]), (INK_, [(1.64, 0.62), (1.64, 0.76), (1.72, 0.92), (1.8, 0.76), (1.8, 0.62)])], [(1.72, 0.74, 0.05)])
plates(-4.7, 31.9, 0, -Q); plates(-4.7, 34.9, 0, -Q)

# ================================================================ Forge, lathes, powder
for x, y, h_ in ((0.25, 18.2, 0),):
    p = kit.panel("work.hot", "rail", "steelColumn", (x, y, L[0] + 0.92), 0.4, 0, (0.7, 0.08, 0.1), 0, set=OCC, supports="anvil1"); m = p.mesh(None, True); m.box((-0.35, -0.035, -0.035), (0.05, 0.035, 0.035), IRONW); m.box((0.05, -0.04, -0.035), (0.35, 0.04, 0.035), HOT)
p = kit.panel("work.iron", "rail", "steelColumn", (7.3, 20.0, L[0] + 1.02), 0, 0, (0.5, 0.05, 0.5), 0, set=OCC, supports=next(q.name for q in kit.panels if q.name.startswith("crucible"))); m = p.mesh((7.3, 20.0, L[0]), True); m.face([(0.27 * math.cos(i * math.pi / 6), 0.27 * math.sin(i * math.pi / 6), 0.84) for i in range(12)], HOT, (0, 0, 1)); kit.light((7.3, 20.0, L[0] + 1.6), "#ff9a48", 300, 9, "forge", flicker=0.2)
m = thing("castings", -3.2, 24.0, 2.4, 0.7, 0.6, 0, 0.0, set_=OCC); [bolt(m, (-1.1, -0.25 + 0.11 * i, 0.08 + 0.1 * (i % 2)), (1.1, -0.25 + 0.11 * i, 0.08 + 0.1 * (i % 2))) for i in range(5)]
fire(-4.9, 18.4); fire(8.9, 27.6)
cloth("cloth.forge", (-0.6, 24.48, L[0] + 5.2), (0, -1), 1.5, 3.4); cloth("cloth.bay", (BAY - 0.12, 36.6, L[0] + 5.4), (-1, 0), 1.7, 3.6)
for i in range(1, 4):  # siege bolts between the centres of three lathes
    e = next(q for q in kit.panels if q.name == f"lathe{i}"); x, y = e.center[:2]; p = kit.panel(f"work.bolt{i}", "rail", "steelColumn", (x, y, L[1] + 1.12), e.yaw, 0, (1.3, 0.1, 0.1), 1, set=OCC, supports=e.name); bolt(p.mesh(None, True), (-0.4, 0, 0), (0.72, 0, 0))
m = thing("bolts", 22.7, 28.4, 0.9, 1.6, 0.9, 1, 0.0, build="woodPost", set_=OCC); [m.box((-0.45, v - 0.05, 0), (0.45, v + 0.05, 0.3), TIMBER, "z-") for v in (-0.6, 0.6)]; [bolt(m, (-0.36 + 0.145 * i + 0.07 * (j % 2), -0.8, 0.36 + 0.13 * j), (-0.36 + 0.145 * i + 0.07 * (j % 2), 0.8, 0.36 + 0.13 * j), fins=j == 2 or i in (0, 4 - j)) for j in range(3) for i in range(5 - j)]
cloth("cloth.lathes", (18.6, 24.6, L[1] + 4.4), (0, 1), 1.4, 2.9)
for x, y, n, r_, t in ((-4.9, -4.2, 3, 2, 0.0), (6.0, -2.0, 4, 2, 0.0), (9.4, -11.6, 3, 1, Q)): kegs(x, y, 2, n, r_, t)
m = thing("sieve", 0.6, -4.7, 1.3, 0.8, 1.0, 2, 0.1, build="woodPost", set_=OCC); m.box((-0.65, -0.4, 0.72), (0.65, 0.4, 0.78), TIMBER); [m.box((u - 0.04, v - 0.04, 0), (u + 0.04, v + 0.04, 0.72), TIMBER, "z- z+") for u in (-0.55, 0.55) for v in (-0.3, 0.3)]; m.lathe([(0.27, 0.78), (0.27, 0.94)], (-0.2, 0, 0), "lumber#a08258@0.4", 12); m.lathe([(0.26, 0.86), (0, 0.9)], (-0.2, 0, 0), "paint#1d1d1f@0.6", 12); m.lathe([(0.12, 0.78), (0, 0.9)], (0.4, 0.1, 0), "paint#1d1d1f@0.6", 9)
m = thing("board", -4.0, -8.3, 0.9, 0.3, 1.7, 2, -Q, build="woodPost", set_=OCC); m.box((-0.45, -0.02, 0.9), (0.45, 0.02, 1.6), "paint#c9a22a@0.2"); m.box((-0.04, 0.02, 0), (0.04, 0.08, 1.5), TIMBER, "z-"); m.box((-0.3, -0.15, 0), (0.3, 0.15, 0.05), TIMBER, "z-"); [m.text(w_, (0, -0.021, z_), 0.17, "paint#2a2624@0.1", 0.004, right=(1, 0, 0), fit=0.86) for w_, z_ in (("POWDER", 1.3), ("NO FIRE", 1.02))]
kegs(11.0, 7.4, 0, 3, 2, Q); kegs(11.0, 5.4, 0, 3, 2, Q)

# ================================================================ Hall, lecture hall, upper floors
cloth("cloth.hall1", (18.6, -16.74, L[3] - 0.1), (0, -1), 1.7, 4.0, ("floor",)); cloth("cloth.hall2", (22.4, -16.74, L[3] - 0.1), (0, -1), 1.7, 4.0, ("floor",))
arms(27.1, -20.7, 1, -Q)
plates(26.0, -15.9, 1, 0.0)
m = thing("plan", -8.1, -22.8, 2.6, 0.5, 2.2, 1, -Q, build="woodPost", set_=OCC); [m.beam((u, 0.25, 0), (u, 0.0, 2.2), 0.05, 0.05, TIMBER, up=(1, 0, 0)) for u in (-1.1, 1.1)]; qp = lambda u, v, o: (1.3 - u, 0.05 + o, 0.65 + v)
m.box((-1.3, 0.03, 0.65), (1.3, 0.06, 2.15), "paint#e4dcc6@0.15"); hill = lambda r: [(1.75 + r * 1.3 * math.cos(a * math.pi / 6), 0.95 + r * math.sin(a * math.pi / 6)) for a in range(13)]
draw(m, qp, [(INK_, hill(0.4)), (INK_, hill(0.27)), (INK_, [(1.62, 0.88), (1.88, 0.88), (1.88, 1.02), (1.62, 1.02), (1.62, 0.88)]), (INK_, [(0.35, 0.3), (0.75, 0.3), (0.75, 0.7), (0.35, 0.7), (0.35, 0.3)]), (RED_I, [(0.6, 0.6), (0.9, 0.72)]), (RED_I, [(1.05, 0.78), (1.35, 0.88)]), (RED_I, [(1.45, 0.9), (1.6, 0.94)])], [(1.75, 0.95, 0.05)], 0.022)
def cot(x, y, k, turn=0.0, col="canvas#5d6446@0.4"): m = thing("cot", x, y, 0.8, 1.95, 0.5, k, turn, build="woodPost", set_=OCC); m.box((-0.4, -0.95, 0.36), (0.4, 0.95, 0.42), col); [m.beam((-0.38, v, 0.02), (0.38, v, 0.36), 0.035, 0.035, POLE, caps=False) for v in (-0.7, 0.7)]; [m.beam((0.38, v, 0.02), (-0.38, v, 0.36), 0.035, 0.035, POLE, caps=False) for v in (-0.7, 0.7)]; m.box((-0.38, -0.5, 0.42), (0.38, 0.93, 0.47), "canvas#7a6a52@0.5", "z-"); m.box((-0.28, -0.92, 0.42), (0.28, -0.6, 0.52), HEMP, "z-")
for x in (9.0, 11.6, 13.0): cot(x, 8.0, 4)
for x in (-1.4, 0.2, 1.8): cot(x, 8.0, 4)
arms(16.6, 8.6, 4, -Q)
p = kit.panel("plan.flags", "rail", "railing", (20.6, -21.6, L[4] + 1.1), 0, 0, (3.4, 0.4, 1.2), 4, set=OCC, supports=next(q.name for q in kit.panels if q.name.startswith("model") and q.kind == "parapet")); m = p.mesh((20.6, -21.6, L[4]), True)
for u, v, c in ((-0.9, -0.2, RED_I), (-0.55, 0.35, RED_I), (0.4, 0.45, INK_), (1.3, -0.5, RED_I), (1.6, 0.1, INK_)): m.beam((u, v, 0.9), (u, v, 1.3), 0.008, 0.008, STEEL, up=(1, 0, 0), caps=False); [m.face([(u, v + 0.002 * o, 1.3), (u + 0.13, v + 0.002 * o, 1.25), (u, v + 0.002 * o, 1.2)], c, (0, o, 0)) for o in (1, -1)]
cloth("cloth.map", (13.2, -21.6, L[4] + 3.8), (1, 0), 1.5, 3.0)
fire(-36.8, -20.2, 1, strength=500); m = thing("trestle", -34.4, -18.4, 0.8, 2.6, 0.78, 1, 0.1, build="woodPost", set_=OCC); m.box((-0.4, -1.3, 0.72), (0.4, 1.3, 0.78), TIMBER); [m.box((-0.35, v - 0.04, 0), (0.35, v + 0.04, 0.72), DARKWOOD, "z- z+") for v in (-1.0, 1.0)]; [m.lathe([(0.05, 0.78), (0.1, 0.84)], (0.15 * (-1) ** i, -1.0 + 0.5 * i, 0), "steel#8d8f90@0.3", 7) for i in range(5)]

# ================================================================ Outside: fires and plates before the corner doors, a bolt thrower on the highest deck
for x, y in ((31.0, -20.7), (21.4, -30.2)): fire(x, y, 1, 2.42, False, 700, 0.5)
for x, y, t in ((32.6, -26.6, -2.2), (31.4, -28.9, -2.5)): plates(x, y, 1, t, 1.8, 2.4, False, 0.5)
TW = 25.1; tx, ty = 24.6, -7.4
m = kit.panel("thrower", "parapet", "woodPost", (tx, ty, TW + 0.75), GTURN, 0, (1.2, 1.5, 2.6), 7, set=OCC, supports=nearest((tx, ty, TW - 0.1), ("roof",))).mesh((tx, ty, TW), False)
for u, v in ((-0.55, -1.1), (0.55, -1.1), (0.0, 1.1)): m.beam((u, v, 0), (0, 0, 1.0), 0.1, 0.1, TIMBER, up=(0, 0, 1) if v else (1, 0, 0))
m.beam((0, -1.25, 1.0), (0, 1.25, 1.3), 0.16, 0.14, TIMBER); [m.beam((0, 1.05, 1.28), (s_ * 1.05, 0.6, 1.24), 0.07, 0.12, "steel#55575a@0.3") for s_ in (-1, 1)]; [m.beam((s_ * 1.05, 0.6, 1.24), (0, -0.55, 1.16), 0.015, 0.015, HEMP, caps=False) for s_ in (-1, 1)]; bolt(m, (0, -0.55, 1.21), (0, 1.5, 1.45), 0.05)
def pole(x, y, z, top, k, foot=None, wide=1.3, tall=2.4):
    """A pole with the king's cloth. On the ground its foot goes down to where the earth carries it."""
    low = z if foot is None else foot; p = kit.panel(nm("pole"), "column", "woodPost", (x, y, (low + top) / 2), GTURN, 0, (0.1, top - low, 0.1), 0 if foot is not None else k, set=OCC, health=90, **({} if foot is not None else {"supports": nearest((x, y, z - 0.1), ("roof",))})); m = p.mesh((x, y, 0), False); m.tube((0, 0, z), (0, 0, top), 0.045, POLE, 7); m.lathe([(0.0, top), (0.09, top + 0.12), (0.0, top + 0.3)], (0, 0, 0), "steel#c59a45@0.2", 8); m.beam((-0.1, 0, top - 0.2), (wide, 0, top - 0.2), 0.04, 0.04, POLE)
    pos = lambda u, v, d=0.0: (0.08 + u, 0.05 * math.sin(u * 4 + v) + d, top - 0.24 - v)
    for i in range(4):
        for j in range(3): a, c = wide * i / 4, wide * (i + 1) / 4; [m.quad(pos(a, tall * j / 3, 0.004 * o), pos(c, tall * j / 3, 0.004 * o), pos(c, tall * (j + 1) / 3, 0.004 * o), pos(a, tall * (j + 1) / 3, 0.004 * o), FIELD, (0, o, 0)) for o in (1, -1)]
    for o in (1, -1): device(m, lambda u, v, d, o=o: pos(wide / 2 + u * -o, tall * 0.4 - v, (0.008 + d) * o), wide * 0.85)
cloth("cloth.tower", (29.33, -6.6, 24.6), (1, 0), 3.4, 7.2, inside=False); pole(33.4, -21.2, 2.4, 8.2, 0, 0.5); pole(22.6, -31.6, 2.4, 8.2, 0, 0.5)
# Laboratories burn cold and white, the works warm: the fight goes from one to the other.
for l in kit.lights:
    if l["circuit"] in ("level3", "lasers") and l["color"] == "#fff1dc": l["color"] = "#dbe8ff"
for n, p, note in (("Great gun, breech", (0.2, 31.6, L[0]), "hangs in the hoist, aimed through the north window at Old Main"), ("Great gun, muzzle", (5.4, 38.0, L[0]), "the muzzle is 4 m over this point"), ("Shells", (1.0, 28.6, L[0]), ""), ("Forge fire", (5.5, 18.2, L[0]), "sparks: furnace mouth and the glowing bar on the anvil at building 0.3, 18.2"), ("Siege bolts at the lathes", (23.6, 30.6, L[1]), "sparks: the three lathes along the garden wall"), ("Powder in the clean room", (3.0, -3.8, L[2]), "kegs; no fire within 12 m"), ("Powder at the lift room", (9.4, 6.6, L[0]), "second store of kegs"), ("Plan of the attack", (-6.6, -22.4, L[1]), "in front of the blackboards"), ("War table", (20.6, -23.9, L[4]), "over the forecourt"), ("Bolt thrower", (24.0, -5.0, TW), "highest deck"), ("Sleeping room", (10.3, 6.0, L[4]), "")): kit.place("Occupation: set `occupied`", n, p, note)
