# Ground: cuts for pit, tunnel and shed cellar, the yard of old slabs that covers them, doors down to the ground.
boxr = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
CUT += [under(kit, land, boxr(PX0, PY0, PX1, PY1), PIT), under(kit, land, boxr(-8.4, 0.4, PX0, 1.8), PIT), under(kit, land, boxr(TX0, TY0, TX1, TY1), PIT), under(kit, land, boxr(X0, Y0, X1, Y1), F), under(kit, land, boxr(X0, YW, XW, Y0), F)]
deep_ = [(PX0, PY0, PX1, PY1), (-8.4, 0.4, PX0, 1.8), (TX0, TY0, TX1, TY1)]; solid_ = [(X0, Y0, X1, Y1), (X0, YW, XW, Y0), (TX0, TY0, TX1, TY1)]
def marks(lo, hi, must, step=1.75):
    q = sorted({lo, hi, *[v for v in must if lo < v < hi]}); out = [q[0]]
    for a, c in zip(q, q[1:]): n = max(1, math.ceil((c - a) / step - 0.05)); out += [a + (c - a) * (i + 1) / n for i in range(n)]
    return out
gx, gy = marks(-15.8, 9.4, (TX0, TX1, X0, XW, X1)), marks(-12.0, 9.0, (TY0, TY1, YW, Y0, Y1)); far_ = lambda r, x, y: max(r[0] - x, x - r[2], r[1] - y, y - r[3], 0)
YR = random.Random(3); yard = {}
for x0, x1 in zip(gx, gx[1:]):
    for y0, y1 in zip(gy, gy[1:]):
        x, y = (x0 + x1) / 2, (y0 + y1) / 2
        if any(r[0] < x < r[2] and r[1] < y < r[3] for r in solid_): continue
        near_h, near_d = min(far_(r, x, y) for r in solid_), min(far_(r, x, y) for r in deep_)
        if near_d > 4.2 and near_h > 1.8: continue
        e = max(land(a, c) for a in (x0, x, x1) for c in (y0, y, y1)); e = min(e + 0.03, F - 0.02) if near_h < 1.8 else land(x, y) * 0.65 + e * 0.35 + 0.03; yard[(x0, y0)] = e
        s.pad(x0, y0, x1, y1, e, 0.45, ("concreteWorn#a39b8b@0.55", "concreteWorn#9d9585@0.6", "gravelRoof#a59a83@0.4")[YR.choice((0, 0, 1, 1, 2))], CONC)
thresholds(h, land, ("ph.", "ts.w", "cs.", "bo."), cuts=CUT, flat=0.03)
