"""The Old Boiler Plant, 1915, now the shops of the maintenance crew. python3 tools/city/heroes/quad-boiler/model.py

x points east, y north; State Street runs along the south side, the yard lies 6 m lower on the north. Outline, eaves, ridge, roof colours and the
chimney's height are surveyed; the fronts, the inside, the pit and the tunnel are made up from what a coal plant of that year had. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE)]
import plant as pl  # noqa: E402
from halls import FRAME, Hall, ajar, gable_wall  # noqa: E402
from hillside import Site  # noqa: E402
from kit import Arch, Facade  # noqa: E402
from plant import BLACK, BRASS, COAL, GREEN, GREY, IRON, LAG, PAPER, RED, RUST, STEEL, TOP, WHITE, WOOD, YELLOW, put  # noqa: E402
from shell import Front, deck, rnd, sash  # noqa: E402

L, U, W, P, PIT, EAVE = -4.7, 1.1, 3.2, -2.9, -7.9, 5.4  # hall floor, gallery and stores, joiners' shop, pump house, ash pit
BRICK, HEAD, STONE, WHITEWASH, DADO = "brickOld#7b4b3a@0.5", "brickRed#6a3d2f@0.45", "stucco#c9bb9d@0.5", "brickPainted#b9b09b@0.65", "brickPainted#47564b@0.5"
LIME, FLOOR, SETTS, BOARD, TILE = "brickPainted#cdc4ad@0.45", "concreteWorn#7f7a70@0.6", "brickRed#64463a@0.75", "planks#6f5a43@0.55", "clayTile#a9563b@0.45"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); PI = math.pi
win = lambda at, sill, top, w=2.0, rise=0.35, **k: dict(at=at, w=w, sill=sill, h=top - sill, rise=rise, **k)

def leaves(cols=2, solid=None, frame=FRAME, deep=0.16):
    """A pair of doors standing open."""
    return lambda front, p, arch, box, storey: ajar(front.f.mesh(p), arch, box[1], -deep, cols, frame, "glass#8f9f9c", solid)

def shut(cols=1, solid="paint#4d5a52@0.45", frame=FRAME, build="metalDoor", inside=False):
    from halls import glaze
    def fill(front, p, arch, box, storey):
        q = front.f.panel(f"{p.name}d", box[0], box[2], box[1], box[3], build, 0.08, storey, kind="door", out=-0.16); glaze(front.f.mesh(q), arch, box[1], -0.16, cols, 1, frame, "glass#8f9f9c", True, solid=solid)
    return fill

def cope(front, z, material=STONE, tier=None):
    """Stone along the top of a parapet."""
    f, n = front.f, len(front.cuts) - 2; k = max(k for k, _ in front.panels); t = front.thick
    for i in range(n + 1):
        m = front.mesh(k, i); a, c = front.cuts[i], front.cuts[i + 1]; m.sweep([(0, z - 0.07), (0.06, z - 0.07), (0.06, z + 0.08), (-t - 0.05, z + 0.1), (-t - 0.05, z - 0.03), (-t, z - 0.03)], a, c, material, f.mitre0 if i == 0 else 0, f.mitre1 if i == n else 0)

# ---- The boiler hall: 18.5 by 20.6 m, 10 m to the eaves on the yard side.
open_door = "planks#4b3a2c@0.5"
def sliding(front, p, arch, box, storey):
    """Two plank leaves pushed back along a rail."""
    f = front.f; c = (box[0] + box[2]) / 2; wide = box[2] - box[0]; z = box[3] + 0.12
    for sgn in (-1, 1):
        m = front.at(c + sgn * (wide / 2 + 0.7), 0); a, d = sorted((c + sgn * (wide / 2 + 0.02), c + sgn * (wide + 0.02))); m.box((a, 0.16, box[1] + 0.03), (d, 0.21, z), open_door)
        for q in (0.25, 0.5, 0.92): zz = box[1] + (z - box[1]) * q; m.box((a, 0.21, zz - 0.08), (d, 0.235, zz + 0.08), open_door, "y-")
        m.beam((a + 0.05, 0.222, box[1] + 1.05), (d - 0.05, 0.222, box[1] + 1.75), 0.14, 0.03, open_door, up=(0, 1, 0)); [m.box((u - 0.05, 0.14, z - 0.05), (u + 0.05, 0.25, z + 0.2), IRON) for u in (a + 0.2, d - 0.2)]; m.box((a if sgn > 0 else d - 0.1, 0.235, box[1] + 0.95), (a + 0.1 if sgn > 0 else d, 0.28, box[1] + 1.25), IRON)
    front.at(c, 0).box((c - wide - 0.1, 0.16, z + 0.12), (c + wide + 0.1, 0.2, z + 0.2), IRON)
north = Front(kit, "n", (-13.5, 18.7), (5, 18.7), [-5.45, U, EAVE], [0, 1], [3.7 * i for i in range(6)], out=BRICK, into=WHITEWASH, dado=DADO, floors=(L,), mitre=(1, 1),
              holes=[*(win(1.85 + 3.7 * i, -2.5, 3.9) for i in (0, 1, 3, 4)), dict(at=9.25, w=2.8, sill=L, h=3.6, door=True, fill=None, lintel=IRON), win(9.25, 1.5, 3.9)])
sliding(north, None, None, (7.85, L, 10.65, L + 3.6), 0)
ew = lambda y: 18.7 - y
east = Front(kit, "e", (5, 18.7), (5, -1.95), [-5.45, U, EAVE], [0, 1], [0, 3.75, 7.5, 11.3, 14.35, 16.35, 18.55, 20.65], out=BRICK, into=WHITEWASH, dado=DADO, floors=(L, U), mitre=(1, 0),
             holes=[*(win(c, -1.2, 3.9) for c in (1.87, 5.62, 9.4)), dict(at=ew(5.8), w=1.5, sill=L, h=2.3, door=True, fill=None, lintel=IRON), win(ew(5.8), 1.9, 3.9, 1.7), dict(at=ew(1.25), w=0.9, sill=L, h=2.05, door=True, fill=None, lintel=IRON)])
def chute(front, p, arch, box, storey):
    """The mouth of the coal chute, stopped with what never went down."""
    f = front.f; q = f.panel(f"{p.name}c", box[0], box[2], box[1], box[3], "metalDoor", 0.2, storey, kind="door", out=-0.25); m = f.mesh(q, True); t = front.thick; a, c, z0, z1 = box[0], box[2], box[1], box[3]
    m.face([(a, -0.2, z0 + 0.8), (c, -0.2, z0 + 0.8), (c, -t - 0.55, z0 + 0.12), (a, -t - 0.55, z0 + 0.12)], COAL, (0, -0.6, 1)); m.box((a, -0.21, z0), (c, -0.2, z1), "gravelRoof#0e0d0d@0.8"); m.face([(a, -t, z0), (c, -t, z0), (c, -t - 0.7, z0 - 0.32), (a, -t - 0.7, z0 - 0.32)], IRON, (0, 0, 1)); m.face([(a, -t, z0 - 0.02), (c, -t, z0 - 0.02), (c, -t - 0.7, z0 - 0.34), (a, -t - 0.7, z0 - 0.34)], IRON, (0, 0, -1))
    for u in (a, c): [m.face([(u, -t, z0), (u, -t - 0.7, z0 - 0.32), (u, -t - 0.7, z0 + 0.05), (u, -t, z0 + 0.45)], IRON, (o, 0, 0)) for o in (1, -1)]
    r = rnd(5); [m.box((u, -t - 0.6 + v, z), (u + 0.09, -t - 0.52 + v, z + 0.07), COAL) for u, v, z in ((a + 0.1 + next(r) * 0.9, next(r) * 0.4, z0 + 0.02 + 0.1 * next(r)) for _ in range(9))]
wy = lambda y: y + 1.95
west = Front(kit, "w", (-13.5, -1.95), (-13.5, 18.7), [-5.45, U, EAVE], [0, 1], [0, 2.6, 5.4, 8.25, 12.4, 16.5, 20.65], out=BRICK, into=WHITEWASH, dado=DADO, floors=(L, U), mitre=(0, 1),
             holes=[dict(at=wy(-0.3), w=1.3, sill=U, h=2.25, door=True, fill=leaves(1, open_door), lintel=IRON), win(wy(5.0), -3.3, -1.95, 1.2, 0.0, fill=chute, ledge_out=False), win(10.33, 1.6, 3.9), win(14.45, -1.0, 3.9), win(18.58, -2.5, 3.9)])
sx = lambda x: 5 - x
south1 = Front(kit, "s", (5, -1.95), (-5.4, -1.95), [-5.45, U, 5.95], [0, 1], [0, 2.7, 5.3, 7.85, 10.4], out=LIME, into=WHITEWASH, dado=DADO, floors=(U,),
               holes=[dict(at=sx(1.0), w=2.2, sill=U, h=2.5, door=True, fill=leaves(2, open_door), lintel=IRON), win(1.35, 2.2, 3.7, 1.7, 0.0, lintel=IRON), win(9.1, 2.2, 3.7, 1.7, 0.0, lintel=IRON)])
def bar(front, p, arch, box, storey):
    """Nothing but a chain across the loading door, and it hangs open."""
    m = front.f.mesh(p, True); pl.chain(m, (box[0] + 0.05, -0.2, box[1] + 1.0), (box[0] + 0.09, -0.24, box[1] + 0.1)); m.box((box[0], -0.45, box[1]), (box[2], 0.0, box[1] + 0.02), IRON)
south2 = Front(kit, "sw", (-5.4, -1.95), (-13.5, -1.95), [-5.45, U, W, 7.7], [0, 1, 2], [0, 1.9, 4.7, 8.1], out=LIME, into=WHITEWASH, dado=DADO, floors=(U,),
               holes=[dict(at=3.3, w=2.3, sill=W, h=2.6, door=True, fill=bar, lintel=IRON), win(6.5, 4.5, 6.2, 1.7, 0.0, lintel=IRON)])
for c in [3.7 * i for i in range(1, 5)]: north.pier(c, -5.45, 4.55, cap=STONE); north.pier(c, L, 4.2, 0.6, 0.18, WHITEWASH, inside=True)
for c in (0.31, 18.19): north.pier(c, -5.45, 4.55, cap=STONE)
for c in (0.31, 3.75, 7.5, 11.3): east.pier(c, -5.45, 4.55, cap=STONE)
for c in (8.6, 12.4, 16.5, 20.34): west.pier(c, -5.45, 4.55, cap=STONE)
for f in (north, east, west): f.corbels(5.12); f.course(5.12, 0.16, 0.13, BRICK); f.course(5.28, 0.12, 0.19, STONE, tier=1)
north.course(U - 0.35, 0.16, 0.05, STONE); m = north.at(9.25, 1); m.box((8.55, 0.0, 4.2), (9.95, 0.07, 4.85), STONE, "y-"); m.text("1915", (9.25, 0.07, 4.36), 0.36, "stucco#6f604a@0.6", 0.006, right=(1, 0, 0), fit=1.35, font="serif")
half, mid, RISE = 10.325, 8.375, 0.2867; top = lambda y: 5.62 + RISE * (half - abs(y - mid)); LAN = 1.5
for front, tag in ((west, "gw"), (east, "ge")):
    f = front.f; made = gable_wall(kit, f, tag, 0, f.length, EAVE, top(mid) + 0.3, 2, BRICK, thick=0.45, coping=STONE)
    m = f.mesh(made[-1]); c = f.length / 2; eye = [(c + 0.62 * math.cos(PI * i / 12), 7.15 + 0.62 * math.sin(PI * i / 12)) for i in range(24)]; big = [(c + (x - c) * 1.42, 7.15 + (z - 7.15) * 1.42) for x, z in eye]
    m.band([*big, big[0]], [*eye, eye[0]], 0, 0.05, HEAD, ends=False); m.upright(eye, 0.012, "paint#3a352f@0.6"); [m.box((c - 0.6 * math.cos(math.asin(min(1, abs(v) / 0.62))), 0.012, 7.15 + v), (c + 0.6 * math.cos(math.asin(min(1, abs(v) / 0.62))), 0.05, 7.19 + v), "planks#5b4a38@0.5", "y-") for v in (-0.45, -0.3, -0.15, 0.0, 0.15, 0.3, 0.43)]

# Steel trusses, grey standing-seam roof, and the raised lantern along the ridge.
T = [-13.5 + 3.7 * i for i in range(1, 5)]
for i, x in enumerate(T):
    for tag, d, wall in (("s", -1, (south2 if x < -5.4 else south1).name_at((-5.4 if x < -5.4 else 5) - x, 2 if x < -5.4 else 1)), ("n", 1, north.name_at(x + 13.5 - 0.1, 1))):
        a, e = mid + d * (half - 0.45), mid + d * LAN; z0, zs, zt = 5.18, top(a) - 0.24, top(e) - 0.26; lo, hi = min(a, mid), max(a, mid); c, zc = (lo + hi) / 2, (z0 + zt) / 2
        ring = [(a, z0), (a, zs), (e, zt), (mid, zt), (mid, z0)]; p = kit.panel(f"truss.{i}{tag}", "column", "steelColumn", (x, c, zc), PI / 2, 0, (hi - lo, zt - z0, 0.12), 1, outline=[round(v, 4) for q in ring for v in (q[0] - c, q[1] - zc)], supports=wall, need=0.3)
        m = p.mesh((x, 0, 0), True); bar_ = lambda q, r, w=0.09: m.beam((q[0], 0, q[1]), (r[0], 0, r[1]), w, w, IRON, up=(0, 1, 0)); zz = lambda y: min(zt, top(y) - 0.24); bar_((a, z0 + 0.05), (mid, z0 + 0.05), 0.1); bar_((a, zs - 0.05), (e, zt - 0.05), 0.12); bar_((e, zt - 0.05), (mid, zt - 0.05), 0.1)
        ys = [a - d * (half - 0.45 - 0.0) * k / 5 for k in range(1, 6)]
        for k, y in enumerate(ys): bar_((y, z0 + 0.05), (y, zz(y) - 0.05), 0.06); q = ys[k - 1] if k else a; bar_((q, zz(q) - 0.05), (y, z0 + 0.05), 0.05); m.box((y - 0.16, -0.05, z0 - 0.02), (y + 0.16, 0.05, z0 + 0.14), IRON)
def seams(p, cell):
    m = p.mesh(p.frame[0]); u0, u1 = min(q[0] for q in cell), max(q[0] for q in cell); v0, v1 = min(q[1] for q in cell), max(q[1] for q in cell); u = math.ceil(u0 / 0.46) * 0.46
    while u < u1 - 0.02: m.box((u - 0.012, v0, 0), (u + 0.012, v1, 0.045), "seamMetal#a3acac@0.45", "z- y- y+"); u += 0.46
    k = p.mesh(p.frame[0], True); [k.box((u0, v - 0.05, -0.2), (u1, v + 0.05, -0.05), "planks#5e4a35@0.6", "z+ x- x+") for v in (v0 + 0.25, (v0 + v1) / 2)]
METAL = "seamMetal#aeb7b7@0.45"; X0, X1 = -13.05, 4.55
def sheet(name, corners, storey=2, step=(3.7, 3.6)): return kit.slope(name, corners, "trussMetal", storey, METAL, step=step, thickness=0.18, back=BOARD, each=seams)
S0, N0 = -1.5, 19.2
for tag, y, k in (("s", S0, -1), ("n", N0, 1)):
    e = mid + k * LAN; sheet(f"roof.{tag}", [(T[0], y, top(y)), (T[3], y, top(y)), (T[3], e, top(e)), (T[0], e, top(e))])
    sheet(f"roof.{tag}w", [(X0, y, top(y)), (T[0], y, top(y)), (T[0], mid, top(mid)), (X0, mid, top(mid))]); sheet(f"roof.{tag}e", [(T[3], y, top(y)), (X1, y, top(y)), (X1, mid, top(mid)), (T[3], mid, top(mid))])
z0, z1 = top(mid + LAN) - 0.05, top(mid + LAN) + 0.82; lantern = []
for tag, a, c, n in (("n", (T[0], mid + LAN), (T[3], mid + LAN), 3), ("s", (T[3], mid - LAN), (T[0], mid - LAN), 3), ("w", (T[0], mid - LAN), (T[0], mid + LAN), 1), ("e", (T[3], mid + LAN), (T[3], mid - LAN), 1)):
    l = math.dist(a, c); lantern.append(Front(kit, f"lantern.{tag}", a, c, [z0, z1], [2], [l * i / n for i in range(n + 1)], thick=0.12, build="metalSheet", out="paint#5b635f@0.55", into="paint#8b8b80@0.6",
                                          holes=[win(l * (i + 0.5) / n, z0 + 0.25, z1 - 0.12, l / n - 0.5, 0.0, deep=0.04, ledge="paint#5b635f@0.55", ledge_out=False, sash=dict(pane=(0.46, 0.5), vent=False, broken=0.1)) for i in range(n)]))
lt = lambda y: z1 + 0.13 + 0.24 * (LAN + 0.35 - abs(y - mid))
for tag, y in (("s", mid - LAN - 0.35), ("n", mid + LAN + 0.35)): sheet(f"cap.{tag}", [(T[0] - 0.3, y, lt(y)), (T[3] + 0.3, y, lt(y)), (T[3] + 0.3, mid, lt(mid)), (T[0] - 0.3, mid, lt(mid))], 3)
for i in range(5):  # gutter and downpipes on the yard side
    u = 3.7 * i; g = north.mesh(1, i); g.box((u, 0.36, 5.22), (u + 3.7, 0.52, 5.36), "paint#6d6a5f@0.5")
for u in (0.0 + 3.7, 14.8):
    for k, (lo, hi) in enumerate(((-4.6, U), (U, 5.2))): north.at(u + 0.45, k).tube((u + 0.45, 0.09, lo), (u + 0.45, 0.09, hi), 0.055, "paint#6d6a5f@0.5", 8, caps=False)

# ---- The chimney, cut down to 13.7 m when the plant went over to gas. A door from the firing floor leads into it: a round brick room open to the sky.
CX, CY, R, N = 6.74, 1.25, 1.70, 8
for k, (lo, hi) in enumerate(((-5.45, -2.2), (-2.2, U), (U, 5.0), (5.0, 8.95))):
    for i in range(N):
        mid_a = PI + 2 * PI * i / N; ha = PI / N; half_w = R * math.tan(ha); d = (math.sin(mid_a), -math.cos(mid_a)); o = (CX + R * math.cos(mid_a), CY + R * math.sin(mid_a)); a, e = (o[0] - d[0] * half_w, o[1] - d[1] * half_w), (o[0] + d[0] * half_w, o[1] + d[1] * half_w)
        f = Facade(kit, f"stack.{k}.{i}", a, e); door = k == 0 and i == 0; box = (half_w - 0.5, L, half_w + 0.5, L + 2.1) if door else None; p = f.panel(f.name, 0, 2 * half_w, lo, hi, "brick", 0.36, [0, 0, 1, 2][k], opening=box, need=0.35); m, n = f.mesh(p), f.mesh(p, True)
        bend = lambda r, t: (half_w + r * math.sin(t), r * math.cos(t) - R); t = [-ha + 2 * ha * j / 4 for j in range(5)]
        for q0, q1 in zip(t, t[1:]):
            for mm, r, mat, sg in ((m, R, BRICK, 1), (n, R - 0.36, "brickOld#2c2522@0.9" if k else "brickOld#3a2e28@0.9", -1)):
                a_, e_ = bend(r, q0), bend(r, q1); nn = [(sg * math.sin(v), sg * math.cos(v), 0) for v in (q0, q1, q1, q0)]; zs = [(lo, hi)]
                if door and max(abs(a_[0] - half_w), abs(e_[0] - half_w)) < 0.52 * r / R + 0.04: zs = [(lo, L), (L + 2.1, hi)]
                for zlo, zhi in zs: mm.face([(*a_, zlo), (*e_, zlo), (*e_, zhi), (*a_, zhi)], mat, (0, sg, 0), nn)
        if door: [m.quad((u, -0.03, L), (u, -0.36, L), (u, -0.36, L + 2.1), (u, -0.03, L + 2.1), HEAD, (g, 0, 0)) for u, g in ((half_w - 0.5, 1), (half_w + 0.5, -1))]; m.quad((half_w - 0.5, 0, L + 2.1), (half_w + 0.5, 0, L + 2.1), (half_w + 0.5, -0.36, L + 2.1), (half_w - 0.5, -0.36, L + 2.1), HEAD, (0, 0, -1))
        for z, hh, dd, mat in ((4.72, 0.12, 0.05, HEAD), (7.9, 0.14, 0.07, HEAD), (8.3, 0.14, 0.12, HEAD), (8.44, 0.14, 0.17, BRICK), (8.72, 0.23, 0.13, "concrete#a89f8d@0.7"), (6.2, 0.08, 0.025, RUST), (3.2, 0.08, 0.025, RUST)):
            if lo <= z < hi:
                for q0, q1 in zip(t, t[1:]): a_, e_, c_, g_ = bend(R, q0), bend(R, q1), bend(R + dd, q1), bend(R + dd, q0); m.face([(*g_, z), (*c_, z), (*c_, z + hh), (*g_, z + hh)], mat, (0, 1, 0)); m.face([(*a_, z + hh), (*e_, z + hh), (*c_, z + hh), (*g_, z + hh)], mat, (0, 0, 1)); m.face([(*a_, z), (*e_, z), (*c_, z), (*g_, z)], mat, (0, 0, -1))
        if k == 3: [m.face([(*bend(R, q0), hi), (*bend(R, q1), hi), (*bend(R - 0.36, q1), hi), (*bend(R - 0.36, q0), hi)], "concrete#a89f8d@0.7", (0, 0, 1)) for q0, q1 in zip(t, t[1:])]
        if i == 3: [n.tube((half_w + g, -0.36, z), (half_w + g, -0.48, z), 0.012, RUST, 5) or (g > 0 and n.tube((half_w - 0.17, -0.48, z), (half_w + 0.17, -0.48, z), 0.012, RUST, 5)) for z in [L + 0.5 + 0.38 * j for j in range(40)] if lo <= z < hi for g in (-0.17, 0.17)]

# ---- Pump house and the steps that lead up to it.
pump_n = Front(kit, "pn", (7.7, 7.2), (17.15, 7.2), [-5.2, 0.5], [0], pitch=3.15, thick=0.35, out=BRICK, into=LIME, dado=DADO, floors=(P,), mitre=(0, 1), holes=[win(3.15 * (i + 0.5), -1.75, -0.35, 1.9, 0.25) for i in range(3)])
pump_e = Front(kit, "pe", (17.15, 7.2), (17.15, -0.7), [-5.2, 0.5], [0], [0, 2.6, 5.4, 7.9], thick=0.35, out=BRICK, into=LIME, dado=DADO, floors=(P,), mitre=(1, 0), holes=[win(1.35, -1.75, -0.35, 1.5, 0.25), dict(at=4.0, w=1.8, sill=P, h=2.25, door=True, fill=leaves(2, "paint#4d5a52@0.45"), lintel=STONE), win(6.5, -1.75, -0.35, 1.5, 0.25)])
Front(kit, "pw", (8.5, -0.7), (8.5, 4.4), [-5.45, 0.5], [0], thick=0.35, out=BRICK, into=LIME, dado=DADO, floors=(P,)); Front(kit, "pw2", (8.5, 4.4), (7.7, 4.4), [-5.45, 0.5], [0], [0, 0.8], thick=0.3, out=BRICK, into=LIME)
Front(kit, "ln", (5, 7.2), (7.7, 7.2), [-5.45, 0.5], [0], [0, 2.7], thick=0.35, out=BRICK, into=LIME, dado=DADO, floors=(L,)); Front(kit, "ls", (7.7, 4.4), (5, 4.4), [-5.45, 0.5], [0], [0, 2.7], thick=0.3, out=BRICK, into=LIME)
RED_ROOF = "membrane#96503f@0.55"
deck(b, "roof.p", [(5, 4.4), (8.5, 4.4), (8.5, -0.7), (17.15, -0.7), (17.15, 7.2), (5, 7.2)], 0.25, 1, RED_ROOF, BOARD)
for q in (pump_n, pump_e): cope(q, 0.5)
b.tiled("p.floor", [(8.15, -0.7, 16.8, 4.4), (7.55, 4.4, 16.8, 6.85)], P, 0.4, "slab", 0, "tileFloor#8c5544@0.55"); b.tiled("l.floor", [(4.5, 4.7, 5.15, 6.85)], L, 0.4, "slab", 0, FLOOR)
b.stairs("link.stair", (5.12, 5.78, L), (7.56, 5.78, P), 2.1, 0, "concrete#8f897c@0.6", "concrete#857f73@0.6", steps=11, build="slab")

# ---- The coal store on the west side, a lean-to of brick under red tile. The wagons backed up to its doors.
coal_w = Front(kit, "cw", (-21.7, -2.05), (-21.7, 6.27), [-0.6, 3.66], [0], [0, 2.7, 5.6, 8.32], thick=0.35, out=BRICK, into=LIME, mitre=(1, 1), holes=[win(1.4, 1.95, 3.1, 1.3, 0.2), dict(at=4.15, w=2.2, sill=U, h=2.2, door=True, fill=leaves(2, open_door), lintel=IRON), win(6.95, 1.95, 3.1, 1.3, 0.2)])
coal_n = Front(kit, "cn", (-21.7, 6.27), (-13.5, 6.27), [-1.6, 3.5], [0], [0, 2.75, 5.5, 8.2], thick=0.35, out=BRICK, into=LIME, mitre=(1, 0), holes=[win(4.1, 1.95, 3.1, 1.5, 0.2)])
coal_s = Front(kit, "cs", (-13.5, -2.05), (-21.7, -2.05), [-0.6, 3.5], [0], [0, 2.75, 5.5, 8.2], thick=0.35, out=BRICK, into=LIME, mitre=(0, 1), holes=[win(4.1, 1.95, 3.1, 1.5, 0.2)])
for f, up in ((coal_n, 1), (coal_s, 0)):  # the wedge under the sloping roof
    l = f.f.length; ring = [(0, 3.5), (l, 3.5), (l, 4.7), (0, 3.62)] if up else [(0, 3.5), (l, 3.5), (l, 3.62), (0, 4.7)]; p = f.f.panel(f"{f.name}.wedge", 0, l, 3.5, 4.7, "brick", 0.35, 1, outline=[round(v, 4) for q in ring for v in (q[0] - l / 2, q[1] - 4.1)]); m = f.f.mesh(p); m.upright(ring, 0, BRICK); m.upright(ring, -0.35, LIME, -1)
def rafters(p, cell):
    m = p.mesh(p.frame[0], True); u0, u1 = min(q[0] for q in cell), max(q[0] for q in cell); v0, v1 = min(q[1] for q in cell), max(q[1] for q in cell); n = max(1, round((u1 - u0) / 0.8))
    [m.box((u0 + (u1 - u0) * (i + 0.5) / n - 0.04, v0, -0.34), (u0 + (u1 - u0) * (i + 0.5) / n + 0.04, v1, -0.18), "planks#5e4a35@0.6", "z+ y- y+") for i in range(n)]
kit.slope("coal.roof", [(-13.52, -2.35, 4.86), (-13.52, 6.57, 4.86), (-22.1, 6.57, 3.72), (-22.1, -2.35, 3.72)], "trussTile", 1, TILE, step=(3.0, 4.3), thickness=0.18, back=BOARD, each=rafters)
b.tiled("c.floor", [(-21.35, -1.7, -13.05, 5.92)], U, 0.55, "slab", 0, "concreteWorn#6d6860@0.75")

# ---- The shops along State Street: joiners in the west, 2.3 m higher, stores and crew rooms in the east.
door_w = dict(at=1.75, w=1.9, sill=W, h=2.35, door=True, fill=leaves(2), lintel=STONE)
shop_s = Front(kit, "js", (-5.4, -17.9), (-18.55, -17.9), [0.0, W, 7.7], [0, 1], [13.15 * i / 4 for i in range(5)], out=BRICK, into=LIME, dado=DADO, floors=(W,), mitre=(0, 1), holes=[door_w, *(win(13.15 * (i + 0.5) / 4, 4.95, 6.75, 1.9, 0.3) for i in (1, 2, 3))])
shop_w = Front(kit, "jw", (-18.55, -17.9), (-18.55, -12.45), [0.0, W, 7.7], [0, 1], [0, 5.45], out=BRICK, into=LIME, dado=DADO, floors=(W,), mitre=(1, 1), holes=[win(2.72, 5.35, 6.75, 1.9, 0.3)])
shop_n = Front(kit, "jn", (-18.55, -12.45), (-13.0, -12.45), [0.0, W, 7.7], [0, 1], [0, 5.55], out=BRICK, into=LIME, dado=DADO, floors=(W,), mitre=(1, -1), holes=[win(2.6, 5.15, 6.75, 1.7, 0.3)])
shop_i = Front(kit, "ji", (-13.0, -12.45), (-13.0, -1.95), [-0.3, W, 7.7], [0, 1], [0, 3.5, 7.0, 10.5], out=BRICK, into=LIME, dado=DADO, floors=(W,), mitre=(-1, 0), holes=[win(3.5 * (i + 0.5), 4.55, 6.75, 1.9, 0.3) for i in range(3)])
shop_e = Front(kit, "je", (-5.4, -1.95), (-5.4, -17.9), [0.0, W, 7.7], [0, 1], [0, 3.6, 7.2, 10.6, 13.4, 15.95], thick=0.4, out=LIME, into=LIME, dado=DADO, floors=(W,), holes=[dict(at=12.25, w=1.2, sill=W, h=1.98, door=True, fill=leaves(1, "paint#4d5a52@0.45"), lintel=IRON)])
E8 = [26.4 * i / 8 for i in range(9)]
store_s = Front(kit, "es", (21, -17.9), (-5.4, -17.9), [-0.6, U, 5.95], [0, 1], E8, out=BRICK, into=LIME, dado=DADO, floors=(U,), mitre=(1, 0),
                holes=[dict(at=1.65, w=1.9, sill=U, h=2.35, door=True, fill=leaves(2), lintel=STONE), *(win(3.3 * (i + 0.5), 2.2 if i < 4 else 2.9 if i < 6 else 3.45, 4.75, 2.0, 0.3) for i in range(1, 8))])
store_e = Front(kit, "ee", (21, -0.7), (21, -17.9), [-3.4, U, 5.95], [0, 1], [3.44 * i for i in range(6)], out=BRICK, into=LIME, dado=DADO, floors=(U,), mitre=(1, 1), holes=[win(3.44 * (i + 0.5), 2.1, 4.75, 2.0, 0.3) for i in range(5)])
store_n = Front(kit, "en", (8.5, -0.7), (21, -0.7), [-5.2, U, 5.95], [0, 1], [3.125 * i for i in range(5)], out=BRICK, into=LIME, dado=DADO, floors=(U,), mitre=(-1, 1), holes=[win(3.125 * (i + 0.5), 2.1, 4.75, 1.9, 0.3) for i in range(4)])
Front(kit, "en2", (5, -1.95), (8.5, -1.95), [-5.45, U, 5.95], [0, 1], [0, 3.5], out=BRICK, into=LIME, dado=DADO, floors=(U,)); Front(kit, "en3", (8.5, -1.95), (8.5, -0.7), [-5.45, U, 5.95], [0, 1], [0, 1.25], out=BRICK, into=LIME)
for f, z in ((shop_s, 7.7), (shop_w, 7.7), (shop_n, 7.7), (shop_i, 7.7), (store_s, 5.95), (store_e, 5.95), (store_n, 5.95), (shop_e, 7.7)): cope(f, z)
for f, z in ((shop_s, 7.1), (shop_w, 7.1), (shop_n, 7.1), (store_s, 5.2), (store_e, 5.2)): f.corbels(z); f.course(z, 0.14, 0.12, BRICK)
for f, z0, z1 in ((shop_s, 0, 6.8), (shop_w, 0, 6.8), (shop_i, 0, 7.1), (store_s, -0.6, 4.9), (store_e, -3.4, 4.9)): [f.pier(c if 0 < i < len(f.cuts) - 1 else (0.31 if i == 0 else c - 0.31), z0, z1, 0.6, 0.11) for i, c in enumerate(f.cuts)]
deck(b, "roof.j", [(-18.55, -17.9), (-5.4, -17.9), (-5.4, -1.95), (-13.0, -1.95), (-13.0, -12.45), (-18.55, -12.45)], 7.2, 2, RED_ROOF, BOARD)
deck(b, "roof.s", [(-5.4, -17.9), (21, -17.9), (21, -0.7), (8.5, -0.7), (8.5, -1.95), (-5.4, -1.95)], 5.4, 2, RED_ROOF, BOARD, 0.2)
b.tiled("j.floor", [(-18.1, -17.45, -13.0, -12.9), (-13.0, -17.45, -5.8, -12.9), (-12.55, -12.9, -5.8, -1.95)], W, 2.95, "slab", 0, "woodFloor#80603f@0.55"); b.tiled("s.floor", [(-5.4, -17.45, 20.55, -9.6), (-5.4, -9.6, 20.55, -2.4), (8.95, -2.4, 20.55, -1.15)], U, 0.6, "slab", 0, lambda x, y: "tileFloor#a39a86@0.5" if x > 6.6 else "concreteWorn#8b857a@0.55")
b.tiled("s.sill", [(-5.0, -2.4, 8.05, -1.95)], U, 0.6, "slab", 0, FLOOR)

# ---- Floors of the hall, the ash pit under its west half, and the tunnel that once carried steam pipes to Old Main, bricked up after 6 m.
HOLE = (-12.3, 3.0, -8.2, 7.4)
b.tiled("floor", [(-13.05, -1.5, -2.7, 18.25), (-2.7, -1.5, 0.3, 18.25), (0.3, -1.5, 4.55, 18.25)], L, 0.4, "slab", 0, lambda x, y: SETTS if -2.7 < x < 0.3 and y > 6 else FLOOR, "concreteWorn#6b645a@0.8", holes=[HOLE])
b.tiled("sill.pe", [(16.75, 2.3, 17.15, 4.1)], P, 0.4, "slab", 0, FLOOR); b.tiled("sill.cw", [(-21.7, 1.0, -21.3, 3.2)], U, 0.5, "slab", 0, FLOOR); b.tiled("sill.je", [(-5.85, -14.8, -4.92, -13.6)], W, 2.9, "slab", 0, BOARD)
b.tiled("sill", [(-5.7, 18.25, -2.8, 18.75)], L, 0.4, "slab", 0, FLOOR)
b.tiled("pit.floor", [(-13.3, -1.0, -7.4, 8.4)], PIT, 0.35, "slab", 0, "concreteWorn#5c574f@0.85"); PB = "brickOld#6b4a3c@0.75"; ptiers = [PIT - 0.3, -5.1]
for tag, a, c, holes in (("s", (-13.0, -1.0), (-7.4, -1.0), []), ("n", (-7.4, 8.4), (-13.0, 8.4), []), ("e", (-7.4, -1.0), (-7.4, 8.4), []), ("w", (-13.0, 8.4), (-13.0, -1.0), [win(8.4 - 2.2, PIT, -5.72, 2.0, 0.5, fill=None, ledge=FLOOR, ledge_out=False)])):
    Front(kit, f"pit.{tag}", a, c, ptiers, [0], None if tag != "w" else [0, 2.4, 4.9, 7.5, 9.4], pitch=2.8, thick=0.4, out=PB, into=PB, mitre=(-1, -1), holes=holes)
b.tiled("tun.floor", [(-19.3, 1.2, -13.3, 3.2)], PIT, 0.35, "slab", 0, "concreteWorn#57524a@0.9")
for tag, a, c in (("s", (-19.3, 1.2), (-13.4, 1.2)), ("n", (-13.4, 3.2), (-19.3, 3.2))): Front(kit, f"tun.{tag}", a, c, ptiers, [0], pitch=3.0, thick=0.35, out=PB, into=PB)
for i in range(3):
    x0, x1 = -19.4 + i * 2.0, -17.4 + i * 2.0; p = kit.slab(f"tun.vault{i}", x0, 0.85, x1, 3.55, -5.3, 0.4, "slab", 0, "concreteWorn#6b645a@0.8", None); m = p.mesh((0, 0, 0), True); arc = Arch(2.2, 1.0, -6.22, "seg", 0.5, 10).at(); m.grid([[(x, y, z) for y, z in arc] for x in (x0, x1)], PB, (0, 0, -1))
end = Front(kit, "tun.end", (-19.0, 3.2), (-19.0, 1.2), ptiers, [0], [0, 2.0], thick=0.4, out="brickRed#8a5a45@0.6", into=PB); m = end.at(1.0); r = rnd(8)
for i, (u, z) in enumerate(((0.62, -6.6), (0.85, -6.68), (1.32, -7.2), (1.5, -6.45), (0.4, -7.45))): m.box((u, 0.0, z), (u + 0.2, 0.012, z + 0.075), "gravelRoof#0b0a0a@0.9", "y-")
for i in range(14): u, z = 0.15 + 1.6 * next(r), PIT + 0.35 + 1.5 * next(r); m.box((u, 0, z), (u + 0.12 + 0.2 * next(r), 0.02 + 0.03 * next(r), z + 0.018), "stucco#b3a78e@0.5", "y-")
m = b.on(-16, 2.2, PIT)
for y in (1.55, 2.25): m.beam((-19.0, y, PIT + 0.03), (-8.9 if y < 2 else -9.6, y, PIT + 0.03), 0.045, 0.06, RUST)
for i in range(14): m.box((-18.8 + i * 0.7, 1.35, PIT), (-18.66 + i * 0.7, 2.45, PIT + 0.02), "planks#4a3a2b@0.8", "z-")
pl.pipe(m, [(-19.0, 2.95, -6.45), (-13.2, 2.95, -6.45), (-12.75, 2.95, -6.45), (-12.75, 2.95, -5.1)], 0.13, "canvas#9d9480@0.75", 10, 2.0); pl.pipe(m, [(-19.0, 2.98, -6.85), (-14.6, 2.98, -6.85)], 0.055, RUST, 8); m.box((-15.3, 2.75, PIT), (-14.4, 3.15, PIT + 0.05), "canvas#8c8069@0.9", "z-")
b.stairs("pit.stair", (-8.85, 3.05, PIT), (-8.85, 7.4, L), 1.15, 0, IRON, IRON, steps=17, build="steelDeck", open_sides=(1,), rail={"top": YELLOW, "bars": YELLOW, "steel": True})
SAFE = {"top": YELLOW, "bars": YELLOW, "steel": True}
for tag, a, c in (("w", (-12.35, 3.0), (-12.35, 7.4)), ("s", (-12.3, 2.95), (-8.2, 2.95)), ("e", (-8.15, 3.0), (-8.15, 7.4)), ("n", (-12.3, 7.45), (-9.5, 7.45))): b.rail(f"pit.rail.{tag}", a, c, L, 0, 1.05, SAFE)

# ---- The gallery at the level of the stores: grating on brackets along the south, west and east sides, and two iron stairs down.
GRATE = "steel#4c4b47@0.55"
def grating(name, x0, y0, x1, y1, holders, step=2.6):
    n = max(1, round(max(x1 - x0, y1 - y0) / step)); along = x1 - x0 > y1 - y0
    for i in range(n):
        q = (x0 + (x1 - x0) * i / n, y0, x0 + (x1 - x0) * (i + 1) / n, y1) if along else (x0, y0 + (y1 - y0) * i / n, x1, y0 + (y1 - y0) * (i + 1) / n); c = ((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)
        p = kit.slab(f"{name}.{i}", *q, U, 0.12, "steelDeck", 1, None, None, supports=holders(*c)); b.floors.append((*q, U, p)); m = p.mesh((0, 0, 0), True); k = round((q[3] - q[1]) / 0.12) if along else round((q[2] - q[0]) / 0.12)
        for sgn, z in ((1, U), (-1, U - 0.12)): m.face([(q[0], q[1], z), (q[2], q[1], z), (q[2], q[3], z), (q[0], q[3], z)], GRATE, (0, 0, sgn))
        for j in range(k): t = (j + 0.5) / k; m.box(*(((q[0], q[1] + (q[3] - q[1]) * t - 0.012, U), (q[2], q[1] + (q[3] - q[1]) * t + 0.012, U + 0.012)) if along else ((q[0] + (q[2] - q[0]) * t - 0.012, q[1], U), (q[0] + (q[2] - q[0]) * t + 0.012, q[3], U + 0.012))), "steel#6d6b65@0.45", "z-")
        for a, e in (((q[0], q[1]), (q[2], q[1])), ((q[0], q[3]), (q[2], q[3]))) if along else (((q[0], q[1]), (q[0], q[3])), ((q[2], q[1]), (q[2], q[3]))): m.beam((*a, U - 0.09), (*e, U - 0.09), 0.08, 0.2, IRON)
near = lambda front: lambda x, y: min((p for (k, i), p in front.panels.items() if k == 0), key=lambda p: math.dist(p.center[:2], (x, y))).name
grating("gal.s", -13.05, -1.5, 4.55, 0.9, lambda x, y: near(south1)(x, y) if x > -5.4 else near(south2)(x, y)); grating("gal.w", -13.05, 0.9, -11.3, 9.2, near(west)); grating("gal.e", 2.95, 0.9, 4.55, 18.25, near(east))
for i, x in enumerate((0.08, 1.18)): kit.panel(f"land.post{i}", "column", "steelColumn", (x, 2.07, (L + U - 0.12) / 2), 0, 0, (0.09, U - 0.12 - L, 0.09), 0).mesh((0, 0, 0), True).box((x - 0.045, 2.025, L), (x + 0.045, 2.115, U - 0.12), IRON, "z- z+")
grating("gal.land", 0.0, 0.9, 1.25, 2.13, lambda x, y: "land.post0,land.post1")
for tag, a, c in (("s1", (-11.3, 0.95), (-0.05, 0.95)), ("s2", (1.3, 0.95), (2.95, 0.95)), ("ln", (0.0, 2.15), (1.25, 2.15)), ("le", (1.27, 0.95), (1.27, 2.15)), ("w", (-11.25, 0.95), (-11.25, 9.2)), ("e", (2.9, 0.95), (2.9, 18.2))): b.rail(f"gal.rail.{tag}", a, c, U, 1, 1.05, SAFE)
run = 5.8 / math.tan(math.radians(37)); iron = dict(build="steelDeck", open_sides=(1, -1), rail=SAFE)
def flight(tag, foot, head, wide, wall, **k):
    """Two halves with a step of floor between them, so that no panel is longer than 5 m."""
    mid_ = tuple((foot[i] + head[i]) / 2 for i in range(3)); d = ((head[0] - foot[0]) / math.dist(foot[:2], head[:2]), (head[1] - foot[1]) / math.dist(foot[:2], head[:2]))
    a, c = (mid_[0] - d[0] * 0.45, mid_[1] - d[1] * 0.45, mid_[2]), (mid_[0] + d[0] * 0.45, mid_[1] + d[1] * 0.45, mid_[2]); b.stairs(f"{tag}.a", foot, a, wide, 0, GRATE, IRON, steps=16, **iron)
    x0, x1, y0, y1 = sorted((a[0], c[0])) + sorted((a[1], c[1]))
    if abs(d[1]) > 0.5: x0, x1 = a[0] - wide / 2, a[0] + wide / 2
    else: y0, y1 = a[1] - wide / 2, a[1] + wide / 2
    posts = []
    for i, (px, py) in enumerate(((x0 + 0.06, y0 + 0.06), (x1 - 0.06, y0 + 0.06), (x0 + 0.06, y1 - 0.06), (x1 - 0.06, y1 - 0.06))): q = kit.panel(f"{tag}.post{i}", "column", "steelColumn", (px, py, (L + mid_[2] - 0.12) / 2), 0, 0, (0.09, mid_[2] - 0.12 - L, 0.09), 0); posts.append(q.name); q.mesh((0, 0, 0), True).box((px - 0.045, py - 0.045, L), (px + 0.045, py + 0.045, mid_[2] - 0.12), IRON, "z- z+")
    p = kit.slab(f"{tag}.mid", x0, y0, x1, y1, mid_[2], 0.12, "steelDeck", 0, GRATE, GRATE, edge=IRON, supports=",".join(posts)); b.floors.append((x0, y0, x1, y1, mid_[2], p)); b.stairs(f"{tag}.b", c, head, wide, 1, GRATE, IRON, steps=16, supports=p.name, **iron)
flight("stair.w", (-12.35, 9.2 + run + 0.9, L), (-12.35, 9.2, U), 1.15, west); flight("stair.s", (-0.0 - run - 0.95, 1.55, L), (0.0, 1.55, U), 1.15, south1)

# ---- Three boilers in a row, their breeching to the chimney, and the pipes over them.
for i, y in enumerate((9.35, 12.9, 16.45)):
    put(kit, f"boiler.{i}", 2.35, y, 2.75, 3.9, L, 3.3, 0, (-1, 0), lambda m, w, d, hh, i=i: pl.boiler(m, w, d, hh, i + 1, door_open=i == 1), build="brick", kind="parapet")
m = b.on(3.7, 9, L); zb = -1.0
m.box((3.55, 1.6, zb - 0.35), (4.35, 17.4, zb + 0.35), "steel#5a5650@0.65"); m.box((4.35, 1.6, zb - 0.35), (5.1, 2.4, zb + 0.35), "steel#5a5650@0.65", "x-"); [m.box((3.5, y - 0.03, zb - 0.4), (4.4, y + 0.03, zb + 0.4), IRON) for y in (2.6, 4.6, 6.6, 8.0, 10.8, 14.4, 17.3)]
[m.box((3.6, y - 0.3, L + 3.0), (4.3, y + 0.3, zb - 0.3), "steel#5a5650@0.65", "z- z+") for y in (9.35, 12.9, 16.45)]
pl.pipe(m, [(1.6, 17.6, 0.35), (1.6, 6.9, 0.35), (4.75, 6.9, 0.35)], 0.17, LAG, 12, 2.4)
for y in (9.35, 12.9, 16.45): pl.pipe(m, [(1.6, y, L + 3.3), (1.6, y, 0.35)], 0.1, LAG, 10); pl.valve(m, (1.6, y, -0.45), 0.1, (-1, 0, 0)); m.lathe([(0.32, 0), (0.32, 0.22), (0.22, 0.34), (0, 0.38)], (2.6, y, L + 3.2), "canvas#a89f8b@0.65", 14); pl.pipe(m, [(2.6, y, L + 3.55), (2.6, y, L + 3.95), (3.3, y, L + 3.95)], 0.05, BRASS, 8)
k = b.on(0, 12, L)
for i, (x, y, rx, ry, hh) in enumerate(((-1.05, 14.85, 0.55, 0.4, 0.22), (-0.3, 11.1, 0.35, 0.5, 0.14))): pl.coal(k, x, y, L, rx, ry, hh, i + 3, lumps=18)
pl.lean(k, (-0.55, 11.15, L), (0.32, 11.13, L + 1.3)); pl.lean(k, (-0.35, 14.7, L), (0.33, 14.65, L + 1.45), "rake", IRON); pl.bucket(k, -0.1, 14.2, L)
kk = b.on(4.2, 7.6, L)

# ---- What the crew does here now: a welding bay, a machine row, a cart in the doorway.
lamp = lambda x, y, z, drop, **q: pl.pendant(b, x, y, z, drop, **q)
for i, x in enumerate(T):
    for y in (2.9, 12.6):
        if (i, y) == (3, 2.9): continue
        t = next(p for p in kit.panels if p.name == f"truss.{i}{'s' if y < mid else 'n'}"); lamp(x, y, 5.2, 3.4, circuit="hall", on=t.mesh((0, 0, 0), True) if t.yaw == 0 else b.above(x, y, 3), candela=3000, radius=14, light=(i + (y > 5)) % 2 == 0)
put(kit, "machine.lathe", -8.6, 17.55, 2.5, 0.85, L, 1.35, 0, (0, -1), pl.lathe, build="steelDeck"); put(kit, "machine.drill", -6.65, 17.6, 0.5, 0.7, L, 1.95, 0, (0, -1), pl.drill, build="steelDeck"); put(kit, "machine.grinder", -6.45, 16.1, 0.5, 0.45, L, 1.15, 0, (1, 0), pl.grinder, build="steelDeck")
put(kit, "bench.weld", -6.9, 12.2, 2.4, 1.2, L, 0.9, 0, (1, 0), lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), "steel#57534c@0.5"), [m.box((a * (w / 2 - 0.1) - 0.05, c * (d / 2 - 0.1) - 0.05, -hh / 2), (a * (w / 2 - 0.1) + 0.05, c * (d / 2 - 0.1) + 0.05, hh / 2 - 0.05), IRON, "z- z+") for a in (-1, 1) for c in (-1, 1)], m.box((-w / 2 + 0.1, -d / 2 + 0.1, -hh / 2 + 0.2), (w / 2 - 0.1, d / 2 - 0.1, -hh / 2 + 0.24), GREY),
    [m.beam((-0.9 + j * 0.45, -0.35, hh / 2 + 0.03), (-0.9 + j * 0.45, 0.4, hh / 2 + 0.03), 0.04, 0.04, IRON) for j in range(4)], m.beam((-0.95, 0.38, hh / 2 + 0.08), (0.55, 0.38, hh / 2 + 0.08), 0.04, 0.05, IRON), m.beam((-0.95, -0.33, hh / 2 + 0.08), (0.55, -0.33, hh / 2 + 0.08), 0.04, 0.05, IRON), m.lathe([(0.12, 0), (0.15, 0.16), (0.1, 0.27), (0, 0.29)], (0.9, -0.2, hh / 2), "paint#2c3a44@0.3", 12), [m.box((-0.8 + j * 0.3, -0.6, -hh / 2 + 0.24), (-0.6 + j * 0.3, -0.1, -hh / 2 + 0.4), (RED, GREY, IRON)[j % 3], "z-") for j in range(5)]), build="steelDeck")
def trolley(m, w, d, hh):
    q = -hh / 2; m.box((-0.3, -0.16, q + 0.06), (0.3, 0.2, q + 0.1), IRON); [pl.bottle(m, u, 0.02, q + 0.1, c) for u, c in ((-0.14, "paint#39524a@0.35"), (0.14, "paint#7e2a22@0.35"))]; [m.beam((u, 0.2, q + 0.1), (u, 0.3, q + 1.25), 0.03, 0.03, YELLOW) for u in (-0.27, 0.27)]; m.beam((-0.27, 0.3, q + 1.25), (0.27, 0.3, q + 1.25), 0.03, 0.03, YELLOW); [m.tube((s_ * 0.31, 0.2, q + 0.14), (s_ * 0.36, 0.2, q + 0.14), 0.14, BLACK, 14) for s_ in (-1, 1)]; pl.chain(m, (-0.27, -0.12, q + 0.9), (0.27, -0.12, q + 0.88), 0.07, 0.008)
    for i in range(18): a, c = i * 0.7, (i + 1) * 0.7; m.tube((0.14 + 0.17 * math.cos(a), 0.36, q + 0.75 + 0.17 * math.sin(a)), (0.14 + 0.17 * math.cos(c), 0.36, q + 0.75 + 0.17 * math.sin(c)), 0.011, RED if i % 2 else GREEN, 4, caps=False)
put(kit, "gas", -5.6, 10.55, 0.7, 0.6, L, 1.5, 0, (0, -1), trolley, build="metalSheet")
def screen(m, w, d, hh): [m.box((u - 0.02, -0.02, -hh / 2), (u + 0.02, 0.02, hh / 2), YELLOW, "z-") for u in (-w / 2, 0, w / 2)]; [m.quad((-w / 2 + 0.03, 0.01 * o, -hh / 2 + 0.25), (w / 2 - 0.03, 0.01 * o, -hh / 2 + 0.25), (w / 2 - 0.03, 0.01 * o, hh / 2 - 0.05), (-w / 2 + 0.03, 0.01 * o, hh / 2 - 0.05), "canvas#5e2a1e@0.3", (0, o, 0)) for o in (1, -1)]; m.box((-w / 2, -0.02, hh / 2 - 0.04), (w / 2, 0.02, hh / 2), YELLOW)
put(kit, "screen.a", -5.0, 13.0, 2.2, 0.08, L, 1.9, 0, (1, 0), screen, build="railing", kind="rail"); put(kit, "screen.b", -6.2, 14.4, 2.0, 0.08, L, 1.9, 0, (0, 1), screen, build="railing", kind="rail")
def cart(m, w, d, hh):
    """The crew's electric cart with a flat bed, front to -y."""
    q = -hh / 2; m.box((-0.58, -d / 2 + 0.05, q + 0.3), (0.58, d / 2, q + 0.42), "paint#3a3c3c@0.35"); m.box((-0.56, -d / 2, q + 0.3), (0.56, -d / 2 + 0.5, q + 0.86), "paint#d8d3c4@0.35"); m.face([(-0.52, -d / 2 + 0.45, q + 0.86), (0.52, -d / 2 + 0.45, q + 0.86), (0.5, -d / 2 + 0.72, q + 1.62), (-0.5, -d / 2 + 0.72, q + 1.62)], "paint#7f8c8e@0.1", (0, -1, 0.3)); m.box((-0.54, -0.12, q + 0.42), (0.54, 0.34, q + 0.72), "paint#3a3c3c@0.35"); m.box((-0.52, -0.1, q + 0.72), (0.52, 0.32, q + 0.8), "canvas#2b2a28@0.3"); m.box((-0.52, 0.28, q + 0.8), (0.52, 0.36, q + 1.18), "canvas#2b2a28@0.3")
    m.box((-0.62, 0.42, q + 0.68), (0.62, d / 2, q + 0.73), WOOD); [m.box((s_ * 0.62 - 0.02, 0.42, q + 0.73), (s_ * 0.62 + 0.02, d / 2, q + 0.93), "paint#d8d3c4@0.35") for s_ in (-1, 1)]; m.box((-0.56, -d / 2 + 0.6, hh / 2 - 0.05), (0.56, 0.46, hh / 2), "paint#d8d3c4@0.35")
    for s_ in (-1, 1): [m.beam((s_ * 0.52, y0, q + 0.8), (s_ * 0.52, y1, hh / 2 - 0.05), 0.035, 0.035, BLACK) for y0, y1 in ((-d / 2 + 0.47, -d / 2 + 0.7), (0.36, 0.42))]; [m.tube((s_ * 0.44, y, q + 0.23), (s_ * 0.62, y, q + 0.23), 0.23, BLACK, 16) or m.tube((s_ * 0.6, y, q + 0.23), (s_ * 0.63, y, q + 0.23), 0.11, "paint#c9c5b8@0.35", 12) for y in (-d / 2 + 0.45, d / 2 - 0.4)]; m.box((s_ * 0.4 - 0.08, -d / 2 - 0.012, q + 0.62), (s_ * 0.4 + 0.08, -d / 2, q + 0.72), "paint#efe9d2@0.05", "y+")
    m.tube((-0.25, -d / 2 + 0.55, q + 0.9), (-0.25, -0.3, q + 1.05), 0.018, BLACK, 6); pl.hoop(m, (-0.25, -0.3, q + 1.05), (0, 0.5, 0.86), 0.17, 0.014, BLACK, 14); m.box((-0.5, 0.55, q + 0.73), (0.0, 1.0, q + 0.98), RED, "z-"); m.tube((0.2, 0.5, q + 0.78), (0.35, 1.28, q + 0.78), 0.05, "canvas#c8c0ac@0.5", 9); m.lathe([(0.16, 0), (0.13, 0.03), (0.05, 0.42), (0.03, 0.42), (0, 0.42)], (0.38, 0.75, q + 0.73), "paint#d0602a@0.3", 10); m.text("FACILITIES 12", (0, -d / 2 - 0.004, q + 0.45), 0.1, "paint#501214@0.1", 0.003, fit=1.0)
put(kit, "cart", -3.9, 14.9, 1.25, 2.75, L, 1.9, 0, (0.12, 1), cart, build="metalSheet")
put(kit, "bench.hall", -12.0 + 3.9, -0.9 + 0.2, 3.2, 0.75, L, 0.9, 0, (0, 1), lambda m, w, d, hh: pl.bench(m, w, d, hh, 7)); pl.tools(b, -8.1, -1.5, L, (0, 1), 3.0, 1.15, 1.15, 3)
put(kit, "rack.pipe", -2.6, -1.0, 4.6, 0.8, L, 2.1, 0, (0, 1), lambda m, w, d, hh: pl.rack(m, w, d, hh, 9, 4, "pipe"), build="metalSheet")
q = b.on(-4, 17.5, L)
for i, (x, y, c) in enumerate(((-10.6, 17.75, "paint#33506b@0.4"), (-11.15, 17.5, RED), (-10.85, 16.95, GREEN), (1.0, 7.35, "paint#33506b@0.4"), (-6.9, 0.0, YELLOW))): pl.drum(b.on(x, y, L), x, y, L, c, open_=i == 2)
pl.lean(q, (-5.95, 17.55, L), (-5.9, 18.2, L + 1.4), "broom")
pl.steps_loose(b.on(-0.3, 4.3, L), -0.4, 4.6, L, 0.4, 2.1); pl.extinguisher(b, -5.75, 18.2, L, (0, -1)); b.clock(-13.05, 11.0, L, (1, 0), 3.2, 0.3); b.poster(-2.2, 18.2, L, (0, -1), ("EYE", "PROTECTION"), ("AREA BEYOND THE", "YELLOW LINE"), field="paint#d9b23c@0.2", ink="paint#1c1c1d@0.2"); b.cork(-13.04, 0.6, L, (1, 0), 1.9, 1.1, 33)
for x0, y0, x1, y1 in ((-8.3, 10.6, -4.8, 10.68), (-4.88, 10.68, -4.8, 15.2), (-2.9, 6.9, -2.82, 18.0)): r = b.on((x0 + x1) / 2, (y0 + y1) / 2, L); r.face([(x0, y0, L + 0.006), (x1, y0, L + 0.006), (x1, y1, L + 0.006), (x0, y1, L + 0.006)], "paint#b8963a@0.7", (0, 0, 1))
# The hand crane: rails on both walls, a lattice girder across, and a flywheel still hanging from its hook.
for f, a, e in ((north, 0.45, 18.05), (south1, 0.45, 10.4), (south2, 0, 7.65)):
    for i, (c0, c1) in enumerate(zip(f.cuts, f.cuts[1:])):
        kk = 2 if f is south2 else 1; mm = f.mesh(kk, i, True); lo, hi = max(c0, a), min(c1, e); mm.box((lo, -0.85, 4.18), (hi, -0.72, 4.42), IRON); mm.box((lo, -0.81, 4.42), (hi, -0.76, 4.48), STEEL, "z-"); u = (lo + hi) / 2; mm.box((u - 0.06, -0.86, 4.06), (u + 0.06, -0.45, 4.18), IRON); mm.beam((u, -0.8, 4.08), (u, -0.46, 3.55), 0.07, 0.07, IRON, up=(1, 0, 0))
CR = -4.3; p = kit.panel("crane", "column", "steelColumn", (CR, mid, 4.78), PI / 2, 0, (19.0, 0.55, 0.5), 1, supports=f"{north.name_at(CR + 13.5, 1)},{south1.name_at(5 - CR, 1)}", need=0.6); m = p.mesh((CR, 0, 0), True)
for o in (-0.22, 0.22):
    m.box((-1.2, o - 0.03, 4.52), (17.95, o + 0.03, 4.60), YELLOW); m.box((-1.2, o - 0.03, 4.98), (17.95, o + 0.03, 5.05), YELLOW)
    for i in range(16): a = -1.2 + i * 19.15 / 16; e = a + 19.15 / 16; m.beam((a, o, 4.56 if i % 2 else 5.0), (e, o, 5.0 if i % 2 else 4.56), 0.04, 0.04, YELLOW, up=(0, 1, 0))
for y in (-1.0, 17.75): m.box((y - 0.1, -0.55, 4.46), (y + 0.1, 0.55, 4.6), IRON); [m.tube((y - 0.05, o, 4.53), (y + 0.05, o, 4.53), 0.1, IRON, 12) for o in (-0.42, 0.42)]
HY = 5.6; m.box((HY - 0.3, -0.3, 4.98), (HY + 0.3, 0.3, 5.18), IRON); m.box((HY - 0.16, -0.14, 4.1), (HY + 0.16, 0.14, 4.52), RED); pl.chain(m, (HY, 0, 4.1), (HY, 0, 0.62), 0.12, 0.014); pl.chain(m, (HY + 0.2, 0.1, 4.2), (HY + 0.2, 0.1, -3.2), 0.12, 0.006, STEEL); pl.pipe(m, [(HY, 0, 0.62), (HY, 0, 0.45), (HY - 0.1, 0, 0.36), (HY - 0.02, 0, 0.28), (HY + 0.09, 0, 0.36)], 0.025, IRON, 6)
c = (HY, 0, -0.62)
for r_, t_ in ((0.9, 0.075), (0.16, 0.06)): pl.hoop(m, c, (0, 1, 0), r_, t_, RUST, 24)
[m.tube(c, (c[0] + 0.88 * math.cos(i * PI / 3 + 0.2), 0, c[2] + 0.88 * math.sin(i * PI / 3 + 0.2)), 0.035, RUST, 6, caps=False) for i in range(6)]

# In the pit: ash trolley on its rails, what is left of the coal, a sump.
def ashcart(m, w, d, hh):
    q = -hh / 2; m.box((-w / 2 + 0.05, -d / 2 + 0.02, q + 0.22), (w / 2 - 0.05, d / 2 - 0.02, q + 0.28), IRON); a, c = (w / 2 - 0.12, d / 2 - 0.1), (w / 2, d / 2); lo = [(-a[0], -a[1]), (a[0], -a[1]), (a[0], a[1]), (-a[0], a[1])]; hi = [(-c[0], -c[1]), (c[0], -c[1]), (c[0], c[1]), (-c[0], c[1])]
    for i in range(4): j = (i + 1) % 4; n = ((lo[i][0] + lo[j][0]), (lo[i][1] + lo[j][1]), 0); [m.quad((*lo[i], q + 0.28), (*lo[j], q + 0.28), (*hi[j], hh / 2), (*hi[i], hh / 2), RUST, tuple(o * v for v in n)) for o in (1, -1)]
    m.face([(*x, hh / 2 - 0.12) for x in hi], "gravelRoof#6d6862@0.8", (0, 0, 1)); [m.tube((u, s_ * 0.33, q + 0.13), (u, s_ * 0.39, q + 0.13), 0.13, IRON, 14) for u in (-0.35, 0.35) for s_ in (-1, 1)]
put(kit, "ashcart", -14.6, 1.9, 1.2, 0.95, PIT + 0.05, 0.95, 0, (0, -1), ashcart, build="metalSheet"); q = b.on(-11.5, 6, PIT); pl.coal(q, -11.9, 5.1, PIT, 1.1, 1.7, 1.15, 11, lumps=46); pl.coal(q, -12.1, 7.6, PIT, 0.8, 0.7, 0.3, 12); pl.lean(q, (-10.4, 5.4, PIT), (-11.3, 5.1, PIT + 1.05)); pl.bucket(q, -10.3, 6.6, PIT)
q = b.on(-10, 0, PIT); q.box((-8.4, -0.55, PIT), (-7.8, 0.1, PIT + 0.01), GRATE, "z-"); pl.pipe(q, [(-8.1, -0.2, PIT), (-8.1, -0.2, -6.0), (-8.1, -0.55, -6.0), (-8.1, -0.55, -5.1)], 0.06, "paint#7b8f94@0.4", 8); b.solid("pit.pump", -7.95, 0.35, -7.5, 1.1, PIT, PIT + 0.75, 0, "paint#4f6a72@0.4", build="metalSheet"); [q.box((-12.9 + i * 0.5, -0.95, PIT), (-12.5 + i * 0.5, -0.55, PIT + 0.25 + 0.2 * (i % 2)), "lumber#7d6a4a@0.6", "z-") for i in range(5)]
kit.light((-10.4, 3.6, -5.5), "#ffc88a", 900, 9, "pit"); q = b.on(-10.4, 1.6, L); q.lathe([(0.0, -0.26), (0.07, -0.2), (0.08, -0.06), (0.03, 0.0)], (-10.4, 2.0, -5.1), "paint#ffe0a8@0!0.8", 8); kit.light((-10.4, 2.0, -5.6), "#ffc88a", 700, 8, "pit"); kit.light((-16.6, 2.2, -6.1), "#ffb870", 420, 6, "pit"); b.on(-16.6, 2.2, PIT).lathe([(0.0, -0.2), (0.06, -0.14), (0.06, -0.03), (0.02, 0.0)], (-16.6, 2.2, -5.78), "paint#ffe0a8@0!0.8", 8)
# In the chimney: a heap of fallen soot and mortar, and a chair that somebody carried in for the quiet.
b.tiled("stack.floor", [(4.55, -0.5, 8.5, 3.0)], L, 0.4, "slab", 0, "brickOld#463830@0.9"); q = b.on(6.7, 1.2, L); pl.coal(q, 7.45, 1.9, L, 0.55, 0.45, 0.25, 21, "gravelRoof#3b3530@0.9", 14); b.chair(6.9, 0.75, L, 2.4, seat="paint#7d5b3a@0.4"); pl.bucket(q, 6.45, 0.35, L, RUST, 0.12); kit.light((6.74, 1.25, -1.5), "#b9c4d6", 260, 7, "sky")

# In the pump house: two pumps, two tanks, and the old switchboard of slate with its knife switches.
for i, y in enumerate((0.9, 5.4)): put(kit, f"pump.{i}", 12.3, y, 2.1, 0.95, P, 1.1, 0, (0, 1 if i == 0 else -1), pl.pump, build="steelDeck")
for i, x in enumerate((9.5, 10.75)):
    p = put(kit, f"tank.{i}", x, 0.35, 0.95, 0.95, P, 2.2, 0, (0, 1), lambda m, w, d, hh: (m.lathe([(0.46, -hh / 2 + 0.25), (0.47, hh / 2 - 0.35), (0.38, hh / 2 - 0.15), (0.12, hh / 2 - 0.04), (0, hh / 2 - 0.04)], (0, 0, 0), "paint#5b7a6d@0.4", 20), [m.beam((0.4 * math.cos(a), 0.4 * math.sin(a), -hh / 2), (0.4 * math.cos(a), 0.4 * math.sin(a), -hh / 2 + 0.4), 0.06, 0.06, IRON) for a in (0.8, 2.4, 3.9, 5.5)], m.box((-0.16, -0.475, 0.1), (0.16, -0.455, 0.3), PAPER, "y+")), build="metalSheet")
q = b.on(12, 3, P); pl.pipe(q, [(8.8, 2.0, -0.55), (16.2, 2.0, -0.55), (16.2, 0.3, -0.55)], 0.13, "paint#5b7a6d@0.4", 10, 2.4); pl.pipe(q, [(8.7, 6.3, -0.45), (16.3, 6.3, -0.45)], 0.1, LAG, 10, 2.4); [pl.pipe(q, [(12.9, y, P + 0.95), (12.9, y, -0.55 if i == 0 else -0.45), (12.9, 2.0 if i == 0 else 6.3, -0.55 if i == 0 else -0.45)], 0.075, "paint#5b7a6d@0.4", 9) or pl.valve(q, (12.9, y, P + 1.5), 0.075, (0, 1 if i == 0 else -1, 0)) for i, y in enumerate((0.9, 5.4))]; pl.gauge(q, (12.9, 1.05, P + 1.95), (0, 1, 0), 0.1, 1.2)
def slate(m, w, d, hh):
    m.box((-w / 2, 0, -hh / 2 + 0.35), (w / 2, 0.06, hh / 2), "granite#2f3133@0.25"); [m.box((u - 0.03, 0.0, -hh / 2), (u + 0.03, d / 2, hh / 2), IRON, "z-") for u in (-w / 2, w / 2)]
    for i in range(6): u = -w / 2 + 0.22 + i * (w - 0.44) / 5; up = i not in (2, 5); [m.box((u + o - 0.012, -0.03, 0.05), (u + o + 0.012, 0, 0.09), BRASS, "y+") or m.beam((u + o, -0.02, 0.07), (u + o, -0.03 if up else -0.16, 0.32 if up else 0.26), 0.02, 0.012, "paint#a4622a@0.2", up=(0, 1, 0)) for o in (-0.05, 0.05)]; m.beam((u - 0.06, -0.04 if up else -0.17, 0.33 if up else 0.27), (u + 0.06, -0.04 if up else -0.17, 0.33 if up else 0.27), 0.03, 0.03, BLACK); m.box((u - 0.08, -0.004, -0.12), (u + 0.08, 0, -0.06), BRASS, "y+")
    for i in range(3): pl.gauge(m, (-w / 2 + 0.4 + i * (w - 0.8) / 2, -0.03, hh / 2 - 0.3), (0, -1, 0), 0.16, 0.4 + i * 0.7)
put(kit, "slate", 16.55, 5.75, 1.7, 0.4, P, 2.1, 0, (-1, 0), slate, build="metalSheet"); lamp(10.2, 3.2, -0.05, 0.35, circuit="pumps", candela=1500, radius=8); lamp(14.4, 3.2, -0.05, 0.35, circuit="pumps", candela=1500, radius=8); pl.extinguisher(b, 16.8, 1.9, P, (-1, 0)); b.poster(8.15 + 0.35, 2.6, P, (1, 0), ("EAR", "PROTECTION"), ("WHEN PUMPS RUN",), field="paint#3f6b93@0.2", ink="paint#ece8dc@0.1"); pl.drum(q, 15.9, 0.0, P, "paint#33506b@0.4"); pl.bucket(q, 14.4, 5.2, P); q.box((8.6, 4.75, P), (9.9, 4.85, P + 0.005), GRATE)
kit.light((6.3, 5.8, -0.45), "#ffdcae", 700, 6, "pumps")

# The coal store: a last bunker of coal behind boards, a platform scale, salt for the walks of campus.
q = b.on(-18, 2, U)
for i in range(4): b.solid(f"bunker.b{i}", -17.2, 3.35, -13.2, 3.45, U + i * 0.24, U + 0.23 + i * 0.24, 0, WOOD)
pl.coal(q, -15.0, 4.75, U, 1.9, 1.15, 1.35, 41, lumps=60); [p_.props.update(supports="bunker.p0,bunker.p1,bunker.p2") for p_ in kit.panels if p_.name.startswith("bunker.b")]; [b.solid(f"bunker.p{i}", x - 0.07, 3.44, x + 0.07, 3.6, U, U + 1.3, 0, WOOD) for i, x in enumerate((-17.2, -15.2, -13.25))]; pl.lean(q, (-17.6, 3.9, U), (-17.3, 3.3, U + 1.25))
put(kit, "salt", -20.2, 4.9, 1.5, 1.2, U, 0.95, 0, (0, -1), lambda m, w, d, hh: ([m.box((-w / 2 + 0.03 + (j % 2) * 0.75, -d / 2 + 0.03, -hh / 2 + j // 2 * 0.17), (-w / 2 + 0.7 + (j % 2) * 0.75, d / 2 - 0.05, -hh / 2 + 0.16 + j // 2 * 0.17), ("canvas#c9c4b4@0.3", "canvas#bcc7cf@0.3")[j % 3 == 0], "z-") for j in range(10)], m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.02), WOOD)))
def scale(m, w, d, hh): q = -hh / 2; m.box((-w / 2, -d / 2, q), (w / 2, d / 2 - 0.2, q + 0.14), IRON, "z-"); m.box((-0.1, d / 2 - 0.18, q), (0.1, d / 2, hh / 2 - 0.1), GREEN, "z-"); m.box((-0.42, d / 2 - 0.13, hh / 2 - 0.1), (0.42, d / 2 - 0.05, hh / 2 - 0.04), BRASS); m.box((0.02, d / 2 - 0.15, hh / 2 - 0.16), (0.1, d / 2 - 0.03, hh / 2), IRON)
put(kit, "scale", -20.4, -0.95, 0.75, 0.95, U, 1.3, 0, (1, 0), scale, build="metalSheet"); [pl.lean(q, (-16.2 + i * 0.35, -1.15, U), (-16.15 + i * 0.35, -1.66, U + 1.4), ("shovel", "broom", "rake", "shovel")[i]) for i in range(4)]; lamp(-17.3, 1.6, 4.1, 0.75, circuit="coal", candela=1500, radius=9); [m_.box((-14.6 + i * 0.62, -1.65, U), (-14.1 + i * 0.62, -1.1, U + 0.5), "paint#d0602a@0.35", "z-") for i, m_ in enumerate((q,))]
[q.lathe([(0.2, 0), (0.2, 0.03), (0.15, 0.03), (0.04, 0.7), (0, 0.7)], (-14.3 + i * 0.03, -0.4, U + i * 0.09), "paint#cf5b26@0.35", 10) for i in range(5)]
from shops import rooms, yard  # noqa: E402
rooms(h); yard(h, site, dict(north=north, shop_s=shop_s, store_s=store_s))
# The first ring of `clear` keeps a view of 20 degrees to the yard door free, out to the walk, and a crown's width on both sides of it.
site.write(storeys=3, open=[[-5.9, 18.2, -4.8, -2.6, 18.9, -0.9], [16.7, 2.2, -3.0, 17.3, 4.2, -0.5], [-21.8, 0.9, 1.0, -21.3, 3.3, 3.4], [-8.2, -18, 3.1, -6.1, -17.4, 5.7], [18.3, -18, 1.0, 20.4, -17.4, 3.6]], clear=[[[-12.2, 18.8], [3.8, 18.8], [12.1, 65.8], [-20.5, 65.8]], [[-16.5, 18], [8.5, 18], [8.5, 25], [-16.5, 25]], [[-25.5, -4.5], [-12, -4.5], [-12, 9], [-25.5, 9]], [[-21.5, -21], [24, -21], [24, -16], [-21.5, -16]], [[16.5, -18], [24, -18], [24, 10], [16.5, 10]], [[4, 6], [20, 6], [20, 10], [4, 10]]])
kit.write()
