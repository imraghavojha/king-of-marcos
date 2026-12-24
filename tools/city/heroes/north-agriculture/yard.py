"""The yard between the wing and the hill: concrete, a lean-to of six bays against the bank, a stock barn at its end, and the cattle chute in the middle."""
from base import *
from halls import cells

Q = F.Plot(h, 11.8, -20.2, 0.767); FL, D0, D1, U0, U1 = YARD + 0.05, 0.0, 3.7, 2.0, 27.4
SLAB, WORN, RUSTY = "concrete#aca595@0.55", "concrete#a39b8a@0.65", "corrugated#8d8377@0.6"
xy = lambda u, v: Q.at(u, v)[:2]
RING = [(6.7, -21.0), (11.7, -21.0), (11.7, -20.3), xy(U0, D0), xy(U0, D1), xy(U1 + 0.1, D1), xy(U1 + 0.1, 11.7), xy(35.3, 11.7), (33.4, 13.8), (33.4, 17.8), (12.4, 17.8), (12.4, 14.8), (6.7, 14.8)]
for i, ring in enumerate(cells(RING, 4.2)):
    xs, ys = [q[0] for q in ring], [q[1] for q in ring]; box = (min(xs), min(ys), max(xs), max(ys))
    if box[2] - box[0] < 0.1 or box[3] - box[1] < 0.1: continue
    p = kit.slab(f"yard.{i}", *box, YARD, 0.4, "slab", 0, SLAB if (i * 7) % 5 else WORN, None, outline=[tuple(q) for q in ring], edge=SLAB, inside=False); b.floors.append((*box, YARD, p))
s.ramp((9.2, -35.1, 1.02), (9.2, -21.0, YARD), 4.95, SLAB, 0.4); s.ramp((9.55, -37.4, 1.3), (9.55, -35.1, 1.02), 4.2, SLAB, 0.4)

# ---- The bank is held by concrete; the wall drops with the hill.
top = lambda x, y, more=0.25: ground(x, y) + more
line = [(11.85, -35.2), (11.85, -30.0), (11.85, -25.0), (11.85, -20.2), xy(U0 - 0.1, -0.1)]; s.wall(line, -0.2, [top(x + 0.4, y) for x, y in line], 0.3, CONC, TRIM, build="concrete", step=3.4)
def pw(name, a, c, tiers, style=lambda *_: None, pitch=4.24, wall=None, **k): return walls.run(name, xy(*a), xy(*c), tiers, style, pitch=pitch, wall=wall, rooms=True, **k)
pw("sb", (U1, D0), (U0, D0), [(FL, 3.65, 0, -0.6)], wall=CONC); pw("s0", (U0, D0), (U0, D1 - 0.1), [(FL, 3.35, 0, -0.6)], wall=RUSTY, pitch=4); pw("s1", (U1 + 0.3, D1 + 0.1), (U1 + 0.3, D0), [(FL, 3.35, 0, -0.6)], wall=RUSTY, pitch=4)
Q.floor("shed.floor", U0, D0 + 0.05, U1, D1, FL, 0.45, WORN, SLAB); N, PITCH = 6, (U1 - U0) / 6
Q.slope("shed.roof", [(U0 - 0.3, D0 - 0.3, 3.85), (U1 + 0.35, D0 - 0.3, 3.85), (U1 + 0.35, D1 + 0.5, 3.45), (U0 - 0.3, D1 + 0.5, 3.45)], 1, "corrugated#8f6a58@0.6", "corrugated#a09a8c@0.5", step=(4.3, 5.0), thick=0.12)
for i in range(N + 1): u = U0 + 0.12 + (U1 - U0 - 0.24) * i / N; Q.post(f"shed.post{i}", u, D1 - 0.12, FL, 3.36, 0.16, IRONB := "planks#6b533a@0.55", 0)
for i in range(N):  # one beam to a bay, so that it falls with its roof
    q = Q.hang(U0 + PITCH * (i + 0.5), 2.0, 0.0); d = D1 - 0.12 - 2.0; q.beam((-PITCH / 2, d, 3.26), (PITCH / 2, d, 3.26), 0.12, 0.2, IRONB, caps=False); [q.beam((o * PITCH / 3, -1.9, 3.66), (o * PITCH / 3, 1.9, 3.32), 0.06, 0.12, IRONB, caps=False) for o in (-1, 0, 1)]
    if i % 2 == 0: q.lathe([(0.2, 3.02), (0.14, 3.12), (0.04, 3.2)], "paint#4f5d50@0.35", (0, 0.3, 0), 9); q.lathe([(0, 3.05), (0.17, 3.04)], "paint#ffe9c0@0!0.8", (0, 0.3, 0), 8); q.tube((0, 0.3, 3.18), (0, 0.3, 3.42), 0.01, DARK, 3, caps=False); lamp_light(*Q.at(U0 + PITCH * (i + 0.5), 2.3)[:2], 2.8, "yard", 700, 7, "#ffd9a0")
bay = lambda i, du=0.0: U0 + PITCH * (i + 0.5) + du

# Feed, hay, calves, sheep, iron, tack.
Q.solid("feed.bins", bay(0, -0.4), 0.55, FL, 2.8, 0.8, 1.0, 0, lambda q: [(q.box((u - 0.44, -0.4, 0), (u + 0.44, 0.4, 0.75), IRONB, "z- z+"), q.face([(u - 0.46, -0.42, 0.75), (u + 0.46, -0.42, 0.75), (u + 0.46, 0.4, 1.0), (u - 0.46, 0.4, 1.0)][::-1], "seamMetal#8a8d88@0.4", (0, -0.3, 1)), q.text(w, (u, 0.404, 0.4), 0.12, "paint#e3d6b4@0.3", right=(-1, 0, 0), fit=0.6)) for u, w in ((-0.95, "CORN"), (0, "CUBES"), (0.95, "SALT"))], math.pi)
Q.solid("feed.sacks", bay(0, 1.1), 0.7, FL, 1.2, 1.0, 1.0, 0, lambda q: (q.box((-0.6, -0.5, 0), (0.6, 0.5, 0.13), PINE), [sacks(R.sub(q, u, v, 0.13), 4, "canvas#b1a07c@0.4", 40 + j) for j, (u, v) in enumerate(((-0.25, -0.15), (0.28, 0.2)))]))
Q.solid("hay.stack", bay(1), 1.25, FL, 3.8, 1.9, 2.1, 0, lambda q: F.bales(q, 4, 4, 5, 3)); F.bale(Q.prop(bay(1, 1.2), 2.9, FL, 0.5)); F.bale(Q.prop(bay(1, 0.3), 3.1, FL, -0.2)); straw(Q.prop(bay(1), 2.6, FL), 3.4, 1.6, 26, 4)
for i in (2, 3):
    a, c = U0 + PITCH * i + 0.12, U0 + PITCH * (i + 1) - 0.12; straw(Q.prop((a + c) / 2, 1.85, FL), c - a - 0.1, 3.1, 44, i); fence(Q, f"pen{i}.l", (a, 0.1), (a, D1 - 0.2), FL, 1.2, 4, TIMBER, "planks#8d7658@0.5"); fence(Q, f"pen{i}.f", (a, D1 - 0.12), (a + 2.1, D1 - 0.12), FL, 1.2, 4, TIMBER, "planks#8d7658@0.5"); gateway(Q, f"pen{i}.g", (c, D1 - 0.12), (a + 2.15, D1 - 0.12), FL, -0.9 if i == 2 else 0.0, 1.15)
    Q.solid(f"pen{i}.trough", (a + c) / 2 - 0.4, 0.5, FL, 2.0, 0.5, 0.5, 0, lambda q, i=i: F.trough(q, 2.0, 0.48, 0.5, i == 3)); m = Q.prop((a + c) / 2 + 1.0, 0.12, FL); [m.beam((-0.45 + 0.1 * k, 0.05, 0.9), (-0.45 + 0.1 * k, 0.42, 1.5), 0.015, 0.015, GALV, up=(1, 0, 0)) for k in range(10)]; m.beam((-0.5, 0.42, 1.5), (0.5, 0.42, 1.5), 0.03, 0.03, GALV); m.face([(-0.45, 0.06, 0.95), (0.45, 0.06, 0.95), (0.45, 0.36, 1.6), (-0.45, 0.36, 1.6)], HAY, (0, 0.6, 0.4))
fence(Q, "pen.r", (U0 + PITCH * 4 + 0.12, 0.1), (U0 + PITCH * 4 + 0.12, D1 - 0.2), FL, 1.2, 4, TIMBER, "planks#8d7658@0.5")
def plough(q, tone="paint#7a3428@0.5"):
    q.beam((-1.3, -0.5, 0.75), (1.3, 0.6, 0.75), 0.12, 0.12, tone); q.beam((-0.2, -0.9, 0.7), (0.0, 0.05, 0.75), 0.1, 0.1, tone); q.beam((-0.4, -0.1, 0.75), (-0.2, -0.3, 1.3), 0.06, 0.06, tone); q.beam((0.3, 0.2, 0.75), (-0.2, -0.3, 1.3), 0.06, 0.06, tone)
    for i in range(4): u = -1.1 + i * 0.7; v = -0.42 + i * 0.3; q.beam((u, v, 0.75), (u + 0.05, v + 0.28, 0.2), 0.05, 0.1, tone); q.sheet([(u - 0.02, v + 0.05, 0.03), (u + 0.38, v + 0.42, 0.06), (u + 0.46, v + 0.4, 0.42), (u + 0.04, v + 0.12, 0.42)], "steel#8d8a80@0.45", (0.5, -0.7, 0.2))
Q.solid("iron.plough", bay(4, -0.6), 1.7, FL, 2.8, 1.7, 1.2, 0, plough, 0.3, "metalSheet"); Q.solid("iron.discs", bay(5, -0.8), 1.7, FL, 2.4, 1.9, 0.7, 0, lambda q: F.discs(q, tone="paint#4d6a58@0.5"), math.pi, "metalSheet")
def tack(q):
    q.box((-1.4, 0.0, 1.35), (1.4, 0.05, 1.5), IRONB)
    for i in range(5): u = -1.2 + i * 0.6; q.tube((u, 0.05, 1.42), (u, 0.16, 1.45), 0.012, DARK, 4); q.ring((u, 0.12, 1.12), 0.24 - 0.03 * (i % 2), 0.02, ("canvas#a08a5f@0.4", "canvas#6b4a33@0.4", "paint#6a2f2a@0.4")[i % 3], (0, 1, 0), 10, 4)
tack(Q.prop(bay(5, 0.6), 0.06, FL)); tack(Q.prop(bay(4, 0.3), 0.06, FL))
walls.on("sb", 1.5, 2.6).text("PUT THE GATE BACK HOW YOU FOUND IT", (U1 - bay(3), -0.42, 2.7), 0.16, "paint#4a3d2e@0.4", 0.004, right=(1, 0, 0), fit=3.7)

# ---- The barn at the end of the yard, half dug into the hill.
B0, B1, V0, V1 = 27.7, 35.2, 2.1, 11.6
pw("bs", (B1, V0), (B0, V0), [(FL, 4.05, 0, -0.6)], wall=CONC, pitch=3.8); pw("be", (B1, V1), (B1, V0), [(FL, 4.2, 0, -0.6)], spots((0, 1.6, dict(w=1.8, h=0.7, sill=2.2, cols=2, rows=1, frame=BRONZE_, pane=GLASS)), (0, 4.8, dict(w=1.8, h=0.7, sill=2.2, cols=2, rows=1, frame=BRONZE_, pane=GLASS))), wall=CONC, pitch=3.17); pw("bn", (B0, V1), (B1, V1), [(FL, 4.05, 0, -0.6)], spots((0, 1.5, dict(door=True, w=1.5, h=2.4, open=True, reveal=TRIM))), wall=RUSTY, pitch=3.8)
Q.floor("barn.floor", B0 - 0.1, V0 + 0.05, B1, V1 - 0.02, FL, 0.45, WORN, SLAB, inside=False)
Q.slope("barn.roof", [(B0 - 0.6, V0 - 0.3, 3.95), (B1 + 0.3, V0 - 0.3, 4.35), (B1 + 0.3, V1 + 0.3, 4.35), (B0 - 0.6, V1 + 0.3, 3.95)], 1, "corrugated#8f6a58@0.6", "corrugated#a09a8c@0.5", step=(4.3, 3.4), thick=0.12)
for i in range(4): v = 3.95 + 2.5 * i; Q.post(f"barn.post{i}", B0 - 0.02, min(v, V1 - 0.14), FL, 3.88, 0.18, IRONB)
for i, v in enumerate((3.7, 6.9, 10.1)):
    q = Q.hang(31.3, v, 0.0); [q.beam((-3.8, o, 3.9), (3.8, o, 4.12), 0.07, 0.16, IRONB, caps=False) for o in (-0.7, 0.7)]; q.lathe([(0.24, 3.5), (0.16, 3.62), (0.04, 3.72)], "paint#4f5d50@0.35", (-1.6, 0, 0), 9); q.lathe([(0, 3.53), (0.2, 3.52)], "paint#ffe9c0@0!0.8", (-1.6, 0, 0), 8); q.tube((-1.6, 0, 3.7), (-1.6, 0, 3.98), 0.01, DARK, 3, caps=False); lamp_light(*Q.at(29.7, v)[:2], 3.2, "yard", 700, 7, "#ffd9a0")
for k, (v0, v1) in enumerate(((2.45, 5.4), (5.4, 8.4), (8.4, 11.2))):
    gateway(Q, f"stall{k}.g", (30.2, v0 + 0.1), (30.2, v0 + 1.9), FL, (-1.2, 0.0, -0.5)[k]); fence(Q, f"stall{k}.f", (30.2, v0 + 1.95), (30.2, v1), FL); fence(Q, f"stall{k}.s", (30.2, v1), (B1 - 0.42, v1), FL) if k < 2 else None; straw(Q.prop(32.5, (v0 + v1) / 2, FL), 4.3, v1 - v0 - 0.2, 60, k + 7)
    if k < 2: Q.solid(f"stall{k}.trough", 34.4, (v0 + v1) / 2, FL, 1.9, 0.5, 0.55, 0, lambda q, k=k: F.trough(q, 1.9, 0.48, 0.55, k == 0), math.pi / 2, "metalSheet")
Q.solid("stall.hay", 33.7, 9.9, FL, 2.0, 1.9, 1.6, 0, lambda q: F.bales(q, 2, 4, 4, 9)); q = Q.prop(28.9, 2.7, FL); q.lathe([(0.15, 0), (0.18, 0.3), (0, 0.2)], GALV, sides=9); q.lathe([(0.15, 0), (0.18, 0.3), (0, 0.2)], GALV, (0.45, 0.1, 0), 9)
def fork(q): q.beam((0, 0, 0.1), (0, 0.32, 1.45), 0.03, 0.03, WOOD, up=(1, 0, 0)); [q.beam((o, -0.03, -0.0), (o * 0.6, 0.03, 0.28), 0.012, 0.012, STEEL, up=(1, 0, 0)) for o in (-0.12, -0.04, 0.04, 0.12)]
fork(Q.prop(29.6, 11.1, FL)); fork(Q.prop(29.95, 11.05, FL, 0.15))

# ---- The chute. Cattle go from the holding pen through the round tub and the curved race into the squeeze; the ramp is for trucks.
Z = YARD; PLANK = "planks#7f6a50@0.55"
fence(Q, "hold.a", (10.6, 7.4), (14.4, 7.4), Z, 1.55, 6); fence(Q, "hold.b", (10.6, 11.6), (14.4, 11.6), Z, 1.55, 6); fence(Q, "hold.c", (10.6, 7.4), (10.6, 9.0), Z, 1.55, 6); fence(Q, "hold.d", (10.6, 10.2), (10.6, 11.6), Z, 1.55, 6); gateway(Q, "hold.g1", (10.6, 9.0), (10.6, 10.2), Z, 1.3); gateway(Q, "hold.g2", (14.4, 7.4), (14.4, 9.6), Z, 0.9)
tub = [(14.4, 11.6), (15.6, 11.5), (16.7, 11.0), (17.5, 10.2), (17.8, 9.75)]
for i, (a, c) in enumerate(zip(tub, tub[1:])): fence(Q, f"tub.{i}", a, c, Z, 1.6, 6, solid_=PLANK, posts=1.4)
race = [((14.4, 7.9), (16.0, 8.3)), ((16.0, 8.3), (17.8, 8.85)), ((17.8, 8.85), (19.6, 8.85)), ((17.8, 9.75), (19.6, 9.75)), ((19.6, 8.85), (21.4, 8.6)), ((19.6, 9.75), (21.4, 9.5))]
for i, (a, c) in enumerate(race): fence(Q, f"race.{i}", a, c, Z, 1.6, 6, solid_=PLANK, posts=1.8)
Q.solid("race.walk", 19.6, 10.2, Z, 3.6, 0.6, 0.5, 0, lambda q: ([q.box((-1.8, -0.3 + i * 0.2, 0.44), (1.8, -0.13 + i * 0.2, 0.5), PLANK, "z-") for i in range(3)], [q.box((u - 0.05, -0.28, 0), (u + 0.05, 0.28, 0.44), IRONB, "z- z+") for u in (-1.7, 0, 1.7)]), inside=False)
def squeeze(q):
    g = "paint#6b2c25@0.45"
    for u in (-1.0, 1.0):
        for v in (-0.5, 0.5): q.box((u - 0.05, v - 0.05, 0), (u + 0.05, v + 0.05, 2.1), g, "z-")
        q.beam((u, -0.5, 2.1), (u, 0.5, 2.1), 0.1, 0.1, g)
    for v in (-0.5, 0.5):
        q.beam((-1.0, v, 2.1), (1.0, v, 2.1), 0.1, 0.1, g); q.box((-1.0, v - 0.02, 0.1), (1.0, v + 0.02, 0.8), g); [q.tube((u, v, 0.8), (u, v, 2.05), 0.025, g, 5, caps=False) for u in (-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75)]
    [q.beam((1.05, o * 0.12, 0.1), (1.05, o * 0.16, 2.0), 0.08, 0.06, GALV, up=(1, 0, 0)) for o in (-1, 1)]; q.beam((0.9, 0.55, 1.6), (0.5, 0.75, 2.4), 0.035, 0.035, GALV, up=(1, 0, 0)); q.beam((-0.4, 0.55, 1.5), (-0.7, 0.8, 2.3), 0.035, 0.035, GALV, up=(1, 0, 0)); q.quad((-1, -0.45, 0.06), (1, -0.45, 0.06), (1, 0.45, 0.06), (-1, 0.45, 0.06), PLANK, (0, 0, 1))
for v in (8.55, 9.55): Q.solid(f"squeeze.{v}", 22.5, v, Z, 2.1, 0.1, 2.1, 0, (lambda q: squeeze(R.sub(q, 0, 0.5))) if v < 9 else (lambda q: None), 0.0, "metalSheet", inside=False)
def loading(q):
    q.sheet([(-1.75, -0.5, 1.12), (1.75, -0.5, 0.0), (1.75, 0.5, 0.0), (-1.75, 0.5, 1.12)], PLANK, (0.3, 0, 1)); [q.beam((-1.55 + i * 0.35, -0.5, 1.09 - i * 0.112), (-1.55 + i * 0.35, 0.5, 1.09 - i * 0.112), 0.05, 0.04, IRONB) for i in range(10)]
kit_ramp = kit.panel("load.ramp", "floor", "woodFloor", Q.at(8.85, 9.6, Z + 0.52), Q.yaw + math.pi / 2, math.atan2(1.12, 3.5), (1.0, 3.67, 0.1), 0); m_ = kit_ramp.mesh(None); m_.box((-0.5, -1.835, -0.05), (0.5, 1.835, 0.05), PLANK); [m_.box((-0.5, -1.7 + 0.34 * i, 0.05), (0.5, -1.64 + 0.34 * i, 0.085), IRONB, "z-") for i in range(11)]
for v in (9.05, 10.15):
    x, y, _ = Q.at(8.85, v); p = kit.panel(f"load.side{v}", "rail", "woodPost", (x, y, Z + 1.25), Q.yaw, 0.0, (3.5, 2.5, 0.08), 0); m = p.mesh(None)
    for i in range(4): t = i / 3; u = -1.7 + 3.4 * t; f = 1.12 * (1 - t); m.box((u - 0.05, -0.05, -1.3), (u + 0.05, 0.05, f + 0.05), IRONB, "z-")
    for i in range(5): o = 0.12 + 0.26 * i; m.beam((-1.75, 0, 1.12 + o - 1.25), (1.75, 0, o - 1.25), 0.035, 0.2, PLANK)
Q.solid("stock.tank", 25.4, 6.3, Z, 1.5, 1.5, 0.6, 0, lambda q: (q.lathe([(1.0, 0), (1.0, 0.6), (0.97, 0.6), (0.97, 0.46)], GALV, sides=16), q.lathe([(0, 0.47), (0.97, 0.47)], "paint#33413d@0.05", sides=16), q.tube((0.95, 0, 0), (0.95, 0, 0.85), 0.02, GALV, 5), q.tube((0.95, 0, 0.85), (0.7, 0, 0.8), 0.02, GALV, 5)), 0.0, "metalSheet", inside=False)

# ---- A second tractor by the big doors, fuel on legs, scrap in the corner.
solid2 = lambda name, x, y, w, d, high, fill, turn=0.0, set_=None, build="metalSheet": fill(Prop(kit.panel(name, "parapet", build, (x, y, YARD + high / 2), turn, 0.0, (w, high, d), 0, set=set_).mesh(None), 0, 0, -high / 2))
solid2("yard.tractor", 16.6, 10.6, 2.1, 3.7, 1.6, lambda q: F.tractor(q, "paint#3f6a4c@0.4", "paint#d9b75a@0.4"), 0.75)
def tank(q):
    q.tube((-1.0, 0, 2.1), (1.0, 0, 2.1), 0.5, "paint#a8433a@0.45", 14); [q.beam((u, v * 0.55, 0), (u, v * 0.35, 1.72), 0.07, 0.07, DARK, up=(1, 0, 0)) for u in (-0.7, 0.7) for v in (-1, 1)]; [q.beam((u, -0.5, 0.4), (u, 0.5, 1.2), 0.04, 0.04, DARK, up=(1, 0, 0)) for u in (-0.7, 0.7)]; q.tube((0.95, 0, 1.65), (0.95, 0, 0.9), 0.02, RUBBER, 5); q.text("DIESEL", (0, -0.503, 2.05), 0.24, "paint#e3d6b4@0.3", 0.004, fit=1.2)
solid2("yard.fuel", 30.4, 15.6, 2.1, 1.1, 2.6, tank, -0.75)
for u, z in ((5.6, 4.75), (12.4, 4.55), (17.9, 3.1)): goose("m", u, z)
goose("y", 5.4, 3.3); goose("y", 34.0, 3.1); goose("me", 23.6, 3.2)
occ("cart", 13.6, 7.9, YARD, 2.1, 4.2, 1.6, lambda q: F.siege_cart(q), 0.75, inside=False)
CUT = [(RING, YARD - 0.35), (6.7, -28.0, 11.7, -21.0, -0.05), (6.7, -33.6, 11.7, -28.0, 0.2)]
