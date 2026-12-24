# The two tiered lecture halls. Runs inside model.py after the floors. A tier rises 0.34 m, so you can walk up the rows anywhere.
TIER, FACE, SEATF, SEATB = "carpet#4b4f56@0.15", "paint#6b655c@0.1", "canvas#7a2a30@0.1", "paint#2b2c2f@0.1"
def tier(name, corners, z, k, holder, over=TIER, front=None, drop=0.34):
    p = slab4(kit, b, name, corners, z, 0.3, "slab", k, over, "paint#55504a@0.2", None, supports=holder); m = p.mesh((0, 0, 0), True)
    if front: a, c = front; mid = [sum(q[i] for q in corners) / len(corners) for i in (0, 1)]; n = ((a[0] + c[0]) / 2 - mid[0], (a[1] + c[1]) / 2 - mid[1], 0); m.quad((*a, z - drop), (*c, z - drop), (*c, z), (*a, z), FACE, n)
    return p


# Hall 1, sunk into the hill: you come in at the top on level 2 and look down to a stage on level 1.
HX, HY0, HY1 = RAKE, GN + 0.1, YN - 0.42; NR = 13; HD = 0.95; HR = (L[1] - L[0]) / NR
for i, y in enumerate((HY0 + 0.15, (HY0 + HY1) / 2 - 2.4, (HY0 + HY1) / 2 + 2.4, HY1 - 0.15)):  # four stepped concrete walls carry the seats
    for j in range(4):
        x0, x1 = HX - NR * HD * (j + 1) / 4, HX - NR * HD * j / 4; ztop = L[1] - HR * math.ceil(NR * (j + 1) / 4) - 0.3
        if ztop - L[0] < 0.3: continue
        p = kit.panel(f"rake.{i}.{j}", "wall", "concrete", ((x0 + x1) / 2, y, (L[0] - 0.3 + ztop) / 2), 0, 0, (x1 - x0, ztop - L[0] + 0.3, 0.25), 0); p.mesh((0, 0, 0), True).box((x0, y - 0.125, L[0]), (x1, y + 0.125, ztop), RAW, "z-")
HROW = []
for r in range(1, NR + 1):
    x1 = HX - HD * (r - 1); x0 = x1 - HD; z = L[1] - HR * r
    if r == NR: break  # the last one is the stage floor itself
    HROW.append((x0, x1, z)); j = min(3, int((r - 0.5) / NR * 4)); j = min(j, 2)
    for i, (y0, y1) in enumerate(((HY0, (HY0 + HY1) / 2 - 2.4), ((HY0 + HY1) / 2 - 2.4, (HY0 + HY1) / 2 + 2.4), ((HY0 + HY1) / 2 + 2.4, HY1))):
        tier(f"seata.{r}.{i}", [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, 1, f"rake.{i}.{j},rake.{i + 1}.{j}", front=((x0, y0), (x0, y1)), drop=HR)

# Hall 2, the round one behind the curved wall: seats in rings, the stage inside, the top row level with floor 5.
HR2 = (L[4] - L[3]) / ROWS; TA0, TA1 = math.asin((HB1 - CC[1]) / REAR), math.asin((HB0 - CC[1]) / REAR); NS = 4
def angle(y, r): return math.asin(max(-1, min(1, (y - CC[1]) / r)))
SPOKES = [TA0 + (TA1 - TA0) * i / NS for i in range(NS + 1)]
from kit import clip as clip2  # noqa: E402
def inroom(pts): return clip2(clip2(clip2(list(pts), 0, 1, HB1 - 0.02), 0, -1, -HB0 - 0.02), -1, 0, -(RX0 + 0.1))
PROPS = []  # round posts of steel carry the rings, two to a spoke
for i, t in enumerate(SPOKES):
    for j, r in enumerate((9.0, 12.4, 15.6)):
        x, y = ray(t, r); y = min(max(y, HB0 + 0.25), HB1 - 0.25); q = min(int((r - FAN) / DEEP), ROWS - 1); ztop = L[3] + HR2 * q - 0.3
        p = kit.panel(f"prop.{i}.{j}", "column", "steelColumn", (x, y, (L[3] + ztop) / 2), 0, 0, (0.2, ztop - L[3], 0.2), 3); p.mesh((x, y, L[3]), True).tube((0, 0, 0), (0, 0, ztop - L[3]), 0.09, DARKSTEEL, 8, caps=False); PROPS.append((x, y, r, p.name))
for r in range(1, ROWS):
    r0, r1 = FAN + DEEP * r, FAN + DEEP * (r + 1); z = L[3] + HR2 * r
    n = 2 if r < 5 else 4
    for i in range(n):
        t0, t1 = [TA0 + (TA1 - TA0) * v for v in (i / n, (i + 1) / n)]; e = math.cos((t0 - t1) / 2); quad = inroom([ray(t0, r0), ray(t0, r1), ray(t1, r1), ray(t1, r0)])
        if len(quad) < 3 or abs(area2(quad)) < 0.1: continue
        c = ray((t0 + t1) / 2, (r0 + r1) / 2); near = sorted(PROPS, key=lambda q: math.dist(q[:2], c) + 2.5 * abs(q[2] - (r0 + r1) / 2 * 1.0) * 0.4)[:2]
        f_ = [q for q in quad if abs(math.dist(q, CC) - r0) < 0.12]; tier(f"seatb.{r}.{i}", quad, z, 4, ",".join(q[3] for q in near), front=(f_[0], f_[-1]) if len(f_) > 1 else None, drop=HR2)
# The landing behind the top row, along the ribbon of glass, one floor above the passage under the seats.
for i in range(NARC):
    t0, t1 = ANG[i], ANG[i + 1]; quad = clip2(clip2([ray(t0, REAR), ray(t0, CR - 0.05), ray(t1, CR - 0.05), ray(t1, REAR)], 0, 1, HB1), 0, -1, -HB0)
    if len(quad) > 2 and abs(area2(quad)) > 0.1: slab4(kit, b, f"rear.{i}", quad, L[4], 0.3, "slab", 4, FLOORS[4], CEIL, None)
# Side walls of the round hall on both its floors, and the wall behind the stage.
for k in (3, 4):
    for tag, y, x1 in (("n", HB1, 36.0 if k == 4 else 33.6), ("s", HB0, 36.9 if k == 4 else 34.4)):
        b.partition(f"rnd{k}{tag}", (RX0 + 0.1, y), (x1 - (2.0 if k == 4 else 0), y), L[k], LV[k + 1] - (0 if k == 3 else 0.3), k, [dict(at=3.0, wide=1.5, high=2.2, leaf="open", panels="half", casing=0.07, knob=False)] if k == 3 else [], thick=0.18)
    b.partition(f"rnd{k}w", (RX0, HB0), (RX0, HB1), L[k], LV[k + 1] - (0 if k == 3 else 0.3), k, [dict(at=4.4, wide=1.5, high=2.2, leaf="open", panels="half", casing=0.07, knob=False)] if k == 3 else [], thick=0.18)
pts = [ray(TA0 + (TA1 - TA0) * i / 6, FAN + DEEP * 7.6) for i in range(7)]  # the low room under the rings is shut off where you could not stand
for i, (p, q) in enumerate(zip(pts, pts[1:])): b.partition(f"rnd.under{i}", p, q, L[3], L[3] + HR2 * 7 - 0.3, 3, [], thick=0.14)
