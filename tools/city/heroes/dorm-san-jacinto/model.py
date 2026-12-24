"""San Jacinto Hall. python3 tools/city/heroes/dorm-san-jacinto/model.py

Four floors round a court, about 93 by 62 m. y points north to the back street, the entrance porch and its tower stand on the -y side.
The upper floors are one long loop: a corridor 1.8 m wide with suites on both sides. Two suites always share a wall with a door
in it, so an open pair has two ways out. What is measured and what is guessed is in NOTES.md.
"""
import json
import math
import random
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "science-kit")]
from lab import *  # noqa: E402,F403
import lab  # noqa: E402
import rooms  # noqa: E402
from kit import clip  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
RENDER, STONE, STONE2 = "stucco#b99a78@0.25", "ashlar#d2c0a4@0.25", "ashlar#c3b092@0.3"
PINK, PINKWALL, SOFFIT = "seamMetal#ab6a60@0.25", "seamMetal#b87a6f@0.2", "stucco#cdb797@0.15"
PANE, DARKPANE, SASH = "glass#587a92@0.6", "glass#2f3b44@0.6", "paint#3f3b37@0.1"
BLIND = "paint#dcd7c9@0.1"
WALL, SKIRT, TRIM, DOOR, INSET = "paint#e2d9c4@0.08", "paint#6d5a48@0.1", "paint#b8a88e@0.05", "paint#c9b48f@0.08", "paint#bba57f@0.08"
PLANK, HALLCARPET, CARPETEDGE, HALLTILE, CEIL = "woodFloor#83503a@0.12", "carpet#6b5f57@0.25", "carpet#59262f@0.2", "tileFloor#b99d83@0.12", "ceilingTile#dedbd2@0.08"
CONC = "concrete#a7a298@0.3"
halls.WHITEWALL = WALL
r = rooms.Rooms(h, WALL, SKIRT, TRIM, DOOR, INSET)
L = [0.29, 4.31, 7.75, 11.19]; TOP = 14.63; LV = L + [TOP]; HI = [z - 0.3 for z in LV[1:]]
ground = json.loads((HERE / "ground.json").read_text())


def land(x, y):
    g, st, R = ground["rows"], ground["step"], ground["reach"]; u, v = (x + R) / st, (y + R) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


# ---- Lines of the plan. The survey gives the bays; they are drawn here at one even pitch, never more than 0.3 m from it.
T = 0.36; YB, YR, XB, XR, XS = 28.0, 24.4, 46.4, 42.7, 43.7  # fronts of the bays and the wall between them; XS: the wider recess on the short sides
CX, CY = 28.7, 10.4  # the court
CO, CI, SO, SI = 20.0, 18.06, 38.3, 36.36  # corridor walls: outer and inner, on the long and the short sides
PITCH, BW = 12.16, 5.2; LONG = [PITCH * (i + 0.5) for i in range(-3, 3)]; SHORT = [-8.98, 3.18]
CORE = CX + T  # the four dark inner corners, from here to the corridor
HALL = 8.7  # half the width of the hall in the court
ROW = {"S": lab.Frame(0, -CO, math.pi), "N": lab.Frame(0, CO, 0), "W": lab.Frame(-SO, 0, math.pi / 2), "E": lab.Frame(SO, 0, -math.pi / 2),
       "s": lab.Frame(0, -CI, 0), "n": lab.Frame(0, CI, math.pi), "w": lab.Frame(-SI, 0, -math.pi / 2), "e": lab.Frame(SI, 0, math.pi / 2)}


# ---- Windows: two sashes with a pier of render between them. Few triangles, because there are four hundred.
def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    if door or arch.kind != "flat" or pane == "clear": return _glaze(m, arch, sill, y, cols, rows, frame, pane, door, blind, solid)
    c, w, top = arch.c, arch.half, arch.top(); f = 0.06; post = {2: 0.22, 4: 0.17}.get(cols, 0)
    if post:
        for x, o in ((c - post, -1), (c + post, 1)): m.quad((x, y - 0.1, sill), (x, -0.02, sill), (x, -0.02, top), (x, y - 0.1, top), RENDER, (o, 0, 0))
        m.upright([(c - post, sill), (c + post, sill), (c + post, top), (c - post, top)], -0.02, RENDER); m.upright([(c - post, sill), (c + post, sill), (c + post, top), (c - post, top)], y - 0.1, WALL, -1)
    for a, e in ((c - w, c - post), (c + post, c + w)) if post else ((c - w, c + w),):
        mid = sill + (top - sill) * 0.5; m.upright([(a, sill), (e, sill), (e, top), (a, top)], y - 0.05, frame)
        for z0, z1 in ((sill + f, mid - 0.02), (mid + 0.02, top - f)): m.upright([(a + f, z0), (e - f, z0), (e - f, z1), (a + f, z1)], y - 0.045, pane)
        for u0, z0, u1, z1 in ((a, sill, a + f, top), (e - f, sill, e, top), (a + f, sill, e - f, sill + f), (a + f, top - f, e - f, top), (a + f, mid - 0.025, e - f, mid + 0.025)): m.upright([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], y - 0.055, frame, -1)
        if blind:
            lo = top - (top - sill) * blind
            for o in (1, -1): m.upright([(a + f, lo), (e - f, lo), (e - f, top - f), (a + f, top - f)], y - 0.048 + 0.006 * o, BLIND, o)
_glaze, lab.glaze, halls.glaze = lab.glaze, glaze, glaze


def even_(n): return (n * 7 + 3) % 11
def pair(k, seed=0, **more): return dict(w=2.5, h=1.72, sill=0.82, cols=2, rows=2, frame=SASH, pane=PANE, deep=0.12, blind=(0, 0.3, 0, 0.55, 0, 0.8, 0, 0.3, 0, 0, 0.45)[even_(seed + k * 5)], **more)
def twin(k, seed=0): return dict(w=1.24, h=1.72, sill=0.82, cols=4, rows=2, frame=SASH, pane=PANE, deep=0.12, blind=(0, 0.45, 0)[(seed + k) % 3])
def one(w=1.16, h_=1.72, sill=0.82, **more): return dict(w=w, h=h_, sill=sill, cols=1, rows=2, frame=SASH, pane=PANE, deep=0.12, **more)
def door(w=1.9, h_=2.4, **more): return dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=SASH, pane="glass#4a5a62@0.6", deep=0.2, **more)


def at(n, *spots, cut=4.4, edge=0.3):
    """Openings at fixed places along a wall; the wall between is cut into plain panels."""
    row, p = [], 0.0
    def plain(a, z):
        c = max(1, math.ceil((z - a) / cut - 0.1)); return [(a + (z - a) * i / c, a + (z - a) * (i + 1) / c, None) for i in range(c)] if z - a > 0.04 else []
    spots = sorted(spots, key=lambda q: q[0])
    for i, (c, o) in enumerate(spots):
        w = o["w"] / 2; room = min(edge, *( [(spots[i + 1][0] - spots[i + 1][1]["w"] / 2 - c - w) / 2] if i + 1 < len(spots) else [edge]), *([(c - w - spots[i - 1][0] - spots[i - 1][1]["w"] / 2) / 2] if i else [edge]))
        row += plain(p, max(p, c - w - room)); row.append((max(p, c - w - room), min(n, c + w + room), {**o, "at": c})); p = min(n, c + w + room)
    return row + plain(p, n)


sh = Shell(h, L, TOP, RENDER, thick=T, build="studStucco")
FRONTS = []  # every straight wall, for the model seen from far away
def wall(name, a, z, ks, bays, mitre=(1, 1), foot=None, rooms_=True, mats=None):
    f = Facade(kit, name, a, z, *mitre); keep = sh.wall, sh.build; sh.runs.append((f, ks, RENDER, foot)); FRONTS.append((f, ks, foot))
    for n, k in enumerate(ks):
        lo, hi = L[k], LV[k + 1]; row = bays(k, f.length); base = foot if n == 0 and foot is not None else lo; sh.wall, sh.build = (mats or (STONE, RENDER))[min(k, 1)], "limestone" if k == 0 else "studStucco"
        for i, (s0, s1, o) in enumerate(row):
            p = sh.bay(f, k, i, s0, s1, lo, hi, o, False, hi, None, rooms_, i == 0, i == len(row) - 1, base, STONE2 if k == 0 else None); m = f.mesh(p); e0, e1 = f.mitre0 if i == 0 else 0, f.mitre1 if i == len(row) - 1 else 0
            if k == 1: m.sweep([(0, lo - 0.12), (0.07, lo - 0.08), (0.07, lo + 0.1), (0, lo + 0.14)], s0, s1, STONE, e0, e1)
            if o and not o.get("door") and k: c, w, si = o["at"], o["w"] / 2, lo + o["sill"]; m.box((c - w - 0.08, 0, si - 0.12), (c + w + 0.08, 0.06, si), STONE, "y- z-")
    sh.wall, sh.build = keep
    return f


def segs(name, a, z, n, half, spring, rise, k=0, foot=-0.6, mitre=(1, 1), fill=None, ends=0.0, thick=0.5, lo=None, hi=None, mat=STONE, ring=STONE2, back=True, inside=False, build="limestone"):
    """Segmental arches in stone: open, or filled with dark glass."""
    f = Facade(kit, name, a, z, *mitre); lo, hi = L[k] if lo is None else lo, hi or LV[k + 1]; w = (f.length - 2 * ends) / n; FRONTS.append((f, "arches", foot)); made = []
    for i in range(n):
        s0, s1 = (0 if i == 0 else ends + w * i), (f.length if i == n - 1 else ends + w * (i + 1)); c = ends + w * (i + 0.5); arch = Arch(c, half, lo + spring, "seg", rise, n=8); top = lo + spring + rise
        p = f.panel(f"{name}.{k}.{i}", s0, s1, foot, hi, build, thick, k, opening=(c - half, lo, c + half, top - 0.12)); made.append(p); m = f.mesh(p); e0, e1 = f.mitre0 if i == 0 else 0, f.mitre1 if i == n - 1 else 0
        m.pierced(s0, s1, lo, hi, 0, mat, arch, lo); m.reveal(arch, lo, -thick, 0, ring); m.band(Arch(c, half + 0.24, lo + spring, "seg", rise + 0.16, n=8).at(), arch.at(), 0, 0.05, ring)
        if back: f.mesh(p, inside).pierced(s0 + thick * e0, s1 - thick * e1, lo, hi, -thick, WALL if inside else mat, arch, lo, -1)
        if foot < lo - 0.02: m.sweep([(0.05, foot), (0.05, lo + 0.5), (0.0, lo + 0.55)], s0, c - half, STONE2, e0, 0); m.sweep([(0.05, foot), (0.05, lo + 0.5), (0.0, lo + 0.55)], c + half, s1, STONE2, 0, e1); m.upright([(c - half, foot), (c + half, foot), (c + half, lo), (c - half, lo)], 0.0, STONE2)
        if fill:
            m.quad((c - half, -0.3, lo + 0.02), (c + half, -0.3, lo + 0.02), (c + half, 0.07, lo + 0.0), (c - half, 0.07, lo + 0.0), STONE2, (0, 0, 1)); m.upright([(c - half, lo - 0.14), (c + half, lo - 0.14), (c + half, lo), (c - half, lo)], 0.07, STONE2)
            q = f.panel(f"{name}.{k}.{i}w", c - half, c + half, lo, top, "glass", 0.1, k, kind="window", out=-0.3, supports=p.name); g = f.mesh(q); pts = arch.outline(lo); g.face([(u, -0.33, v) for u, v in pts], SASH, (0, 1, 0)); inner = Arch(c, half - 0.07, lo + spring, "seg", rise - 0.03, n=8).at()
            for u0, u1 in ((c - half + 0.07, c - 0.03), (c + 0.03, c + half - 0.07)):
                for z0, z1 in ((lo + 0.55, lo + spring - 0.03),): g.upright([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], -0.325, fill)
            g.face([(u, -0.325, max(v, lo + spring + 0.03)) for u, v in inner], fill, (0, 1, 0)); g.upright([(c - half, lo), (c + half, lo), (c + half, top - 0.02), (c - half, top - 0.02)], -0.34, WALL, -1)
    return made


# ---- The outline, clockwise. Each corner of the building is a pair of narrower bays with a notch.
def ring():
    out = [(-42.8, YB), (-37.8, YB), (-37.8, YR)]
    for c in LONG: out += [(c - BW, YR), (c - BW, YB), (c + BW, YB), (c + BW, YR)]
    out += [(37.8, YR), (37.8, YB), (42.8, YB), (42.8, 26.5), (XB, 26.5), (XB, 16.25), (XS, 16.25), (XS, 8.36)]
    out += [(XB, 8.36), (XB, -2.02), (XR, -2.02), (XR, -3.8), (XB, -3.8), (XB, -14.16), (XR, -14.16), (XR, -16.2), (XB, -16.2), (XB, -26.5), (42.8, -26.5), (42.8, -YB), (37.7, -YB), (37.7, -YR)]
    for c in LONG[5], LONG[4]: out += [(c + BW, -YR), (c + BW, -YB), (c - BW, -YB), (c - BW, -YR)]
    out += [(11.4, -YR), (11.4, -YB), (3.4, -YB), (3.4, -28.4), (-3.4, -28.4), (-3.4, -YB), (-11.4, -YB), (-11.4, -YR)]
    for c in LONG[1], LONG[0]: out += [(c + BW, -YR), (c + BW, -YB), (c - BW, -YB), (c - BW, -YR)]
    out += [(-37.7, -YR), (-37.7, -YB), (-42.8, -YB), (-42.8, -26.5), (-XB, -26.5), (-XB, -16.2), (-XR, -16.2), (-XR, -14.16), (-XB, -14.16), (-XB, -3.8), (-XR, -3.8), (-XR, -2.02), (-XB, -2.02), (-XB, 8.36), (-XS, 8.36), (-XS, 16.25), (-XB, 16.25), (-XB, 26.5), (-42.8, 26.5)]
    return out
RING = ring(); N_ = len(RING); assert area2(RING) < 0
def corner(i):
    a, c, d = RING[i - 1], RING[i], RING[(i + 1) % N_]; return -1 if (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]) > 0 else 1
MITRE = [corner(i) for i in range(N_)]
for i, (a, z) in enumerate(zip(RING, RING[1:] + RING[:1])):
    n = math.dist(a, z); mid = ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2); mt = (MITRE[i], MITRE[(i + 1) % N_]); front = mid[1] < -24.3 and abs(mid[0]) < 37.65
    low = min(land(mid[0] + dx, mid[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)); low = min(low, land(*a), land(*z)); foot = min(-0.5, low - 0.7); name = f"o{i}"; flat = abs(a[1] - z[1]) < 0.01
    def look(k, n_, n=n, mid=mid, i=i, flat=flat, a=a):
        if 10 < n < 10.6: return at(n, (n / 2 - 2.46, pair(k, i)), (n / 2 + 2.46, pair(k, i + 3)))
        if 7.9 < n < 8.1 and flat:  # the bays of the old common room, level 2 at the places of its windows
            c = sorted(abs(a[0] - math.copysign(v, mid[0])) for v in (8.32, 5.22)); return at(n, *[(v, one(1.16, 1.84, 0.61 if k == 1 else 0.82)) for v in c])
        if n > 7.8: return at(n, (n / 2 - 2.0, pair(k, i)), (n / 2 + 2.0, pair(k, i + 1)))
        if 6.7 < n < 6.9: return at(n, (n / 2 - 1.5, pair(k, 4)), (n / 2 + 1.5, pair(k, 6))) if k == 1 else at(n, (n / 2, dict(pair(k, 4), w=3.4)))
        if 4.7 < n < 5.2: return at(n, (n / 2, pair(k, i)))
        if 1.4 < n < 2.1 and (mid[1] > 24.3 and flat or mid[1] < -24.3 and flat or not flat and abs(mid[0]) < XR + 0.1 and abs(mid[0]) > XR - 0.1): return at(n, (n / 2, twin(k, i)), edge=0.2)
        return at(n)
    if front: wall(name, a, z, (1, 2, 3), look, mt); continue
    side = abs(mid[0]) > XS - 0.1 and abs(mid[0]) < XS + 0.1; north = abs(mid[0]) < 0.1 and mid[1] > 24
    if (10 < n < 10.6 or 4.7 < n < 5.2): segs(name, a, z, 3 if n > 10 else 1, 1.25, 2.05, 0.62, 0, foot, mt, DARKPANE, thick=T, back=False); wall(name + "u", a, z, (1, 2, 3), look, mt)
    elif side: wall(name, a, z, (0, 1, 2, 3), lambda k, n_: at(n, (n / 2, door(1.9))) if k == 0 else look(k, n_), mt, foot)
    elif north: wall(name, a, z, (0, 1, 2, 3), lambda k, n_: at(n, (n / 2, door(1.24, 2.4)), edge=0.2) if k == 0 else look(k, n_), mt, foot)
    else: wall(name, a, z, (0, 1, 2, 3), lambda k, n_: at(n) if k == 0 else look(k, n_), mt, foot)

# The arcade under the front: the bays stand on arches, the ground floor keeps back behind them.
for i, (a, z) in enumerate(zip(RING, RING[1:] + RING[:1])):
    n = math.dist(a, z); mid = ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2)
    if mid[1] > -24.5 or abs(mid[0]) > 37.65: continue
    if n > 3: segs(f"ar{i}", a, z, {10: 3, 8: 2, 6: 1}.get(int(n), 1), {10: 1.3, 8: 1.45, 6: 1.9}.get(int(n), 1.15), 2.1, 0.66 if n < 6 or n > 7 else 0.8, 0, -0.6, (MITRE[i], MITRE[(i + 1) % N_]), thick=0.5 if n > 4 else 0.45)
    elif n < 1: wall(f"ar{i}", a, z, (0,), lambda k, n_: at(n), (MITRE[i], MITRE[(i + 1) % N_]), -0.6, rooms_=False)
wall("front", (37.7, -YR), (-37.7, -YR), (0,), lambda k, n: at(n, *[(37.7 - x, dict(pair(0, int(x)), h=2.0, sill=0.7, w=2.3)) for x in (34.6, 26.2, 22.4, 14.2, -14.2, -22.4, -26.2, -34.6)], *[(37.7 - x, door(2.1, 2.5)) for x in (-2.6, 0.0, 2.6)], *[(37.7 - x, door(1.1, 2.3)) for x in (30.4, 18.24, -18.24, -30.4)], *[(37.7 - x, dict(one(2.2, 2.0, 0.7), cols=2)) for x in (7.4, -7.4)]), (-1, -1), -0.5, mats=(STONE, RENDER))

# ---- The court, and the hall that stands in it: aerial photographs show a big square roof there, joined to the front.
PV1, PT, PX = 3.8, 0.35, HALL + 0.35
def courtwall(tag, a, z, spots, doors=(), low=None):
    """`doors` are (place, width, how) on the ground floor; `low` replaces the windows there."""
    def bays(k, n):
        if k: return at(n, *[(c, pair(k, int(c * 3))) for c in spots])
        return at(n, *[(c, pair(k, int(c * 3))) for c in (spots if low is None else low)], *[(c, dict(door(w), **how)) for c, w, how in doors])
    return wall("c" + tag, a, z, (0, 1, 2, 3), bays, (-1, -1), -0.4)
NORTHS = (26.14, 20.34, 14.52, 8.72, 2.9)
courtwall("n", (CX, CY), (-CX, CY), [CX - x for x in (*NORTHS, *[-x for x in NORTHS[::-1]])], [(CX, 2.4, {"open": True})], [CX - x for x in (*NORTHS[:4], *[-x for x in NORTHS[3::-1]])])
courtwall("w", (-CX, CY), (-CX, -CY), [CY - y for y in (8.06, 2.69, -2.69, -8.06)], [(CY, 1.9, {})])
courtwall("e", (CX, -CY), (CX, CY), [CY + y for y in (8.06, 2.69, -2.69, -8.06)], [(CY, 1.9, {})])
wall("csa", (-CX, -CY), (-PX, -CY), (0, 1, 2, 3), lambda k, n: at(n, *[(CX + x, pair(k, int(-x))) for x in (-26.14, -20.34)], *([(CX - 13.08, pair(k, 5))] if k else [(CX - 14.6, pair(k, 3)), (CX - 11.4, door(1.1))])), (-1, 0), -0.4)
wall("csc", (PX, -CY), (CX, -CY), (0, 1, 2, 3), lambda k, n: at(n, *[(x - PX, pair(k, int(x))) for x in (26.14, 20.34)], *([(13.08 - PX, pair(k, 5))] if k else [(14.6 - PX, pair(k, 3)), (11.4 - PX, door(1.1))])), (0, -1), -0.4)
wall("csb", (-PX, -CY), (PX, -CY), (2, 3), lambda k, n: at(n), (0, 0))
OAKBEAM, BOARDS = "lumber#7d5a3a@0.15", "lumber#a07a50@0.15"
for k in (0, 1): segs(f"lob{k}", (-PX, -CY), (PX, -CY), 3, 2.5, (2.35, 1.75)[k], (0.85, 0.75)[k], k, (-0.4, L[1])[k], (0, 0), thick=T, mat=WALL, ring=TRIM, inside=True, build="concrete")
tall = lambda k: dict(w=2.7, h=(3.25, 2.5)[k], sill=(0.45, 0.15)[k], cols=3, rows=2, frame=SASH, pane="clear", deep=0.15)
way = lambda k: dict(door(1.7, 3.0), pane="clear") if k == 0 else tall(k)
for tag, a, z in (("pw", (-PX, -CY), (-PX, PV1)), ("pe", (PX, PV1), (PX, -CY))):
    spots = lambda k, n, tag=tag: at(n, *[(c if tag == "pw" else n - c, o) for c, o in ((7.0, tall(k)), (11.6, way(k)))])
    wall(tag, a, z, (0, 1), spots, (0, 1) if tag == "pw" else (1, 0), -0.4, mats=(STONE, RENDER))
wall("pn", (-PX, PV1), (PX, PV1), (0, 1), lambda k, n: at(n, (3.4, tall(k)), (n / 2, dict(door(2.4, 2.7), open=True) if k == 0 else tall(k)), (n - 3.4, tall(k))), (1, 1), -0.4, mats=(STONE, RENDER))
CW = 1.75  # the covered way from the hall to the north side; it cuts the court in two
for tag, x, a, z in (("kw", -CW, (-CW, PV1), (-CW, CY)), ("ke", CW, (CW, CY), (CW, PV1))): wall(tag, a, z, (0,), lambda k, n, tag=tag: at(n, *[(c if tag == "kw" else n - c, o) for c, o in ((1.9, dict(tall(0), h=2.7)), (4.9, way(0)))]), (0, 0), -0.4)


# ---- Floors. Room floors are planks, the corridor has its own carpet, and every bay has its own two panels.
def sheet(name, x0, y0, x1, y1, z, k, over, under=CEIL, holes=(), shown=False, kind="floor", step=7.4, build="slab", thick=0.3, **more): return pieces(kit, b, name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, thick, build, k, over, under, holes=holes, shown=shown, kind=kind, step=step, **more)
STX = 34.55  # middle of the stairs in the corners
CORES = {"sw": lab.Frame(-STX, -CI, 0), "se": lab.Frame(STX, -CI, 0), "ne": lab.Frame(STX, CI, math.pi)}
def well_(F, k):
    q = well(0, 1.45, L[k], LV[k + 1]); p = [F(u, v) for u in (q[0], q[2]) for v in (q[1], q[3])]; return (min(p_[0] for p_ in p), min(p_[1] for p_ in p), max(p_[0] for p_ in p), max(p_[1] for p_ in p))
def level(k):
    z = LV[k]; att = k == 4; n = "f%d" % k; fl = "lumber#8f7a5a@0.4" if att else PLANK; hc = fl if att else (HALLTILE if k == 0 else HALLCARPET); un = None if k == 0 else CEIL; big = 9.5 if att else 7.4; low = {"thick": 0.5} if k == 0 else {}
    holes = [well_(F, k - 1) for F in CORES.values()] if 0 < k < 4 else []
    for sg, tag in ((1, "n"), (-1, "s")):
        y = lambda p, q: (min(p * sg, q * sg), max(p * sg, q * sg))
        lo, hi = y(CO, YR - 0.02); sheet(f"{n}{tag}o", -XR, lo, XR, hi, z, k, HALLTILE if k == 0 and sg < 0 else fl, un, step=big, **low)
        lo, hi = y(CI, CO); sheet(f"{n}{tag}c", -SO, lo, SO, hi, z, k, hc, un, step=big, **low)
        lo, hi = y(CY + 0.02, CI); sheet(f"{n}{tag}i", -SI, lo, SI, hi, z, k, hc if k == 0 else fl, un, holes, step=big, **low)
        lo, hi = y(YR - 0.02, YB - 0.02)
        for x0, x1 in [(-42.78, -37.72)] + ([(c - BW + 0.02, c + BW - 0.02) for c in LONG] if sg > 0 else [(c - BW + 0.02, c + BW - 0.02) for c in (LONG[0], LONG[1])] + [(-11.38, -3.8), (-3.8, 3.8), (3.8, 11.38)] + [(c - BW + 0.02, c + BW - 0.02) for c in (LONG[4], LONG[5])]) + [(37.72, 42.78)]:
            if k == 0 and sg < 0 and abs(x0 + x1) / 2 < 37: continue
            sheet(f"{n}{tag}b{x0:.0f}", x0, lo, x1, hi, z, k, fl, un if k != 1 or sg > 0 or abs(x0 + x1) / 2 > 37 else SOFFIT, step=big if att else 5.4, shown=k == 1 and sg < 0, **low)
    for sg, tag in ((1, "e"), (-1, "w")):
        x = lambda p, q: (min(p * sg, q * sg), max(p * sg, q * sg))
        lo, hi = x(SO, XR); sheet(f"{n}{tag}o", lo, -CO, hi, CO, z, k, hc if k == 0 else fl, un, step=big, **low)
        lo, hi = x(SI, SO); sheet(f"{n}{tag}c", lo, -CI, hi, CI, z, k, hc, un, step=big, **low)
        lo, hi = x(CX + 0.02, SI); sheet(f"{n}{tag}i", lo, -CY - 0.02, hi, CY + 0.02, z, k, hc if k == 0 else fl, un, step=big, **low)
        lo, hi = x(XR, XB - 0.02)
        for y0, y1 in ((-26.48, -16.22), (-14.14, -3.82), (-2.0, 8.34), (16.27, 26.48)): sheet(f"{n}{tag}b{y0:.0f}", lo, y0, hi, y1, z, k, fl, un, step=big if att else 5.4, **low)
        lo, hi = x(XR, XS - 0.02); sheet(f"{n}{tag}r", lo, 8.34, hi, 16.27, z, k, hc if k == 0 else fl, un, step=big, **low)
for k in range(5): level(k)
sheet("hall", -HALL - 0.1, -CY, HALL + 0.1, PV1 - 0.1, L[0], 0, HALLTILE, None, thick=0.5, step=5.0)
sheet("way", -CW + 0.1, PV1, CW - 0.1, CY, L[0], 0, HALLTILE, None, thick=0.5); sheet("wayroof", -CW - 0.1, PV1, CW + 0.1, CY, L[1] + 0.02, 1, "membrane#b0a797@0.35", CEIL, shown=True, kind="roof")
for F, tag in ((CORES["sw"], "sw"), (CORES["se"], "se"), (CORES["ne"], "ne")):
    for k in range(3): switchback(h, f"st{tag}.{k}", F, 0, 1.45, L[k], L[k + 1], k)
    q = well_(F, 2); c0, c1 = F(-1.6, 1.4), F(-0.05, 1.4); b.rail(f"st{tag}.r", c0, c1, L[3], 3, rail=RAILS)


# ---- The loop. Which pairs of suites open is written down here; all others are only a door in the wall.
S1 = {"s": (-23.25, 23.25), "n": (-23.24, -11.62, 0.0, 11.62, 23.24), "w": (-5.375, 5.375), "e": (-5.375, 5.375), "S": (LONG[0], LONG[1], LONG[4], LONG[5]), "N": LONG, "W": SHORT, "E": SHORT}
SIGN = {"S": -1, "N": 1, "W": 1, "E": -1, "s": 1, "n": -1, "w": -1, "e": 1}  # from building metres to metres along the row
OPEN = {0: {("n", -23.24): "bhsb", ("n", 11.62): "lbbh"},
        1: {("S", LONG[4]): "lbhb", ("S", LONG[0]): "bbsh", ("N", LONG[1]): "hbbl", ("N", LONG[5]): "bsbb", ("E", SHORT[1]): "blbh", ("n", -11.62): "bbhb", ("w", 5.375): "shbb", ("s", 23.25): "bbbl"},
        2: {("S", LONG[1]): "bhbb", ("S", LONG[5]): "lhbb", ("N", LONG[3]): "bbsb", ("N", LONG[0]): "hbbb", ("W", SHORT[1]): "bblh", ("n", 23.24): "bsbh", ("e", -5.375): "hbbb", ("s", -23.25): "lbbs"},
        3: {("S", LONG[4]): "bbhs", ("N", LONG[4]): "lbbb", ("N", LONG[2]): "hbsb", ("W", SHORT[0]): "bhbb", ("E", SHORT[0]): "bbls", ("n", 0.0): "sbhb", ("s", -23.25): "hbbb", ("e", 5.375): "blbb"}}
HALF = {"S": PITCH / 2, "N": PITCH / 2, "W": PITCH / 2, "E": PITCH / 2, "s": 5.81, "n": 5.81, "w": 5.375, "e": 5.375}
DOORAT = 3.62  # suite doors, from the middle of the pair
def suitedoor(leaf, hinge=0, swing=1): return {"wide": 1.1 if leaf == "open" else 0.94, "high": 2.08, "leaf": leaf, "hinge": hinge, "swing": swing, "faces": (1, -1) if leaf == "open" else (-1,)}
def corridorwall(row, k, u0, u1, more=(), clear=()):
    """One side of the corridor. `more` are extra doors in metres along the row, `clear` stretches where the pairs are left out."""
    F = ROW[row]; doors, seen = [], []
    for c in S1[row]:
        u = c * SIGN[row]; hf = HALF[row]
        if u - hf < u0 - 0.1 or u + hf > u1 + 0.1 or any(a - 0.05 < u < z_ + 0.05 for a, z_ in clear): continue
        is_open = (row, c) in OPEN[k]
        if is_open: seen.append((u - hf, u + hf))
        for s_ in (-1, 1): doors.append({"at": u + s_ * DOORAT - u0, **suitedoor("open" if is_open else "shut", 0 if s_ < 0 else 1)})
        if row != "s" or k: doors.append({"at": u - u0, "wide": 0.76, "high": 2.08, "leaf": "shut", "panels": "none", "look": "paint#d3c7ad@0.08", "faces": (-1,)})
    doors += [{**d, "at": d["at"] - u0} for d in more]; seen += [d["room"] for d in more if "room" in d]
    inner = lambda x, y: 1 if any(a - 0.02 < (x - F.x) * F.c + (y - F.y) * F.s < z_ + 0.02 for a, z_ in seen) else 0
    r.wall(f"w{k}{row}{u0:.0f}", F(u0, 0), F(u1, 0), L[k], HI[k], k, doors, left=inner)
gap = lambda at_, wide=1.5, high=2.35, room=None: {"at": at_, "wide": wide, "high": high, "leaf": None, "casing": 0.09, **({"room": room} if room else {})}
def service(at_, leaf="shut", **more): return {"at": at_, "wide": 0.92, "high": 2.08, "leaf": leaf, "panels": "slot", "look": "paint#8c7a62@0.08", "faces": (-1,), **more}
STAIRDOOR = lambda at_, room: {"at": at_, "wide": 1.12, "high": 2.1, "leaf": "open", "panels": "slot", "look": "paint#8c7a62@0.08", "hinge": 1, "swing": 1, "angle": 88, "room": room}
E37 = 37.33
for k in range(4):
    ends = [gap(-E37, room=(-39, -36.4)), gap(E37, room=(36.4, 39))]  # the lounges in the corners
    if k == 0: corridorwall("S", 0, -SO, -12.16, [ends[0], {"at": -14.0, **suitedoor("open"), "room": (-24.3, -12.1)}, {"at": -22.6, **suitedoor("open"), "room": (-24.3, -12.1)}], ((-31, -17),)); corridorwall("S", 0, 12.16, SO, [ends[1], {"at": 14.0, **suitedoor("open"), "room": (12.1, 24.3)}, {"at": 22.6, **suitedoor("open"), "room": (12.1, 24.3)}, service(28.0), service(33.0)], ((17, 31),))
    elif k == 1: corridorwall("S", 1, -SO, -9.39, [ends[0]]); corridorwall("S", 1, 9.39, SO, [ends[1]])
    else: corridorwall("S", k, -SO, SO, [*ends, *[{"at": c, **suitedoor("shut")} for c in (-9.2, -3.1, 3.1, 9.2)]])
    corridorwall("N", k, -SO, SO, [*ends, *([gap(0.0, 1.5, room=(-1, 1))] if k == 0 else [])])
    for row in "WE":
        g = SIGN[row]; corridorwall(row, k, -CO, CO, [gap(-19.03 * g, room=(-20, -15) if g > 0 else (15, 20)), gap(19.03 * g, room=(14.4, 20) if g > 0 else (-20, -14.4)), gap(12.3 * g, 2.0, room=(9.2, 14.4) if g > 0 else (-14.4, -9.2)) if k == 0 else {"at": 11.6 * g, **suitedoor("shut")}])
    sd = [STAIRDOOR(-STX - 0.76, (-36.4, -32.8)), service(-30.9), STAIRDOOR(STX - 0.76, (32.8, 36.4)), service(30.9)]
    if k == 0: corridorwall("s", 0, -SI, -HALL, [sd[0], sd[1], {"at": -11.0, **suitedoor("open"), "room": (-21.4, -8.6)}, {"at": -19.4, **suitedoor("open"), "room": (-21.4, -8.6)}, {"at": -25.0, **suitedoor("shut")}], ((-24, -22),)); corridorwall("s", 0, HALL, SI, [sd[2], sd[3], {"at": 11.0, **suitedoor("open"), "room": (8.6, 21.4)}, {"at": 19.4, **suitedoor("open"), "room": (8.6, 21.4)}, {"at": 25.0, **suitedoor("shut")}], ((22, 24),))
    elif k == 1: corridorwall("s", 1, -SI, -HALL, [sd[0], sd[1], {"at": -13.1, **suitedoor("shut")}]); corridorwall("s", 1, HALL, SI, [sd[2], sd[3], {"at": 13.1, **suitedoor("shut")}])
    else: corridorwall("s", k, -SI, SI, [*sd, *[{"at": c, **suitedoor("shut")} for c in (-14.4, -8.7, -2.9, 2.9, 8.7, 14.4)]])
    corridorwall("n", k, -SI, SI, [STAIRDOOR(-STX + 0.76, (-36.4, -32.8)), service(-30.9), service(30.9), service(34.2), *([gap(0.0, 2.2, room=(-2, 2))] if k == 0 else [])], ((-1, 1),) if k == 0 else ())
    for row in "we":
        if k == 0: corridorwall(row, 0, -CI, CI, [gap(-4.2, 1.6, room=(-11, 11)), gap(4.2, 1.6, room=(-11, 11))], ((-9, 9),))
        else: corridorwall(row, k, -CI, CI)
    for i, (x, y, a) in enumerate(((-12.3, -19.03, 0), (12.3, -19.03, 0), (-36.0, -19.03, 0), (36.0, -19.03, 0), (-37.33, -3.6, math.pi / 2), (37.33, -3.6, math.pi / 2), (-32.2, 19.03, 0), (32.2, 19.03, 0), (-11.6, 19.03, 0), (11.6, 19.03, 0))):
        if k == 0 and i < 2: continue
        r.firedoor(f"fd{k}.{i}", lab.Frame(x, y, a), 0.9, L[k], HI[k], k)


# ---- A pair of suites. u runs along the corridor from the middle of the pair, v from the corridor wall to the windows.
ROOMS = []  # every bedroom that opens: (frame, wall with the bed, wall with the desk, v0, v1, level, state, number, row)
LIVING = []
def suites(row, c, k, states):
    F = ROW[row]; F = lab.Frame(*F(c * SIGN[row], 0), F.angle); z, hi, hf = L[k], HI[k], HALF[row]; outer = row.isupper(); n = f"p{k}{row}{c:.0f}"; long = row in "SN"
    vb = (3.97 if long else 4.02) if outer else 3.55; vf = (7.64 if long else 7.74) if outer else (CI - CY - T if long or row in "sn" else SI - CX - T); bl = BW - T if outer else hf - 0.07; mid = 2.46 if outer else (2.9 if row in "sn" else 2.69)
    W = lambda tag, u0, v0, u1, v1, doors=(), left=1, right=1: r.wall(f"{n}{tag}", F(u0, v0), F(u1, v1), z, hi, k, doors, thick=0.14, left=left, right=right)
    lean = {"wide": 1.0, "high": 2.05, "leaf": "open"}
    W("a", -hf, 0.07, -hf, vb if outer else vf, left=0); W("b", hf, 0.07, hf, vb if outer else vf, right=0)
    W("c", 0, 0.07, 0, vf, [{"at": vb - 0.58 - 0.07, "wide": 0.96, "high": 2.05, "leaf": "open", "hinge": 1, "swing": -1, "angle": 80}])
    W("d", -(bl if outer else hf), vb, bl if outer else hf, vb, [{"at": q + (bl if outer else hf), **lean, "hinge": hi_} for q, hi_ in ((-3.75, 1), (-1.25, 1), (1.25, 0), (3.75, 0))])
    for s_ in (-1, 1):
        W(f"e{s_}", s_ * mid, vb + 0.07, s_ * mid, vf); W(f"f{s_}", s_ * 2.42, 0.07, s_ * 2.42, 1.97)
        W(f"g{s_}", *((0.07, 1.9, 2.35, 1.9) if s_ > 0 else (-2.35, 1.9, -0.07, 1.9)), [{"at": 1.76 if s_ > 0 else 0.52, "wide": 0.92, "high": 2.05, "leaf": "open", "hinge": 1 if s_ > 0 else 0, "swing": -1}])
        A, B = (states[0], states[1]) if s_ < 0 else (states[3], states[2])
        ROOMS.append((F, 0.07 * s_, (mid - 0.07) * s_, vb + 0.07, vf, k, B, len(ROOMS), row)); ROOMS.append((F, bl * s_, (mid + 0.07) * s_, vb + 0.07, vf, k, A, len(ROOMS), row)); LIVING.append((F, s_, hf, vb, k, A + B, len(LIVING), row, c))
for k, some in OPEN.items():
    for (row, c), st in some.items(): suites(row, c, k, st)


# ---- The old common room and its four bedrooms, kept triangle for triangle (common.bin), and what joins it to the corridor.
OLD = json.loads(zlib.decompress((HERE / "common.bin").read_bytes())); Z1 = L[1]
def shape(m, mat, tris, turned=False):
    """Triangles given in building metres, put into a mesh that may belong to a turned wall."""
    pos, nor, out = m._part(mat)
    for t_ in tris:
        a, b_, c = [(p[1], -p[0], p[2]) for p in t_] if turned else t_
        u, v = tuple(b_[j] - a[j] for j in range(3)), tuple(c[j] - a[j] for j in range(3)); n_ = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); l = math.sqrt(sum(q * q for q in n_)) or 1
        e = len(pos); pos.extend((a, b_, c)); nor.extend([tuple(q / l for q in n_)] * 3); out.extend((e, e + 1, e + 2))
def triangles(pts, idx): p = [(pts[i] / 1000, pts[i + 1] / 1000, pts[i + 2] / 1000) for i in range(0, len(pts), 3)]; return [tuple(p[j] for j in idx[i:i + 3]) for i in range(0, len(idx), 3)]
for i, q in enumerate(OLD["panels"]):
    turned = abs(math.cos(q["yaw"])) < 0.5; p = kit.panel(f"old.{i}", "partition", "drywall", tuple(q["center"]), math.pi / 2 if turned else 0.0, 0.0, tuple(q["size"]), 1, opening=q["opening"])
    for mat, pts, idx in q["mesh"]: shape(p.mesh((0, 0, 0), True), mat, triangles(pts, idx), turned)
under = {}
for mat, pts, idx in OLD["loose"]:
    for t_ in triangles(pts, idx):
        x, y = sum(q[0] for q in t_) / 3, sum(q[1] for q in t_) / 3
        if mat.startswith("drywall") and 10.4 < abs(x) < 10.62 and max(q[1] for q in t_) - min(q[1] for q in t_) > 1: continue  # these two walls are real walls now
        under.setdefault((round(x / 1.5), round(y / 1.5), mat), []).append(t_)
for (x, y, mat), some in under.items(): shape(b.on(x * 1.5, y * 1.5, Z1), mat, some)
for x in (-1, 1): r.wall(f"oldside{x}", (x * 10.51, -20.07), (x * 10.51, -24.02), Z1, HI[1], 1)


def under_(x, y, z): return b.on(x, y, z)
def lamp(x, y, z, k, w=0.6, d=1.2, light=True, circuit=None, cd=520, rad=8.5, color="#ffe9cc"):
    """A flat panel of light in the ceiling."""
    m = b.above(x, y, z); t = HI[k] - 0.015; m.face([(x - w / 2, y - d / 2, t), (x + w / 2, y - d / 2, t), (x + w / 2, y + d / 2, t), (x - w / 2, y + d / 2, t)], "paint#fff4e2@0!0.6", (0, 0, -1))
    if light: kit.light((x, y, t - 0.4), color, cd, rad, circuit or f"hall-{k + 1}")


# ---- Roofs. Every roof is a hip over a rectangle; where two overlap the higher one wins, which draws the valleys by itself.
SLOPE = 0.577; OVER = 0.5
def roofs(name, rects, eave, k, over=PINK, back=None, limit=None, soffit=SOFFIT, step=(7.0, 5.2), slope=SLOPE):
    faces = []
    for i, (x0, y0, x1, y1) in enumerate(rects):
        w = min(x1 - x0, y1 - y0) / 2; planes = ((slope, 0, -slope * x0), (-slope, 0, slope * x1), (0, slope, -slope * y0), (0, -slope, slope * y1))
        if x1 - x0 >= y1 - y0: c = (y0 + y1) / 2; polys = (((x0, y0), (x0 + w, c), (x0, y1)), ((x1, y0), (x1, y1), (x1 - w, c)), ((x0, y0), (x1, y0), (x1 - w, c), (x0 + w, c)), ((x0, y1), (x0 + w, c), (x1 - w, c), (x1, y1)))
        else: c = (x0 + x1) / 2; polys = (((x0, y0), (c, y0 + w), (c, y1 - w), (x0, y1)), ((x1, y0), (x1, y1), (c, y1 - w), (c, y0 + w)), ((x0, y0), (x1, y0), (c, y0 + w)), ((x0, y1), (c, y1 - w), (x1, y1)))
        faces += [(i, pl, list(po) if area2(list(po)) > 0 else list(po)[::-1]) for pl, po in zip(planes, polys)]
    tops = [[f[1] for f in faces if f[0] == i] for i in range(len(rects))]; made = []; n = 0
    for i, pl, po in faces:
        left = [po]
        for j, other in enumerate(tops):
            if j == i: continue
            some = []
            for q in left:
                for g in other:  # cut off what lies outside the part where roof j is the higher one
                    a, b_, c = pl[0] - g[0], pl[1] - g[1], g[2] - pl[2]; tie = 1e-6 if j < i else -1e-6
                    if abs(a) + abs(b_) < 1e-9:
                        if c + tie < 0: some.append(q); q = []; break
                        continue
                    out, q = clip(q, -a, -b_, -c), clip(q, a, b_, c)
                    if len(out) > 2 and abs(area2(out)) > 0.02: some.append(out)
                    if len(q) < 3 or abs(area2(q)) < 0.02: q = []; break
            left = some
        for q in left:
            if limit: q = clip(q, *limit)
            if len(q) < 3 or abs(area2(q)) < 0.05: continue
            z = lambda p: eave + pl[0] * p[0] + pl[1] * p[1] + pl[2]
            def edge(p, cell, pl=pl):  # fascia and soffit along the eave
                org, x, y, nn = p.frame; at_ = [tuple(org[a] + x[a] * c[0] + y[a] * c[1] for a in range(3)) for c in cell]; m = p.mesh(None); fl = math.hypot(pl[0], pl[1]); o = (-pl[0] / fl, -pl[1] / fl)
                for u, v in zip(at_, at_[1:] + at_[:1]):
                    if abs(u[2] - eave) < 0.004 and abs(v[2] - eave) < 0.004 and math.dist(u, v) > 0.05:
                        q_ = [(*u[:2], eave + 0.01), (*v[:2], eave + 0.01), (*v[:2], eave - 0.2), (*u[:2], eave - 0.2)]; zero = p.local((0, 0, 0)); way_ = lambda d: tuple(a - c for a, c in zip(p.local(d), zero))
                        m.face([p.local(w) for w in q_], PINKWALL, way_((*o, 0))); w_ = OVER + 0.05; m.face([p.local(w) for w in ((*u[:2], eave - 0.2), (*v[:2], eave - 0.2), (v[0] - o[0] * w_, v[1] - o[1] * w_, eave - 0.2), (u[0] - o[0] * w_, u[1] - o[1] * w_, eave - 0.2))], soffit, way_((0, 0, -1)))
            made += kit.slope(f"{name}.{n}", [(*p, z(p)) for p in q], "trussMetal", k, over, step=step, thickness=0.18, back=back or "lumber#6b533b", each=edge); n += 1
    low = [p for p in made if min(p.frame[0][2] + p.frame[1][2] * c[0] + p.frame[2][2] * c[1] for c in p.cell) < eave + 0.02]
    walls = [q for q in kit.panels if q.kind in ("wall", "column") and q.props["storey"] < k and abs(q.center[2] + q.props["size"][1] / 2 - eave) < 1.0 and q not in made]
    for p in made:  # the sheets along the eave rest on the walls, a sheet higher up on the next one below it
        if p in low:
            org, x, y, _ = p.frame; at_ = [tuple(org[a] + x[a] * c[0] + y[a] * c[1] for a in range(3)) for c in p.cell]; foot = [c for c in at_ if c[2] < eave + 0.02]; mid = [sum(c[a] for c in foot) / len(foot) for a in (0, 1)]
            near = sorted(walls, key=lambda q: math.dist(q.center[:2], mid))[:2]
            if near: p.props["supports"] = ",".join(q.name for q in near)
            continue
        below = [q for q in made if q.center[2] < p.center[2] - 0.05]
        if below: p.props["supports"] = min(below, key=lambda q: math.dist(q.center, p.center)).name
    return made
O_ = OVER; main = [(-XR - O_, CY - O_, XR + O_, YR + O_), (-XR - O_, -YR - O_, XR + O_, -CY + O_), (-XR - O_, -YR - O_, -CX + O_, YR + O_), (CX - O_, -YR - O_, XR + O_, YR + O_)]
main += [(c - BW - O_, 13.5, c + BW + O_, YB + O_) for c in LONG] + [(c - BW - O_, -YB - O_, c + BW + O_, -13.5) for c in (LONG[0], LONG[1], LONG[4], LONG[5])] + [(-11.4 - O_, -YB - O_, 11.4 + O_, -13.5)]
for g in (-1, 1):
    fx = lambda x0, x1: (min(x0 * g, x1 * g), max(x0 * g, x1 * g))
    for y0, y1 in ((-14.16, -3.8), (-2.02, 8.36)): a, c = fx(30.5, XB + O_); main.append((a, y0 - O_, c, y1 + O_))
    a, c = fx(31.0, XS + O_); main.append((a, 8.36 - O_, c, 16.25 + O_))
    for e in (-1, 1): a, c = fx(37.8 - O_, 42.8 + O_); y0, y1 = sorted((14.0 * e, (YB + O_) * e)); main.append((a, y0, c, y1)); a, c = fx(29.5, XB + O_); y0, y1 = sorted((16.2 * e - O_ * e, (26.5 + O_) * e)); main.append((a, y0, c, y1))
EAVE = TOP + 0.2
roofs("roof", main, EAVE, 5)
hall_roof = roofs("hallroof", [(-PX - O_, -CY - 2 * (PX + O_), PX + O_, PV1 + O_)], LV[2] + 0.1, 2, back=BOARDS, limit=(0, -1, CY), step=(4.8, 4.0))

# ---- The tower over the porch: a square shaft, a skirt of roof, and the octagonal lantern.
def tower():
    z0, z1, y0, y1, w = TOP, 17.9, -28.4, -21.6, 3.4; c = [(-w, y1), (w, y1), (w, y0), (-w, y0)]
    for i, (a, z) in enumerate(zip(c, c[1:] + c[:1])): segs(f"tw{i}", a, z, 2, 0.75, 1.35, 0.35, 5, None or z0, (1, 1), DARKPANE, lo=z0 + (0.0), hi=z1, mat=RENDER, ring=STONE, thick=0.35, build="studStucco")
    e, cy, rr = z1, (y0 + y1) / 2, 2.35; o = 0.6; m_ = roofs("skirt", [(-w - o, y0 - o, w + o, y1 + o)], e + 0.12, 6, step=(5, 5))
    base = e + 0.12 + (w + o - rr) * SLOPE - 0.35; top_ = base + 2.35; pts = [(rr / math.cos(math.pi / 8) * math.cos(-math.pi / 8 - math.pi / 4 * i), cy + rr / math.cos(math.pi / 8) * math.sin(-math.pi / 8 - math.pi / 4 * i)) for i in range(8)]
    deck = kit.slab("lantern.deck", -rr, cy - rr, rr, cy + rr, base + 0.02, 0.2, "steelDeck", 6, "membrane#a59c8f@0.3", None, inside=False, supports=",".join(p.name for p in m_[:4]))
    names = []
    for i, (a, z) in enumerate(zip(pts, pts[1:] + pts[:1])):
        names += [p.name for p in segs(f"lant{i}", a, z, 1, 0.56, 1.25, 0.24, 6, None or base, (0.4, 0.4), "glass#6b5a4c@0.6", lo=base + 0.35, hi=top_, mat=PINKWALL, ring="seamMetal#a85d53@0.2", thick=0.2, build="metalSheet")]
    apex = (0, cy, top_ + 1.75); q = [(p[0] * 1.2, cy + (p[1] - cy) * 1.2) for p in pts]
    for i, (a, z) in enumerate(zip(q, q[1:] + q[:1])):
        for p in kit.slope(f"cone.{i}", [(*a, top_), (*z, top_), apex], "trussMetal", 7, PINK, step=(9, 9), thickness=0.12, back=SOFFIT): p.props["supports"] = names[i]
    f = kit.panels[-1].mesh((0, cy, 0)); 
    p = kit.panel("finial", "column", "steelColumn", (0, cy, apex[2] + 0.35), 0, 0, (0.12, 0.9, 0.12), 7, supports=kit.panels[-1].name); p.mesh((0, cy, apex[2] - 0.1)).lathe([(0.12, 0), (0.05, 0.12), (0.03, 0.4), (0.1, 0.52), (0.03, 0.64), (0.0, 0.95)], (0, 0, 0), "steel#8d6a5f@0.2", 6)
    kit.light((0, cy, base + 1.3), "#ffd2a0", 900, 14, "porch"); return apex[2]
APEX = tower()

# ---- The porch: four stone piers, arches between them, a pyramid of the same metal.
PO = (-3.26, 3.48, -33.7, -28.9)
def porch():
    x0, x1, y0, y1 = PO; c = [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]
    for i, (a, z) in enumerate(zip(c, c[1:] + c[:1])): segs(f"po{i}", a, z, 1, (2.6, 1.75)[i % 2], 2.2, 0.7, 0, -0.6, (1, 1), lo=0.17, hi=3.75, thick=0.7)
    roofs("porch", [(x0 - O_, y0 - O_, x1 + O_, y1 + O_)], 3.85, 1, back=BOARDS, step=(4.5, 4.5))
    f = [p for p in kit.panels if p.name.startswith("po2.")][0]; m = f.mesh(None); m.text("SAN JACINTO HALL", (0, 0.351, 3.3 - f.center[2]), 0.3, "paint#4c2a26@0.1", 0.02, right=(-1, 0, 0), fit=5.4, font="serif"); kit.light((0.1, -31.3, 3.2), "#ffdcb0", 1100, 11, "porch"); f = b
porch()
for part in ("dress.py", "outside.py", "occupied.py", "places.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))


def far(m):
    """The silhouette from more than 300 m."""
    def side(f, s0, s1, lo, hi, mat, out=0.0): a, z = f.point(s0, out), f.point(s1, out); m.quad((a[0], a[1], lo), (z[0], z[1], lo), (z[0], z[1], hi), (a[0], a[1], hi), mat, (a[1] - z[1], z[0] - a[0], 0))
    for f, ks, foot in FRONTS:
        n = f.length
        if ks == "arches":
            if f.name[0] == "o": side(f, 0, n, max(foot, -5.9), L[1], STONE); side(f, 0.7, n - 0.7, L[0], L[0] + 2.4, "paint#39444c@0.1", 0.04) if n > 6 else None
            elif f.name.startswith("ar") and n > 6: side(f, 0, n, L[0] + 2.7, L[1], STONE)
            continue
        if f.name[0] in "pk" or f.name.startswith("ar"): continue
        if 0 in ks: side(f, 0, n, max(foot or L[0], -5.9), L[1], STONE)
        if ks[-1] > 0: side(f, 0, n, L[1], TOP + 0.1, RENDER)
        if n > 6 and ks[-1] > 0 and f.name != "csb":
            c = 2 if n < 11 else round(n / 5.8)
            for k in ks:
                if k: [side(f, n * (q + 0.5) / c - 1.25, n * (q + 0.5) / c + 1.25, L[k] + 0.82, L[k] + 2.54, "paint#4c6274@0.1", 0.05) for q in range(c)]
    for corners, over, n in kit.sheets:
        if abs(area2([c[:2] for c in corners])) > 1.5: m.face(corners, over, n)
    for x0, y0, x1, y1, lo, hi, mat in ((-3.4, -28.4, 3.4, -21.6, TOP, 17.9, RENDER), (-2.2, -27.2, 2.2, -22.8, 18.4, APEX - 1.75, PINKWALL)):
        c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
        for a, z in zip(c, c[1:] + c[:1]): m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, (a[1] - z[1], z[0] - a[0], 0))
for p in kit.panels:  # a doorstep up to 0.2 m high must not close the doorway for a body that still stands in front of it
    if p.kind == "wall" and p.props["storey"] == 0 and p.props.get("opening") and -0.65 < p.center[2] + p.props["opening"][1] < 0.35 and p.center[2] + p.props["opening"][1] - 0.2 > p.center[2] - p.props["size"][1] / 2: o = list(p.props["opening"]); o[1] = round(o[1] - 0.2, 4); p.props["opening"] = o
kit.far.append(far)
h.finish()
if "--count" in sys.argv:
    from collections import Counter
    import re
    n = Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name)] += m.triangles
    print(n.most_common(60)); print(Counter(p.kind for p in kit.panels))
