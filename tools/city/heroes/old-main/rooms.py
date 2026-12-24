"""The inside of Old Main.

Confirmed: the west foyer (2022 panorama), the long hall with an arch framing the east stair (1905 photo), both stairs
(1983 record), the south doors, a third floor put in at balcony level in 1985 with part of the chapel ceiling still
showing. Everything else fits rooms between the real walls and windows and is marked as a guess in PLACES.md.
"""

import math

import after
import ground
import second
import upstairs
from inside import STEEL, Looks
from kit import NAMES
from props import Pen, Rooms
from shell import BEAD, CASING, EAVE, F0, F1, F2, IRON, PLASTER, RAIL, T, TX, TY, YC, half_at

TERRAZZO, CARPET, OAK, TILE = "granite#d2cdc3@0.1", "carpet#6f665f@0.2", "woodFloor#8d6a45@0.15", "ceilingTile#e4e0d8@0.1"
VARNISH, WHITEWOOD, PALE = "boardBatten#54341f@0.15", "paint#e9e4d8@0.1", "paint#dccbb2@0.1"
TAUPE, BRONZE = "canvas#7b6c5a@0.2", "steel#3a2f27@0.3"
X0, X1, YN0, YS0 = -24.27, 24.27, -11.27, 10.79
OLD = Looks(PLASTER, BEAD, RAIL, CASING, PALE)
STUDIO = Looks("drywall#ece9e2@0.15", None, RAIL, CASING, PALE)
TURNED = {"top": "planks#5a3a24@0.1", "bars": "paint#cdbfae@0.1"}
PIPE = {"top": "steel#55575a@0.2", "bars": "steel#55575a@0.2", "steel": True}


NE1, NE2 = (-22.4, -13.95, -18.8, -12.6), (-22.9, -7.85, -17.0, -5.35)


def door(at, wide=1.1, high=2.55, leaf="open", **more): return {"at": at, "wide": wide, "high": high, "leaf": leaf, "bullseye": True, **more}
def arch(at, wide, high): return {"at": at, "wide": wide, "high": high, "round": True}


def rooms(kit, fronts):
    b = Rooms(kit, OLD)
    floors(kit, b); walls(kit, b); stairs(kit, b); foyer(kit, b); furnish(kit, b); ground.ground(kit, b); second.second(kit, b); attic(kit, b, fronts); towers(kit, b); upstairs.upstairs(kit, b, fronts); after.after(kit, b); places(kit)


def floors(kit, b):
    shape = [(X0, YN0, X1, YS0), (15.15, YS0, X1, 14.27), (X0, YS0, -15.15, 14.27), (15.15, -14.31, X1, YN0), (X0, -14.31, -15.15, YN0), (-4.98, YS0, 4.98, 14.55)]
    hall = lambda x, y: abs(y) < 1.6 or (abs(y) < 4.85 and (x > 17.7 or x < -14.85)) or (abs(x) < 2.1 and y > 0) or (abs(x) < 4.98 and y > 8.5)
    b.tiled("g", shape, F0, 0.4, "slab", 0, lambda x, y: TERRAZZO if hall(x, y) else CARPET if x < 0 or y < 0 else OAK)
    west = [(19.63, -1.4, 22.6, 1.4), (19.63, 2.9, 22.6, 4.77), (19.63, -4.77, 22.6, -2.9), (22.6, -4.77, X1, 4.77)]
    upper = lambda x, y: abs(y) < 1.3 or (abs(y) < 4.85 and abs(x) > 14.85)
    b.tiled("f1", shape, F1, 0.35, "steelDeck", 1, lambda x, y: OAK if upper(x, y) or abs(x) < 4.98 and y > 0 else CARPET, TILE, holes=[*west, (X0, -4.77, -19.12, 4.77)])
    b.tiled("f2", shape, F2, 0.35, "steelDeck", 2, lambda x, y: "woodFloor#9a7a52@0.35" if abs(x) < 15 else "planks#8a6b48@0.35", TILE, holes=[(X0, -4.77, -18.56, 4.77), (17.0, 5.35, 22.9, 7.85)])
    # Lowered ceilings of the two halls, from wall to wall and no further.
    for name, z, half, end in (("f1.", F0 + 3.4, 1.5, 17.62), ("f2.", F1 + 3.0, 1.22, 14.77)):
        for a, c, d, e, _, p in b.floors:
            r = max(a, -14.77), max(c, -half), min(d, end), min(e, half)
            if p.name.startswith(name) and r[2] - r[0] > 0.01 and r[3] - r[1] > 0.01: p.mesh((0, 0, 0), True).face([(r[0], r[1], z), (r[2], r[1], z), (r[2], r[3], z), (r[0], r[3], z)], TILE, (0, 0, -1))
    # Cut on purpose, and named in cut.json: the contractor's stair in the north-east corner, and the loose boards over the great room.
    b.cut(NE1, F1, CARPET, TILE); b.cut(NE2, F2, "planks#8a6b48@0.35", TILE); b.cut(second.LOOSE, F2, "woodFloor#9a7a52@0.35", TILE)
    # Worn stone thresholds: the floor runs on through the thickness of the outer wall.
    for i, r in enumerate(((24.2, -0.76, 24.95, 0.76), (-24.95, -0.76, -24.2, 0.76), *((x - 0.83, 14.5, x + 0.83, YC + 0.45) for x in (-3.07, 0.0, 3.07)))):
        kit.slab(f"sill.{i}", *r, F0, 0.2, "slab", 0, "stucco#bdb4a2@0.5", edge="stucco#bdb4a2@0.5", inside=False)
    # Landings.
    for k, (y0, y1) in enumerate(((-4.77, -1.6), (-1.6, 1.6), (1.6, 4.77))):
        for name, x0, x1, z, storey, sup in (("landW", 22.6, X1, 3.35, 1, "W.0.3,W.0.4,W.0.5"), ("landE", X0, -22.2, 3.33, 1, "E.0.3,E.0.4,E.0.5"), ("landE2", X0, -22.2, 8.76, 2, "E.1.3,E.1.4,E.1.5")):
            p = kit.slab(f"{name}.{k}", x0, y0, x1, y1, z, 0.25, "woodFloor", storey, OAK, "paint#e4dcd2@0.1", edge=CASING, supports=sup)
            b.floors.append((x0, y0, x1, y1, z, p))


def walls(kit, b):
    P = b.partition; h0, h1 = F1 - 0.35, F2 - 0.35
    glass = {"glass": True}
    for sy in (-1, 1):
        s = "N" if sy < 0 else "S"
        # Ground floor. The foyer's own side walls, with a doorway to the hidden stair and one to the office beyond it.
        P(f"foy{s}a", (17.7, sy * 2.82), (22.6, sy * 2.82), F0, h0, 0, [door(0.75, leaf=None)])
        P(f"foy{s}b", (22.6, sy * 2.82), (X1, sy * 2.82), F0, 3.10, 0, [door(0.80, 1.05, 2.35, "shut" if sy > 0 else "open", swing=sy, **(glass if sy > 0 else {}))])
        P(f"enc{s}", (17.7, sy * 4.85), (X1, sy * 4.85), F0, h0, 0, [door(5.70, 1.05, 2.35, swing=sy)])
        P(f"eh{s}", (-14.85, sy * 4.85), (X0, sy * 4.85), F0, h0, 0, [door(1.5, 1.2, swing=-sy)])
        hall = [door(1.5, 1.2, swing=-sy), *([door(17.7 - x, 1.1, swing=-sy) for x in (11.2, 3.75, -3.75, -11.2)] if sy < 0 else [door(7.7, 1.1, swing=-sy), arch(17.7, 3.0, 2.0), door(27.7, 1.1, swing=-sy)])]
        P(f"hall{s}", (17.7, sy * 1.58), (-14.85, sy * 1.58), F0, h0, 0, hall)
        end = YN0 if sy < 0 else YS0
        for x in (14.85, -14.85):
            P(f"x{s}{'W' if x > 0 else 'E'}", (x, sy * 1.66), (x, end), F0, h0, 0, [door(5.9, 1.1, swing=-sy * (1 if x > 0 else -1))])
            P(f"u{s}{'W' if x > 0 else 'E'}", (x, sy * 4.85), (x, end), F1, h1, 1, [door(3.2, 1.1, swing=-sy * (1 if x > 0 else -1))])
        # Second floor.
        P(f"uh{s}W", (X1, sy * 4.85), (14.85, sy * 4.85), F1, h1, 1, [door(X1 - 16.2, 1.2, swing=-sy)])
        P(f"uh{s}E", (-14.85, sy * 4.85), (X0, sy * 4.85), F1, h1, 1, [door(1.5, 1.2, swing=-sy)])
        P(f"cor{s}", (14.85, sy * 1.3), (-14.85, sy * 1.3), F1, h1, 1, [door(14.85 - x, 1.1, swing=-sy) for x in ((11.2, 3.75, -3.75, -11.2) if sy < 0 else (10.0, 3.4, -3.4, -10.0))])
    for name, x, z0, z1, st, w in (("archW", 17.7, F0, h0, 0, 2.7), ("archE", -14.85, F0, h0, 0, 2.7), ("uarchW", 14.85, F1, h1, 1, 2.1), ("uarchE", -14.85, F1, h1, 1, 2.1)):
        P(name, (x, -4.85), (x, 4.85), z0, z1, st, [arch(4.85, w, 2.2)])
    for x in (7.4, 0.0, -7.4):
        P(f"n{x:g}", (x, -1.66), (x, YN0), F0, h0, 0, [door(8.2, 1.1, leaf=None)])
        P(f"un{x:g}", (x, -1.38), (x, YN0), F1, h1, 1, [door(8.6, 1.1, leaf=None)])
    for k in (-1, 1):
        P(f"off{k}", (k * 2.1, 1.66), (k * 2.1, 8.5), F0, h0, 0, [door(3.4, 1.1, swing=-1)])
        P(f"ofe{k}", (k * 2.02, 8.5), (k * 4.98, 8.5), F0, h0, 0)
        P(f"c{k}", (k * 4.98, 1.66), (k * 4.98, 11.0), F0, h0, 0, [door(3.4, 1.1, leaf=None), door(8.2, 1.2, swing=-k)])
        P(f"uc{k}", (k * 4.98, 1.38), (k * 4.98, 11.0), F1, h1, 1, [door(8.4, 1.1, leaf=None)])


def stairs(kit, b):
    S, R = b.stairs, b.rail
    board = {"tread": "planks#6d4a2e@0.15", "riser": CASING, "stringer": CASING, "rail": TURNED}
    for sy in (-1, 1):
        s = "N" if sy < 0 else "S"
        S(f"west.{s}", (18.88, sy * 3.84, F0), (22.6, sy * 3.84, 3.35), 1.82, 0, steps=15, under="paint#e4dcd2@0.1", **board)
        S(f"east.{s}", (-22.2, sy * 3.70, 3.33), (-19.12, sy * 3.70, F1), 2.0, 1, steps=12, under=BEAD, open_sides=(sy,), supports=f"landE.{0 if sy < 0 else 2}", **board)
        S(f"east2.{s}", (-22.2, sy * 3.70, 8.76), (-18.56, sy * 3.70, F2), 2.0, 2, steps=14, under=BEAD, open_sides=(sy,), supports=f"landE2.{0 if sy < 0 else 2}", **board)
        R(f"galW{s}", (19.63, sy * 1.46), (22.6, sy * 1.46), F1, 1, rail=TURNED); R(f"galWb{s}", (22.62, sy * 1.46), (22.62, sy * 2.88), F1, 1, rail=TURNED); R(f"galWc{s}", (19.63, sy * 2.86), (22.6, sy * 2.86), F1, 1, rail=TURNED); R(f"galWd{s}", (19.60, sy * 2.88), (19.60, sy * 4.75), F1, 1, rail=TURNED)
        R(f"galE{s}", (-19.09, sy * 1.40), (-19.09, sy * 2.68), F1, 1, rail=TURNED); R(f"galE2{s}", (-18.53, 0.02 * sy), (-18.53, sy * 2.68), F2, 2, rail=TURNED)
        R(f"lanE{s}", (-22.18, sy * 1.38), (-22.18, sy * 2.68), 3.33, 1, rail=TURNED); R(f"lanE2{s}", (-22.18, sy * 1.38), (-22.18, sy * 2.68), 8.76, 2, rail=TURNED)
    S("west.up", (22.6, 0, 3.35), (19.63, 0, F1), 2.8, 1, steps=12, under="paint#e4dcd2@0.1", supports="landW.1", **board)
    S("east.up", (-18.0, 0, F0), (-22.2, 0, 3.33), 2.7, 0, steps=16, under=BEAD, open_sides=(-1, 1), **board)
    S("east2.up", (-17.16, 0, F1), (-22.2, 0, 8.76), 2.7, 1, steps=19, under=BEAD, open_sides=(-1, 1), **board)
    # The foyer ceiling: boxed in on both sides of the flight that climbs over it.
    up = next(p for p in kit.panels if p.name == "west.up"); m = up.mesh(None, True)
    for k in (-1, 1):
        for y, n in ((1.40, -k), (1.45, k)):
            q = [up.local((x, k * y, z)) for x, z in ((22.6, 3.10), (19.63, F1 - 0.42), (19.63, F1 - 0.35), (22.6, F1 - 0.35))]
            m.face(q, "paint#e4dcd2@0.1", tuple(a - c for a, c in zip(up.local((21, k * y + n, 4)), up.local((21, k * y, 4)))))
        b.partition(f"foyer.box{k}", (22.6, k * 1.42), (22.6, k * 2.82), 3.10, F1 - 0.35, 1, dado=(False, False), thick=0.1, looks=Looks("paint#e4dcd2@0.1"), supports=f"landW.{0 if k < 0 else 2}")
    m = b.on(-17.8, 0, F0)
    for k in (-1, 1): b.newel(m, (-17.85, k * 1.42, F0), 1.3)
    # A plain stair in the south-west corner room, the second way up to the attic.
    plain = {"tread": "planks#7a5a3a@0.2", "riser": "planks#8d6d4a@0.2", "rail": PIPE}
    S("sw.a", (22.9, 5.95, F1), (18.4, 5.95, 8.41), 1.2, 1, steps=17, open_sides=(1, -1), **plain)
    for k, y in enumerate((5.45, 7.75)):
        for x in (17.1, 18.3):
            c = kit.panel(f"sw.post{k}{x}", "column", "woodPost", (x, y, (F1 + 8.19) / 2), 0, 0, (0.14, 8.19 - F1, 0.14), 1)
            c.mesh(None, True).box((-0.07, -0.07, -(8.19 - F1) / 2), (0.07, 0.07, (8.19 - F1) / 2), "lumber#a07c50@0.2", "z- z+")
    p = kit.slab("sw.land", 17.0, 5.35, 18.4, 7.85, 8.41, 0.2, "woodFloor", 2, plain["tread"], "lumber#a07c50@0.2", edge="lumber#a07c50@0.2")
    b.floors.append((17.0, 5.35, 18.4, 7.85, 8.41, p))
    S("sw.b", (18.4, 7.25, 8.41), (22.9, 7.25, F2), 1.2, 2, steps=16, open_sides=(1, -1), supports="sw.land", **plain)
    R("sw.r1", (17.0, 5.32), (22.9, 5.32), F2, 2, rail=PIPE); R("sw.r2", (17.0, 7.88), (22.9, 7.88), F2, 2, rail=PIPE); R("sw.r3", (16.97, 5.35), (16.97, 7.85), F2, 2, rail=PIPE); R("sw.r4", (17.03, 5.35), (17.03, 7.85), 8.41, 2, rail=PIPE)


def foyer(kit, b):
    """As photographed in May 2022, seen from the Quad door."""
    m = b.on(21, 0, F0); z = F0
    # Fan and steel fire doors in the arch.
    a = next(p for p in kit.panels if p.name.startswith("archW") and p.props.get("opening")); w = a.mesh((17.7, -4.85, 0.0), True)
    top, r = F0 + 2.2, 1.35
    ring = lambda q: [(4.85 - q * math.cos(math.pi * i / 16), top + q * math.sin(math.pi * i / 16)) for i in range(17)]
    for side in (0.03, -0.03):
        out = 1 if side > 0 else -1
        for p, q in zip(ring(r), ring(r)[1:]): w.upright([(p[0], top), (q[0], top), q, p], side, PALE, out)
        for i in range(1, 8): w.beam((4.85 - r * 0.42 * math.cos(math.pi * i / 8), side * 1.4, top + r * 0.42 * math.sin(math.pi * i / 8)), (4.85 - r * 0.97 * math.cos(math.pi * i / 8), side * 1.4, top + r * 0.97 * math.sin(math.pi * i / 8)), 0.05, 0.03, CASING, up=(0, 1, 0))
        for q in (0.42, 0.72, 0.97):
            pts = ring(r * q)
            for p, n in zip(pts, pts[1:]): w.beam((p[0], side * 1.4, p[1]), (n[0], side * 1.4, n[1]), 0.05, 0.03, CASING, up=(0, 1, 0), caps=False)
    w.box((3.5, -0.08, top - 0.09), (6.2, 0.08, top + 0.03), CASING)
    for k in (-1, 1):
        x, y = 17.79, k * 1.33
        m.box((x, y - 0.03, z + 0.01), (x + 1.28, y + 0.03, z + 2.08), "paint#a58e76@0.15"); m.box((x + 0.95, y - k * 0.03, z + 0.95), (x + 1.2, y - k * 0.09, z + 1.05), IRON)
    # Benches with wavy tops on splayed metal legs.
    for x, y, wide in ((22.0, 2.42, 1.5), (20.35, 2.42, 1.5), (21.4, -2.42, 1.9)):
        def bench(q, w_, d, h):
            top_ = [(-w_ / 2 + w_ * i / 8, h / 2 - 0.05 + 0.05 * math.sin(i * 0.8)) for i in range(9)]
            for (u0, a0), (u1, a1) in zip(top_, top_[1:]):
                q.face([(u0, -d / 2, a0), (u1, -d / 2, a1), (u1, d / 2, a1), (u0, d / 2, a0)], TAUPE, (0, 0, 1))
                for e in (-1, 1): q.face([(u0, e * d / 2, a0 - 0.26), (u1, e * d / 2, a1 - 0.26), (u1, e * d / 2, a1), (u0, e * d / 2, a0)], TAUPE, (0, e, 0))
            for e in (-1, 1):
                q.face([(e * w_ / 2, -d / 2, top_[0 if e < 0 else -1][1] - 0.26), (e * w_ / 2, d / 2, top_[0 if e < 0 else -1][1] - 0.26), (e * w_ / 2, d / 2, top_[0 if e < 0 else -1][1]), (e * w_ / 2, -d / 2, top_[0 if e < 0 else -1][1])], TAUPE, (e, 0, 0))
                for f in (-1, 1): q.beam((e * (w_ / 2 - 0.08), f * (d / 2 - 0.05), -h / 2), (e * (w_ / 2 - 0.2), f * (d / 2 - 0.1), -h / 2 + 0.25), 0.03, 0.03, STEEL)
        b.solid(f"bench{x}", x - wide / 2, y - 0.27, x + wide / 2, y + 0.27, z, z + 0.46, 0, TAUPE, fill=bench)
    # South wall: shield on its board. North wall: bronze plaque, paper rack, sign, mat.
    for y, n in ((2.74, -1), (-2.74, 1)):
        q = b.on(20.5, y, z)
        if y > 0:
            q.box((19.55, y - 0.05, z + 1.35), (19.95, y, z + 1.85), "planks#8a5a34@0.1"); q.face([(19.63, y - 0.06, z + 1.78), (19.87, y - 0.06, z + 1.78), (19.87, y - 0.06, z + 1.58), (19.75, y - 0.06, z + 1.43), (19.63, y - 0.06, z + 1.58)], IRON, (0, -1, 0))
            q.box((22.35, y - 0.03, z + 1.5), (22.62, y, z + 1.66), IRON)
        else:
            q.box((19.35, y, z + 1.25), (20.05, y + 0.030, z + 2.15), BRONZE)
            for a_, b_ in (((19.35, 1.25), (20.05, 1.28)), ((19.35, 2.12), (20.05, 2.15)), ((19.35, 1.28), (19.38, 2.12)), ((20.02, 1.28), (20.05, 2.12))): q.box((a_[0], y + 0.03, z + a_[1]), (b_[0], y + 0.045, z + b_[1]), "steel#6d5636@0.3", "y-")
            name = NAMES["SOUTHWEST TEXAS STATE NORMAL SCHOOL"].split(); school = [" ".join(name[:2]), " ".join(name[2:])]
            for i, line in enumerate(("OLD MAIN", *school[:1], *school[1:], "ERECTED 1903", "E. NORTHCRAFT", "ARCHITECT")): (q.text(line, (19.70, y + 0.031, z + 1.96), 0.075, "steel#c2a468@0.1", 0.004, right=(-1, 0, 0), fit=0.64, font="serif") if i == 0 else Pen(q, 19.70, y + 0.03, z).write(line, 0, 1.96 - i * 0.125, 0.075 if i < 3 else 0.055, "steel#c2a468@0.1", 0.005, fit=0.64, lean=0, wobble=0))
            for s in (20.6, 21.2):
                for d in (0.05, 0.35): q.tube((s, y + d, z), (s, y + d, z + 0.95 if d < 0.1 else z + 0.6), 0.008, IRON, 5)
            for h in (0.25, 0.5): q.box((20.6, y + 0.05, z + h), (21.2, y + 0.35, z + h + 0.012), IRON); q.box((20.65, y + 0.08, z + h + 0.012), (21.15, y + 0.33, z + h + 0.10), "paint#d9d4c6@0.1")
            q.box((20.6, y + 0.04, z + 0.85), (21.2, y + 0.06, z + 1.0), IRON); Pen(q, 20.9, y + 0.06, z).write("UNIVERSITY STAB", 0, 0.90, 0.06, WHITEWOOD, 0.003, fit=0.60, lean=0, wobble=0)
            q.tube((19.0, y + 0.55, z), (19.0, y + 0.55, z + 1.35), 0.018, IRON, 6); q.box((18.85, y + 0.53, z + 1.35), (19.15, y + 0.57, z + 1.75), WHITEWOOD);
            for i, (line, high) in enumerate((("OFFICES CLOSED", 0.034), ("WINTER BREAK", 0.034), ("DEC 19 - JAN 4", 0.026), ("ADVISING CENTER", 0.022), ("OPENS JAN 5", 0.022))):
                for o in (1, -1) if i < 2 else (1,): Pen(q, 19.0, y + 0.55, z, 0.0 if o > 0 else math.pi).write(line, 0, 1.67 - i * 0.062, high, IRON, 0.023, fit=0.30, lean=0, wobble=0)
            for o in (1, -1): q.face([(18.85, y + 0.55 + 0.022 * o, z + 1.725), (19.15, y + 0.55 + 0.022 * o, z + 1.725), (19.15, y + 0.55 + 0.022 * o, z + 1.75), (18.85, y + 0.55 + 0.022 * o, z + 1.75)], "paint#501214@0.1", (0, o, 0))
            q.box((18.6, y + 0.15, z), (19.5, y + 0.95, z + 0.012), "carpet#3b2a26@0.2")
    m.box((22.9, -0.95, z), (24.2, 0.95, z + 0.012), "carpet#29272a@0.4")
    # Lettering on the first door on the right.
    d = next(p for p in kit.panels if p.name.startswith("foyS") and p.kind == "door").mesh(None, True)
    for i, line in enumerate(("ADVISING CENTER", "FINE ARTS AND", "COMMUNICATION")):
        d.text(line, (0, -0.032, 0.36 - i * 0.075), 0.055, IRON, 0.002, right=(1, 0, 0), fit=0.70)
    e = b.on(24.2, 0, 3.35)
    e.box((23.95, -0.16, 2.86), (24.0, 0.16, 3.05), WHITEWOOD); e.text("EXIT", (23.945, 0, 2.89), 0.12, "paint#e0281e@0!0.5", 0.003, right=(0, -1, 0), fit=0.32)
    for y in (-1.95, 1.95): b.lamp(20.9, y, F1 - 0.35, 0.35, 1.0, "foyer", 1000, 8)
    b.lamp(18.9, 0, F1 - 0.35, 0.35, 1.4, "foyer", 1200, 8)
    kit.place("Rooms, ground floor", "West foyer", (21, 0, F0), "confirmed by photo; 6.6 x 5.6")


def furnish(kit, b):
    z = F0
    # Hall: display cases, benches, lamps.
    for i, x in enumerate((13.9, 7.5, 0.6, -7.5, -13.2)):
        b.lamp(x, 0, F0 + 3.4, 0.6, 1.2, "hall0", 1100, 8)
    for i, (x, sy) in enumerate(((13.4, 1), (12.9, -1), (6.4, 1), (7.5, -1), (-5.6, 1), (0.0, -1), (-13.0, 1), (-7.5, -1))):
        y = sy * 1.5 - sy * 0.17
        def case(q, w, d, h):
            q.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, -h / 2 + 0.75), CASING, "z-"); q.box((-w / 2, -d / 2, h / 2 - 0.12), (w / 2, d / 2, h / 2), CASING)
            for e in (-1, 1): q.box((e * w / 2 - 0.02 * (e > 0) * 1.0 - 0.0, -d / 2, -h / 2 + 0.75), (e * w / 2 + 0.02 * (e < 0), d / 2, h / 2 - 0.12), CASING)
            q.upright([(-w / 2, -h / 2 + 0.75), (w / 2, -h / 2 + 0.75), (w / 2, h / 2 - 0.12), (-w / 2, h / 2 - 0.12)], sy * d / 2 * 0.8, "canvas#8a2f35@0.1", -sy)
            for k in range(3):
                u = -w / 2 + w * (k + 0.5) / 3
                q.box((u - 0.13, sy * d * 0.38, -0.05 + 0.05 * k), (u + 0.13, sy * d * 0.36, 0.35 + 0.05 * k), ("paint#e8e2d2@0.1", "paint#c9a24a@0.1", "paint#d9d4c8@0.1")[k])
            q.box((-w / 2 + 0.05, -0.05, h / 2 - 0.15), (w / 2 - 0.05, 0.05, h / 2 - 0.12), "paint#fff1d6@0!0.3")
        b.solid(f"case{i}", x - 0.75, min(y - 0.16, y + 0.16), x + 0.75, max(y - 0.16, y + 0.16), z, z + 1.95, 0, CASING, "woodDoor", fill=case)
    # Ground-floor rooms.
    office = lambda name, x, y, turn, st=0, zz=F0: desk(b, name, x, y, zz, turn, st)
    for k, (x, y, t) in enumerate(((18.2, 7.6, 0), (21.6, 7.6, 0), (18.2, 11.4, 2), (21.6, 11.4, 2))): office(f"adv{k}", x, y, t)
    b.solid("adv.counter", 16.6, 5.9, 17.2, 9.0, z, z + 1.08, 0, "boardBatten#cdbfae@0.1", top="planks#6d4a2e@0.1")
    b.shelf("adv.shelf", 15.3, 11.3, 15.65, 13.9, z, 2.1, 0, face=(1, 0), seed=3)
    b.classroom("newsroom", 5.1, 1.8, 14.7, 10.7, z, 0, "y-", rows=0, circuit="southwest0", ceiling=F1 - 0.35)
    for i in range(6): office(f"news{i}", 7.0 + (i % 3) * 2.9, 5.6 + (i // 3) * 3.0, 0 if i < 3 else 2)
    b.classroom("lab106", -14.7, 1.8, -5.1, 10.7, z, 0, "x-", rows=0, circuit="southeast0", ceiling=F1 - 0.35)
    for r in range(3):
        b.solid(f"lab.row{r}", -11.5 + r * 2.1, 3.3, -10.9 + r * 2.1, 9.4, z, z + 0.75, 0, "planks#a5835c@0.15", top="planks#b08e66@0.1")
    for i, (x0, x1) in enumerate(((7.5, 14.7), (0.1, 7.3), (-7.3, -0.1), (-14.7, -7.5))):
        b.classroom(f"g{i + 101}", x0, YN0 + 0.05, x1, -1.7, z, 0, "x+" if i % 2 else "x-", rows=0, circuit=f"north0{i}", ceiling=F1 - 0.35)
        b.shelf(f"g{i + 101}.shelf", x0 + 0.9, -2.15, x0 + 2.5, -1.75, z, 1.9, 0, face=(0, -1), seed=11 + i)
    b.classroom("ne0", X0 + 0.1, -14.2, -15.0, -5.0, z, 0, "y-", rows=0, board=False, circuit="northeast0", ceiling=F1 - 0.35)
    b.classroom("se0", X0 + 0.1, 5.0, -15.0, 14.2, z, 0, "x-", rows=0, board=False, circuit="southeast0", ceiling=F1 - 0.35)
    b.solid("conf.table", 17.6, -11.2, 21.8, -9.6, z, z + 0.76, 0, "planks#5f4028@0.1", top="planks#6d4a2e@0.1")
    for k in range(5):
        for s in (-1, 1): b.chair(18.1 + k * 0.85, -10.4 + s * 1.25, z, 0.0 if s > 0 else math.pi, "paint#2b2b2e@0.1")
    for x, y in ((17.5, -7), (21.8, -7), (17.5, -12), (21.8, -12), (17.5, 7), (21.8, 7), (17.5, 12), (21.8, 12)): b.lamp(x, y, F1 - 0.35, circuit="corner0" + ("n" if y < 0 else "s"), candela=1500, radius=9)
    # South entrance hall.
    for x in (-3.2, 3.2): b.lamp(x, 11.4, F1 - 0.35, 0.6, 1.2, "south", 1300, 9)
    b.lamp(0, 5.0, F1 - 0.35, 0.6, 1.2, "south", 1100, 8)
    for k in (-1, 1):
        b.shelf(f"south.shelf{k}", k * 4.65 - 0.2, 2.0, k * 4.65 + 0.2, 4.0, z, 2.2, 0, face=(-k, 0), seed=30 + k)
    m = b.on(0, 12, z); m.box((-3.9, 13.2, z), (3.9, 14.4, z + 0.012), "carpet#29272a@0.4")
    # Second floor.
    z = F1
    # Room 201 keeps its four rows, where the last class sits. The rest are furnished in second.py.
    for i, (x0, x1) in enumerate(((7.5, 14.7), (0.1, 7.3), (-7.3, -0.1), (-14.7, -7.5))): b.classroom(f"u{i + 201}", x0, YN0 + 0.05, x1, -1.45, z, 1, "x+" if i % 2 else "x-", rows=0 if i else 4, wide=6, desk=i < 2, circuit=f"north1{i}", ceiling=F2 - 0.35)
    b.classroom("u211", 5.1, 1.5, 14.7, 10.7, z, 1, "x-", rows=0, board=False, desk=False, circuit="southwest1", ceiling=F2 - 0.35)
    b.classroom("u213", -14.7, 1.5, -5.1, 10.7, z, 1, "x+", rows=0, board=False, desk=False, circuit="southeast1", ceiling=F2 - 0.35)
    b.classroom("u212", -4.85, 1.5, 4.85, 14.4, z, 1, "y-", rows=0, circuit="lecture1", ceiling=F2 - 0.35, aisle=1.8)
    b.classroom("u216", X0 + 0.1, -14.2, -15.0, -5.0, z, 1, "y-", rows=0, board=False, desk=False, circuit="corner1", ceiling=F2 - 0.35)
    b.classroom("u215", X0 + 0.1, 5.0, -15.0, 14.2, z, 1, "x-", rows=0, board=False, desk=False, circuit="corner1", ceiling=F2 - 0.35)
    for k, (x, y, t) in enumerate(((-18.0, 7.6, 0), (-21.8, 7.6, 0), (-18.0, 11.2, 2), (-21.8, 11.2, 2))): office(f"u215.{k}", x, y, t, 1, z)
    for k, (x, y, t) in enumerate(((18.0, -7.6, 0), (21.8, -7.6, 0), (18.0, -11.6, 2), (21.8, -11.6, 2))): desk(b, f"dean{k}", x, y, z, t, 1, chair=k > 0)
    b.shelf("dean.shelf", 15.3, -13.9, 15.65, -10.6, z, 2.3, 1, face=(1, 0), seed=5)
    b.solid("sw1.table", 18.6, 10.6, 22.2, 12.0, z, z + 0.76, 1, "planks#7b5a3c@0.1", top="planks#94704a@0.1")
    for x in (12.3, 7.4, 2.5, -2.5, -7.4, -12.3): b.lamp(x, 0, F1 + 3.0, 0.6, 1.2, "hall1", 1100, 8)
    for x, y in ((17.0, 0), (-16.4, -3), (-16.4, 3)): b.lamp(x, y, F2 - 0.35, 0.6, 1.2, "stairs1", 1500, 11)
    b.lamp(-16.4, 0, F1 - 0.35, 0.6, 1.2, "stairs0", 1400, 10)
    for x, y in ((18, -11), (22, -8), (18, 11), (22, 11)): b.lamp(x, y, F2 - 0.35, circuit="corner1", candela=1500, radius=10)


def desk(b, name, x, y, z, turn, storey, chair=True):
    """A desk with a screen and a chair. It stops bullets."""
    s = 1 if turn == 0 else -1
    b.solid(f"{name}.desk", x - 0.8, y - 0.38, x + 0.8, y + 0.38, z, z + 0.75, storey, "planks#8d6d4a@0.1", top="planks#a07c52@0.1")
    m = b.on(x, y, z)
    m.box((x - 0.28, y - s * 0.12, z + 0.90), (x + 0.28, y - s * 0.15, z + 1.24), "paint#15171a@0.05"); m.box((x - 0.1, y - s * 0.2, z + 0.75), (x + 0.1, y - s * 0.05, z + 0.90), STEEL)
    m.box((x + 0.4, y + s * 0.05, z + 0.75), (x + 0.66, y + s * 0.28, z + 0.80), "paint#e8e4da@0.1")
    if chair: b.chair(x, y + s * 0.75, z, 0.0 if s > 0 else math.pi, "paint#2b2b2e@0.1")


def attic(kit, b, fronts):
    """The third floor: art studios under the dark boards and white ribs of the 1903 chapel ceiling."""
    # Boards, ribs and openwork discs under the great roof.
    for p in [q for q in kit.panels if q.name.startswith("roof.")]:
        o, x, y, n = p.frame
        m = p.mesh(o, True); m.parts.clear()
        cell = p.cell
        m.face([(q[0], q[1], -0.30) for q in cell], VARNISH, (0, 0, -1))
        u0, v1 = min(q[0] for q in cell), max(q[1] for q in cell)
        left = [q for q in cell if abs(q[0] - u0) < 0.02]
        if len(left) == 2:
            a, c = sorted(left, key=lambda q: q[1]); m.beam((a[0] + 0.07, a[1], -0.33), (c[0] + 0.07, c[1], -0.33), 0.14, 0.08, WHITEWOOD, up=(0, 0, 1), caps=False)
        cx, cy = sum(q[0] for q in cell) / len(cell), sum(q[1] for q in cell) / len(cell)
        wide = max(q[0] for q in cell) - u0
        if wide > 2.8 and hash_(p.name) % 3 == 0:
            ring = lambda r: [(cx + r * math.cos(math.pi * i / 6), cy + r * math.sin(math.pi * i / 6)) for i in range(13)]
            for r0, r1 in ((0.52, 0.44), (0.16, 0.10)):
                for a, c, e, f in zip(ring(r0), ring(r0)[1:], ring(r1)[1:], ring(r1)): m.face([(*a, -0.34), (*c, -0.34), (*e, -0.34), (*f, -0.34)], WHITEWOOD, (0, 0, -1))
            for i in range(8):
                t = math.pi * i / 4 + 0.39; c, s = math.cos(t), math.sin(t); m.face([(cx + r * c - k * s, cy + r * s + k * c, -0.336) for r, k in ((0.14, -0.035), (0.46, -0.035), (0.46, 0.035), (0.14, 0.035))], WHITEWOOD, (0, 0, -1))
    # Low boarded walls under the eaves.
    for f in fronts.values():
        for p in [q for q in kit.panels if q.name.startswith(f"{f.name}.1.") and q.kind == "wall"]:
            c, h = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1], p.props["size"][0] / 2
            m = f.mesh(p, True); a, b_ = c - h - (T if c - h < 0.01 and f.mitre0 < 0 else 0), c + h + (T if c + h > f.length - 0.01 and f.mitre1 < 0 else 0)
            top = 12.66 if f.name == "C" else EAVE
            m.upright([(a, F2 - 0.36), (b_, F2 - 0.36), (b_, top), (a, top)], -T, "planks#a28a6a@0.3", -1)
            m.quad((c - h, -T, EAVE), (c + h, -T, EAVE), (c + h, 0.0, EAVE), (c - h, 0.0, EAVE), "planks#a28a6a@0.3", (0, 0, 1))
    # Posts, with the white frame of the central well: beams, small arches, pendants.
    for x in (-9.9, -3.3, 3.3, 9.9):
        for y in (-4.6, 4.6):
            top = (EAVE + (11.30 - 4.6) * 0.994 if y > 0 else EAVE + (11.80 - 4.6) * 0.992) - 0.42
            h = top - F2
            p = kit.panel(f"post{x}{'n' if y < 0 else 's'}", "column", "woodPost", (x, y, (F2 + top) / 2), 0, 0, (0.30, h, 0.30), 2)
            m = p.mesh((0, 0, 0), True)
            m.box((x - 0.15, y - 0.15, F2), (x + 0.15, y + 0.15, top), "planks#6a452a@0.2", "z- z+"); m.box((x - 0.21, y - 0.21, F2), (x + 0.21, y + 0.21, F2 + 0.5), "planks#5c3a22@0.2", "z-")
            m.box((x - 0.24, y - 0.24, 17.75), (x + 0.24, y + 0.24, 17.95), WHITEWOOD)
            m.box((x - 3.3, y - 0.12, 17.95), (x + 3.3, y + 0.12, 18.35), WHITEWOOD)
            s = -1 if y > 0 else 1
            for k in (-1, 1):
                pts = [(x + k * (0.12 + 1.35 * (1 - math.cos(a))), 16.6 + 1.35 * math.sin(a)) for a in [i * math.pi / 12 for i in range(7)]]
                for a, c in zip(pts, pts[1:]): m.beam((a[0], y, a[1]), (c[0], y, c[1]), 0.10, 0.12, WHITEWOOD, up=(0, 1, 0), caps=False)
                if abs(x) < 9: continue
            if abs(x) > 9:  # end frames, three small arches wide
                m.box((x - 0.12, min(y, 0), 17.95), (x + 0.12, max(y, 0), 18.35), WHITEWOOD)
                for c in (y * 2 / 3 + s * 0.0, 0.0):
                    pts = [(c - 1.4 * math.cos(a), 16.75 + 1.15 * math.sin(a)) for a in [i * math.pi / 8 for i in range(9)]]
                    for a, d in zip(pts, pts[1:]):
                        if (a[0] + d[0]) * y >= -0.01: m.beam((x, a[0], a[1]), (x, d[0], d[1]), 0.10, 0.10, WHITEWOOD, up=(1, 0, 0), caps=False)
            for dx in ((-1.65, 1.65) if abs(x) < 9 else (0.0,)):  # pendants of the old chapel
                m.lathe([(0.0, -0.62), (0.05, -0.55), (0.02, -0.45), (0.10, -0.28), (0.14, -0.12), (0.05, 0.0)], (x + dx, y, 17.95), WHITEWOOD, 8)
                m.lathe([(0.0, -0.86), (0.07, -0.80), (0.09, -0.70), (0.04, -0.62)], (x + dx, y, 17.95), "paint#ffe9c4@0!0.3", 8)
            kit.light((x, y - 0.4 * (1 if y > 0 else -1), 17.0), "#ffd9a6", 700, 11, "attic")
    # Steel catwalk from the 2013 repairs (a guess), reached by a stair at each end.
    for i in range(6):
        x0, x1 = -9.9 + 3.3 * i, -9.9 + 3.3 * (i + 1)
        p = kit.slab(f"cat.{i}", x0, -0.95, x1, 0.95, 17.5, 0.12, "steelDeck", 3, "steel#6b6d70@0.4", "steel#55575a@0.4", edge="steel#55575a@0.3")
        b.floors.append((x0, -0.95, x1, 0.95, 17.5, p))
        for s in (-1, 1): b.rail(f"cat.r{i}{s}", (x0, s * 0.92), (x1, s * 0.92), 17.5, 3, 1.05, PIPE)
    for x in (-9.75, -3.3, 3.3, 9.75):
        for y in (-0.8, 0.8):
            p = kit.panel(f"cat.post{x}{y}", "column", "steelColumn", (x, y, (F2 + 17.38) / 2), 0, 0, (0.14, 17.38 - F2, 0.14), 2)
            p.mesh((0, 0, 0), True).box((x - 0.07, y - 0.07, F2), (x + 0.07, y + 0.07, 17.38), "steel#4d5054@0.3", "z- z+")
    metal = {"tread": "steel#6b6d70@0.4", "riser": "steel#55575a@0.4", "rail": PIPE, "build": "steelDeck"}
    b.stairs("cat.w1", (20.1, 0, F2), (15.5, 0, 14.35), 1.4, 2, steps=18, open_sides=(-1, 1), **metal)
    p = kit.slab("cat.land", 14.5, -0.8, 15.5, 0.8, 14.35, 0.12, "steelDeck", 3, "steel#6b6d70@0.4", "steel#55575a@0.4", edge="steel#55575a@0.3")
    for x in (14.6, 15.4):
        for y in (-0.7, 0.7):
            c = kit.panel(f"cat.lp{x}{y}", "column", "steelColumn", (x, y, (F2 + 14.23) / 2), 0, 0, (0.1, 14.23 - F2, 0.1), 2)
            c.mesh((0, 0, 0), True).box((x - 0.05, y - 0.05, F2), (x + 0.05, y + 0.05, 14.23), "steel#4d5054@0.3", "z- z+")
    b.stairs("cat.w2", (14.5, 0, 14.35), (9.9, 0, 17.5), 1.4, 3, steps=18, open_sides=(-1, 1), supports="cat.land", **metal)
    b.stairs("cat.e", (-18.1, 0, F2), (-9.9, 0, 17.5), 1.4, 2, steps=35, open_sides=(-1, 1), **metal)
    # Studio bays: pin-up screens, drawing tables, easels, plan chests.
    for i, x in enumerate((-11.6, -6.6, 0.0, 6.6, 11.6)):
        for s in (-1, 1):
            if (i, s) == (2, 1): continue  # open toward the south wing, where the king sleeps
            y0, y1 = s * 3.4, s * 8.3
            b.partition(f"bay{i}{'n' if s < 0 else 's'}", (x, y0), (x, y1), F2, F2 + 2.3, 2, dado=(False, False), looks=STUDIO, plain=True, thick=0.12, build="studSiding")
    for i, x in enumerate((-13.3, -9.1, -3.3, 3.3, 9.1, 13.3)):
        for s in (-1, 1):
            y = s * 6.3
            if abs(x) == 3.3 and s > 0 or (x, s) in ((9.1, -1), (-9.1, -1), (-3.3, -1), (3.3, -1), (13.3, 1)): continue
            b.solid(f"draw{i}{s}", x - 0.9, y - 0.45, x + 0.9, y + 0.45, F2, F2 + 0.92, 2, "planks#7d5f3f@0.2", top="planks#b3936a@0.3")
            m = b.on(x, y, F2); m.face([(x - 0.6, y - 0.35, F2 + 0.95), (x + 0.6, y - 0.35, F2 + 0.95), (x + 0.6, y + 0.35, F2 + 1.12), (x - 0.6, y + 0.35, F2 + 1.12)], "paint#efece2@0.1", (0, 0, 1))
            m.lathe([(0.17, 0.62), (0.17, 0.66), (0.0, 0.66)], (x, y + s * 0.95, F2), "planks#6d4a2e@0.2", 8); m.tube((x, y + s * 0.95, F2), (x, y + s * 0.95, F2 + 0.62), 0.025, STEEL, 6)
    for i, (x, y) in enumerate(((1.6, -5.9), (-7.9, 8.1), (8.2, -6.6), (12.6, 3.0), (-12.8, -3.2))):  # easels
        m = b.on(x, y, F2); t = hash_(str(i)) % 7 * 0.9; c, s = math.cos(t), math.sin(t); q = lambda u, v, h: (x + u * c - v * s, y + u * s + v * c, F2 + h)
        for u in (-0.32, 0.32): m.beam(q(u, 0.0, 0), q(u * 0.3, 0.18, 1.75), 0.04, 0.03, "lumber#a07c50@0.2")
        m.beam(q(0, 0.65, 0), q(0, 0.2, 1.6), 0.04, 0.03, "lumber#a07c50@0.2"); m.beam(q(-0.4, 0.03, 0.72), q(0.4, 0.03, 0.72), 0.05, 0.04, "lumber#a07c50@0.2")
        m.face([q(-0.4, 0.02, 0.75), q(0.4, 0.02, 0.75), q(0.4, 0.14, 1.55), q(-0.4, 0.14, 1.55)], "canvas#ddd6c4@0.1", (s, -c, 0.1)); m.face([q(-0.4, 0.04, 0.75), q(0.4, 0.04, 0.75), q(0.4, 0.16, 1.55), q(-0.4, 0.16, 1.55)], "canvas#b5aa90@0.1", (-s, c, 0))
    for i, (x, y) in enumerate(((-15.0 + 3.6, 0.0), (11.4, -2.6))): b.solid(f"chest{i}", x - 0.65, y - 0.45, x + 0.65, y + 0.45, F2, F2 + 1.1, 2, "planks#8a6844@0.2", top="planks#6d4a2e@0.2")


def hash_(text):
    n = 7
    for c in text: n = (n * 31 + ord(c)) % 1000003
    return n


def towers(kit, b):
    """Corner rooms behind the dormers and the winding stairs up into the towers."""
    dark = {"tread": "planks#7a5a3a@0.3", "riser": "planks#6a4c30@0.3", "stringer": "planks#6a4c30@0.3", "rail": {"top": "planks#5a3a24@0.2", "bars": "planks#6a4c30@0.2", "steel": True}}
    for sx in (-1, 1):
        for sy in (-1, 1):
            tag = f"{'W' if sx > 0 else 'E'}{'S' if sy > 0 else 'N'}"
            at = lambda u, v: (sx * (TX + u), sy * (TY + v))
            box = lambda u0, v0, u1, v1: (*[min(a, c) for a, c in zip(at(u0, v0), at(u1, v1))], *[max(a, c) for a, c in zip(at(u0, v0), at(u1, v1))])
            edge = 4.70
            # Knee walls that carry the inner faces of the tower, with the gaps left in shell.tower.
            wall = {"build": "brick", "dado": (False, False), "looks": Looks("planks#a28a6a@0.3", None, None, "planks#7a5a3a@0.2"), "plain": True, "thick": 0.2}
            for name, p0, p1, gap in ((f"kneeA{tag}", at(-edge, -edge), at(-edge, 4.45), (edge - 2.0, edge - 0.6)), (f"kneeB{tag}", at(-edge, -edge), at(4.45, -edge), (edge + 2.0, edge + 3.4))):
                d = tuple((p1[i] - p0[i]) / math.dist(p0, p1) for i in (0, 1)); q = lambda s: (p0[0] + d[0] * s, p0[1] + d[1] * s)
                b.partition(name + "0", p0, q(gap[0]), F2, 12.02, 2, **wall); b.partition(name + "1", q(gap[1]), p1, F2, 12.02, 2, **wall)
            # Winding stair: flights of seven risers between corner landings.
            H, w, run, rise = 2.0, 1.2, 1.6, 7.38 / 6
            mid = H - w / 2; corners = [(mid, -mid), (-mid, -mid), (-mid, mid), (mid, mid)]
            last = None
            for i in range(6):
                (u0, v0), (u1, v1) = corners[i % 4], corners[(i + 1) % 4]; z0, z1 = F2 + rise * i, F2 + rise * (i + 1)
                du, dv = (u1 - u0) / (2 * mid), (v1 - v0) / (2 * mid)
                foot, head = at(u0 + du * w / 2, v0 + dv * w / 2), at(u1 - du * w / 2, v1 - dv * w / 2)
                inner = 1 if sx * sy > 0 else -1
                b.stairs(f"spiral{tag}.{i}", (*foot, z0), (*head, z1), w, 2, steps=7, open_sides=(-inner,), supports=last, **dark)
                if i == 5: break
                r = box(u1 - w / 2, v1 - w / 2, u1 + w / 2, v1 + w / 2); name = f"spiral{tag}.land{i}"
                posts = []
                for cu, cv in ((-1, -1), (1, 1), (-1, 1), (1, -1)):
                    if abs(u1 + cu * w / 2) < 1.9 and abs(v1 + cv * w / 2) < 1.9: continue  # keep the well open
                    if i >= 3: continue
                    px, py = at(u1 + cu * (w / 2 - 0.06), v1 + cv * (w / 2 - 0.06))
                    c = kit.panel(f"{name}.p{cu}{cv}", "column", "woodPost", (px, py, (F2 + z1 - 0.18) / 2), 0, 0, (0.12, z1 - 0.18 - F2, 0.12), 2)
                    c.mesh((0, 0, 0), True).box((px - 0.06, py - 0.06, F2), (px + 0.06, py + 0.06, z1 - 0.18), "planks#6a4c30@0.3", "z- z+"); posts.append(c.name)
                sup = ",".join(posts) if posts else f"spiral{tag}.land{i - 4 if i >= 4 else 0}" if i >= 4 else f"loft{tag}.0"
                if i == 3: sup = None
                p = kit.slab(name, *r, z1, 0.16, "woodFloor", 3, dark["tread"], dark["riser"], edge=dark["riser"], supports=sup or f"spiral{tag}.land2")
                b.floors.append((*r, z1, p)); last = name
            # A ring of floor half way up, and the look-out at the top.
            z3 = F2 + rise * 3; h3 = half_at(z3) - 0.22
            k = 0
            for r in (box(-h3, -h3, h3, -H), box(-h3, H, h3, h3), box(-h3, -H, -H, H), box(H, -H, h3, H)):
                p = kit.slab(f"loft{tag}.{k}", *r, z3, 0.18, "woodFloor", 3, "planks#8a6b48@0.4", "lumber#8f6b47@0.3", edge="lumber#8f6b47@0.3", supports=f"spiral{tag}.land2")
                b.floors.append((*r, z3, p)); k += 1
            z4 = F2 + rise * 6; h4 = half_at(z4) - 0.14; k = 0
            for r in (box(0.20, -h4, h4, H - w), box(-0.80, -0.80, 0.20, H - w), box(-h4, H - w, h4, h4)):
                p = kit.slab(f"look{tag}.{k}", *r, z4, 0.18, "woodFloor", 4, "planks#8a6b48@0.4", "lumber#8f6b47@0.3", edge="lumber#8f6b47@0.3", supports=f"spiral{tag}.land4")
                b.floors.append((*r, z4, p)); k += 1
            for j, (a, c) in enumerate(((at(-0.78, -0.78), at(-0.78, H - w - 0.05)), (at(-0.78, -0.78), at(0.22, -0.78)), (at(0.22, -0.78), at(0.22, -h4 + 0.05)))): b.rail(f"look{tag}.r{j}", a, c, z4, 4, 1.0, dark["rail"], build="woodPost")
            for z, r, cd in ((F2 + 3.2, 7, 120), (z4 + 2.0, 5, 60)): kit.light((*at(0, 0), z), "#ffcf96", cd, r, f"tower{tag}")
            # Attic clutter gives cover behind the dormers.
            for j, (u, v, wu, wv, hh) in enumerate(((3.1, 3.1, 0.9, 0.9, 0.8), (-3.2, 3.0, 1.2, 0.6, 1.0), (3.2, -1.4, 0.6, 1.0, 0.7))):
                if tag in ("WS", "EN") and v < 0: continue
                r = box(u - wu / 2, v - wv / 2, u + wu / 2, v + wv / 2)
                b.solid(f"crate{tag}{j}", *r, F2, F2 + hh, 2, "osb#b59468@0.3", top="planks#8a6b48@0.3")


def places(kit):
    P = kit.place
    g = "Rooms, ground floor"
    P(g, "Main hall, middle", (0, 0, F0), "3 wide, 32 long, two arches"); P(g, "South entrance hall", (0, 11.5, F0), "guess: 10 x 6"); P(g, "Cross hall", (0, 5, F0), "guess")
    for n, x, y in (("Advising Center, south-west corner", 20, 9.5), ("Conference room, north-west corner", 20, -9.5), ("South-east corner room", -20, 9.5), ("North-east corner room", -20, -9.5), ("Newsroom", 10, 6), ("Computer lab 106A", -10, 6), ("Classrooms 101 to 104, first", 11, -6)): P(g, n, (x, y, F0), "use guessed")
    g = "Rooms, second floor"
    for n, x, y in (("West stair hall", 17, 0), ("Corridor", 0, 0), ("Great lecture room, pointed windows", 0, 9), ("South-west corner room, stair to attic", 20, 11), ("North-west corner offices", 20, -10), ("South-east corner room", -20, 10), ("North-east corner room", -20, -10), ("Classroom 201", 11, -6)): P(g, n, (x, y, F1), "layout guessed")
    g = "Attic and towers"
    for n, x, y, z in (("Studio hall under the chapel ceiling", 0, 0, F2), ("West loft, between the towers", 21, 0, F2), ("East stair head", -17.5, 3.7, F2), ("Catwalk", 0, 0, 17.5)): P(g, n, (x, y, z), "")
    for sx, sy, n in ((1, 1, "South-west"), (1, -1, "North-west"), (-1, 1, "South-east"), (-1, -1, "North-east")):
        P(g, f"{n} tower room, dormer windows", (sx * 22.6, sy * 12.6, F2), "sill 1.35 above the floor"); P(g, f"{n} tower look-out", (sx * (TX + 1.0), sy * (TY - 1.0), 18.58), "roof hatch on the inner side, 1.2 wide")
    P("Rooms, ground floor", "Contractor's stair, foot, north-east corner", (-18.2, -11.95, F0), "the third way up: two flights to each floor, up to the attic")
    P("Rooms, second floor", "Drummers' gallery in the great room", (-4.1, 5.0, F1 + 3.55), "climb the two risers at its north end; three loose boards in the ceiling"); P("Attic and towers", "Loose boards", (-4.05, 6.35, F2), "1.4 x 1.8, health 60: one good shot from above or below opens them")
    P("Attic and towers", "The king's bed, and the drawing", (-0.8, 12.6, F2), "")
    g = "Set `court`: the king is here"
    for n, p in (("Throne", (0, 11.6, F1)), ("Field kitchen", (0.5, 11.8, F0)), ("Guard's register", (-0.2, 7.0, F0)), ("Surgeon, room 101", (11.2, -3.4, F0)), ("Surrendered sticks, room 104", (-11.2, -3.4, F0)), ("Model of the campus, room 211", (9.9, 4.2, F1)), ("Maps with his names", (4.6, 5.9, F2)), ("First landing, the card game", (-23.0, 1.0, 3.33)), ("Second landing, the book", (-23.0, 1.0, 8.76)), ("Attic door, the shoes", (-17.0, -2.4, F2)), ("Catwalk, the scarf", (-4.4, 0.3, 17.5))): P(g, n, p)
    g = "Set `after`: the morning when it is over"
    for n, p in (("Rolled banners and the sheet in the foyer", (20.4, 0, F0)), ("Coffee in the cross hall", (-0.5, 3.0, F0)), ("The note at room 201", (12.9, 0.2, F1)), ("Great room, swept", (-1.0, 3.0, F1))): P(g, n, p)
    g = "Doors"
    P(g, "West door (Quad side), open", (24.8, 0, F0), "1.0 clear"); P(g, "South doors, middle pair open", (0, YC, F0), "1.6 clear; side pairs shut, breakable"); P(g, "East door under the canopy", (-24.8, 0, F0), "shut, breakable")
    g = "Stairs"
    for n, p in (("East stair, foot", (-17.6, 0, F0)), ("East stair, first landing", (-23.2, 0, 3.33)), ("East upper stair, foot", (-16.8, 0, F1)), ("West stair, north flight, foot", (18.4, -3.8, F0)), ("West stair, south flight, foot", (18.4, 3.8, F0)), ("West stair, landing over the door", (23.4, 0, 3.35)), ("South-west attic stair, foot", (23.4, 5.95, F1)), ("Catwalk stair, west foot", (20.5, 0, F2)), ("Catwalk stair, east foot", (-18.3, 0, F2))): P(g, n, p)
