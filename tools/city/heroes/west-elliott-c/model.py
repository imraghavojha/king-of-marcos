"""Elliott Hall C, the low common house between A and B, renovated in 2025. python3 tools/city/heroes/west-elliott-c/model.py

x points uphill to Elliott B, y north to McCoy. One room open to the roof in the middle with a gallery round three sides, a kitchen, a
workshop room. What is surveyed and what is guessed stands in NOTES.md; the ground outside and the occupation are in outside.py."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / "west-kit"))
from fit import *  # noqa: E402,F403
from halls import cells  # noqa: E402

CHAR, SLAT, MOSS, COPPER, SHEET, PLY = "paint#2e3335@0.2", "planks#b98d5c@0.15", "paint#5d6b52@0.15", "steel#b06a43@0.3", "seamMetal#a5705f@0.35", "woodFloor#a9804f@0.15"
G, F1, TOP = 0.05, 3.3, 6.05; RIDGE, FALL = 8.5, 0.194  # the roof's upper face: 8.5 at x 0, falling 0.194 a metre
RING = [(-10.9, -7.1), (-10.9, 6.8), (-7.25, 13.13), (7.25, 13.13), (10.5, 6.3), (10.5, -7.0), (7.25, -13.13), (-7.25, -13.13)]
h = Hall(HERE, Looks(PLASTER, None, None, "paint#4b4a45@0.15", OAK, "paint#3a3d3d@0.2")); kit, b, s = h.kit, h.inside, h.street; f = Fit(h, "elliottC", [G, F1], [F1 - 0.3, TOP]); P = partitions(h); land = terrain(HERE); roofz = lambda x: RIDGE - FALL * abs(x)
XW, XE, YS, YN = -10.55, 10.15, -12.78, 12.78; BAL, NBAL, EGAL = -3.2, 3.4, 7.3; SW, NW = -5.1, 5.1  # inner faces; edges of the gallery; fronts of the two wings


# ---- Shell: buff brick with charcoal frames, glass from floor to roof where the common room is.
def style(e, k, i, n, s0, s1):
    mid = (s0 + s1) / 2; y = -7.1 + mid if e == 0 else 6.3 - mid if e == 4 else None
    if e in (0, 4):
        if k == 0 and i == n // 2: return {**leaf(mid, 1.55, 2.45, reveal=SLAT, deep=0.2), "frame": CHAR}
        if abs(i - n // 2) <= 1 or (k == 0 and abs(i - n // 2) == 2 and y < 0 and e == 4): return dict(w=s1 - s0 - 0.24, h=2.75 if k == 0 else 2.3, sill=0.0 if k == 0 else 0.25, cols=1 if k else 2, rows=2, frame=CHAR, deep=0.2, reveal=SLAT)
        if k == 0 and e == 4 and y < -4: return dict(w=1.2, h=0.6, sill=1.75, cols=2, rows=1, frame=CHAR, reveal=PRECAST)
        return dict(w=1.25, h=1.6, sill=0.85, cols=1, rows=2, frame=CHAR, deep=0.16, reveal=PRECAST, shelf=PRECAST)
    if e in (2, 6):
        if i == n // 2: return {**leaf(mid, 1.55, 2.45, reveal=SLAT, deep=0.2), "frame": CHAR} if k == 0 else dict(w=1.6, h=2.2, sill=0.4, cols=2, rows=2, frame=CHAR, deep=0.2, reveal=SLAT)
        x = -7.25 + mid if e == 2 else 7.25 - mid
        if k == 0 and e == 6 and x > 1: return dict(w=1.2, h=0.6, sill=1.75, cols=2, rows=1, frame=CHAR, reveal=PRECAST)
        return dict(w=1.25, h=1.6, sill=0.85, cols=1, rows=2, frame=CHAR, deep=0.16, reveal=PRECAST, shelf=PRECAST)
    if i in (0, n - 1) or (e == 5 and k == 0): return None
    return dict(w=1.2, h=1.6, sill=0.85, cols=1, rows=2, frame=CHAR, deep=0.16, reveal=PRECAST, shelf=PRECAST)
A = h.block("A", RING, [G, F1], TOP, BUFF, -1.3, style=style, pitch=2.02, thick=0.35, parapet=0, floors=False, rooftop=None, coping=None, plinth=STONE)
for fc in A.facades:  # a charcoal band between the storeys and at the head of the walls
    n = max(1, round(fc.length / 2.02))
    for k, z in ((0, F1), (1, TOP)):
        for i in range(n):
            p = next(q for q in kit.panels if q.name == f"{fc.name}.{k}.{i}"); m = fc.mesh(p); m.box((fc.length * i / n, 0, z - 0.22), (fc.length * (i + 1) / n, 0.05, z - (0.0 if k else 0.02)), CHAR, ("x- " if i else "") + ("x+ " if i < n - 1 else "") + "y-")
walls1 = [p.name for p in kit.panels if p.name.startswith("A.") and ".1." in p.name and p.kind == "wall"]
# What stands between the head of the walls and the roof: glass in both gables, brick at the skewed corners, a strip at the eaves.
for e, fc in enumerate(A.facades):
    at = lambda u: fc.point(u)[0]; n = 4 if e in (2, 6) else max(1, round(fc.length / 3.6))
    for i in range(n):
        u0, u1 = fc.length * i / n, fc.length * (i + 1) / n; z0, z1 = roofz(at(u0)) - 0.2, roofz(at(u1)) - 0.2; hi = max(z0, z1); pts = [(u0, TOP), (u1, TOP), (u1, z1), (u0, z0)]; flat_ = lambda q: [round(v, 4) for a in q for v in (a[0] - (u0 + u1) / 2, a[1] - (TOP + hi) / 2)]
        if e in (2, 6):
            p = fc.panel(f"gable{e}.{i}", u0, u1, TOP, hi, "glass", 0.1, 2, kind="window", outline=flat_(pts), out=-0.15, supports=",".join(q.name for q in kit.panels if q.name.startswith(f"A.e{e}.1.") and q.kind == "wall")); m = fc.mesh(p); q = [(u0 + 0.07, TOP + 0.08), (u1 - 0.07, TOP + 0.08), (u1 - 0.07, z1 - 0.12), (u0 + 0.07, z0 - 0.12)]; m.upright(q, -0.15, "glass#2f3f44@0.05")
            for a, c in zip(pts, pts[1:] + pts[:1]): m.beam((a[0], -0.15, a[1]), (c[0], -0.15, c[1]), 0.16, 0.12, CHAR)
            m.beam(((u0 + u1) / 2, -0.15, TOP), ((u0 + u1) / 2, -0.15, (z0 + z1) / 2), 0.05, 0.08, CHAR)
        else: p = fc.panel(f"eave{e}.{i}", u0, u1, TOP, hi, "brick", 0.35, 2, outline=flat_(pts)); m = fc.mesh(p); m.upright(pts, 0, BUFF if e % 2 else SLAT); fc.mesh(p, True).upright(pts, -0.35, PLASTER, -1)
heads = [p.name for p in kit.panels if p.name.startswith(("gable", "eave"))] + walls1
# Timber frames across the common room and the wings: rafters, a steel tie, a king rod. They carry the roof.
frames = []
for j, y in enumerate((-9.0, -5.1, -1.6, 1.8, 5.1, 9.0)):
    w = 10.45 if abs(y) < 7 else 9.3; p = kit.panel(f"frame{j}", "roof", "woodPost", (0, y, (TOP + 0.25 + RIDGE - 0.2) / 2), 0, 0, (2 * w, RIDGE - 0.45 - TOP, 0.2), 2, supports=",".join(walls1)); frames.append(p.name); m = p.mesh((0, y, 0), True)
    for o in (-1, 1): m.beam((o * w, 0, roofz(w) - 0.42), (0, 0, RIDGE - 0.42), 0.18, 0.34, SLAT.replace("0.15", "0.25")); m.tube((o * w, 0, TOP + 0.2), (0, 0, TOP + 0.52), 0.02, CHAR, 6); m.beam((o * w * 0.5, 0, roofz(w * 0.5) - 0.5), (0, 0, TOP + 0.55), 0.1, 0.12, SLAT.replace("0.15", "0.25"))
    m.tube((0, 0, TOP + 0.45), (0, 0, RIDGE - 0.45), 0.022, CHAR, 6); m.lathe([(0.09, -0.05), (0.09, 0.05)], (0, 0, TOP + 0.52), CHAR, 10)
grown = [(-11.75, -7.4), (-11.75, 7.1), (-7.75, 14.0), (7.75, 14.0), (11.35, 6.6), (11.35, -7.3), (7.75, -14.0), (-7.75, -14.0)]
for tag, side in (("w", [q for q in grown if q[0] < 0]), ("e", [q for q in grown if q[0] > 0])):
    ring = side + [(0, 14.0), (0, -14.0)] if tag == "w" else side + [(0, -14.0), (0, 14.0)]; ring = ring if tag == "w" else ring
    pts = [(x, y, roofz(x)) for x, y in ([(0, -14.0), (-7.75, -14.0), (-11.75, -7.4), (-11.75, 7.1), (-7.75, 14.0), (0, 14.0)] if tag == "w" else [(0, 14.0), (7.75, 14.0), (11.35, 6.6), (11.35, -7.3), (7.75, -14.0), (0, -14.0)])]
    kit.slope(f"roof.{tag}", pts, "trussMetal", 2, SHEET, under=SLAT, step=(3.6, 3.9), thickness=0.18, back=SLAT)
for p in kit.panels:
    if p.name.startswith("roof."): p.props["supports"] = ",".join(frames + heads)
over_ = lambda x, y: min((p for p in kit.panels if p.name.startswith("roof.")), key=lambda p: math.dist(p.center[:2], (x, y)))
for i in range(8): y0, y1 = -14 + 3.5 * i, -14 + 3.5 * (i + 1); R = over_(0.5, (y0 + y1) / 2); R.mesh().beam(R.local((0, y0, RIDGE + 0.03)), R.local((0, y1, RIDGE + 0.03)), 0.36, 0.08, CHAR)
for a, c in zip(grown, grown[1:] + grown[:1]):  # a charcoal fascia round the edge of the roof, with a gutter's depth
    n = max(1, round(math.dist(a, c) / 3.6))
    for i in range(n): q = [(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; mids = [(q[0][0], q[0][1])] + ([(0, a[1])] if q[0][0] * q[1][0] < 0 else []) + [(q[1][0], q[1][1])]; R = over_((q[0][0] + q[1][0]) / 2 * 0.93, (q[0][1] + q[1][1]) / 2 * 0.93); M = R.mesh(); [M.beam(R.local((*u, roofz(u[0]) - 0.1)), R.local((*v, roofz(v[0]) - 0.1)), 0.08, 0.3, CHAR) for u, v in zip(mids, mids[1:])]

# ---- Floors. The gallery runs along the south wing, over the uphill door and along the north wing.
STAIR = (-5.5, 5.25); W2 = well(*STAIR, G, F1, (0, 1)); VOID = [(-11.2, BAL, EGAL, NBAL), (-11.2, SW, -3.3, BAL), W2]
CONCF = "concrete#b9b1a1@0.15"; PARTS = [clip(RING, *q) for q in ((-12, -14, -1.4, SW), (-1.4, -14, 1.4, SW), (1.4, -14, 12, SW), (-12, SW, 12, NW), (-12, NW, 1.4, 14), (1.4, NW, 12, 14))]
floor0 = lambda x, y: VINYL if y < SW and x < -1.4 else "tileFloor#8f9a94@0.15" if y < SW and x > 1.4 else "carpet#5a6a5c@0.25" if y > NW and x > 1.4 else CONCF
plate(h, "f0", [c for q in PARTS for c in cells(q, 4.6)], G, 0.4, "slab", 0, floor0, None); plate(h, "f1", [c for q in (clip(RING, -12, -14, 12, SW), clip(RING, -12, SW, 12, 14)) for c in cells(q, 4.6, VOID)], F1, 0.3, "slab", 1, lambda x, y: "carpet#566160@0.25" if y < SW else PLY, "paint#e4dfd3@0.12", VOID)
for x, y in ((-3.3, BAL + 0.1), (0.4, BAL + 0.1), (3.9, BAL + 0.1), (EGAL + 0.1, BAL + 0.1), (EGAL + 0.1, NBAL - 0.1), (3.9, NBAL - 0.1), (0.4, NBAL - 0.1), (-3.3, NBAL - 0.1), (-7.6, NBAL - 0.1)): column(h, f"post{x}.{y > 0}", x, y, G, F1 - 0.3, 0, 0.07, CHAR)
grail = lambda n_, a, c, z=F1: lab.glass_rail(h, "rail_" + n_, (*a, z), (*c, z)); grail("gs", (-3.25, BAL), (EGAL, BAL)); grail("ge", (EGAL, BAL), (EGAL, NBAL)); grail("gn", (EGAL, NBAL), (-10.5, NBAL))
def edge(a, c, n_):  # the oak face of the gallery's floor
    k = max(1, round(math.dist(a, c) / 3.5))
    for i in range(k): p, q = [(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (i / k, (i + 1) / k)]; m = b.on((p[0] + q[0]) / 2 + n_[0] * -0.5, (p[1] + q[1]) / 2 + n_[1] * -0.5, F1); m.quad((*[p[j] + n_[j] * 0.02 for j in (0, 1)], F1 - 0.36), (*[q[j] + n_[j] * 0.02 for j in (0, 1)], F1 - 0.36), (*[q[j] + n_[j] * 0.02 for j in (0, 1)], F1 + 0.04), (*[p[j] + n_[j] * 0.02 for j in (0, 1)], F1 + 0.04), SLAT, (*n_, 0))
edge((-3.3, BAL), (EGAL, BAL), (0, 1)); edge((EGAL, BAL), (EGAL, NBAL), (-1, 0)); edge((EGAL, NBAL), (-10.55, NBAL), (0, -1)); edge((-3.3, SW), (-3.3, BAL), (-1, 0)); edge((-10.55, SW), (-3.3, SW), (0, 1)); edge((W2[0], W2[1]), (W2[0], W2[3]), (1, 0)); edge((W2[2], W2[1]), (W2[2], W2[3]), (-1, 0)); edge((W2[0], W2[3]), (W2[2], W2[3]), (0, -1))  # the last four: the floor's edge over the kitchen wall and round the north stair
# Up: an open oak flight along the kitchen's front, a closed one in the north wing.
s.steps((-8.35, -4.2, G), (-3.3, -4.2, F1), 1.5, 19, "woodFloor#a9804f@0.15", riser=CHAR); lab.glass_rail(h, "flight", (-8.3, -3.4, G + 0.1), (-3.4, -3.4, F1), storey=0, supports=",".join(p.name for p in kit.panels if p.kind == "stair"))
stair(h, "north", *STAIR, G, F1, 0, (0, 1), tread="woodFloor#a9804f@0.15", side="paint#3a3d3d@0.2"); grail("nw", (-7.08, 5.3), (-7.08, W2[3])); grail("ne", (-3.92, W2[3]), (-3.92, 5.3)); grail("nn", (-7.08, W2[3] + 0.05), (-3.92, W2[3] + 0.05)); grail("nf", (-5.47, 5.2), (-3.95, 5.2))

exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec")); exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
