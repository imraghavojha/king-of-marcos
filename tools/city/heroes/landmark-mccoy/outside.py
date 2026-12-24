# Everything on the ground round the building: steps, the dock, the footbridge, beds. Runs inside model.py.
import random

LOWWALL = "brickTan#c2b08e@0.3"; CAPS = STONE


def low_wall(points, z0, top, thick=0.42):
    """Low brick walls with a stone cap, level."""
    for p, q in zip(points, points[1:]):
        n = max(1, round(math.dist(p, q) / 3.4))
        for i in range(n): u, v = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (i / n, (i + 1) / n)]; s.sloped_wall(u, v, z0, top, top, thick, LOWWALL, CAPS)


def steps_to(door_, way, top, out, wide, name=None, cheeks=LOWWALL):
    """A landing in front of a door and steps down to wherever the ground is. `way` points away from the door."""
    n_ = (-way[1], way[0]); a = [(door_[0] + n_[0] * o * wide / 2 + way[0] * v, door_[1] + n_[1] * o * wide / 2 + way[1] * v) for o, v in ((-1, 0), (1, 0), (1, out), (-1, out))]
    slab4(kit, b, s.name("landing"), a, top, max(top - min(land(*a[2]), land(*a[3])) + 0.6, 0.5), "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
    head = (door_[0] + way[0] * out, door_[1] + way[1] * out); n = 1
    while n < 30:
        r_ = max(0.32 * (n - 1), 0.24 * n) if n > 1 else 0.0; foot = (head[0] + way[0] * r_, head[1] + way[1] * r_); drop = top - land(*foot)
        if drop / n <= 0.172: break
        n += 1
    if n > 1: s.steps((*foot, land(*foot)), (*head, top), wide, n, WALK, cheeks=cheeks if n > 3 else None)
    return foot


# The main steps, between low walls, up to the terrace under the canopy.
PZ = L[1] - 0.02; MX0, MX1 = 21.2, 31.8; fz = min(land(x, 27.9) for x in (22, 26.5, 31)) - 0.02
s.steps((26.5, 27.72, fz), (26.5, 22.6, PZ), MX1 - MX0, 17, STONE, nosing="paint#5b544b@0.2", deep=0.6)
for x0, x1 in ((RX0, MX0 - 0.2), (MX1 + 0.2, RX1)):  # stepped plant boxes on both sides of the steps
    for y0, y1, z in ((22.62, 25.2, PZ + 0.35), (25.2, 27.7, PZ - 0.75)):
        c = ((x0 + x1) / 2, (y0 + y1) / 2); g_ = min(land(x, y) for x in (x0, x1) for y in (y0, y1)); s.planter(x0, y0, x1, y1, g_ - 0.2, z - g_ + 0.2, LOWWALL, CAPS, seed=int(x0 + y0))
low_wall([(RX0 + 0.2, YF + 0.1), (RX0 + 0.2, 22.6)], -0.6, PZ + 0.5); low_wall([(RX1 - 0.2, YF + 0.1), (RX1 - 0.2, 22.6)], -0.6, PZ + 0.5)
walk_ = [(19.6, 27.7), (33.4, 27.7), (37.6, 26.0), (38.6, 28.6), (33.4, 30.6), (19.6, 30.6)]
for i, q in enumerate(([walk_[0], (26.5, 27.7), (26.5, 30.6), walk_[5]], [(26.5, 27.7), walk_[1], walk_[4], (26.5, 30.6)], [walk_[1], walk_[2], walk_[3], walk_[4]])): z = max(land(*p) for p in q) * 0.5 + sum(land(*p) for p in q) / 8 + 0.04; slab4(kit, b, f"walk{i}", q, fz + 0.03 if i < 2 else z, 0.7, "slab", 0, WALK, None, WALK, inside=False); b.floors.pop()
# The other doors.
steps_to((12.5, YF), (0, 1), 0.08, 1.5, 2.8)
d_ = ((BAY[2][0] - BAY[1][0]), (BAY[2][1] - BAY[1][1])); l_ = math.hypot(*d_); d_ = (d_[0] / l_, d_[1] / l_); steps_to((BAY[1][0] + d_[0] * 1.35, BAY[1][1] + d_[1] * 1.35), (-d_[1], d_[0]), 0.08, 1.4, 2.4)
steps_to((X0, -12.28), (-1, 0), L[0] - 0.02, 1.5, 1.8)
s.ramp((-39.2, -16.7, land(-39.2, -16.7) + 0.02), (-31.2, -16.7, L[0] - 0.02), 4.6, "concreteWorn#a7a297@0.5", deep=1.2)
steps_to((14.0, YB), (0, -1), PZ, 1.5, 2.8); steps_to((X1, -14.4), (1, 0), PZ, 1.3, 2.8)
t_ = S2(0, 4.35); steps_to(t_, S2.way(0, 1)[:2], PZ, 1.5, 2.6)

# The footbridge from the upper hill to level 3: a deck on two round piers, with pipe rails.
B0, B1 = (X1 - 0.02, -19.62, L[2] - 0.02), (41.4, -26.3, 7.24); bl = math.dist(B0[:2], B1[:2]); bd = ((B1[0] - B0[0]) / bl, (B1[1] - B0[1]) / bl); bn = (-bd[1], bd[0])
def onb(t, o=0.0): return (B0[0] + bd[0] * bl * t + bn[0] * o, B0[1] + bd[1] * bl * t + bn[1] * o, B0[2] + (B1[2] - B0[2]) * t)
bp = []
for i, t in enumerate((0.3, 0.68)): x, y, z = onb(t); zt = z - 0.55; p = kit.panel(f"bridge.p{i}", "column", "concrete", (x, y, zt / 2), math.atan2(bd[1], bd[0]), 0, (0.6, zt, 1.8), 0); p.mesh(None).box((-0.3, -0.9, -zt / 2), (0.3, 0.9, zt / 2), STONE, "z- z+"); bp.append(p.name)
for i in range(3):
    t0, t1 = i / 3, (i + 1) / 3; c = onb((t0 + t1) / 2); run_ = bl / 3; rise_ = (B1[2] - B0[2]) / 3
    p = kit.panel(f"bridge.{i}", "floor", "slab", (c[0], c[1], c[2] - 0.2), math.atan2(-bd[1], -bd[0]) - math.pi / 2 + math.pi, -math.atan2(rise_, run_), (2.8, math.hypot(run_, rise_), 0.4), 1, supports=",".join(bp)); m = p.mesh(None); m.box((-1.4, -run_ / 2, -0.4), (1.4, run_ / 2, 0.2), STONE, "z+" + ("" if i == 0 else " y+") + ("" if i == 2 else " y-")); m.face([(-1.4, -run_ / 2, 0.2), (1.4, -run_ / 2, 0.2), (1.4, run_ / 2, 0.2), (-1.4, run_ / 2, 0.2)], WALK, (0, 0, 1))
    for o in (-1.3, 1.3):
        a, z_ = onb(t0, o), onb(t1, o); mid = tuple((a[j] + z_[j]) / 2 for j in range(3)); q = kit.panel(f"bridge.r{i}{o > 0:d}", "rail", "railing", (mid[0], mid[1], mid[2] + 0.55), math.atan2(bd[1], bd[0]), 0, (run_, 1.1, 0.06), 1, supports=p.name); mm = q.mesh(None); n = 14
        for j in range(n + 1): x = -run_ / 2 + run_ * j / n; zz = (j / n - 0.5) * rise_; mm.box((x - 0.011, -0.011, -0.55 + zz), (x + 0.011, 0.011, 0.5 + zz), BRONZE, "z- z+")
        for hh in (0.5, -0.45): mm.beam((-run_ / 2, 0, hh - rise_ / 2), (run_ / 2, 0, hh + rise_ / 2), 0.05, 0.05, BRONZE)


# Beds along the walls. They also cover the strip where the hill was cut for the lowest storey.
def beds(a, z, wide, step=3.2, lift=0.06):
    n = max(1, round(math.dist(a, z) / step)); l = math.dist(a, z); o = (-(z[1] - a[1]) / l, (z[0] - a[0]) / l)
    for i in range(n):
        p, q = [(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; far_ = [(v[0] + o[0] * wide, v[1] + o[1] * wide) for v in (p, q)]; top = sum(land(*v) for v in far_) / 2 + lift
        slab4(kit, b, s.name("bed"), [p, q, far_[1], far_[0]], top, 0.6, "slab", 0, MULCH, None, STONE, inside=False); b.floors.pop()
beds((X0, YN), (NX + 1.2, YN), 1.3); beds((NX, YN), (NX, YF + 1.2), 1.2); beds((NX, YF), (11.0, YF), 1.3); beds((14.0, YF), (RX0, YF), 1.3)
beds((X0, 7.6), (X0, YN), 1.3); beds((BAY[3][0], BAY[3][1]), (BAY[5][0] - 0.5, BAY[5][1] + 0.8), 1.2); beds((BAY[2]), (BAY[3]), 1.1, 4); beds((BAY[0][0], BAY[0][1]), BAY[1], 1.2, 5); beds((TX0, YB), (X0, YB), 1.3); beds((X0, -11.2), (X0, WY0), 1.3); beds((X0, YB), (X0, -19.1), 1.3)
