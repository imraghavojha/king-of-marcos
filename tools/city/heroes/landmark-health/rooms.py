# Stairs, columns and the walls between rooms. Runs inside model.py.
CIN = "paint#cfd8d2@0.1"
for F, nm in ((WA, "west"), (WB, "east")): switchback(h, nm, F, 0, 0, FL, UP, 0, tread="granite#a7a79c@0.1")
def post(x, y, k, size=0.36, look="paint#e9e7dc@0.08", z1=None):
    z0 = LV[k]; z1 = (UP - 0.35 if k == 0 else FLAT - 0.1) if z1 is None else z1; p = kit.panel(f"col{k}.{x:.1f}.{y:.1f}", "column", "concrete", (x, y, (z0 + z1) / 2), 0, 0, (size, z1 - z0, size), k); p.mesh(None, True).box((-size / 2, -size / 2, -(z1 - z0) / 2), (size / 2, size / 2, (z1 - z0) / 2), look, "z- z+"); return p
for x, y in ((-20.4, -1.4), (-15.35, -1.4), (-20.4, 6.2), (-15.4, 6.2), (-10.1, 6.2), (-5.5, 6.2), (-0.9, 6.2), (4.6, 6.2), (8.0, 6.2), (11.3, 6.2), (17.6, 6.2), (22.0, 6.2), (4.6, -1.4), (8.0, -1.4), (11.45, -1.4), (17.6, -1.4), (22.0, 0.75), (17.6, 0.6), (5.25, -7.4), (11.45, -7.4), (-15.35, -8.0), (-20.4, -8.0), (22.0, -4.45), (16.9, -6.5), (-10.1, 0.62), (-0.9, 0.62), (-19.05, 0.62), (-15.45, 0.62), (4.55, 0.62), (8.05, 0.62)): post(x, y, 0)
for x, y in ((-9.8, -2.2), (-1.2, -2.2), (-9.8, -6.6), (-1.2, -6.6)): drum(f"hallcol.{x}.{y}", x, y, FL, UP - 0.35, 0.2, mat=OAK, n=12, inside=True)
for x, y in ((-15.4, 6.2), (-9.5, 0.6), (-1.5, 0.6), (4.6, 6.2), (-9.5, -2.4), (-1.5, -2.4), (-9.5, 6.2), (-1.5, 6.2)): post(x, y, 1, 0.26, "planks#7d5b3b@0.1")


def D_(at, wide=1.2, leaf="open", **more): return {"at": at, "wide": wide, "high": 2.2, "leaf": leaf, "panels": "slim", "casing": 0.07, "knob": False, **more}
def Op(at, wide=2.0, high=2.6): return {"at": at, "wide": wide, "high": high, "leaf": None, "casing": 0.06}
def P(name, a, z, k, doors=(), dado=(False, False), **more):
    doors = [{"swing": -1, **q} if dado == (True, False) else q for q in doors]; return b.partition(name, a, z, LV[k], CEILZ(k), k, doors, thick=0.16, looks=more.pop("looks", LOOK[k]), dado=dado, **more)
def glassfront(name, a, z, k, doors=(), sill=0.0, top=2.5, pitch=2.5, gap=()):
    """A storefront between a corridor and a room. `doors` open, `gap` panes stand open."""
    g = Facade(kit, name, a, z); n = max(1, round(g.length / pitch)); hi = CEILZ(k); W_ = LOOK[k].wall
    for j in range(n):
        s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; dr = j in doors; w = (s1 - s0) / 2 - 0.05; lo = LV[k] + (0 if dr else sill); ar = Arch(c, w, LV[k] + top, "flat")
        p = g.panel(f"{name}.{j}", s0, s1, LV[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, lo, c + w, LV[k] + top)); m = g.mesh(p, True); [m.pierced(s0, s1, LV[k], hi, 0.08 * o, W_, ar, lo, o) for o in (1, -1)]; m.reveal(ar, lo, -0.08, 0.08, FRAME)
        if j in gap: continue
        q = g.panel(f"{name}.{j}{'d' if dr else 'w'}", c - w, c + w, lo, LV[k] + top, "metalDoor" if dr else "glass", 0.08, k, kind="door" if dr else "window", out=0.04); lab.glaze(g.mesh(q, True), ar, lo, 0.04, 2, 1, FRAME, "clear", dr)

# ---- Ground floor. Corridor N lies between y 6.2 and 8.2, corridor S between -1.4 and 0.6; both run the whole length.
CN0, CN1, CS0, CS1 = 6.2, 8.2, -1.4, 0.6; XW, XE = -24.94, 27.83; NI = 12.45
TR = (-21.3, -17.7, -14.1, -10.4)  # walls of the treatment rooms in the west
P("n.w", (XW, CN1), (-6.9, CN1), 0, [D_(c - XW, 1.25) for c in (-22.6, -19.0, -15.4, -11.8)] + [D_(-8.6 - XW, 1.25)], (False, True)); P("n.e", (0.9, CN1), (XE, CN1), 0, [D_(1.6, 1.2)] + [D_(c - 0.9, 1.25) for c in (6.6, 10.2, 13.8)] + [D_(17.0 - 0.9, 1.5), D_(24.6 - 0.9, 1.5)], (False, True))
for i, x in enumerate(TR): P(f"tr{i}", (x, CN1), (x, NI), 0, [D_(0.95, 1.15, None)] if i in (0, 2) else [])
P("lob.w", (-6.9, CN1), (-6.9, 15.2), 0, [D_(5.4, leaf=None)], (False, True)); P("lob.e", (0.9, CN1), (0.9, 15.2), 0, [], (True, False)); P("cl", (4.1, CN1), (4.1, NI), 0)
for i, x in enumerate((7.8, 11.4, 15.0)): P(f"te{i}", (x, CN1), (x, NI), 0, [D_(0.95, 1.15, None)] if i in (0, 2) else [])
# Middle row.
P("m.lab.n", (XW, CN0), (-19.05, CN0), 0, [D_(3.35)], (True, False)); P("m.lab.s", (XW, CS1), (-19.05, CS1), 0, [D_(1.6)], (False, True)); P("m.lab.e", (-19.05, CS1), (-19.05, CN0), 0, [], (False, True))
P("m.st.n", (-19.05, CN0), (-15.45, CN0), 0, [], (True, False)); P("m.st.e", (-15.45, CS1), (-15.45, CN0), 0, [], (True, False)); P("m.nu.s", (-15.45, CS1), (-10.1, CS1), 0, [Op(4.1, 1.6, 2.3)], (False, True)); P("m.nu.e", (-10.1, CS1), (-10.1, CN0), 0, [D_(3.6)], (True, False))
P("m.nu.n", (-15.45, CN0), (-10.1, CN0), 0, [Op(1.1, 1.3, 2.3), {**Op(3.55, 2.9, 2.3)}], (True, False))
glassfront("desk", (HE, CS1), (HW, CS1), 0, (), 1.05, 2.35, 2.3, gap=(1,)); P("m.re.n", (-10.1, CN0), (-0.9, CN0), 0, [D_(6.2)], (True, False)); P("m.re.e", (-0.9, CS1), (-0.9, CN0), 0, [], (False, True))
P("m.wc.w", (1.5, CS1), (1.5, CN0), 0, [D_(1.4, leaf=None), D_(4.2, leaf=None)], (True, False)); P("m.wc.x", (1.5, 3.4), (4.55, 3.4), 0); P("m.wc.s", (1.5, CS1), (4.55, CS1), 0, [], (False, True)); P("m.wc.n", (1.5, CN0), (4.55, CN0), 0, [], (True, False)); P("m.wc.e", (4.55, CS1), (4.55, CN0), 0, [], (False, True))
P("m.sb.n", (4.55, CN0), (8.05, CN0), 0, [], (True, False)); P("m.sb.e", (8.05, CS1), (8.05, CN0), 0, [], (True, False))
LEAD = Looks("concrete#c9c6ba@0.15", None, None, "steel#6e7476@0.15", "steel#8b9194@0.15", None)
P("m.xc.n", (8.05, CN0), (11.3, CN0), 0, [D_(1.6)], (True, False)); P("m.xc.s", (8.05, CS1), (11.3, CS1), 0, [D_(1.6)], (False, True))
def lead(name, a, z, doors=(), dado=(False, False)): return b.partition(name, a, z, FL, CEILZ(0), 0, doors, thick=0.3, build="concrete", looks=LEAD, dado=dado)
lead("xray.w", (11.3, CS1), (11.3, CN0), [{**D_(4.6, 1.2), "leaf": None}]); lead("xray.e", (17.6, CS1), (17.6, CN0)); lead("xray.n", (11.3, CN0), (17.6, CN0)); lead("xray.s", (11.3, CS1), (17.6, CS1), [{**D_(3.0, 1.7), "leaf": None, "high": 2.4}])
P("m.ca.n", (17.6, CN0), (22.0, CN0), 0, [D_(2.6)], (True, False)); P("m.ca.s", (17.6, CS1), (22.0, CS1), 0, [D_(1.4, 1.4)], (False, True)); P("m.em.w", (22.0, -4.4), (22.0, CN0), 0, [Op(4.0, 1.8, 2.5)]); P("m.em.n", (22.0, CN0), (XE, CN0), 0, [Op(2.8, 1.7, 2.5)], (True, False))
# South row.
P("s.vc.n", (XW, CS0), (-15.35, CS0), 0, [D_(1.9), D_(7.8)], (True, False)); P("s.vc.s", (XW, -8.0), (-15.35, -8.0), 0, [D_(3.2, leaf=None), D_(8.2)]); P("s.vc.e", (-15.35, -11.0), (-15.35, CS0), 0)
P("s.wc.n", (-15.35, CS0), (HW, CS0), 0, [D_(1.3), D_(4.0)], (True, False)); P("s.wc.x", (-12.75, -12.2), (-12.75, CS0), 0); P("s.wc.e", (HW, -11.0), (HW, CS0), 0)
P("s.ph.w", (HE, -11.0), (HE, CS0), 0, [Op(5.0, 3.6, 2.6)]); P("s.ph.n", (HE, CS0), (11.45, CS0), 0, [D_(3.9), D_(9.8)], (True, False)); P("s.ph.x", (5.25, -11.0), (5.25, CS0), 0, [D_(6.4)]); P("s.ph.e", (11.45, -15.15), (11.45, CS0), 0, [D_(3.4)])
P("s.de.n", (11.45, CS0), (22.0, CS0), 0, [D_(2.4), D_(7.6)], (True, False)); P("s.de.s", (11.45, -6.5), (21.7, -6.5), 0, [D_(7.4, leaf=None)])

# ---- Upstairs. Where the roof comes down, the walls follow it.
def under(name, a, z, looks=(None, None), top=None, z0=UP, k=1, step=1.5, thick=0.16, lift=-0.03, cap_=CEILZ(1)):
    """A wall that ends under the slope."""
    f = Facade(kit, name, a, z); n = max(1, round(f.length / step)); q = lambda t: f.point(f.length * t); fn = top or (lambda x, y: min(roofz(x, y) + lift, cap_)); m0, m1 = (l or LOOK[1].wall for l in looks)
    for i in range(n):
        s0, s1 = f.length * i / n, f.length * (i + 1) / n; h0, h1 = fn(*q(i / n)[:2]), fn(*q((i + 1) / n)[:2]); hi = max(h0, h1)
        if hi - z0 < 0.15: continue
        h0, h1 = max(h0, z0 + 0.02), max(h1, z0 + 0.02); pts = [(s0, z0), (s1, z0), (s1, h1), (s0, h0)]; flat = abs(h0 - h1) < 0.01
        p = f.panel(f"{name}.{i}", s0, s1, z0, hi, "drywall", thick, k, kind="partition", out=thick / 2, **({} if flat else {"outline": [round(v, 4) for c in pts for v in (c[0] - (s0 + s1) / 2, c[1] - (z0 + hi) / 2)]})); m = f.mesh(p, True); m.upright(pts, thick / 2, m0, 1); m.upright(pts, -thick / 2, m1, -1)
        for o in (1, -1): m.upright([(s0, z0), (s1, z0), (s1, z0 + 0.12), (s0, z0 + 0.12)], (thick / 2 + 0.012) * o, LOOK[1].base, o)
UX0, UX1, UY0, UY1 = -20.2, 8.8, -9.6, 10.2
vt = lambda x, y: min(roofz(x, y) - 0.02, DS + 0.02 if y < meet(DS) else 99)
under("v.w", (VX0, -11.0), (VX0, VY1), (None, WALL), top=lambda x, y: vt(x, y)); under("v.e", (VX1, -11.0), (VX1, VY1), (WALL, None), top=lambda x, y: vt(x, y))
under("v.n", (VX0, VY1), (VX1, VY1), (None, WALL), top=lambda x, y: roofz(x, y) - 0.05, z0=FLAT - 0.12, k=2, step=4)
under("u.w", (UX0, UY0), (UX0, UY1)); under("u.e", (UX1, UY0), (UX1, UY1)); under("u.n", (UX0, UY1), (UX1, UY1), step=3.6); under("u.sw", (UX0, UY0), (VX0, UY0), step=3.6); under("u.se", (VX1, UY0), (UX1, UY0), step=3.6)
P("u.gr", (UX0, VY1), (VX0, VY1), 1, [D_(1.6), D_(8.4)]); P("u.of", (VX1, VY1), (UX1, VY1), 1, [D_(1.4), D_(8.4)])
P("u.c.w", (UX0, CS1), (-19.0, CS1), 1); P("u.c.m", (-15.4, CS1), (4.6, CS1), 1, [D_(1.8), D_(6.2), Op(9.9, 2.0, 2.4), D_(15.7)]); P("u.c.e", (8.0, CS1), (UX1, CS1), 1)
P("u.b", (UX0, CN0), (UX1, CN0), 1, [D_(6.2), Op(14.7, 2.0, 2.4), D_(21.6)]); P("u.sa0", (-19.0, CS1), (-19.0, CN0), 1); P("u.sa1", (-15.4, CS1), (-15.4, CN0), 1); P("u.sb0", (4.6, CS1), (4.6, CN0), 1); P("u.sb1", (8.0, CS1), (8.0, CN0), 1)
for i, x in enumerate((-11.0, -6.6, -4.4)): P(f"u.m{i}", (x, CS1), (x, CN0), 1)
for i, x in enumerate((-12.5, -2.0)): P(f"u.n{i}", (x, CN0), (x, 8.7), 1, [D_(1.4, leaf=None)]); under(f"u.k{i}", (x, 8.7), (x, UY1))
P_("cl1", [(-19.86, -6.66), (VX0, -6.66), (VX0, VY1), (VX1, VY1), (VX1, -6.66), (8.72, -6.66), (8.72, 8.71), (-19.86, 8.71)], FLAT, 0.12, "slab", 2, "insulation#c9a7a0@0.2", "ceilingTile#e9e2d0@0.05")
b.rail("gallery", (VX0 + 0.1, VY1, UP), (VX1 - 0.1, VY1, UP), UP, 1, rail={"top": OAK, "bars": "steel#4a4c50@0.2", "steel": True})
