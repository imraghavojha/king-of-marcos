
# The silhouette from more than 300 m, and the places. Runs inside model.py, last.
def far(m):
    def side(a, z, lo, hi, mat):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); m.quad((*a, lo), (*z, lo), (*z, hi), (*a, hi), mat, n); return n
    ring = [Q[i] for i in (4, 3, 2, 1, 0, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 8, 7, 6, 5)]
    for i, (a, z) in enumerate(zip(ring, ring[1:] + ring[:1])):
        tower_ = 2 <= i <= 10; lo = B_ if a == Q[5] else -8.0; n = side(a, z, C_ - 0.4 if a == Q[5] else lo, TT if tower_ else TOP + PAR, BRICK); l = math.dist(a, z)
        if l > 7 and not tower_:
            k = max(1, round(l / 5.2)); d = ((z[0] - a[0]) / l, (z[1] - a[1]) / l)
            for j in range(k):
                c = l * (j + 0.5) / k; p, q = [(a[0] + d[0] * (c + o) + n[0] * 0.05, a[1] + d[1] * (c + o) + n[1] * 0.05) for o in (-1.6, 1.6)]
                for lo_, hi_, mat in ((C_ + 0.85, C_ + 3.35, "paint#4a5359@0.1"), (C_ + 3.35, D_ + 0.85, WHITE), (D_ + 0.85, D_ + 2.95, "paint#4a5359@0.1")): m.quad((*p, lo_), (*q, lo_), (*q, hi_), (*p, hi_), mat, (*n[:2], 0))
    side(E(UL, VG), E(0, VG), B_, C_ - 0.4, "paint#5d625f@0.1")
    for u in PU:
        c = [E(u + a, 0.52 + b_) for a, b_ in ((-0.5, -0.5), (-0.5, 0.5), (0.5, 0.5), (0.5, -0.5))]
        for a, z in zip(c, c[1:] + c[:1]): side(a, z, B_, C_ - 0.4, BRICK)
    for q in cells([Q[4], Q[5], Q[6], Q[7], Q[8], Q[12], Q[13], Q[14], Q[15], Q[16], Q[17], Q[18], Q[3]], 60): m.face([(*v, TOP) for v in q], RED, (0, 0, 1))
    m.face([(*Q[i], TT) for i in (1, 0, 25, 20, 19, 2)], RED, (0, 0, 1)); c = [E(*q) for q in SC1]; [side(a, z, TOP, SCR, GREYW) for a, z in zip(c, c[1:] + c[:1])]; m.face([(*q, SCR - 0.6) for q in c], "paint#b9b6aa@0.4", (0, 0, 1))
h.far = far
