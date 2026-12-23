"""The 1909 courthouse, its lawn and the trial. x east, y north, z up from -26.59. See ../../buildings/HERO.md."""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "square-kit"))
import furnish as F  # noqa: E402
from square_kit import M, Matrix, Square, TAU  # noqa: E402

g = Square(HERE)
pi = math.pi
F0, F1, F2, AT, TOP, GAL = 1.25, 5.6, 9.6, 13.6, 14.2, 14.6
Z = [F0, F1, F2, AT]
CX, CY, R = -0.1, -3.9, 5.3              # rotunda, drum and dome
AX = -0.4                                 # axis of both porticoes
BUFF, BAND, LIME, STONE = "brickTan#b3a182@0.35", "brickTan#a59374@0.4", "ashlar#dcd2bb@0.35", "ledgestone#cdc4ae@0.5"
METAL, COPPER, TILE = "paint#4b443a@0.5", "seamMetal#7b6a50@0.45", "clayTile#b9623f@0.35"
PLASTER, WALNUT, SASH = "drywall#e2dac6@0.05", "planks#6e4a31@0.1", "paint#e7e2d4@0.3"
SHAFT = "stucco#d9cfba@0.35"
TERRAZZO, OAK, MARBLE = "granite#cfc3ab@0.1", "woodFloor#9a6b40@0.15", "granite#d8d2c4@0.1"
CEIL = "drywall#eee8da@0.05"
dress = [(F0 + 1.15, WALNUT), (1e9, PLASTER)]


def finish(z):
    return [(z + 1.05, WALNUT), (1e9, PLASTER)]


# ---------------------------------------------------------------- outside walls
CORNICE = [(0, 0), (.1, .06), (.1, .2), (.55, .26), (.62, .34), (.95, .4), (1.0, .62), (1.08, .8), (0, .92)]
COURSE = [(0, 0), (.09, .03), (.12, .2), (.05, .3), (0, .3)]


def outside(name, a, b, wins, door=None, e=(0, 0), top=TOP, floors=(0, 1, 2), arched=True):
    """One straight front, clockwise. wins: distances from a. door: (distance, width, height)."""
    length = math.hypot(b[0] - a[0], b[1] - a[1])
    base = g.run(name + "_base", a, b, F0, F0, "limestone", STONE, STONE, .56, 0, (), 4.2, "column", low=-1.45) if False else None
    n = max(1, math.ceil(length / 4.2))
    ux, uy = (b[0] - a[0]) / length, (b[1] - a[1]) / length
    for i in range(n):
        p, q = [(a[0] + ux * length * k / n, a[1] + uy * length * k / n) for k in (i, i + 1)]
        w = g.wall(f"{name}_foot{i}", p, q, -1.45, F0, "limestone", STONE, STONE, .56, 0, None, "column")
        g.sweep(w, p, q, F0 - .16, [(0, 0), (.07, .02), (.07, .13), (0, .18)], LIME, e[0] if i == 0 else 0, e[1] if i == n - 1 else 0, .28)
    for s in floors:
        z0, z1 = Z[s], (TOP if s == 2 else Z[s + 1])
        z1 = min(z1, top)
        if s == 0:
            holes = [(t - .56, F0 + .85, t + .56, F0 + 3.2) for t in wins]
            if door:
                holes = [h for h in holes if not (h[0] < door[0] + door[1] / 2 + .3 and h[2] > door[0] - door[1] / 2 - .3)]
                holes.append((door[0] - door[1] / 2, F0, door[0] + door[1] / 2, F0 + door[2]))
        else:
            holes = [(t - .56, z0 + .78, t + .56, z0 + (2.95 if s == 1 else 2.8)) for t in wins]
        for w, hole, u, v in g.run(f"{name}_{s}", a, b, z0, z1, "brick", BAND if s == 0 else BUFF, finish(z0), .45, s, holes, 4.0, reveal=BUFF):
            p, q = (a[0] + ux * u, a[1] + uy * u), (a[0] + ux * v, a[1] + uy * v)
            e0, e1 = e[0] if u < .01 else 0, e[1] if v > length - .01 else 0
            if s < 2 and z1 > F1 - .1:
                if s == 0:
                    g.sweep(w, p, q, F1 - .34, COURSE, LIME, e0, e1, .225)
            if s == 0:
                m = M(); m.at = g.matrix(w); L = (v - u) / 2; h = (z1 - z0) / 2
                spans = [(-L, L)]
                if hole >= 0:
                    o = w["opening"]; spans = [(-L, o[0] - .24), (o[2] + .24, L)]
                for k in range(7):                                    # raised brick bands of the ground storey
                    for x0, x1 in spans:
                        if x1 - x0 > .1:
                            m.box((x0, .225, -h + .3 + k * .52), (x1, .243, -h + .7 + k * .52), BAND, "y")
                m.at = None; g.add(m, "bands", w)
            if s == 2 and top == TOP:
                g.sweep(w, p, q, 12.9, [(0, 0), (.05, .02), (.05, .3), (0, .32)], LIME, e0, e1, .225)
                g.sweep(w, p, q, 13.3, CORNICE, METAL, e0, e1, .225)
                m = M(); m.at = g.matrix(w); L = v - u; k = max(1, round(L / .55))
                for i in range(k):
                    x = -L / 2 + L * (i + .5) / k
                    m.box((x - .11, .22, 13.42 - (z0 + z1) / 2), (x + .11, .72, 13.62 - (z0 + z1) / 2), METAL, "yZ")
                m.at = None; g.add(m, "brackets", w)
            if hole < 0:
                continue
            o = w["opening"]; isdoor = door and s == 0 and abs((holes[hole][0] + holes[hole][2]) / 2 - door[0]) < .01
            m = M(); m.at = g.matrix(w); wd = (o[2] - o[0]) / 2; cx = (o[0] + o[2]) / 2
            if s == 0 and arched:
                rise = wd if not isdoor or door[1] < 2.6 else wd * .8
                m.spandrel(o[0], o[2], o[3] - rise, o[3], -.225, .225, BAND, 12)
                m.arch(cx, o[3] - rise, wd, .27, .225, .31, LIME, 12, rise=rise / wd)
                m.box((cx - .13, .2, o[3] - .02), (cx + .13, .39, o[3] + .4), LIME, "y")
                for sx in (-1, 1):
                    x0, x1 = sorted((cx + sx * wd, cx + sx * (wd + .27)))
                    m.box((x0, .2, o[3] - rise - (.24 if not isdoor else 1.0)), (x1, .32, o[3] - rise), LIME, "y")
            elif s:
                m.box((o[0] - .16, .2, o[3]), (o[2] + .16, .27, o[3] + .26), LIME, "y")
            if not isdoor:
                m.box((o[0] - .12, .2, o[1] - .15), (o[2] + .12, .36, o[1]), LIME, "y")
                m.box((o[0] - .08, -.36, o[1] - .05), (o[2] + .08, -.2, o[1]), WALNUT, "Y")
            m.at = None; g.add(m, "stone", w)
            if isdoor:
                fan = door[1] / 2 + .05
                g.leaf(w, mat="planks#4a2f1e", glass=True, pair=True, swing=1.45)
                f = M(); f.at = g.matrix(w); zt = o[1] + 2.42
                f.box((o[0], -.05, zt), (o[2], .05, zt + .1), "planks#4a2f1e")
                for k in range(1, 6):
                    t = pi * k / 6
                    f.tube([(cx, 0, zt + .1), (cx + math.cos(t) * wd * .97, 0, max(zt + .1, o[3] - rise + math.sin(t) * rise * .97))], .02, "planks#4a2f1e", 4)
                f.at = None; g.add(f, "fanlight", w)
            else:
                g.pane(f"{name}_{s}_pane{hole}_{round(u*10)}", w, frame=SASH, bars=(0, 1), arch=.56 if s == 0 else 0, set=-.02, f=.07, life=("roller", "blinds", "roller", "drapes", "roller")[(hole + s * 2) % 5], wreath=name in ("N", "E", "S", "W", "ES", "WS", "SE", "SW"))
        if s < 2 and top < Z[s + 1]:
            break


W = dict(e=(1, 1))
outside("N", (-9.85, 14.55), (9.3, 14.55), [2.1, 9.45, 16.7], (9.45, 2.2, 3.35), (1, 1))
outside("NE", (9.3, 14.55), (9.3, 5.55), [2.4, 6.6], e=(1, -1))
outside("EN", (9.3, 5.55), (15.75, 5.55), [1.9, 4.9], e=(-1, 1))
outside("E", (15.75, 5.55), (15.75, -11.65), [1.7, 4.9, 8.4, 12.0, 15.4], (8.4, 1.8, 3.2), (1, 1))
outside("ES", (15.75, -11.65), (9.4, -11.65), [1.7, 4.8], e=(1, -1))
outside("SEr", (9.4, -11.65), (9.4, -13.4), [], e=(-1, 1))
outside("SE", (9.4, -13.4), (5.35, -13.4), [2.1], e=(1, 1))
outside("SEi", (5.35, -13.4), (5.35, -11.65), [], e=(1, -1))
outside("S", (5.35, -11.65), (-6.05, -11.65), [2.75, 5.75, 8.75], (5.75, 2.2, 3.35), (-1, -1))
outside("SWi", (-6.05, -11.65), (-6.05, -13.4), [], e=(-1, 1))
outside("SW", (-6.05, -13.4), (-9.95, -13.4), [2.0], e=(1, 1))
outside("SWr", (-9.95, -13.4), (-9.95, -11.65), [], e=(1, -1))
outside("WS", (-9.95, -11.65), (-16.0, -11.65), [1.3, 4.4], e=(-1, 1))
outside("W", (-16.0, -11.65), (-16.0, 5.55), [1.7, 5.2, 8.8, 12.4, 15.5], (8.8, 1.8, 3.2), (1, 1))
outside("WN", (-16.0, 5.55), (-9.85, 5.55), [1.5, 4.6], e=(1, -1))
outside("NW", (-9.85, 5.55), (-9.85, 14.55), [2.4, 6.6], e=(-1, 1))

# Plain brick strongroom in the north-west corner, one storey.
AN = 5.05
for name, a, b in (("vaultN", (-15.5, 12.85), (-10.1, 12.85)), ("vaultW", (-15.5, 5.8), (-15.5, 12.85))):
    for w, *_ in g.run(name, a, b, F0, AN + .5, "brick", BUFF, "drywall#cfcabb", .4, 0, low=-.3):
        pass
g.floors("vault_floor", -15.3, 5.8, -10.1, 12.65, F0, "slab", "concrete#a8a59b", thickness=.8)
for f in g.floors("vault_roof", -15.3, 5.8, -10.1, 12.65, AN, "slab", "gravelRoof#a9a397", under=CEIL, storey=1):
    pass

# ---------------------------------------------------------------- floors
wing = lambda x0, x1: [(x0, -11.42, x1, 5.32)]
north = (-9.62, 5.32, 9.07, 14.32)
nooks = [(-9.72, -13.17, -6.28, -11.42), (5.58, -13.17, 9.17, -11.42)]
H = 3.2                                                  # half the rotunda's opening
stairM, stairS = (2.4, 6.4, 6.8, 11.8), (7.1, -8.55, 11.95, -5.45)
ring = (CX - H, CY - H, CX + H, CY + H)


def storey(s, top, holes=(), west=True):
    kw = dict(storey=s, under=CEIL, thickness=.75 if s == 0 else .34)
    z = Z[s]
    main = [ring, *holes] if s else list(holes)
    g.floors(f"F{s}mid", -5.6, -11.42, 5.4, 5.32, z, "slab", top if s else TERRAZZO, main, **kw)
    if west:
        g.floors(f"F{s}west", -15.78, -11.42, -5.6, 5.32, z, "slab", top, main, **kw)
    g.floors(f"F{s}east", 5.4, -11.42, 15.53, 5.32, z, "slab", top, main, **kw)
    g.floors(f"F{s}north", *north, z, "slab", top if s else TERRAZZO, main, **kw)
    for i, n in enumerate(nooks):
        g.floors(f"F{s}nook{i}", *n, z, "slab", top, main, **kw)
    if s:                                                # corners that turn the square opening into an octagon
        c = H * (1 - math.tan(pi / 8))
        for i, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            X, Y = CX + sx * H, CY + sy * H
            g.slope(f"F{s}corner{i}", [(X, Y, z), (X - sx * c, Y, z), (X, Y - sy * c, z)], "slab", top, CEIL, .34, s, "floor")


storey(0, OAK)
storey(1, "tileFloor#b9a689@0.15", [stairM, stairS])
# The courtroom takes the west wing through two storeys, with a gallery along its east side.
storey(2, "tileFloor#b9a689@0.15", [stairM, stairS], west=False)
g.floors("gallery", -9.0, -11.42, -5.6, 5.32, F2, "woodFloor", OAK, storey=2, under=CEIL, thickness=.3)
deck = [(CX - 3.7, CY - 3.7, CX + 3.7, CY + 3.7), stairM, stairS]
for n, r in (("mid", (-5.6, -11.42, 5.4, 5.32)), ("west", (-15.78, -11.42, -5.6, 5.32)), ("east", (5.4, -11.42, 15.53, 5.32)), ("north", north), *((f"nook{i}", n) for i, n in enumerate(nooks))):
    g.floors("deck" + n, *r, AT, "slab", "gravelRoof#b0a794@0.5", deck, storey=3, under=CEIL, thickness=.34)

# ---------------------------------------------------------------- rotunda
G0 = [(F0 + 1.2, WALNUT), (F0 + 3.95, "brickTan#a98560@0.1"), (1e9, PLASTER)]


def rotunda(s):
    z0, z1 = Z[s], Z[s + 1] - .34
    f = G0 if s == 0 else finish(z0)
    arch = (z0, z0 + 3.3)
    for name, a, b in (("rn", (-5.6, 1.6), (5.4, 1.6)), ("re", (5.4, 1.6), (5.4, -9.4)), ("rs", (5.4, -9.4), (-5.6, -9.4)), ("rw", (-5.6, -9.4), (-5.6, 1.6))):
        holes = [(5.5 - 1.55, arch[0], 5.5 + 1.55, arch[1])]
        if s and name == "rw":
            holes = [(1.0, z0, 2.5, z0 + 2.4), (8.5, z0, 10.0, z0 + 2.4)]
        for w, hole, u, v in g.run(f"{name}{s}", a, b, z0, z1, "brick", f, f, .3, s, holes, kind="partition", inside=1) if False else g.run(f"{name}{s}", a, b, z0, z1, "brick", f, f, .3, s, holes, kind="partition"):
            w["inside"] = 1
            if hole < 0:
                continue
            o = w["opening"]
            if o[2] - o[0] > 2:
                m = M(); m.at = g.matrix(w); r = 1.55
                m.spandrel(o[0], o[2], o[3] - 1.2, o[3], -.15, .15, PLASTER, 12)
                for y0, y1 in ((.15, .2), (-.2, -.15)):
                    m.arch(0 if abs(o[0] + o[2]) < .01 else (o[0] + o[2]) / 2, o[3] - 1.2, r, .2, y0, y1, MARBLE, 12, rise=1.2 / r)
                    for sx in (-1, 1):
                        x = (o[0] + o[2]) / 2 + sx * (r + .1)
                        m.box((x - .13, y0, o[1]), (x + .13, y1, o[3] - 1.2), WALNUT if s == 0 else MARBLE)
                m.at = None; g.add(m, "archway", w, inside=1)
            else:
                g.casing(w, WALNUT, head=.08); g.leaf(w, mat=WALNUT, pair=True, swing=1.5, inside=True)


for s in range(3):
    rotunda(s)

# Star in the terrazzo, set in coloured chips.
m = M()
for i in range(16):
    a0, a1, long = TAU * i / 16, TAU * (i + 1) / 16, 2.6
    p = lambda a, r: (CX + r * math.cos(a), CY + r * math.sin(a), F0 + .006)
    q = [p(a0, long if i % 2 == 0 else 1.05), p(a1, 1.05 if i % 2 == 0 else long), (CX, CY, F0 + .006)]
    m.poly(q, "granite#7d2f28@0.05" if i % 2 else "granite#31414a@0.05")
for r0, r1, c in ((2.75, 2.95, "granite#31414a@0.05"), (3.05, 3.1, "granite#8f6d33@0.05")):
    for i in range(24):
        a0, a1 = TAU * i / 24, TAU * (i + 1) / 24
        P = lambda a, r: (CX + r * math.cos(a), CY + r * math.sin(a), F0 + .006)
        m.poly([P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0)], c)
g.add(m, "star", g.under(CX, CY, F0), inside=1)


def rail(name, a, b, z, s, h=1.02, top=WALNUT, iron="paint#26231f@0.1", inside=True, build="railing"):
    """Ornate iron newels under an oak rail."""
    length = math.hypot(b[0] - a[0], b[1] - a[1]); m = M(); L = length / 2
    m.box((-L, -.04, h / 2 - .06), (L, .04, h / 2), top).box((-L, -.015, -h / 2 + .08), (L, .015, -h / 2 + .11), iron)
    n = max(2, round(length / .14))
    for i in range(n + 1):
        x = -L + length * i / n
        m.box((x - .008, -.008, -h / 2 + .08), (x + .008, .008, h / 2 - .06), iron, "zZ")
        if i % 2 and i < n:
            m.poly([(x - .05, .002, 0), (x, .002, .1), (x + .05, .002, 0), (x, .002, -.1)], iron).poly([(x, .001, -.1), (x + .05, .001, 0), (x, .001, .1), (x - .05, .001, 0)], iron)
    for x in (-L, L):
        m.box((x - .035, -.035, -h / 2), (x + .035, .035, h / 2 + .06), iron)
    return g.add(m, name, loc=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h / 2), rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])),
                 panel="rail", build=build, storey=s, size=[length, h, .1], **({"inside": 1} if inside else {}))


oct_ = [(CX + H / math.cos(pi / 8) * math.cos(pi / 8 + k * pi / 4), CY + H / math.cos(pi / 8) * math.sin(pi / 8 + k * pi / 4)) for k in range(8)]
for s in (1, 2):
    for k in range(8):
        rail(f"ringrail{s}_{k}", oct_[k], oct_[(k + 1) % 8], Z[s], s)

# ---------------------------------------------------------------- rooms
def part(name, a, b, s, holes=(), build="studSiding", doors=True, f=None, top=None, **k):
    """Lath and plaster between rooms. holes: (distance, width) of standing-open doors."""
    z0 = Z[s]
    z1 = top or Z[s + 1] - .34
    f = f or finish(z0)
    out = []
    for w, hole, *_ in g.run(name, a, b, z0, z1, build, f, f, .2, s, [(t - w / 2, z0, t + w / 2, z0 + 2.35) for t, w in holes], kind="partition", **k):
        w["inside"] = 1; out.append(w)
        if hole >= 0:
            g.casing(w, WALNUT, head=.06)
            if doors:
                wide = holes[hole][1] > 1.6
                g.leaf(w, mat=WALNUT, pair=wide, swing=1.45, inside=True)
    return out


# Corridors to the side doors, offices either side.
part("cw_s", (-15.78, -4.6), (-5.75, -4.6), 0, [(3.0, 1.3), (8.4, 1.3)]); part("cw_n", (-5.75, -1.1), (-15.78, -1.1), 0, [(3.0, 1.3), (8.0, 1.3)])
for s in range(3):
    part(f"ce_s{s}", (5.55, -4.6), (15.53, -4.6), s, [(.95, 1.25), (8.2, 1.25)]); part(f"ce_n{s}", (15.53, -1.1), (5.55, -1.1), s, [(2.6, 1.3), (7.6, 1.3)])
    part(f"st_s{s}", (5.55, -8.75), (12.05, -8.75), s); part(f"st_e{s}", (12.05, -8.75), (12.05, -4.7), s)
    # North wing: hall between the clerk's rooms and the main stair.
    part(f"hall_w{s}", (-2.3, 1.75), (-2.3, 14.32), s, [(2.3, 1.4), (9.6, 1.4)])
    part(f"hall_e{s}", (2.1, 14.32), (2.1, 1.75), s, [(1.3, 1.1), (10.1, 3.2)], doors=False)
    part(f"back_n{s}", (2.2, 11.95), (6.95, 11.95), s); part(f"back_e{s}", (6.95, 14.32 if False else 11.95), (6.95, 6.3), s)
    part(f"back_s{s}", (6.95, 6.3), (9.07, 6.3), s, [(1.05, 1.1)])
part("jury", (-9.62, 8.0), (-2.4, 8.0), 2, [(3.6, 1.2)])


def ustair(name, x, y, turn, w, gap, levels, run, land, **k):
    """Two flights a storey round a half landing. Local +y is the way up at the foot."""
    c, s = math.cos(turn), math.sin(turn)
    at = lambda u, v: (x + c * u - s * v, y + s * u + c * v)
    off = (w + gap) / 2
    for st, (z0, z1) in enumerate(zip(levels, levels[1:])):
        mid = (z0 + z1) / 2
        g.stairs(f"{name}{st}a", *at(off, 0), turn, w, z0, mid, st, run=run, rail=("left", WALNUT, "paint#26231f@0.1"), build="slab", **k)
        g.stairs(f"{name}{st}b", *at(-off, run), turn + pi, w, mid, z1, st, run=run, rail=("left", WALNUT, "paint#26231f@0.1"), build="slab", **k)
        p, q = at(-off - w / 2, run), at(off + w / 2, run + land)
        g.floor(f"{name}{st}land", min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]), mid, "slab", k.get("tread", MARBLE), CEIL, .3, st, supports=",".join(land_holds(name, st)))


def land_holds(name, st):
    names = {"main": [f"back_n{st}_0", f"back_n{st}_1", f"back_e{st}_0"], "service": [f"st_s{st}_1", f"st_e{st}_0"]}[name]
    return [n for n in names if n in g.objects]


ustair("main", 4.6, 6.4, 0, 2.05, .3, Z, 3.4, 2.0, tread=MARBLE, side="granite#cdc6b6")
ustair("service", 7.1, -7.0, -pi / 2, 1.45, .2, Z, 3.4, 1.45, tread="planks#6e4c31", side=WALNUT)


# ---------------------------------------------------------------- roof, drum, dome
E = (-12.9, -11.4, 12.7, 5.25); K, EZ = .43, 13.86
faces = [("s", lambda x, y: y - E[1]), ("e", lambda x, y: E[2] - x), ("n", lambda x, y: E[3] - y), ("w", lambda x, y: x - E[0])]


def clip(poly, f):
    """Keeps the part of a convex polygon where the linear f is positive."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = f(*p), f(*q)
        if a >= 0:
            out.append(p)
        if a * b < 0:
            t = a / (a - b); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


def area(p):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2


DX0, DX1 = -1.5, 1.3                                     # the back dormer
count = 0
for k in range(16):
    t = TAU * k / 16
    cell = [(E[0], E[1]), (E[2], E[1]), (E[2], E[3]), (E[0], E[3])]
    for f in (lambda x, y: (x - CX) * math.cos(t) + (y - CY) * math.sin(t) - (R + .02) * math.cos(pi / 16),
              lambda x, y: -(x - CX) * math.sin(t - pi / 16) + (y - CY) * math.cos(t - pi / 16),
              lambda x, y: (x - CX) * math.sin(t + pi / 16) - (y - CY) * math.cos(t + pi / 16)):
        cell = clip(cell, f) if cell else cell
    for i, (side, h) in enumerate(faces):
        poly = cell
        for j, (_, o) in enumerate(faces):
            if j != i and poly:
                poly = clip(poly, lambda x, y: o(x, y) - h(x, y))
        halves = [poly]
        if k in (3, 4, 5) and side == "n" and poly:
            halves = [clip(poly, lambda x, y: DX0 - x), clip(poly, lambda x, y: x - DX1)]
        for piece in halves:
            if len(piece) < 3:
                continue
            clean = [p for p, q in zip(piece, piece[1:] + piece[:1]) if math.hypot(p[0] - q[0], p[1] - q[1]) > .02]
            if len(clean) < 3 or abs(area(clean)) < .12:
                continue
            g.slope(f"tiles{count}", [(x, y, EZ + K * h(x, y)) for x, y in clean], "trussTile", TILE, "planks#7a6448", .22, 3); count += 1

at = lambda k, r, z: (CX + r * math.cos(TAU * k / 16), CY + r * math.sin(TAU * k / 16), z)
DRUM = "brickTan#c9b797@0.3"
arc = lambda k: dict(a0=TAU * (k - .5) / 16, a1=TAU * (k + .5) / 16)
drum, S5 = [], 18.4
for k in range(16):
    a, b = at(k + .5, R, 0)[:2], at(k - .5, R, 0)[:2]
    low = g.wall(f"drumfoot{k}", a, b, AT, GAL, "brick", DRUM, PLASTER, .3, 3)
    w2 = math.hypot(a[0] - b[0], a[1] - b[1])
    door, eye = k in (0, 4), k in (2, 6, 8, 10, 12, 14)
    op = (-.58, 0, .58, 2.2) if door else (-.56, 1.25, .56, 2.37) if eye else None
    w = g.wall(f"drum{k}", a, b, GAL, S5, "brick", DRUM, PLASTER, .3, 4, op); drum.append(w)
    m = M(); base = (CX, CY, 0)
    m.lathe(base, [(R + .02, 14.7), (R + .16, 14.72), (R + .16, 15.0), (R + .02, 15.04)], LIME, 3, False, **arc(k))
    m.lathe(base, [(R, 17.72), (R + .12, 17.76), (R + .14, 17.98), (R + .5, 18.1), (R + .55, 18.3), (R + .2, 18.46), (R - .05, 18.46)], METAL, 3, False, **arc(k))
    m.lathe(base, [(R - .16, 17.9), (R - .34, 17.95), (R - .4, 18.2), (R - .16, 18.4)][::-1], LIME, 3, False, **arc(k))
    g.add(m, "ring", w)
    if eye:
        o = M(); o.at = g.matrix(w); cz = GAL + 1.81 - (GAL + S5) / 2
        for y0, y1, c in ((-.16, .16, DRUM),):
            for sx in (-1, 1):
                for sz in (-1, 1):
                    for i in range(4):
                        t0, t1 = pi / 2 * i / 4, pi / 2 * (i + 1) / 4
                        p, q = (sx * .56 * math.cos(t0), cz + sz * .56 * math.sin(t0)), (sx * .56 * math.cos(t1), cz + sz * .56 * math.sin(t1)); e_ = (sx * .56, cz + sz * .56)
                        for y, flip in ((y0, False), (y1, True)):
                            tri = [(p[0], y, p[1]), (q[0], y, q[1]), (e_[0], y, e_[1])]
                            ccw = (sx * sz > 0) == flip
                            o.poly(tri if ccw else tri[::-1], c)
        o.arch(0, cz, .56, .16, .15, .22, LIME, 20, 0, TAU)
        o.at = None; g.add(o, "oculus", w)
        n = M()
        for i in range(8):
            t = TAU * i / 8
            n.tube([(.12 * math.cos(t), 0, .12 * math.sin(t)), (.54 * math.cos(t), 0, .54 * math.sin(t))], .018, SASH, 4)
        n.arch(0, 0, .5, .06, -.04, .04, SASH, 16, 0, TAU)
        n.poly([(.52 * math.cos(-TAU * i / 16), 0, .52 * math.sin(-TAU * i / 16)) for i in range(16)], "glass")
        p = g.add(n, f"eye{k}", loc=(0, 0, 0), panel="window", build="glass", storey=4, size=[1.12, 1.12, .08])
        t = g.matrix(w) @ Matrix.Translation((0, 0, cz)); p.location, p.rotation_euler = t.to_translation(), w.rotation_euler
    if door:
        g.leaf(w, mat=WALNUT, swing=-1.5, side=1); g.casing(w, WALNUT)
    # Gallery inside the drum.
    q = [at(k - .5, 3.05, GAL), at(k - .5, R - .14, GAL), at(k + .5, R - .14, GAL), at(k + .5, 3.05, GAL)]
    g.slope(f"gallery{k}", q, "woodFloor", "woodFloor#8a6340", CEIL, .24, 4, "floor", supports=low.name)
    rail(f"galleryrail{k}", at(k - .5, 3.1, 0)[:2], at(k + .5, 3.1, 0)[:2], GAL, 4)

tiers = [0, .4, .82, 1.345]
prof = lambda f: ((R + .1) * math.cos(f), S5 + 5.65 * math.sin(f))
for j, (f0, f1) in enumerate(zip(tiers, tiers[1:])):
    for k in range(16):
        (r0, z0), (r1, z1) = prof(f0), prof(f1)
        m = M(); rows = [[(*at(k - .5 + i / 3, prof(f0 + (f1 - f0) * n / 4)[0], 0)[:2], prof(f0 + (f1 - f0) * n / 4)[1]) for i in range(4)] for n in range(5)]
        m.grid(rows, COPPER, False)
        m.grid([[(CX + (x - CX) * .965, CY + (y - CY) * .965, S5 + (z - S5) * .965) for x, y, z in row] for row in rows][::-1], CEIL, False)
        m.tube([(CX + (x - CX) * 1.006, CY + (y - CY) * 1.006, z) for x, y, z in (row[0] for row in rows)], .045, COPPER, 4)
        g.slope(f"dome{j}_{k}", [at(k - .5, r0, z0), at(k + .5, r0, z0), at(k + .5, r1, z1), at(k - .5, r1, z1)], "trussMetal", mesh=m, storey=5, thickness=.2)

LZ = prof(tiers[-1])[1]
m = M(); c = (0, 0, -1.3)
m.lathe(c, [(1.35, 0), (1.3, .2), (1.0, .32), (.92, .4), (.92, 1.6), (1.02, 1.66), (1.2, 1.78), (1.22, 1.9), (1.0, 1.98), (.86, 2.2), (.55, 2.5), (.3, 2.62), (0, 2.64)], COPPER, 20)
for i in range(8):
    t = TAU * i / 8; m.at = Matrix.Rotation(t, 4, "Z") @ Matrix.Translation((0, 0, -1.3))
    m.box((-.17, .86, .5), (.17, .93, 1.1), "paint#26221d", "y").arch(0, 1.1, .17, .05, .88, .97, COPPER, 6)
    m.poly([(.17 * math.cos(pi * j / 6), .93, 1.1 + .17 * math.sin(pi * j / 6)) for j in range(7)][::-1], "paint#26221d")
    m.box((-.4, .88, .4), (-.32, 1.0, 1.62), COPPER, "y")
m.at = None
lantern = g.add(m, "lantern", loc=(CX, CY, LZ + 1.25), panel="column", build="metalSheet", storey=6, size=[2.3, 2.64, 2.3])
# Justice, nine feet tall.
m = M(); ZINC = "paint#b9b7ad@0.4"; b = -1.38
m.cyl((0, 0, b), .34, .18, ZINC, 10)
m.lathe((0, 0, b + .18), [(.3, 0), (.29, .3), (.24, .8), (.19, 1.15), (.21, 1.45), (.23, 1.7), (.16, 1.9), (.07, 1.96), (.07, 2.04), (.12, 2.1), (.13, 2.24), (.09, 2.36), (0, 2.4)], ZINC, 10, squash=.8)
for i in range(7):
    t = TAU * i / 7; m.tube([(.3 * math.cos(t), .24 * math.sin(t), b + .18), (.2 * math.cos(t + .2), .17 * math.sin(t + .2), b + 1.4)], .03, ZINC, 4)
m.tube([(.2, 0, b + 1.85), (.42, -.08, b + 1.95), (.5, -.2, b + 2.35)], .055, ZINC, 6).tube([(.5, -.2, b + 2.35), (.5, -.2, b + 2.72)], .012, ZINC, 4)
m.box((.28, -.21, b + 2.6), (.72, -.19, b + 2.63), ZINC)
for x in (.3, .7):
    m.lathe((x, -.2, b + 2.32), [(0, 0), (.08, .03), (.09, .06)], ZINC, 8).tube([(x, -.2, b + 2.6), (x, -.2, b + 2.38)], .006, ZINC, 3)
m.tube([(-.2, 0, b + 1.85), (-.36, -.06, b + 1.5), (-.38, -.2, b + 1.3)], .055, ZINC, 6).box((-.4, -.23, b + .3), (-.35, -.2, b + 1.45), ZINC).box((-.48, -.24, b + 1.28), (-.27, -.19, b + 1.32), ZINC)
g.add(m, "justice", loc=(CX, CY, LZ + 2.5 + 1.42), rot=(0, 0, 0), panel="column", build="metalSheet", storey=7, size=[.8, 2.76, .8])

# Corner cupolas and the curved metal pediments below them.
for i, (x, y) in enumerate(((-13.3, -8.9), (13.05, -8.9), (13.05, 2.8), (-13.3, 2.8))):
    m = M(); c = (0, 0, -1.35)
    m.box((-2.3, -2.3, -1.35), (2.3, 2.3, -.7), METAL, "z")
    m.lathe(c, [(1.75, .65), (1.45, .8), (1.4, 1.35), (1.55, 1.42), (1.72, 1.55), (1.74, 1.66), (1.5, 1.74), (1.28, 2.1), (.85, 2.45), (.35, 2.62), (.12, 2.66), (.1, 2.85), (.16, 2.95), (0, 3.1)], METAL, 18)
    for k in range(10):
        t = TAU * k / 10; m.at = Matrix.Rotation(t, 4, "Z"); m.box((-.2, 1.36, -.5), (.2, 1.44, -.08), "paint#2b2721", "y"); m.at = None
    g.add(m, f"cupola{i}", loc=(x, y, AT + 1.35), panel="column", build="metalSheet", storey=3, size=[4.4, 2.7, 4.4])


def curved(name, a, b, rise=.8, deep=1.5):
    """A segmental pediment along the wall head."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); m = M(); n = 12; w = L / 2 + .3
    top = [(w * (-1 + 2 * i / n), -.55 + rise * (1 - (-1 + 2 * i / n) ** 2)) for i in range(n + 1)]
    for (x0, z0), (x1, z1) in zip(top, top[1:]):
        m.poly([(x1, 1.0, z1 + .12), (x0, 1.0, z0 + .12), (x0, -deep, z0 + .12), (x1, -deep, z1 + .12)][::-1], METAL)
        m.poly([(x0, 1.0, z0 - .16), (x1, 1.0, z1 - .16), (x1, 1.0, z1 + .12), (x0, 1.0, z0 + .12)][::-1], METAL)
        m.poly([(x0, .7, z0 - .16), (x1, .7, z1 - .16), (x1, 1.0, z1 - .16), (x0, 1.0, z0 - .16)][::-1], METAL)
        m.poly([(x0, .3, -.62), (x1, .3, -.62), (x1, .3, z1 - .1), (x0, .3, z0 - .1)][::-1], METAL)
    m.poly([(x, -deep, z + .12) for x, z in top], METAL)
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, TOP + .55)
    g.add(m, name, loc=mid, rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])), panel="parapet", build="metalSheet", storey=3, size=[L, 1.1, .4])


curved("curveSW", (-10.3, -11.65), (-15.9, -11.65)); curved("curveSE", (15.65, -11.65), (9.8, -11.65))
curved("curveNE", (9.8, 5.55), (15.65, 5.55)); curved("curveNW", (-15.9, 5.55), (-10.3, 5.55))
curved("curveE1", (15.75, 5.4), (15.75, .3)); curved("curveE2", (15.75, -6.4), (15.75, -11.5))
curved("curveW1", (-16.0, -11.5), (-16.0, -6.4)); curved("curveW2", (-16.0, .3), (-16.0, 5.4))

# ---- dormer and stair house on the back roof
DZ = 17.0
for name, a, b in (("dormW", (DX0, 1.5), (DX0, 5.35)), ("dormE", (DX1, 5.35), (DX1, 1.5))):
    g.run(name, a, b, AT, DZ, "studSiding", METAL, PLASTER, .16, 3)
g.wall("dormN", (DX0, 5.35), (DX1, 5.35), AT, DZ, "studSiding", METAL, PLASTER, .16, 3, (-.62, 0, .62, 2.3))
g.floor("dormRoof", DX0 - .2, 1.3, DX1 + .2, 5.6, DZ + .15, "steelDeck", METAL, PLASTER, .15, 4, "roof")
g.stairs("dormStep", (DX0 + DX1) / 2, 4.95, pi, 1.7, AT, GAL, 3, run=1.75, tread="planks#7a5a3c", build="woodFloor", solid=True)
g.floor("dormSill", DX0 + .1, 1.15, DX1 - .1, 3.2, GAL, "woodFloor", "planks#7a5a3c", "planks#7a5a3c", 1.0, 3)
g.stairs("atticStep", 7.7, CY, pi / 2, 1.3, AT, GAL, 3, run=1.75, tread="planks#7a5a3c", build="woodFloor", solid=True)
g.floor("atticSill", 5.05, CY - .75, 5.95, CY + .75, GAL, "woodFloor", "planks#7a5a3c", "planks#7a5a3c", 1.0, 3)
for a, b in (((7.1, -5.38), (9.5, -5.38)), ((9.5, -5.38), (12.0, -5.38)), ((12.0, -8.62), (9.5, -8.62)), ((9.5, -8.62), (7.1, -8.62)), ((12.02, -5.38), (12.02, -8.62))):
    rail(f"atticrail{a[0]}{a[1]}", a, b, AT, 3)
HZ = 16.2
g.run("houseW", (2.2, 4.95), (2.2, 12.05), AT, HZ, "block", "stucco#b5a88f", PLASTER, .2, 3, [(.25, AT, 1.45, AT + 2.2)])
g.run("houseN", (2.2, 12.05), (7.05, 12.05), AT, HZ, "block", "stucco#b5a88f", PLASTER, .2, 3)
g.run("houseE", (7.05, 12.05), (7.05, 4.95), AT, HZ, "block", "stucco#b5a88f", PLASTER, .2, 3)
g.run("houseS", (7.05, 4.95), (2.2, 4.95), AT, HZ, "block", "stucco#b5a88f", PLASTER, .2, 3)
g.floors("houseRoof", 2.1, 4.85, 7.15, 12.15, HZ + .2, "steelDeck", "membrane#c4bfb2", under=CEIL, storey=4, kind="roof", thickness=.2)
for i, (x, y, t) in enumerate(((-6.9, 8.2, 0), (-5.4, 11.9, 1.57), (-1.0, 12.4, 0))):
    g.put("roofunit", F.ac, x, y, AT, t, (1.8, 1.2, 1.1), 3, "metalSheet", inside=False)

# ---------------------------------------------------------------- porticoes
def column(name, x, y, z0, z1, r, storeys=3, engaged=False):
    """A smooth shaft with a tall leafy capital, in one panel a storey so it can lose its foot."""
    cap = 1.25; zs = [z0, F1, F2, z1] if storeys == 3 else [z0, z1]
    rad = lambda z: r * (1 - .16 * max(0, (z - z0 - 2) / (z1 - z0 - 2)) ** 1.5)
    for s, (a, b) in enumerate(zip(zs, zs[1:])):
        m = M(); h = (b - a) / 2
        lo, hi = a, b - (cap if s == len(zs) - 2 else 0)
        pts = [(rad(lo + (hi - lo) * i / 4), lo + (hi - lo) * i / 4 - a - h) for i in range(5)]
        if s == 0:
            pts = [(r * 1.3, -h), (r * 1.34, -h + .1), (r * 1.22, -h + .16), (r * 1.12, -h + .22), (r * 1.18, -h + .3), (r * 1.0, -h + .4)] + pts[1:]
        m.lathe((0, 0, 0), pts, SHAFT, 20)
        if s == len(zs) - 2:
            q = r * .84; b0 = h - cap
            m.lathe((0, 0, b0), [(q, 0), (q * 1.14, .03), (q * 1.14, .09), (q * .98, .12), (q * 1.0, .7), (q * 1.25, 1.05)], SHAFT, 16)
            for ring_, (n, z_, out, tall) in enumerate(((8, .12, 1.34, .42), (8, .42, 1.42, .45), (4, .7, 1.75, .4))):
                for i in range(n):
                    t = TAU * (i + (.5 if ring_ else 0)) / n; m.at = Matrix.Rotation(t, 4, "Z"); w = q * (.36 if n == 8 else .2)
                    a_, b_ = q * 1.0, q * out
                    for p in ([(-w, a_, b0 + z_), (w, a_, b0 + z_), (w * .9, b_ * .86, b0 + z_ + tall * .75), (-w * .9, b_ * .86, b0 + z_ + tall * .75)], [(-w * .9, b_ * .86, b0 + z_ + tall * .75), (w * .9, b_ * .86, b0 + z_ + tall * .75), (w * .4, b_ * 1.02, b0 + z_ + tall), (-w * .4, b_ * 1.02, b0 + z_ + tall)],
                              [(-w * .4, b_ * 1.02, b0 + z_ + tall), (w * .4, b_ * 1.02, b0 + z_ + tall), (w * .3, b_ * 1.06, b0 + z_ + tall * .82), (-w * .3, b_ * 1.06, b0 + z_ + tall * .82)]):
                        m.poly(p[::-1], SHAFT).poly(p, SHAFT)
                    m.at = None
            m.box((-q * 1.42, -q * 1.42, b0 + 1.08), (q * 1.42, q * 1.42, b0 + cap), SHAFT)
        k = r * 1.8
        c = g.add(m, f"{name}_{s}", loc=(x, y, a + h), panel="column", build="limestone", storey=s, size=[k, 2 * h, k])
        yield c


PY, PEDS = -14.45, 2.35
shafts = {}
for i, x in enumerate((AX - 4.75, AX - 1.62, AX + 1.62, AX + 4.75)):
    m = M(); m.box((-.68, -.68, -1.9), (.68, .68, 1.75), STONE, "z").box((-.75, -.75, 1.75), (.75, .75, 1.9), LIME).box((-.74, -.74, .72), (.74, .74, .86), LIME)
    g.add(m, f"pedestal{i}", loc=(x, PY, PEDS - 1.9), panel="column", build="limestone", storey=0, size=[1.36, 3.8, 1.36])
    shafts[i] = list(column(f"shaft{i}", x, PY, PEDS, 12.05, .5))
X0, X1 = AX - 5.5, AX + 5.5
ent = [(12.35, LIME), (13.0, BUFF), (1e9, METAL)]
for name, a, b, e in (("entS", (X1, PY - .5), (X0, PY - .5), (1, 1)), ("entE", (X1, -13.4), (X1, PY - .5), (0, 1)), ("entW", (X0, PY - .5), (X0, -13.4), (1, 0))):
    L = math.hypot(a[0] - b[0], a[1] - b[1])
    for w, _, u, v in g.run(name, a, b, 12.05, TOP, "limestone", ent, PLASTER, .5, 2, step=2.8 if name == "entS" else 4, supports=",".join(shafts[i][2].name for i in ((3, 2, 1, 0) if name == "entS" else (3,) if name == "entE" else (0,)))):
        d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); p, q = (a[0] + d[0] * u, a[1] + d[1] * u), (a[0] + d[0] * v, a[1] + d[1] * v)
        g.sweep(w, p, q, 13.3, CORNICE, METAL, e[0] if u < .01 else 0, e[1] if v > L - .01 else 0, .25)
        g.sweep(w, p, q, 12.32, [(0, 0), (.08, .02), (.08, .1), (0, .12)], LIME, e[0] if u < .01 else 0, e[1] if v > L - .01 else 0, .25)
        m = M(); m.at = g.matrix(w); n = max(1, round((v - u) / .5))
        for i in range(n):
            x = -(v - u) / 2 + (v - u) * (i + .5) / n; m.box((x - .1, .25, .3), (x + .1, .74, .5), METAL, "yZ")
        m.at = None; g.add(m, "brackets", w)
g.floors("porticoDeck", X0 + .2, PY - .3, X1 - .2, -11.88, AT, "slab", "gravelRoof#a39a88", under=PLASTER, storey=3, thickness=.3)


def pediment(name, y, half, z, rise, back, sign):
    """Shallow triangle with a round opening. sign -1 faces south."""
    f = 0 if sign > 0 else pi
    m = M(); m.at = Matrix.Rotation(0, 4, "Z")
    tri = [(-half, -rise / 2), (half, -rise / 2), (0, rise / 2)]
    m.extrude(tri, -.15, .15, BUFF)
    m.arch(0, -rise * .12, .32, .1, .15, .22, LIME, 14, 0, TAU).poly([(.32 * math.cos(-TAU * i / 14), .155, -rise * .12 + .32 * math.sin(-TAU * i / 14)) for i in range(14)], "paint#2f2a24")
    for s in (-1, 1):
        a, b = (s * (half + 1.0), -rise / 2 - .35), (0, rise / 2 + .02)
        for (o0, h0), (o1, h1) in zip(((.15, 0), (.5, .1), (.85, .16), (.95, .4), (-.15, .5)), ((.5, .1), (.85, .16), (.95, .4), (-.15, .5), (-.15, .5))):
            q = [(a[0], o0, a[1] + h0), (b[0], o0, b[1] + h0), (b[0], o1, b[1] + h1), (a[0], o1, a[1] + h1)]
            m.poly(q if s < 0 else q[::-1], METAL)
        n = 12
        for i in range(n):
            t = (i + .5) / n; x, zz = s * (half * (1 - t)), -rise / 2 + rise * t; m.box((x - .08, .15, zz - .06), (x + .08, .5, zz + .1), METAL, "y")
    g.add(m, name, loc=(AX, y, z + rise / 2), rot=(0, 0, f), panel="parapet", build="brick", storey=3, size=[2 * half, rise, .3], outline=[c for p in tri for c in p])
    for s in (-1, 1):
        lo, hi = (AX + s * (half + .95), z - .18), (AX, z + rise + .32)
        ya, yb = sorted((y + sign * .8, back)); ym = (ya + yb) / 2
        for j, (p, q) in enumerate(((ya, ym), (ym, yb))):
            pts = [(lo[0], p, lo[1]), (hi[0], p, hi[1]), (hi[0], q, hi[1]), (lo[0], q, lo[1])]
            g.slope(f"{name}Roof{s}{j}", pts if s < 0 else pts[::-1], "trussMetal", "seamMetal#5a5146", METAL, .14, 3)


pediment("pedS", PY - .55, 5.6, TOP + .02, 2.1, -10.4, -1)
pediment("pedN", 15.2, 5.0, TOP + .02, 1.7, 12.2, 1)
# North front: paired columns either side of the arched door.
for i, x in enumerate((AX - 4.55, AX - 3.35, AX + 3.35, AX + 4.55)):
    m = M(); m.box((-.55, -.5, -1.2), (.55, .5, 1.05), STONE, "z").box((-.6, -.55, 1.05), (.6, .55, 1.2), LIME)
    g.add(m, f"npedestal{i}", loc=(x, 15.15, 1.35), panel="column", build="limestone", storey=0, size=[1.1, 2.4, 1.0])
    for c in column(f"nshaft{i}", x, 15.15, 2.55, 12.05, .43):
        pass
m = M(); m.box((-5.15 + AX, 14.7, 12.05), (5.15 + AX, 15.62, 12.9), LIME).box((-5.15 + AX, 14.7, 12.9), (5.15 + AX, 15.55, 13.3), BUFF)
g.wall("nent", (AX - 5.15, 15.2), (AX + 5.15, 15.2), 12.05, TOP, "limestone", ent, PLASTER, .85, 2, supports=",".join(f"nshaft{i}_2" for i in range(4)))
g.sweep(g.objects["nent"], (AX - 5.15, 15.2), (AX + 5.15, 15.2), 13.3, CORNICE, METAL, 1, 1, .42)

# South terrace, broad steps and the side stoops.
T0 = -17.55
g.floors("terrace", X0 - .1, T0, X1 + .1, -11.9, F0 - .02, "slab", "concrete#bdb6a4@0.5", under=STONE, thickness=2.6, step=(3.7, 3.0), edge=STONE)
g.stairs("southStep", AX, -20.75, 0, 4.6, g.ground(AX, -20.9), F0 - .02, 0, run=3.2, tread="concrete#bdb6a4@0.5", side=STONE, build="slab", solid=True, rail=("both", "paint#20211f", "paint#20211f"))
for a, b in (((X0 - .05, T0 + .05), (AX - 2.35, T0 + .05)), ((AX + 2.35, T0 + .05), (X1 + .05, T0 + .05)), ((X0 - .05, T0 + .05), (X0 - .05, -13.5)), ((X1 + .05, -13.5), (X1 + .05, T0 + .05))):
    rail(f"terraceRail{a[0]:.0f}{a[1]:.0f}{b[0]:.0f}", a, b, F0 - .02, 0, 1.0, "paint#20211f", "paint#20211f", False)
g.approach("eastStoop", 15.95, -2.85, -pi / 2, 2.6, F0 - .02, deck=1.6, top="concrete#bdb6a4@0.5", side=STONE)
g.approach("westStoop", -16.2, -2.85, pi / 2, 2.6, F0 - .02, deck=1.6, top="concrete#bdb6a4@0.5", side=STONE)
g.floor("northSill", AX - 1.5, 14.3, AX + 1.6, 16.4, F0 - .02, "slab", "concrete#bdb6a4@0.5", STONE, 1.2, 0)

exec(open(HERE / "rooms.py").read())
exec(open(HERE / "lawn.py").read())
exec(open(HERE / "street.py").read())

# ---------------------------------------------------------------- from across town
m = M()
for lo, hi in (((-16.2, -11.8, -1.4), (15.95, 5.7, 13.4)), ((-10.1, -13.6, -1.4), (9.5, 14.8, 13.4))):
    m.box(lo, hi, BUFF, "z")
m.box((-17, -12.6, 13.4), (16.8, 6.5, 14.2), METAL).box((-10.9, 5, 13.4), (10.4, 15.6, 14.2), METAL)
q = [(E[0], E[1], EZ + .4), (E[2], E[1], EZ + .4), (E[2], E[3], EZ + .4), (E[0], E[3], EZ + .4)]; r0, r1 = (-4.6, -3.05, 17.4), (4.4, -3.05, 17.4)
m.poly([q[0], q[1], r1, r0], TILE).poly([q[1], q[2], r1], TILE).poly([q[2], q[3], r0, r1], TILE).poly([q[3], q[0], r0], TILE)
m.lathe((CX, CY, 0), [(R, 13.6), (R, 18.0), (R + .5, 18.2)] + [prof(1.345 * i / 6) for i in range(7)] + [(.95, LZ + .3), (.95, LZ + 1.6), (1.2, LZ + 1.9), (.4, LZ + 2.5), (.2, LZ + 4.8), (0, LZ + 5.1)], COPPER, 20)
for x, y in ((-13.3, -8.9), (13.05, -8.9), (13.05, 2.8), (-13.3, 2.8)):
    m.lathe((x, y, AT), [(1.7, 0), (1.45, 1.4), (1.7, 1.6), (.9, 2.4), (0, 2.9)], METAL, 10)
for x in (-4.75, -1.62, 1.62, 4.75):
    m.lathe((AX + x, PY, 0), [(.6, -1), (.5, 2.4), (.42, 12)], LIME, 8)
m.box((X0, PY - .6, 12.05), (X1, -12, 14.2), METAL).poly([(X0 - .7, PY - 1.2, 14.2), (X1 + .7, PY - 1.2, 14.2), (AX, PY - 1.2, 16.6)], METAL).poly([(X0 - .7, PY - 1.2, 14.2), (AX, PY - 1.2, 16.6), (AX, -10, 16.6), (X0 - .7, -10, 14.2)], METAL).poly([(AX, PY - 1.2, 16.6), (X1 + .7, PY - 1.2, 14.2), (X1 + .7, -10, 14.2), (AX, -10, 16.6)], METAL)
g.far(m)
g.save()
