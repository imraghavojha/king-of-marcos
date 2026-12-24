# The stepped promenade from the hill toward the library, between this house and the student centre. Runs inside outside.py.
# The student centre has already built four round beds in it and the round lamp bed at its foot, on a platform 4.06 m above our floor;
# this lays the ground between them. Heights follow the survey: from 9.6 down to 4.04 above this house (13 down to 7.5 over the sea).
PAVES, EDGEBRICK = ("concrete#c6b79c@0.4", "concrete#bfae92@0.45"), "brickRed#94604a@0.4"; FOOT = 4.04; WIDE = 10.0
LINE = [(52.5, 69.0, 9.62), (43.6, 45.0, 7.55), (43.6, 31.0, 7.0), (40.6, 19.0, 6.72), (35.6, 12.0, 6.12), (26.6, -4.4, 5.5), (22.0, -21.0, 4.35), (18.3, -29.4, FOOT)]
GROUPS = [(0, 5.0, 4, 1), (0, 12.8, 4, 1), (0, 20.6, 4, 1), (3, 3.8, 4, 1), (5, 5.6, 6, 1)]  # leg, metres from its upper end, risers, side of the ramp (1: toward this house)
RISE = 0.14; rings = []; run = []; n_way = 0
def flush():
    global run, n_way
    if len(run) > 1: rings.extend(way(h, f"prom{n_way}", land, run, WIDE, PAVES, EDGEBRICK, EDGEBRICK)); n_way += 1
    run = []
for leg, (a, c) in enumerate(zip(LINE, LINE[1:])):
    l = math.dist(a[:2], c[:2]); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); right = (d[1], -d[0]); here = lambda t, o=0.0: (a[0] + d[0] * t + right[0] * o, a[1] + d[1] * t + right[1] * o); height = lambda t: a[2] + (c[2] - a[2]) * t / l; run.append(a)
    for g_, t, k, sd in GROUPS:
        if g_ != leg: continue
        drop = k * RISE; zone = max(4.4, drop * 7.4); t0, t1 = t - zone / 2, t + zone / 2; hi_, lo_ = height(t) + drop / 2, height(t) - drop / 2; run.append((*here(t0), hi_)); flush(); going = (k - 1) * 0.36; m0, m1 = t - going / 2, t + going / 2; off = -sd * 1.5; span = 6.9
        for u0, u1, z in ((t0, m0, hi_), (m1, t1, lo_)):
            if u1 - u0 > 0.05: rings.extend(way(h, f"land{len(rings)}", land, [(*here(u0, off), z), (*here(u1, off), z)], span, PAVES, None, None))
        s.steps((*here(m1, off), lo_), (*here(m0, off), hi_), span, k, PAVES[1]); rings.append(([here(m0, off - span / 2), here(m1, off - span / 2), here(m1, off + span / 2), here(m0, off + span / 2)], lo_ - 0.25))
        rings.extend(way(h, f"strip{len(rings)}", land, [(*here(t0, sd * 3.5), hi_), (*here(t1, sd * 3.5), lo_)], 3.0, ("concrete#b5a68b@0.45",), None, None))
        s.pipe_rail((*here(m0 - 0.3, sd * 1.92), hi_), (*here(m1 + 0.3, sd * 1.92), lo_)); run = [(*here(t1), lo_)]
run.append(LINE[-1]); flush()
# The level at its foot, up against the student centre's platform, and the stair down to this house.
TERRACE = [(22.9, -30.6), (13.7, -27.2), (6.0, -30.6), (4.6, -36.45), (9.72, -35.3), (10.4, -38.0), (22.95, -35.05)]
for i, q in enumerate(([TERRACE[0], TERRACE[1], (10.0, -28.83), TERRACE[4], TERRACE[5], TERRACE[6]], [(10.0, -28.83), TERRACE[2], TERRACE[3], TERRACE[4]])): level_slab(h, f"terrace{i}", q, FOOT, PAVES[i], land, border=STONE); rings.append((q, FOOT - 0.4))
for i, (a, c) in enumerate(((TERRACE[2], TERRACE[3]),)): s.sloped_wall(a, c, 0.6, FOOT + 0.45, FOOT + 0.45, 0.36, STONE, CAP, build="limestone")
nx, ny = -0.404, 0.915; mx, my = 9.85, -28.9; way_down(s, land, (mx, my), (nx, ny), 3.6, FOOT, always="steps", over=PAVES[1], cheeks=STONE)
for a, c in (((13.7, -27.2), (mx + 0.915 * 1.98, my + 0.404 * 1.98)), ((mx - 0.915 * 1.98, my - 0.404 * 1.98), (6.0, -30.6))): s.sloped_wall(a, c, 0.6, FOOT + 0.45, FOOT + 0.45, 0.36, STONE, CAP, build="limestone")
# Angular beds along both sides: skewed corners, none like the next. They stand round the trees that grow there.
BEDS = [("e0", [(58.4, 66.0), (52.4, 50.8), (56.6, 47.6), (61.0, 59.0)]), ("e1", [(50.2, 46.4), (49.6, 34.6), (55.8, 33.2), (55.4, 43.8)]), ("e2", [(49.3, 31.6), (47.2, 21.6), (52.4, 25.4)]), ("w0", [(38.0, 46.4), (37.8, 34.6), (32.6, 32.4), (33.8, 42.2)]), ("w1", [(37.7, 32.2), (35.0, 20.6), (31.0, 24.8), (32.2, 30.6)]), ("w2", [(31.4, 17.0), (26.2, 7.2), (24.0, 11.4), (27.4, 18.6)]),
        ("e3", [(38.4, 1.6), (34.2, -7.6), (37.9, -9.8), (41.6, -1.4)]), ("e4", [(32.6, -11.2), (28.4, -20.4), (31.2, -26.0), (36.2, -14.6)]), ("w3", [(47.4, 71.0), (42.4, 57.6), (38.6, 58.8), (42.0, 70.4)])]
for i, (n_, ring) in enumerate(BEDS): angular_bed(h, f"bed.{n_}", ring, land, 0.42, seed=70 + i)
def by(leg, t, o):
    """A point t metres down a leg of the line and o metres toward this house."""
    a, c = LINE[leg], LINE[leg + 1]; l = math.dist(a[:2], c[:2]); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); return a[0] + d[0] * t + d[1] * o, a[1] + d[1] * t - d[0] * o
for leg, t, o in ((0, 8.9, -4.6), (0, 24.0, 4.5), (1, 13.0, -4.4), (3, 0.2, 4.4), (4, 17.0, -4.5), (5, 10.4, -4.4), (6, 3.0, 4.4)): q = by(leg, t, o); s.lamp(*q, nearest_way(*q), base=0.0, circuit="promenade")
s.lamp(5.6, -34.9, FOOT, base=0.0, circuit="promenade")
for (x, y), turn in ((by(1, 6.0, 4.3), math.pi / 2), (by(1, 8.0, -4.3), -math.pi / 2), (by(5, 13.0, 4.2), math.pi / 2 - 0.27), ((6.6, -32.4), 1.34)): s.bench(x, y, nearest_way(x, y), turn)
for x, y in (by(1, 2.0, 4.4), by(4, 4.0, 4.4), (13.9, -28.6)): s.bin(x, y, nearest_way(x, y))
# Where the ground falls away under the west edge, a low wall holds the paving and gives a seat; it stops at every flight.
for leg, t0, t1 in ((4, 8.0, 18.4), (5, 1.0, 2.7), (5, 8.8, 17.0), (6, 0.4, 8.6)):
    n = max(1, round((t1 - t0) / 2.8))
    for i in range(n): a, c = by(leg, t0 + (t1 - t0) * i / n, 5.12), by(leg, t0 + (t1 - t0) * (i + 1) / n, 5.12); za, zc = [nearest_way(*by(leg, t0 + (t1 - t0) * j / n, 4.7)) + 0.44 for j in (i, i + 1)]; s.sloped_wall(a, c, 0.6, za, zc, 0.34, STONE, CAP, build="limestone")
