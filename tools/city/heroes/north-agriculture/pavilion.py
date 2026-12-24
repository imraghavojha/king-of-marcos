"""The sale pavilion down the hill: a ring under one wide roof, four rows of planks climbing to the uphill door, an auctioneer's box and pens; and the covered way that leads to it."""
from base import *

Q = F.Plot(h, 36.0, 49.2, 0.7895); L, W_ = 35.9, 21.1; Z = PAV; xy = lambda u, v: Q.at(u, v)[:2]
FLOOR, STEELY, DUST = "concrete#a39b8a@0.6", "steel#6a5f50@0.45", "gravelRoof#a58a5e@0.6"
def pw(name, a, c, tiers, style=lambda *_: None, pitch=4.5, wall=None, **k): return walls.run(name, xy(*a), xy(*c), tiers, style, pitch=pitch, wall=wall, **k)
T1, EAVE, RIDGE = -3.4, 0.72, 1.08
vent_ = dict(w=3.4, h=1.0, sill=2.45, cols=3, rows=1, frame=BRONZE_, pane=GLASS, deep=0.1, reveal=TRIM)
pw("pu", (L, 0), (0, 0), [(Z, T1, 0, -5.6), (T1, EAVE - 0.1, 1, T1)], lambda k, i, n, s0, s1: None if k == 0 else dict(door=True, w=2.0, h=2.4, cols=2, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#54604e@0.35", deep=0.1, open="leaf", at=L - 15.0) if i == 5 else dict(vent_), pitch=3.99, wall=[CONC, FASCIA], mitre=(0, 0))
pw("pw", (0, 0), (0, W_), [(Z, EAVE + 0.1, 0, -7.2)], spots((0, 19.5, dict(door=True, open=True, w=2.4, h=2.6, reveal=TRIM)), (0, 6.3, dict(vent_, sill=3.4)), (0, 10.5, dict(vent_, sill=3.4)), (0, 14.8, dict(vent_, sill=3.4))), pitch=4.22, wall=FASCIA)
pw("pe", (L, W_), (L, 0), [(Z, EAVE + 0.1, 0, -7.0)], spots((0, 10.9, dict(door=True, open=True, w=4.2, h=3.9, reveal=TRIM)), (0, 2.3, dict(vent_, sill=3.4)), (0, 18.6, dict(vent_, sill=3.4))), pitch=5.27, wall=FASCIA)
pw("pd", (0, W_), (12.7, W_), [(Z, Z + 1.15, 0, -8.2)], pitch=4, wall=CONC); pw("pd2", (15.1, W_), (L, W_), [(Z, Z + 1.15, 0, -8.6)], pitch=4.3, wall=CONC)
Q.floor("pav.floor", 0.38, 0.38, L - 0.38, W_ - 0.38, Z, 0.4, FLOOR, None, inside=True, step=4.4); Q.floor("pav.sill", 12.7, W_ - 0.38, 15.1, W_ + 0.02, Z, 0.4, FLOOR, CONC); Q.floor("pav.sill2", -0.05, 18.3, 0.38, 20.7, Z, 0.3, FLOOR, CONC); Q.floor("pav.sill3", L - 0.38, 8.1, L + 0.05, 12.3, Z, 0.3, FLOOR, CONC); Q.floor("pav.sill4", 14.0, -0.05, 16.0, 0.4, T1, 0.2, FLOOR, CONC, storey=1)
mid = W_ / 2
for n_, v0, z0, v1, z1 in (("a", -0.6, EAVE, mid, RIDGE), ("b", mid, RIDGE, W_ + 0.7, EAVE)): Q.slope(f"pav.roof.{n_}", [(-0.6, v0, z0), (L + 0.6, v0, z0), (L + 0.6, v1, z1), (-0.6, v1, z1)], 2, ROOFS, "corrugated#a9a598@0.4", step=(4.7, 5.6), thick=0.16)
N = 6
for i in range(N + 1):
    u = 0.5 + (L - 1.0) * i / N
    for v in (0.55, W_ - 0.5): Q.post(f"pav.post{i}.{v:.0f}", u, v, Z, EAVE - 0.16, 0.24, STEELY, 0)
    for v0, v1 in ((0.55, 5.3), (5.3, mid), (mid, 15.8), (15.8, W_ - 0.5)):
        q = Q.hang(u, (v0 + v1) / 2, 0.0); d = (v1 - v0) / 2; zt = lambda v: EAVE + (RIDGE - EAVE) * (1 - abs(v - mid) / mid) - 0.22; lowz = lambda v: zt(v) - 0.35 - 0.55 * (1 - abs(v - mid) / mid) ** 0.5
        q.beam((0, -d, zt(v0)), (0, d, zt(v1)), 0.12, 0.1, STEELY, caps=False); q.beam((0, -d, lowz(v0)), (0, d, lowz(v1)), 0.12, 0.1, STEELY, caps=False)
        for k in range(3): a, c = v0 + (v1 - v0) * k / 3, v0 + (v1 - v0) * (k + 1) / 3; m_ = (a + c) / 2; o = (v0 + v1) / 2; q.beam((0, a - o, lowz(a)), (0, m_ - o, zt(m_)), 0.05, 0.05, STEELY, caps=False); q.beam((0, m_ - o, zt(m_)), (0, c - o, lowz(c)), 0.05, 0.05, STEELY, caps=False)
for u, v in ((4.5, 5.5), (4.5, 15.5), (13.0, 7.6), (22.0, 7.6), (17.5, 13.6), (30.5, 5.0), (30.5, 15.5), (8.5, 19.5), (24.0, 19.5)): q = Q.hang(u, v, 0.0); q.tube((0, 0, -0.75), (0, 0, 0.6), 0.01, DARK, 3, caps=False); q.lathe([(0.34, -1.05), (0.26, -0.88), (0.08, -0.75)], "paint#4f5d50@0.3", sides=11); q.lathe([(0, -1.02), (0.31, -1.03)], "paint#fff0cf@0!0.8", sides=10); lamp_light(*xy(u, v), -1.35, "pavilion", 1300, 10, "#ffe3b8")

# ---- Rows of planks, the upper walk level with the hillside door.
S0, S1 = 8.6, 26.6
for k, (v0, v1, z) in enumerate(((0.4, 2.0, T1), (2.0, 2.9, -3.775), (2.9, 3.8, -4.15), (3.8, 4.7, -4.525))):
    for i in range(4):
        a, c = S0 + (S1 - S0) * i / 4, S0 + (S1 - S0) * (i + 1) / 4; p = Q.panel(f"tier{k}.{i}", "floor", "concrete", a, v0, Z, c, v1, z, 0); m = Q.mesh(p, True); m.box((a, v0, Z), (c, v1, z), FLOOR, "z- y- " + ("" if i == 0 else "x- ") + ("" if i == 3 else "x+")); Q.floors.append((a, v0, c, v1, z, p))
    if k:
        for a, c in ((S0 + 0.1, 14.1), (15.9, 21.2), (21.3, S1 - 0.1)): Q.solid(f"plank{k}.{a:.0f}", (a + c) / 2, v0 + 0.24, z, c - a, 0.34, 0.43, 0, lambda q, w=c - a: (q.box((-w / 2, -0.17, 0.38), (w / 2, 0.17, 0.43), PINE), [q.box((u - 0.03, -0.13, 0), (u + 0.03, 0.13, 0.38), DARK, "z- z+") for u in (-w / 2 + 0.3, 0, w / 2 - 0.3)]))
fence(Q, "walk.r1", (S0 + 0.05, 0.6), (S0 + 0.05, 2.0), T1, 1.0, 3); fence(Q, "walk.r2", (S1 - 0.05, 0.6), (S1 - 0.05, 2.0), T1, 1.0, 3)

# ---- The ring.
cu, cv, cr, n = 17.5, 10.3, 4.6, 14
q = Q.prop(cu, cv, Z); q.face([(cr * math.cos(2 * math.pi * (i + 0.5) / n), cr * math.sin(2 * math.pi * (i + 0.5) / n), 0.03) for i in range(n)], DUST, (0, 0, 1)); r = Dice(8)
for _ in range(60): a, l, t = r(0, 6.28), cr * 0.95 * math.sqrt(r(0, 1)), r(0, 6.28); u, v = l * math.cos(a), l * math.sin(a); q.face([(u, v, 0.036), (u + 0.12 * math.cos(t), v + 0.12 * math.sin(t), 0.036), (u + 0.1 * math.cos(t + 0.7), v + 0.1 * math.sin(t + 0.7), 0.036)], r.pick(("canvas#8a7048@0.5", "canvas#c2a765@0.4")), (0, 0, 1))
at = lambda i: (cu + cr * math.cos(2 * math.pi * (i - 0.5) / n), cv + cr * math.sin(2 * math.pi * (i - 0.5) / n))
for i in range(n): gateway(Q, f"ring.gate{i}", at(i), at(i + 1), Z, 1.2, 1.5) if i in (0, 7) else fence(Q, f"ring.{i}", at(i), at(i + 1), Z, 1.55, 6, posts=2.2)
def box_(q):
    q.box((-2.0, -0.9, 0), (2.0, 0.9, 0.75), "planks#7a5b3b@0.35", "z-"); q.box((-2.0, -0.9, 0.75), (2.0, -0.82, 1.7), "planks#8a6642@0.25", "z-"); q.box((-2.05, -1.02, 1.7), (2.05, -0.6, 1.76), PINE); [q.box((s * 1.96 - 0.04, -0.82, 0.75), (s * 1.96 + 0.04, 0.9 if s < 0 else -0.35, 1.7), "planks#8a6642@0.25", "z-") for s in (-1, 1)]
    for s in (-1, 1): q.box((s * 1.95 - 0.05, -0.92, 1.76), (s * 1.95 + 0.05, -0.82, 2.95), IRONB); q.box((s * 1.95 - 0.05, 0.8, 1.7), (s * 1.95 + 0.05, 0.9, 2.95), IRONB)
    q.box((-2.1, -1.0, 2.95), (2.1, 0.95, 3.05), "planks#8a6642@0.25"); q.box((-1.9, -1.06, 2.62), (1.9, -1.0, 3.02), "paint#6d2a26@0.25"); q.text("SALE EVERY THURSDAY", (0, -1.064, 2.74), 0.2, CREAMY, 0.004, fit=3.4)
    q.tube((0.3, -0.75, 1.76), (0.3, -0.85, 2.1), 0.01, DARK, 4); q.lathe([(0.0, 2.08), (0.03, 2.1), (0.03, 2.16), (0, 2.2)], DARK, (0.3, -0.86, 0), 6); R.papers(q, -0.5, -0.8, 1.76, 4, 3); q.tube((-1.1, -0.8, 1.8), (-0.95, -0.72, 1.8), 0.035, WOOD, 7); q.lathe([(0.09, 1.9), (0.05, 2.02), (0, 2.04)], BRASS, (1.4, -0.8, 0), 9)
    q.text("LOT 14", (0, -0.904, 1.12), 0.34, CREAMY, 0.004, fit=1.9)
IRONB = "planks#6b533a@0.55"; Q.floors.append((15.5, 15.55, 19.5, 17.35, Z + 0.7, Q.panel("auction.deck", "floor", "woodFloor", 15.5, 15.6, Z, 19.5, 17.35, Z + 0.74, 0))); Q.solid("auction.front", 17.5, 15.6, Z, 4.0, 0.2, 3.05, 0, lambda q: box_(R.sub(q, 0, 0.85))); p = Q.panel("auction.step", "floor", "woodFloor", 19.52, 16.1, Z, 20.35, 17.3, Z + 0.37, 0); Q.mesh(p, True).box((19.52, 16.1, Z), (20.35, 17.3, Z + 0.37), IRONB, "z-")

# ---- Pens on the ring's east side, tables for the county show on its west.
for bank, v0, v1 in (("s", 1.0, 7.2), ("n", 13.3, 18.0)):
    front, back = (v1, v0) if bank == "s" else (v0, v1)
    for i in range(3):
        u0, u1 = 26.9 + 2.85 * i, 26.9 + 2.85 * (i + 1); fence(Q, f"lot.{bank}{i}.a", (u0, v0), (u0, v1), Z, 1.4, 5, posts=2.6); fence(Q, f"lot.{bank}{i}.b", (u0, back), (u1, back), Z, 1.4, 5, posts=2.9); fence(Q, f"lot.{bank}{i}.f", (u0, front), (u0 + 1.0, front), Z, 1.4, 5); gateway(Q, f"lot.{bank}{i}.g", (u1, front), (u0 + 1.0, front), Z, (0.0, 0.9, 0.0)[i] * (1 if bank == "s" else -1)); straw(Q.prop((u0 + u1) / 2, (v0 + v1) / 2, Z), 2.7, v1 - v0 - 0.2, 30, i + (20 if bank == "s" else 30))
        d = -1 if bank == "n" else 1; m = Q.prop(u0 + 0.5, front + d * 0.06, Z); m.box((-0.17, -0.012, 1.0), (0.17, 0.012, 1.3), "paint#e3dcc6@0.2"); m.text(str(11 + i + (3 if bank == "n" else 0)), (0, d * 0.014, 1.07), 0.18, "paint#6d2a26@0.2", 0.003, right=(-d, 0, 0), fit=0.28)
    fence(Q, f"lot.{bank}.end", (35.45, v0), (35.45, v1), Z, 1.4, 5, posts=2.6); Q.solid(f"lot.{bank}.trough", 31.2, back + (0.45 if bank == "s" else -0.45), Z, 2.0, 0.5, 0.5, 0, lambda q: F.trough(q, 2.0, 0.48, 0.5), 0.0, "metalSheet")
def show(q, k):
    q.box((-1.2, -0.38, 0.72), (1.2, 0.38, 0.75), "canvas#e2ddcb@0.1"); [q.quad((-1.2, s * 0.385, 0.35), (1.2, s * 0.385, 0.35), (1.2, s * 0.385, 0.74), (-1.2, s * 0.385, 0.74), "canvas#e2ddcb@0.15", (0, s, 0)) for s in (-1, 1)]; R.legs(q, 2.4, 0.76, 0.72, 0.03)
    for i in range(6):
        u, v = -1.0 + 0.4 * i, 0.1 * (-1) ** i
        if k == 0: F.cabbage(R.sub(q, u, v, 0.75), 0.17, i + 60)
        elif k == 1: [q.lathe([(0.045, 0), (0.045, 0.1), (0.03, 0.13), (0, 0.13)], ("paint#7a2436@0.1", "paint#c98a2f@0.1", "paint#5d6b2f@0.1")[(i + j) % 3], (u + 0.1 * j, v, 0.75), 7) for j in range(3)]
        else: q.lathe([(0.0, 0), (0.15, 0.03), (0.19, 0.12), (0.14, 0.21), (0.03, 0.22), (0.02, 0.27), (0, 0.27)], ("paint#c8762c@0.15", "paint#b8652a@0.2", "paint#d2a35a@0.15")[i % 3], (u, v, 0.75), 10)
        if i in (1, 4): q.lathe([(0.0, 0.004), (0.05, 0.004)], ("paint#2f4a7a@0.1", "paint#8f2a2a@0.1")[i // 4], (u, -0.3, 0.75), 8); q.quad((u - 0.02, -0.38, 0.756), (u + 0.02, -0.38, 0.756), (u + 0.02, -0.3, 0.756), (u - 0.02, -0.3, 0.756), ("paint#2f4a7a@0.1", "paint#8f2a2a@0.1")[i // 4], (0, 0, 1))
for k, (u, v, t) in enumerate(((3.4, 5.2, 0), (3.4, 8.2, 0), (3.4, 11.2, 0), (6.6, 6.7, 0.0), (6.6, 9.7, 0.0))): Q.solid(f"show.{k}", u, v, Z, 2.4, 0.76, 0.9, 0, lambda q, k=k: show(q, k % 3), t)
def counter(q):
    q.box((-1.9, -0.35, 0), (1.9, 0.35, 0.98), "planks#7a5b3b@0.3", "z-"); q.box((-1.98, -0.42, 0.98), (1.98, 0.4, 1.03), PINE); q.tube((-1.3, 0.05, 1.03), (-1.3, 0.05, 1.5), 0.16, "steel#b9bcb6@0.15", 11); q.tube((-1.3, -0.1, 1.12), (-1.3, -0.2, 1.12), 0.014, DARK, 4); [q.lathe([(0.03, 0), (0.04, 0.1), (0.0, 0.02)], CREAMY, (-0.95 + 0.1 * (i % 4), -0.15 + 0.1 * (i // 4), 1.03), 6) for i in range(9)]
    [(q.lathe([(0.1, 0), (0.15, 0.04), (0.0, 0.055)], "paint#b98548@0.2", (0.3 + 0.42 * i, 0, 1.03), 10), q.lathe([(0.17, -0.0), (0.17, 0.006), (0, 0.006)], "paint#d8d6cc@0.1", (0.3 + 0.42 * i, 0, 1.03), 10)) for i in range(4)]
Q.solid("snack.counter", 4.0, 1.9, Z, 3.8, 0.8, 1.05, 0, counter, math.pi); m = walls.on("pu", L - 4.0, -2.2); m.box((L - 5.9, -0.45, -2.75), (L - 2.1, -0.42, -1.6), "paint#25352c@0.2"); [m.text(w, (L - 4.0, -0.455, z), hh, "paint#e4e0d0@0.1", 0.003, right=(1, 0, 0), fit=3.2) for w, z, hh in (("COFFEE AND PIE", -1.95, 0.2), ("PECAN / PEACH / BUTTERMILK", -2.25, 0.12), ("PAY THE JAR", -2.52, 0.12))]
Q.solid("judges", 10.9, 13.9, Z, 2.4, 0.7, 0.8, 0, lambda q: (q.box((-1.2, -0.35, 0.74), (1.2, 0.35, 0.78), PINE), R.legs(q, 2.4, 0.7, 0.74, 0.04), R.papers(q, -0.6, 0, 0.78, 3, 7), R.papers(q, 0.5, 0.05, 0.78, 3, 8), q.lathe([(0.05, 0), (0.02, 0.07), (0.07, 0.2), (0.05, 0.22), (0, 0.12)], BRASS, (0, 0.12, 0.78), 9)), 0.6)
def chairq(q): q.box((-0.2, -0.2, 0.43), (0.2, 0.2, 0.46), "paint#5d4a3a@0.2"); q.box((-0.2, 0.18, 0.55), (0.2, 0.21, 0.85), "paint#5d4a3a@0.2"); [q.beam((u, v, 0), (u, v, 0.43 if v < 0 else 0.85), 0.02, 0.02, STEEL, up=(0, 1, 0)) for u in (-0.18, 0.18) for v in (-0.18, 0.19)]
for u, v, t in ((10.1, 14.2, 0.7), (11.1, 14.9, 0.5), (3.0, 14.4, 2.6), (3.8, 14.6, 3.3), (4.6, 14.4, 3.9)): chairq(Q.prop(u, v, Z, t))
Q.solid("chairs.stack", 1.2, 16.6, Z, 1.8, 0.6, 1.3, 0, lambda q: [[q.box((u - 0.2, -0.2, 0.43 + 0.1 * k), (u + 0.2, 0.2, 0.46 + 0.1 * k), "paint#5d4a3a@0.2") for k in range(6)] + [q.beam((u + o, w, 0), (u + o, w, 0.95), 0.02, 0.02, STEEL, up=(0, 1, 0)) for o in (-0.18, 0.18) for w in (-0.18, 0.19)] for u in (-0.6, 0, 0.6)], math.pi / 2)
Q.solid("scale", 24.4, 16.6, Z, 1.5, 2.2, 0.2, 0, lambda q: (q.box((-0.75, -1.1, 0), (0.75, 1.1, 0.1), "steel#7f8078@0.5", "z-"), q.box((-0.72, 0.95, 0.1), (-0.6, 1.07, 1.5), IRONB), q.tube((-0.66, 0.94, 1.55), (-0.66, 0.9, 1.55), 0.22, CREAMY, 14)), 0.0, "metalSheet")
walls.on("pw", 10.5, -2.6).text("HAYS COUNTRY SHOW AND SALE", (10.5, -0.42, -2.35), 0.42, "paint#d8cfb4@0.35", 0.004, right=(-1, 0, 0), fit=11)

# ---- The covered way down from the lower lobby.
land = [(10.1, 50.92), (15.7, 50.92), xy(-12.7, 18.1), xy(-12.7, 20.9), (10.1, 52.9)]; xs, ys = [q[0] for q in land], [q[1] for q in land]; p = kit.slab("way.landing", min(xs), min(ys), max(xs), max(ys), G3, 2.0, "concrete", 0, CONC, None, outline=land, edge=CONC, inside=False); b.floors.append((min(xs), min(ys), max(xs), max(ys), G3, p))
s.steps(Q.at(-9.3, 19.5, Z), Q.at(-12.7, 19.5, G3), 2.7, 13, CONC); Q.floor("way.deck", -9.4, 18.1, -0.05, 20.9, Z, 1.6, FLOOR, CONC, step=3.2)
rail = lambda a, c, z0, z1: s.pipe_rail((*xy(*a), z0), (*xy(*c), z1), 1.6)
for v in (18.15, 20.85): rail((-12.7, v), (-9.4, v), G3, Z); rail((-9.3, v), (-0.3, v), Z, Z)
s.pipe_rail((10.15, 52.85, G3), (10.15, 51.0, G3), 1.6); s.pipe_rail((10.2, 52.95, G3), (*xy(-12.75, 20.85), G3), 1.6); s.pipe_rail((15.55, 51.1, G3), (*xy(-12.7, 18.15), G3), 1.6)
for u, z0, z1 in ((-12.95, G3, 0.1), (-8.9, Z, 0.1), (-8.4, Z, -2.02), (-4.4, Z, -2.02), (-0.4, Z, -2.02)): [Q.post(f"way.post{u}.{v}", u, v, z0, z1, 0.14, STEELY, 0, 0.1) for v in (18.3, 20.7)]
for name, u0, u1, z in (("way.roof1", -14.6, -8.6, 0.24), ("way.roof2", -8.65, -0.05, -1.88)):
    Q.slope(name, [(u0, 17.8, z), (u1, 17.8, z), (u1, 21.2, z - 0.04), (u0, 21.2, z - 0.04)], 1, ROOFS, "planks#a88256@0.2", step=(4.4, 4.0), thick=0.14)
for p in kit.panels:  # thin posts under wide sheets: say who carries whom
    if p.name.startswith("way.roof"): p.props["supports"] = ",".join(q.name for q in kit.panels if q.name.startswith("way.post") and math.dist(q.center[:2], p.center[:2]) < 3.4 and abs(q.center[2] + q.props["size"][1] / 2 - p.center[2]) < 0.35)
for u, z in ((-11, 0.0), (-6.5, -2.1), (-2.2, -2.1)): q = Q.hang(u, 19.5, 0.0); q.box((-0.16, -0.16, z - 0.06), (0.16, 0.16, z + 0.03), DARK); q.box((-0.13, -0.13, z - 0.075), (0.13, 0.13, z - 0.06), "paint#ffe9c0@0!0.8", "z+"); lamp_light(*xy(u, 19.5), z - 0.35, "walk", 520, 6, "#ffd9a0")
# Steps on the open side, a ramp for trucks at the end, a stoop at the upper door.
gn = min(ground(*xy(13.9, 23.4)), ground(*xy(13.9, 24.2))); s.steps((*xy(13.9, W_ + 2.3), gn + 0.02), (*xy(13.9, W_), Z), 2.4, 8, CONC, cheeks=CONC); ge = ground(*xy(41.5, 10.2)); s.ramp(Q.at(41.4, 10.2, ge + 0.05), Q.at(L, 10.2, Z), 4.6, CONC, 0.6); Q.floor("stoop", 13.4, -2.4, 16.6, -0.02, T1, 0.5, CONC, CONC)
for u in (13.45, 16.55): rail((u, -2.3), (u, -0.4), T1, T1)

# ---- When the army holds it the ring is where they learn to hit things.
def dummy(q):
    q.beam((0, 0, 0), (0, 0, 1.75), 0.08, 0.08, IRONB, up=(0, 1, 0)); q.beam((-0.55, 0, 1.3), (0.55, 0, 1.3), 0.06, 0.06, IRONB); q.lathe([(0.12, 0.7), (0.24, 0.85), (0.27, 1.25), (0.14, 1.42)], HAY, sides=9); q.lathe([(0.0, 1.44), (0.12, 1.5), (0.14, 1.65), (0, 1.8)], "canvas#a07c4c@0.4", sides=8); [q.ring((0, 0, z), 0.26, 0.015, "canvas#6b4a33@0.4", sides=9, tube=4) for z in (0.95, 1.2)]; q.box((-0.35, -0.04, 0), (0.35, 0.04, 0.08), IRONB); q.box((-0.04, -0.35, 0), (0.04, 0.35, 0.08), IRONB)
for i, (u, v) in enumerate(((15.6, 11.6), (17.4, 12.6), (19.3, 11.8))): Q.solid(f"dummy.{i}", u, v, Z, 0.6, 0.6, 1.8, 0, dummy, 0.3 * i, set_="occupied")
CUT = [([xy(0, 0), xy(L, 0), xy(L, W_), xy(0, W_)], Z - 0.45), ([xy(-12.7, 18.0), xy(-0.02, 18.0), xy(-0.02, 21.0), xy(-12.7, 21.0)], Z - 0.35), (land, -4.6), ([xy(13.3, -2.5), xy(16.7, -2.5), xy(16.7, -0.02), xy(13.3, -0.02)], T1 - 0.3), ([xy(L, 7.8), xy(41.5, 7.8), xy(41.5, 12.6), xy(L, 12.6)], Z - 0.6)]
