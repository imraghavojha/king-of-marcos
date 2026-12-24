"""The clock house: every clock of the town comes here once. Nothing in it is a copy of a real clock; names and dates are made up."""
from base import *
import shell

top, ZC = shell.top, C
TAU = 2 * math.pi
def hands(q, hh, mm, r, y=-0.02, tone=HAND, t=0.022):
    """Two hands on a dial at the origin that looks to -y (x runs right as one reads it)."""
    for a, k, w in ((TAU * (hh + mm / 60) / 12, 0.55, t * 1.4), (TAU * mm / 60, 0.86, t)): q.beam((-0.08 * r * math.sin(a), y, -0.08 * r * math.cos(a)), (r * k * math.sin(a), y, r * k * math.cos(a)), w, 0.006, tone, up=(0, 1, 0), caps=False)
def dial(q, r, hh, mm, rim=WALNUT, face=DIAL, deep=0.07, sides=14, ticks=12, pend=0.0):
    """A wall clock whose back stands at y = 0."""
    n = sides; ring = lambda k, o: (k * math.sin(TAU * o / n), k * math.cos(TAU * o / n))
    for i in range(n):
        (a, za), (c, zc) = ring(r * 1.14, i), ring(r * 1.14, i + 1); (e, ze), (g, zg) = ring(r, i), ring(r, i + 1); d = (math.sin(TAU * (i + 0.5) / n), 0, math.cos(TAU * (i + 0.5) / n)); q.quad((a, 0, za), (c, 0, zc), (c, -deep, zc), (a, -deep, za), rim, d); q.quad((a, -deep, za), (c, -deep, zc), (g, -deep * 0.8, zg), (e, -deep * 0.8, ze), rim, (0, -1, 0))
    q.face([(ring(r, i)[0], -deep * 0.75, ring(r, i)[1]) for i in range(n)], face, (0, -1, 0))
    for i in range(ticks): a = TAU * i / ticks; q.beam((0.8 * r * math.sin(a), -deep * 0.78, 0.8 * r * math.cos(a)), (0.93 * r * math.sin(a), -deep * 0.78, 0.93 * r * math.cos(a)), 0.1 * r if i % 3 == 0 else 0.05 * r, 0.003, HAND, up=(0, 1, 0), caps=False)
    hands(q, hh, mm, r, -deep * 0.82, HAND, max(0.008, 0.06 * r))
    if pend: q.box((-r * 0.6, -deep, -r - pend), (r * 0.6, 0, -r * 0.9), rim, "y+"); q.quad((-r * 0.45, -deep - 0.002, -r - pend * 0.9), (r * 0.45, -deep - 0.002, -r - pend * 0.9), (r * 0.45, -deep - 0.002, -r * 1.16), (-r * 0.45, -deep - 0.002, -r * 1.16), DARK, (0, -1, 0)); q.tube((0.02, -deep - 0.006, -r), (0.05, -deep - 0.006, -r - pend * 0.6), 0.004, BRASS, 3, caps=False); q.lathe([(0, -0.008), (0.05, 0), (0, 0.008)], BRASS, (0.05, -deep - 0.01, -r - pend * 0.66), 8)
def hang_clock(x, y, z, way, zc, r, hh, mm, **k): t = math.atan2(way[0], -way[1]); p_ = b.on(x + way[0] * 0.3, y + way[1] * 0.3, z); dial(Prop(p_, x, y, zc, t), r, hh, mm, **k)
def tallcase(q, hh, mm, tone=WALNUT, high=2.15):
    q.box((-0.28, -0.17, 0), (0.28, 0.17, 0.5), tone, "z-"); q.box((-0.21, -0.13, 0.5), (0.21, 0.13, high - 0.55), tone, "z- z+"); q.box((-0.28, -0.17, high - 0.55), (0.28, 0.17, high), tone); q.box((-0.31, -0.2, high), (0.31, 0.19, high + 0.06), tone); q.box((-0.24, -0.185, 0.06), (0.24, -0.17, 0.44), PINE, "y+"); q.quad((-0.15, -0.132, 0.62), (0.15, -0.132, 0.62), (0.15, -0.132, high - 0.64), (-0.15, -0.132, high - 0.64), DARK, (0, -1, 0)); q.tube((0, -0.136, high - 0.6), (0.04, -0.136, 0.9), 0.006, BRASS, 3, caps=False); q.lathe([(0, -0.01), (0.075, 0), (0, 0.01)], BRASS, (0.04, -0.142, 0.86), 9); [q.tube((s_ * 0.08, -0.138, 1.0 + 0.2 * s_), (s_ * 0.08, -0.138, 1.24 + 0.2 * s_), 0.022, BRASS, 6) for s_ in (-1, 1)]
    p_ = R.sub(q, 0, -0.17, high - 0.28); dial(p_, 0.19, hh, mm, BRASS, deep=0.02, sides=12)

# ---- The hall: walls of clocks that all stopped at another hour; one of them is right.
r = Dice(17); CASES = (WALNUT, OAKY, "planks#6d4a2e@0.15", BRASS, "paint#2f3638@0.2", "paint#7a2b2a@0.2", "paint#3f5c50@0.2", "planks#a5835c@0.15")
def wall(x0, y0, x1, y1, face, doors, lo, hi, seed):
    """Fills a wall with clocks from the dado to the rafters, leaving the doors out."""
    d = Dice(seed); L = math.dist((x0, y0), (x1, y1)); u = 0.28; ux, uy = (x1 - x0) / L, (y1 - y0) / L
    while u < L - 0.2:
        rows = 0; big = d(0.13, 0.27); z = lo + d(0.0, 0.2)
        if any(a - big * 1.2 - 0.1 < u < c + big * 1.2 + 0.1 for a, c in doors): z = max(z, 3.05)
        while z + big * 1.2 < hi:
            rr = min(big, d(0.11, 0.27)); pend = d(0.2, 0.42) if d() < 0.35 else 0.0; zc = z + rr * 1.14 + pend
            if zc + rr * 1.2 > hi: break
            hang_clock(x0 + ux * u, y0 + uy * u, G, face, zc, rr, int(d(0, 12)), int(d(0, 60)), rim=d.pick(CASES), sides=(8, 12, 14, 12)[int(d(0, 4)) % 4], ticks=12 if rr > 0.17 else 4, pend=pend, face=d.pick((DIAL, DIAL, "paint#d9cba6@0.15", "paint#e9e8e2@0.05", "paint#2b2f33@0.1") [:4])); z = zc + rr * 1.14 + d(0.1, 0.24)
        u += big * 2.28 + d(0.1, 0.22)
wall(HX0 + 0.09, HY0, HX0 + 0.09, HY1, (1, 0), [(5.4, 6.4)], 1.35, 4.7, 3); wall(HX0, HY1 - 0.09, HX1, HY1 - 0.09, (0, -1), [(2.4, 3.6), (8.1, 10.2)], 1.35, 4.6, 5); wall(HX1 - 0.09, HY1, HX1 - 0.09, HY0, (-1, 0), [(3.1, 5.0), (6.4, 7.45)], 1.35, 4.7, 9); wall(HX1, HY0 + 0.09, HX0, HY0 + 0.09, (0, 1), [(0.5, 2.9), (6.5, 9.1)], 1.35, 4.6, 11)
m = b.on(CX, HY1 - 0.4, G)
# The dial in the floor, five metres across, and the pendulum that hangs from the ridge over its middle.
RD = 2.55
def on_floor(pts, tone, z=0.004): c = [sum(p_[k] for p_ in pts) / len(pts) for k in (0, 1)]; b.on(CX + c[0], CY + c[1], G).face([(CX + p_[0], CY + p_[1], G + z) for p_ in pts], tone, (0, 0, 1))
pt = lambda a, k: (k * math.sin(a), k * math.cos(a)); n = 48
for i in range(n):
    a, c = TAU * i / n, TAU * (i + 1) / n
    for k0, k1, tone in ((RD, RD - 0.09, "steel#8f6c34@0.3"), (RD - 0.09, 1.75, "granite#e3dac2@0.15"), (1.75, 1.69, "steel#8f6c34@0.3"), (1.69, 0.9, ("granite#7c8a86@0.15", "granite#8d9a94@0.15")[i // 4 % 2])): on_floor([pt(a, k0), pt(c, k0), pt(c, k1), pt(a, k1)], tone)
on_floor([pt(TAU * i / 16, 0.9) for i in range(16)], "granite#4a3f38@0.15")
for i in range(60): a = TAU * i / 60; w = 0.022 if i % 5 else 0.05; on_floor([(pt(a, 2.42)[0] + s_ * w / 2 * math.cos(a), pt(a, 2.42)[1] - s_ * w / 2 * math.sin(a)) for s_ in (-1, 1)] + [(pt(a, 2.3)[0] + s_ * w / 2 * math.cos(a), pt(a, 2.3)[1] - s_ * w / 2 * math.sin(a)) for s_ in (1, -1)], HAND, 0.007)
STROKES = {"I": [(0, -.5, 0, .5)], "V": [(-.3, .5, 0, -.5), (0, -.5, .3, .5)], "X": [(-.3, .5, .3, -.5), (-.3, -.5, .3, .5)]}
for i, w in enumerate(("XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI")):  # numerals as bars
    a = TAU * i / 12; wide = [0.1 if c == "I" else 0.2 for c in w]; u = -sum(wide) / 2
    for c, wd in zip(w, wide):
        for p0, z0, p1, z1 in STROKES[c]:
            q0, q1 = [(u + wd / 2 + p_ * 0.22, 2.02 + z_ * 0.36) for p_, z_ in ((p0, z0), (p1, z1))]; dx, dy = q1[0] - q0[0], q1[1] - q0[1]; l = math.hypot(dx, dy); ox, oy = -dy / l * 0.02, dx / l * 0.02; on_floor([(p_[0] * math.cos(a) + p_[1] * math.sin(a), -p_[0] * math.sin(a) + p_[1] * math.cos(a)) for p_ in ((q0[0] + ox, q0[1] + oy), (q1[0] + ox, q1[1] + oy), (q1[0] - ox, q1[1] - oy), (q0[0] - ox, q0[1] - oy))], HAND, 0.008)
        u += wd
def pendulum(q):
    q.lathe([(0.0, 0.06), (0.1, 0.1), (0.24, 0.3), (0.26, 0.42), (0.2, 0.56), (0.06, 0.64), (0.03, 0.74), (0, 0.74)], BRASS, sides=16); q.lathe([(0.0, 0.0), (0.03, 0.08), (0, 0.1)], STEEL, sides=6); q.ring((0, 0, 0.37), 0.262, 0.012, "steel#6f5426@0.2", (0, 0, 1), 16, 4)
P0 = kit.panel("pendulum", "parapet", "metalSheet", (CX, CY, G + 0.4), 0, 0, (0.55, 0.8, 0.55), 0); pendulum(Prop(P0.mesh(None, True), 0, 0, -0.36)); m = P0.mesh((0, 0, 0), True); m.tube((CX, CY, G + 0.75), (CX, CY, 5.35), 0.012, STEEL, 5, caps=False); m.beam((CX - 0.95, CY, 5.36), (CX + 0.95, CY, 5.36), 0.1, 0.12, WALNUT)
for i in range(8): a = TAU * (i + 0.5) / 8; x, y = CX + 1.0 * math.cos(a), CY + 1.0 * math.sin(a); m = b.on(x, y, G); m.lathe([(0.05, 0), (0.05, 0.03), (0.018, 0.06), (0.018, 0.5), (0.035, 0.54), (0, 0.56)], (x, y, G), BRASS, 7); a1 = a + TAU / 8; x1, y1 = CX + 1.0 * math.cos(a1), CY + 1.0 * math.sin(a1); mid = ((x + x1) / 2, (y + y1) / 2, G + 0.36); m.tube((x, y, G + 0.5), mid, 0.014, "canvas#6a2f2a@0.3", 4, caps=False); m.tube(mid, (x1, y1, G + 0.5), 0.014, "canvas#6a2f2a@0.3", 4, caps=False)
for i, (x, y, t, hh, mm) in enumerate(((HX0 + 0.3, -0.9, math.pi / 2, 4, 12), (HX0 + 0.3, 0.5, math.pi / 2, 8, 41), (HX0 + 0.3, 1.9, math.pi / 2, 11, 3), (-3.0, HY1 - 0.3, 0.0, 2, 27), (-1.4, HY1 - 0.3, 0.0, 6, 55), (0.6, HY1 - 0.3, 0.0, 10, 9), (HX1 - 0.3, 5.4, -math.pi / 2, 1, 38), (0.4, HY0 + 0.3, math.pi, 7, 16), (1.5, HY0 + 0.3, math.pi, 3, 50))): solid(f"tall.{i}", x, y, G, 0.6, 0.4, 2.2, lambda q, i=i, hh=hh, mm=mm: tallcase(q, hh, mm, (WALNUT, OAKY, "planks#6d4a2e@0.15")[i % 3], 2.0 + 0.1 * (i % 3)), t)
for x, y in ((-3.2, 0.2), (4.2, 0.2), (-3.2, 4.5), (4.2, 4.5)): globe(x, y, 5.0, 1.15, 0.17, "hall", 640, 8, level=C)
lamp_light(CX, CY, 4.9, "hall", 900, 9, "#fff0cc")

# ---- The south room: the town clock lies open on trestles, its dial leans on the wall.
def wheel(q, c, r_, n_=20, tone=BRASS, thick_=0.035, axis="y", spokes=5):
    """A toothed wheel; the axis runs along y (standing) or z (lying)."""
    x, y, z = c; at = (lambda k, a, o: (x + k * math.sin(a), y + o, z + k * math.cos(a))) if axis == "y" else (lambda k, a, o: (x + k * math.sin(a), y + k * math.cos(a), z + o)); d = (lambda s_: (0, s_, 0)) if axis == "y" else (lambda s_: (0, 0, s_)); t = thick_ / 2
    for i in range(n_):
        a0, a1, a2 = TAU * i / n_, TAU * (i + 0.5) / n_, TAU * (i + 1) / n_
        for s_ in (-1, 1): q.face([at(r_ * 0.8, a0, s_ * t), at(r_, a0, s_ * t), at(r_, a1, s_ * t), at(r_ * 0.92, a1, s_ * t), at(r_ * 0.92, a2, s_ * t), at(r_ * 0.8, a2, s_ * t)], tone, d(s_))
        o = at(1, a0 + (a1 - a0) / 2, 0); q.face([at(r_, a0, -t), at(r_, a1, -t), at(r_, a1, t), at(r_, a0, t)], tone, tuple(o[k] - c[k] for k in range(3))); o = at(1, a1 + (a2 - a1) / 2, 0); q.face([at(r_ * 0.92, a1, -t), at(r_ * 0.92, a2, -t), at(r_ * 0.92, a2, t), at(r_ * 0.92, a1, t)], tone, tuple(o[k] - c[k] for k in range(3)))
    for i in range(spokes): a = TAU * i / spokes; q.beam(at(r_ * 0.08, a, 0), at(r_ * 0.82, a, 0), 0.05 * r_ + 0.012, thick_ * 0.8, tone, up=d(1), caps=False)
    q.tube(at(0, 0, -0.12), at(0, 0, 0.12), 0.1 * r_ + 0.006, STEEL, 7)
def movement(q):
    G_ = "paint#33463c@0.25"
    for v in (-0.45, 0.45): q.box((-1.05, v - 0.04, 0.72), (1.05, v + 0.04, 0.84), G_); q.box((-1.05, v - 0.04, 1.62), (1.05, v + 0.04, 1.72), G_); [q.box((u - 0.04, v - 0.04, 0.84), (u + 0.04, v + 0.04, 1.62), G_, "z- z+") for u in (-1.0, -0.2, 0.55, 1.0)]
    for u in (-1.0, 1.0): q.box((u - 0.05, -0.45, 0.72), (u + 0.05, 0.45, 0.82), G_); q.box((u - 0.05, -0.45, 1.62), (u + 0.05, 0.45, 1.7), G_)
    [q.box((u - 0.07, -0.5, 0), (u + 0.07, 0.5, 0.1), "planks#75573a@0.35") or [q.beam((u, s_ * 0.45, 0.05), (u, s_ * 0.3, 0.72), 0.09, 0.09, "planks#75573a@0.35", up=(1, 0, 0), caps=False) for s_ in (-1, 1)] for u in (-0.8, 0.8)]
    wheel(q, (-0.6, -0.2, 1.2), 0.4, 28); wheel(q, (0.1, -0.05, 1.32), 0.28, 20); wheel(q, (0.42, 0.18, 1.12), 0.2, 16); wheel(q, (0.76, -0.1, 1.3), 0.26, 20); wheel(q, (-0.62, 0.22, 1.28), 0.24, 18, STEEL); q.tube((-0.62, 0.0, 1.2), (-0.62, 0.4, 1.2), 0.14, "canvas#8f7a55@0.4", 10); q.tube((0.76, 0.02, 1.3), (0.76, 0.4, 1.3), 0.12, "canvas#8f7a55@0.4", 10)
    q.beam((0.1, 0.3, 1.7), (0.1, 0.3, 2.15), 0.03, 0.03, STEEL); q.tube((0.1, 0.3, 2.1), (1.5, 0.3, 2.1), 0.02, STEEL, 6)
solid("town.works", -4.6, -4.5, G, 2.2, 1.0, 1.75, movement, 0.0, build="metalSheet")
def towndial(q):  # 2.7 m of iron and milk glass, leaning
    n_, r_ = 28, 1.32; tilt = 0.17; at = lambda k, a, o=0.0: (k * math.sin(a), -0.02 - (1.4 + k * math.cos(a)) * -tilt * 0.9 - 0.3 - o, 1.36 + k * math.cos(a)); d = (0, -1, 0.17)
    q.face([at(r_, TAU * i / n_) for i in range(n_)], "paint#ece5cf@0.15", d); q.face([at(r_, TAU * i / n_, -0.05) for i in range(n_)], DARK, (0, 1, -0.17)); [q.beam(at(r_, TAU * i / n_, 0.02), at(r_, TAU * (i + 1) / n_, 0.02), 0.08, 0.09, "paint#33463c@0.25", up=d) for i in range(n_)]
    for i in range(12): a = TAU * i / 12; q.beam(at(0.98, a, 0.012), at(1.2, a, 0.012), 0.1 if i % 3 == 0 else 0.05, 0.012, HAND, up=d, caps=False); q.beam(at(0.16, a, 0.006), at(0.92, a, 0.006), 0.018, 0.01, "paint#33463c@0.25", up=d, caps=False)
    for a, k, w in ((TAU * 0.86, 0.72, 0.12), (TAU * 0.2, 1.1, 0.08)): q.beam(at(-0.2, a, 0.05), at(k, a, 0.05), w, 0.02, HAND, up=d); q.face([at(k, a - 0.09, 0.05), at(k + 0.14, a, 0.05), at(k, a + 0.09, 0.05)], HAND, d)
solid("town.dial", 1.55, -8.4, G, 2.8, 0.6, 2.72, towndial, -math.pi / 2, build="metalSheet")
def bell(q, r_, tone="steel#7a6a42@0.35"): q.lathe([(r_ * 0.98, 0), (r_, 0.06 * r_), (r_ * 0.76, r_ * 0.45), (r_ * 0.6, r_ * 1.0), (r_ * 0.5, r_ * 1.32), (r_ * 0.2, r_ * 1.45), (0, r_ * 1.46)], tone, sides=16); q.ring((0, 0, r_ * 1.52), r_ * 0.14, r_ * 0.05, tone, (0, 1, 0), 8, 4)
for i, (x, y, r_) in enumerate(((-12.2, -9.9, 0.55), (-10.95, -10.2, 0.4), (-12.4, -8.7, 0.3))): solid(f"bell.{i}", x, y, G, r_ * 2, r_ * 2, r_ * 1.6 + 0.14, lambda q, r_=r_: (q.box((-r_, -r_ * 0.8, 0), (r_, -r_ * 0.4, 0.12), "planks#75573a@0.35"), q.box((-r_, r_ * 0.4, 0), (r_, r_ * 0.8, 0.12), "planks#75573a@0.35"), bell(R.sub(q, 0, 0, 0.12), r_)), 0.3 * i, build="metalSheet")
solid("town.bench", -11.4, -2.2, G, 3.4, 0.8, 0.9, lambda q: (R.workbench(q, 3.4, 0.8, seed=8), wheel(q, (0.3, 0.0, 0.95), 0.22, 16, axis="z"), wheel(q, (0.9, 0.1, 0.94), 0.14, 14, axis="z"), wheel(q, (-0.4, 0.12, 0.94), 0.12, 12, axis="z")), 0.0); R.toolboard(prop(-11.4, HY0 - 0.09, G), 2.6, 1.1, 1.25, 6)
def gantry(q):  # chain hoist on an A-frame over the works
    T_ = "paint#b5862c@0.35"; [[q.beam((s_ * 1.75, v, 0.05), (s_ * 1.75, 0, 2.9), 0.09, 0.09, T_, up=(1, 0, 0)) for v in (-0.75, 0.75)] for s_ in (-1, 1)]; q.beam((-1.9, 0, 2.95), (1.9, 0, 2.95), 0.12, 0.2, T_); q.box((-0.1, -0.1, 2.55), (0.1, 0.1, 2.82), DARK); q.tube((0, 0, 2.55), (0, 0, 2.05), 0.012, STEEL, 4, caps=False); q.ring((0, 0, 2.0), 0.05, 0.014, STEEL, (0, 1, 0), 8, 4); q.tube((0.07, 0, 2.6), (0.12, 0.05, 1.2), 0.008, STEEL, 3, caps=False)
gantry(prop(-4.6, -4.5, G))
def chalk(q): [q.text(t, (0, -0.0215, 2.0 - i * 0.2), 0.11, "paint#e9e6da@0.2", fit=2.0) for i, t in enumerate(("TOWN HALL - NORTH FACE", "4 MIN SLOW", "DO NOT OIL THE FLY", "BACK UP BY SPRING"))]
q = prop(0.8, HY0 - 0.09, G); R.board(q, 2.2, 1.2, 0.95, True, (), 2); chalk(q)
solid("town.rack", W + 0.7, -5.4, G, 2.4, 0.5, 2.0, lambda q: R.rack(q, 2.4, 0.5, 2.0, 4, 5, load=lambda p_, w, d_, hh, k: [wheel(p_, (-w / 2 + 0.25 + i * 0.42, 0.0, 0.17), 0.1 + 0.05 * ((i * 7 + k * 3) % 3), 12, (BRASS, STEEL, "steel#7a6a42@0.35")[(i + k) % 3], spokes=4) for i in range(5)]), math.pi / 2, build="metalSheet")
for x, y in ((-9.8, -4.6), (-9.8, -8.6), (-2.4, -8.6), (-2.0, -4.2)): tube(x, y, ZC, 2.4, "work", 0, 0.4, 760, 8)
solid("town.weights", -0.6, -10.3, G, 1.6, 0.5, 0.75, lambda q: [(q.lathe([(0.13, 0), (0.13, 0.5 + 0.1 * (i % 2)), (0.03, 0.56 + 0.1 * (i % 2)), (0, 0.6 + 0.1 * (i % 2))], ("steel#5b5852@0.45", "steel#6f6a60@0.4")[i % 2], (-0.6 + i * 0.3, 0, 0), 11)) for i in range(5)], build="metalSheet")

# ---- West: the gear cutters and the bench room, where one repairs by a window.
def lathe_(q):
    T_ = "paint#4d6358@0.3"; q.box((-0.75, -0.22, 0), (-0.4, 0.22, 0.8), T_, "z-"); q.box((0.4, -0.22, 0), (0.7, 0.22, 0.8), T_, "z-"); q.box((-0.85, -0.16, 0.8), (0.85, 0.16, 0.95), "steel#8a8d88@0.3"); q.box((-0.85, -0.17, 0.95), (-0.35, 0.17, 1.35), T_); q.tube((-0.35, 0, 1.15), (-0.2, 0, 1.15), 0.12, STEEL, 12); q.box((0.45, -0.1, 0.95), (0.8, 0.1, 1.2), T_); q.tube((0.45, 0, 1.15), (0.25, 0, 1.15), 0.03, STEEL, 7); q.box((-0.1, -0.24, 0.95), (0.2, 0.16, 1.05), "steel#8a8d88@0.3"); q.ring((0.05, -0.28, 1.0), 0.08, 0.012, STEEL, (0, 1, 0), 10, 4)
for i, (x, y, t) in enumerate(((-11.6, 0.1, 0.15), (-8.6, 0.5, -0.1))): solid(f"cut.lathe{i}", x, y, G, 1.7, 0.5, 1.36, lathe_, t, build="metalSheet")
def cutter(q): T_ = "paint#4d6358@0.3"; q.box((-0.35, -0.3, 0), (0.35, 0.3, 0.75), T_, "z-"); q.box((-0.15, 0.05, 0.75), (0.15, 0.3, 1.75), T_, "z-"); q.box((-0.12, -0.25, 1.35), (0.12, 0.05, 1.6), T_); wheel(q, (0, -0.14, 0.86), 0.24, 24, BRASS, axis="z"); q.tube((0, -0.14, 1.35), (0, -0.14, 1.0), 0.03, STEEL, 7); [q.beam((0, -0.14, 1.62), (0.2 * math.cos(a), -0.14 + 0.2 * math.sin(a), 1.72), 0.02, 0.02, STEEL) for a in (0.4, 2.5, 4.6)]
solid("cut.gear", -5.9, 0.5, G, 0.8, 0.7, 1.75, cutter, 0.3, build="metalSheet"); solid("cut.bench", -10.6, 2.2, G, 3.2, 0.7, 0.9, lambda q: R.workbench(q, 3.2, 0.7, seed=13), 0.0); R.toolboard(prop(-10.6, 2.51, G), 2.4, 1.0, 1.25, 9)
solid("cut.bar", X0 + 0.35, 0.4, G, 0.5, 2.6, 1.7, lambda q: ([q.box((-0.2, v - 0.03, 0), (0.2, v + 0.03, 1.7), "paint#4b4d4b@0.4", "z-") for v in (-1.0, 0, 1.0)], [q.tube((-0.12 + 0.06 * i, -1.25, 0.35 + 0.42 * k), (-0.12 + 0.06 * i, 1.25 - 0.2 * (i % 3), 0.35 + 0.42 * k), 0.018, (BRASS, STEEL)[k % 2], 6) for k in range(3) for i in range(5)], [q.box((-0.2, v - 0.03, 0.27 + 0.42 * k), (0.2, v + 0.03, 0.32 + 0.42 * k), "paint#4b4d4b@0.4") for v in (-1.0, 0, 1.0) for k in range(3)]), build="metalSheet"); [tube(x, 0.5, ZC, 2.4, "work", 0, 0.4, 720, 7.5) for x in (-11.2, -7.2)]; b.poster(-5.09, 1.3, G, (-1, 0), ("OIL",), ("ONE DROP", "NOT TWO"))
def watchbench(q, seed):
    q.box((-0.9, -0.35, 0.92), (0.9, 0.35, 0.98), OAKY); q.box((-0.9, 0.3, 0.98), (0.9, 0.35, 1.3), OAKY); [q.box((u - 0.2, -0.33, 0.0), (u + 0.2, 0.33, 0.92), WALNUT, "z- z+") for u in (-0.68, 0.68)]; [[q.box((u - 0.17, -0.345, 0.08 + 0.2 * k), (u + 0.17, -0.33, 0.25 + 0.2 * k), PINE, "y+") for k in range(4)] for u in (-0.68, 0.68)]; d = Dice(seed)
    for i in range(5): u = -0.7 + 0.32 * i; v = d(-0.15, 0.2); wheel(q, (u, v, 0.99), d(0.03, 0.07), 10, axis="z", thick_=0.012, spokes=3) if i % 2 else (q.box((u - 0.09, v - 0.05, 0.98), (u + 0.09, v + 0.05, 1.2), d.pick(CASES[:4]), "z-"), dial(R.sub(q, u, v - 0.051, 1.1), 0.065, int(d(0, 12)), int(d(0, 60)), BRASS, deep=0.012, sides=9, ticks=4))
    q.tube((0.8, 0.3, 0.98), (0.7, 0.2, 1.5), 0.012, DARK, 4); q.tube((0.7, 0.2, 1.5), (0.2, -0.05, 1.42), 0.012, DARK, 4); q.lathe([(0.085, 1.33), (0.05, 1.43), (0, 1.45)], "paint#3f5c50@0.3", (0.2, -0.05, 0), 8); q.lathe([(0, 1.35), (0.07, 1.34)], "paint#ffe9c0@0!0.8", (0.2, -0.05, 0), 7)
for i, y in enumerate((3.95, 6.15, 8.35)): solid(f"bench.w{i}", X0 + 0.42, y, G, 1.8, 0.7, 1.3, lambda q, i=i: watchbench(q, i + 3), math.pi / 2); R.stool(prop(X0 + 1.2, y - 0.1, G), 0.6)
for i, x in enumerate((-10.4, -8.2)): solid(f"bench.n{i}", x, Y1 - 0.42, G, 1.8, 0.7, 1.3, lambda q, i=i: watchbench(q, i + 9), 0.0); R.stool(prop(x + 0.1, Y1 - 1.25, G), 0.6)
solid("bench.mid", -8.4, 5.9, G, 2.6, 1.2, 0.85, lambda q: (q.box((-1.3, -0.6, 0.79), (1.3, 0.6, 0.85), OAKY), R.legs(q, 2.6, 1.2, 0.79, 0.08, OAKY), q.box((-1.2, -0.5, 0.2), (1.2, 0.5, 0.24), OAKY), [dial(Prop(q.m, *q.at((-1.0 + 0.5 * i, 0.2 - 0.4 * (i % 2), 0.86)), math.atan2(q.s, q.c) + 0.3 * i, -math.pi / 2), 0.16, i * 3 % 12, i * 11, CASES[i], deep=0.04) for i in range(5)], R.papers(q, 0.9, 0.3, 0.85, 3, 4)))
[tube(x, y, ZC, 2.4, "work", 1, 0.4, 720, 7.5) for x in (-11.4, -7.2) for y in (4.6, 8.4)]; b.poster(-5.09, 9.9, G, (-1, 0), ("QUIET",), ("COUNT THE BEATS",)); R.coats(prop(-5.95, 2.69, G, math.pi), 1.4, 4, 5)

# ---- North: tickets and sick clocks on shelves; the porch.
def sick(p_, w, d_, hh, k):
    d = Dice(k * 5 + 1)
    for i in range(6):
        u = -w / 2 + 0.2 + i * (w - 0.3) / 5; t = min(hh - 0.08, d(0.2, 0.34)); q = R.sub(p_, u, d(-0.05, 0.08), 0, d(-0.3, 0.3)); q.box((-0.1, -0.07, 0), (0.1, 0.07, t), d.pick(CASES), "z-"); dial(R.sub(q, 0, -0.071, t * 0.6), 0.075, int(d(0, 12)), int(d(0, 60)), BRASS, deep=0.012, sides=9, ticks=4); q.box((0.04, -0.09, t * 0.1), (0.1, -0.075, t * 0.1 + 0.05), PAPER, "y+")
for i, (x, y, t) in enumerate(((-3.6, Y1 - 0.35, 0.0), (-1.4, Y1 - 0.35, 0.0), (0.8, Y1 - 0.35, 0.0), (-3.85, HY1 + 0.38, math.pi), (0.1, HY1 + 0.38, math.pi))): solid(f"sick.{i}", x, y, G, 2.0, 0.45, 2.1, lambda q, i=i: R.rack(q, 2.0, 0.45, 2.1, 4, 20 + i, load=sick, post=OAKY, deck=OAKY), t, build="woodPost")
[tube(x, 8.5, ZC, 1.6, "room", 0, 0.4, 620, 7) for x in (-3.0, 0.6)]
def desk_(q, l=2.0): q.box((-l / 2, -0.3, 0), (l / 2, 0.3, 1.0), WALNUT, "z-"); q.box((-l / 2 - 0.04, -0.36, 1.0), (l / 2 + 0.04, 0.36, 1.05), OAKY); q.lathe([(0.05, 0), (0.05, 0.02), (0.02, 0.05), (0, 0.06)], BRASS, (0.3, -0.1, 1.05), 8); R.papers(q, -0.4, 0, 1.05, 3, 5, 0.1, 0.16); q.text("CLOCKS IN / CLOCKS OUT", (0, -0.303, 0.6), 0.1, CREAMY, 0.002, fit=l * 0.85)
b.cork(HX1 - 0.09, 9.8, G, (-1, 0), 1.2, 1.0, 8); b.poster(2.42, 7.1, G, (1, 0), ("BRING THE KEY",), ("NAME ON THE TAG",)); globe(4.1, 8.6, ZC, 0.5, 0.17, "hall", 560, 7); R.flowerpot(prop(2.8, 10.1, G), 0.2, 1.0, 4)

# ---- North-east office with the ticket desk; the time room east; the painter south-east.
solid("off.counter", 8.6, 7.4, G, 2.2, 0.6, 1.05, lambda q: desk_(q, 2.2), math.pi / 2); R.office(h, "off.a", 11.4, 8.9, G, math.pi / 2, 0, 6); b.shelf("off.books", 9.4, HY1 + 0.09, 11.6, HY1 + 0.44, G, 2.0, 0, OAKY, face=(0, 1), seed=15); solid("off.files", 13.9, 7.3, G, 1.4, 0.62, 1.36, lambda q: [R.filing(R.sub(q, u, 0), seed=i + 3) for i, u in enumerate((-0.47, 0, 0.47))], -math.pi / 2, build="metalSheet"); [tube(x, 8.4, ZC, 2.4, "room", 0, 0.4, 680, 7.5) for x in (8.4, 12.0)]; b.poster(HX1 + 0.09, 10.0, G, (1, 0), ("OPEN",), ("NINE TO FIVE", "BY WHICH CLOCK"))
def regulator(q, k):  # the clocks that are right: seven cities, one pendulum beat
    q.box((-0.3, -0.12, 0), (0.3, 0.12, 2.3), WALNUT, "z-"); q.quad((-0.24, -0.123, 0.35), (0.24, -0.123, 0.35), (0.24, -0.123, 1.6), (-0.24, -0.123, 1.6), "paint#241d18@0.1", (0, -1, 0)); q.tube((0, -0.13, 1.6), (0, -0.13, 0.75), 0.008, STEEL, 3, caps=False); q.tube((0, -0.135, 0.55), (0, -0.135, 0.8), 0.06, BRASS, 9); dial(R.sub(q, 0, -0.12, 1.9), 0.22, (10 + k * 2) % 12, 9, BRASS, deep=0.03, sides=16); q.box((-0.26, -0.13, 0.08), (0.26, -0.12, 0.26), BRASS, "y+"); q.text(("HAWAII", "DENVER", "MARCOS", "NEW YORK", "LONDON", "CAIRO")[k], (0, -0.132, 0.13), 0.075, HAND, 0.002, fit=0.48)
for k in range(6): solid(f"reg.{k}", (7.3, 8.25, 9.2, 10.15, 11.1, 13.55)[k], HY1 - 0.24, G, 0.6, 0.24, 2.3, lambda q, k=k: regulator(q, k), 0.0)
def telltime(q):  # the machine that says the time on the telephone
    T_ = "paint#6f7f7a@0.25"; q.box((-0.9, -0.35, 0), (0.9, 0.35, 0.95), T_, "z-"); q.box((-0.9, 0.05, 0.95), (0.9, 0.35, 1.8), T_); [q.lathe([(0.24, 0), (0.24, 0.03), (0, 0.03)], "paint#241d18@0.05", (u, -0.12, 0.95), 16) or q.lathe([(0.08, 0.031), (0, 0.032)], ("paint#8f3a2a@0.1", "paint#c9b27f@0.1", "paint#3f5c50@0.1")[i], (u, -0.12, 0.95), 10) or q.beam((u + 0.24, 0.05, 1.03), (u + 0.08, -0.16, 1.0), 0.02, 0.02, STEEL) for i, u in enumerate((-0.55, 0.0, 0.55))]
    [q.box((-0.8 + 0.2 * i, 0.04, 1.5), (-0.72 + 0.2 * i, 0.05, 1.58), ("paint#ff9a5a@0!1.2", "paint#5b2a20@0.1")[i % 3 != 0], "y+") for i in range(9)]; [q.text(w, (u, 0.045, 1.3), 0.07, CREAMY, 0.002, fit=0.5) for w, u in (("HOURS", -0.55), ("MINUTES", 0), ("SECONDS", 0.55))]; q.text("AT THE TONE", (0, 0.045, 1.66), 0.08, CREAMY, 0.002, fit=0.9)
solid("time.machine", 8.6, HY0 + 0.45, G, 1.8, 0.7, 1.8, telltime, math.pi, build="metalSheet"); solid("time.table", 9.6, 2.9, G, 2.4, 1.2, 0.76, lambda q: (q.box((-1.2, -0.6, 0.71), (1.2, 0.6, 0.76), OAKY), R.legs(q, 2.4, 1.2, 0.71, 0.07, OAKY), R.computer(R.sub(q, 0.5, 0.1, 0.76), 4), R.papers(q, -0.5, -0.1, 0.76, 4, 7), R.mug(q, 0.95, 0.35, 0.76))); R.swivel(prop(10.0, 1.95, G, math.pi), "canvas#3f5c50@0.25"); b.chair(8.9, 4.0, G, 0.1, seat="canvas#3f5c50@0.25")
b.shelf("time.books", 10.4, HY0 + 0.09, 11.2, HY0 + 0.42, G, 1.0, 0, OAKY, face=(0, 1), seed=19); [tube(x, 2.2, ZC, 2.4, "room", 1, 0.4, 700, 7.5) for x in (8.0, 11.8)]; R.sofa(prop(13.75, -0.6, G, -math.pi / 2), 1.6, "canvas#5a1f26@0.25")
def world(q):  # a globe with the hours on its ring
    q.lathe([(0.28, 0), (0.26, 0.05), (0.05, 0.12), (0.05, 0.42), (0.12, 0.5), (0, 0.52)], WALNUT, sides=10); q.lathe([(0.55 * math.sin(math.pi * i / 9), 1.1 - 0.55 * math.cos(math.pi * i / 9)) for i in range(10)], "paint#4f7f8c@0.1", sides=18); q.ring((0, 0, 1.1), 0.62, 0.025, BRASS, (0, 0, 1), 20, 4); q.ring((0, 0, 1.1), 0.59, 0.02, BRASS, (1, 0, 0.4), 20, 4); d = Dice(6)
    for i in range(9): a, e = d(0, TAU), d(-0.7, 0.9); c = lambda u, v: tuple(k + o for k, o in zip((0.553 * math.cos(e + v) * math.cos(a + u), 0.553 * math.cos(e + v) * math.sin(a + u), 0.553 * math.sin(e + v)), (0, 0, 1.1))); w = d(0.15, 0.4); q.face([c(-w, -0.1), c(-w * 0.3, -0.24), c(w * 0.8, -0.14), c(w, 0.1), c(0.1, 0.26), c(-w * 0.7, 0.16)], d.pick(("paint#a39a62@0.1", "paint#8a9a62@0.1", "paint#b98a5a@0.1")), (math.cos(a), math.sin(a), 0))
solid("time.world", 11.9, 0.5, G, 1.1, 1.1, 1.7, world)
def easel(q, k): [q.beam((s_ * 0.35, -0.1, 0), (s_ * 0.06, 0.05, 1.75), 0.04, 0.04, PINE, up=(0, 1, 0)) for s_ in (-1, 1)]; q.beam((0, 0.55, 0), (0, 0.06, 1.7), 0.04, 0.04, PINE, up=(1, 0, 0)); q.box((-0.4, -0.1, 0.78), (0.4, -0.02, 0.82), PINE); q.face([(0.41 * math.sin(TAU * i / 16), -0.035, 1.22 + 0.41 * math.cos(TAU * i / 16)) for i in range(16)], PINE, (0, 1, 0)); dial(R.sub(q, 0, -0.04, 1.22), 0.36, 0, 0, CASES[k], deep=0.03, sides=16, ticks=(12, 7, 4)[k])
for k, (x, y, t) in enumerate(((8.0, -4.9, 2.8), (9.7, -4.8, 3.2), (11.4, -5.0, 3.6))): easel(prop(x, y, G, t), k)
solid("paint.bench", 9.6, HY0 - 0.44, G, 3.0, 0.7, 0.9, lambda q: (R.workbench(q, 3.0, 0.7, seed=17, vice=False), [q.lathe([(0.05, 0), (0.05, 0.1), (0, 0.1)], ("paint#8f3a2a@0.1", "paint#efe8d4@0.1", "paint#27485f@0.1", "paint#1f1c1a@0.1", "paint#b5862c@0.1", "paint#3f5c50@0.1")[i % 6], (-1.2 + 0.2 * i, 0.1 * (i % 2), 0.9), 8) for i in range(12)])); solid("paint.dry", X1 - 0.35, -4.4, G, 2.2, 0.6, 1.9, lambda q: ([q.box((u - 0.03, v - 0.03, 0), (u + 0.03, v + 0.03, 1.9), PINE, "z-") for u in (-1.05, 1.05) for v in (-0.25, 0.25)], [q.box((-1.05, v - 0.02, 0.2 + 0.28 * k), (1.05, v + 0.02, 0.23 + 0.28 * k), PINE) for k in range(6) for v in (-0.25, 0.25)], [Prop(q.m, *q.at((-0.7 + 0.7 * (i % 3), 0, 0.245 + 0.28 * (i // 3 * 2 + i % 2))), math.atan2(q.s, q.c), 0).lathe([(0.24, 0), (0.24, 0.015), (0, 0.015)], DIAL, sides=16) for i in range(7)]), -math.pi / 2, build="woodPost"); [tube(x, -4.0, ZC, 2.4, "work", 0, 0.4, 720, 7.5) for x in (8.4, 11.8)]
globe(4.2, -3.8, ZC, 0.5, 0.17, "hall", 560, 7); R.coats(prop(HX1 - 0.09, -2.7, G, -math.pi / 2), 1.2, 4, 8); plaque(b, 5.3, HY0 - 0.09, G, (0, -1), "HALL OF CLOCKS", w=0.5)
for x, y, face, w_, h_, k in ((-6.2, 2.51, (0, -1), 1.2, 0.8, 3), (-6.4, -1.61, (0, 1), 1.0, 0.8, 4), (2.0, -4.9, (-1, 0), 1.0, 0.8, 6), (13.55, HY0 - 0.09, (0, -1), 0.9, 0.8, 8), (7.4, HY0 - 0.09, (0, -1), 0.9, 0.8, 9), (6.09, 5.3, (1, 0), 1.2, 0.9, 10), (12.9, 10.58, (0, -1), 0.8, 0.7, 11), (2.24, 7.0, (-1, 0), 0.6, 0.6, 12), (-4.91, 10.2, (1, 0), 0.6, 0.6, 14)): chart(x, y, G, face, w_, h_, k)

# ---- The army keeps the watch here: hours by candle and sand, a gong, beds of those off duty.
def glass_(q, k=1.0): [q.lathe([(0.09 * k, z), (0.09 * k, z + 0.015), (0, z + 0.015)], WALNUT, sides=9) for z in (0, 0.27 * k)]; q.lathe([(0.0, 0.015), (0.07 * k, 0.02), (0.065 * k, 0.08 * k), (0.012, 0.14 * k), (0.065 * k, 0.21 * k), (0.07 * k, 0.27 * k)], "glass#c4d3cc", sides=9); q.lathe([(0.066 * k, 0.018), (0.05 * k, 0.05 * k), (0, 0.09 * k)], "gravelRoof#c9a765@0.2", sides=8); [q.tube((0.08 * k * math.cos(a), 0.08 * k * math.sin(a), 0), (0.08 * k * math.cos(a), 0.08 * k * math.sin(a), 0.27 * k), 0.006, WALNUT, 4) for a in (0, 2.1, 4.2)]
occ("watch.table", 1.6, 5.3, G, 1.8, 0.8, 0.95, lambda q: (q.box((-0.9, -0.4, 0.74), (0.9, 0.4, 0.8), "planks#6b4e33@0.45"), R.legs(q, 1.8, 0.8, 0.74, 0.07, "planks#5b4128@0.45"), [glass_(R.sub(q, -0.6 + 0.32 * i, 0.1 * (i % 2), 0.8), 1.0 + 0.3 * (i % 2)) for i in range(3)], candles(R.sub(q, 0.6, 0.1, 0.8), 5), R.papers(q, 0.2, -0.2, 0.8, 2, 3)), 0.05); lamp_light(1.6, 5.3, 1.7, "fires", 260, 5, "#ffb060")
def gong(q): [q.beam((s_ * 0.6, 0, 0), (s_ * 0.6, 0, 1.75), 0.09, 0.09, "planks#5b4128@0.45", up=(1, 0, 0)) for s_ in (-1, 1)]; q.beam((-0.72, 0, 1.75), (0.72, 0, 1.75), 0.1, 0.1, "planks#5b4128@0.45"); [q.box((s_ * 0.6 - 0.05, -0.3, 0), (s_ * 0.6 + 0.05, 0.3, 0.08), "planks#5b4128@0.45") for s_ in (-1, 1)]; n_ = 16; [q.face([(0.42 * math.cos(TAU * i / n_), o, 1.05 + 0.42 * math.sin(TAU * i / n_)) for i in range(n_)], "steel#8f6c34@0.3", (0, o, 0)) for o in (-0.03, 0.03)]; q.ring((0, 0, 1.05), 0.42, 0.035, "steel#7a5a28@0.3", (0, 1, 0), 16, 5); [q.tube((s_ * 0.25, 0, 1.4), (s_ * 0.25, 0, 1.7), 0.01, DARK, 3, caps=False) for s_ in (-1, 1)]
occ("watch.gong", -3.3, 4.9, G, 1.3, 0.5, 1.8, gong, 0.7); [occ(f"bed.{i}", x, y, G, 0.9, 2.0, 0.25, lambda q, i=i: bedroll(q, ("canvas#6b5a45@0.4", "canvas#4f5a4a@0.4", "canvas#6a3a30@0.4", "canvas#6b5a45@0.4")[i], seed=i + 9), t) for i, (x, y, t) in enumerate(((12.6, 4.4, 0.1), (12.7, 2.8 - 1.2, 1.5), (-8.2, 7.9, 1.5), (-6.4, 8.0, 0.0)))]
