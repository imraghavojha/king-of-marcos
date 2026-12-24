# Freeman: doors and terraces, the roof, the old hatchery, raceways and ponds. Run by model.py.
PAVED, SIDE, GRAVEL, WALLK = "concrete#beb5a2@0.45", "concrete#a59c8a@0.5", "gravelRoof#b3a88e@0.4", "ashlar#c4baa2@0.45"
gr = lambda x, y, up=0.01: (x, y, land(x, y) + up)
def low_wall(x0, y0, x1, y1, z0, up=0.14, least=None): zs = [max(land(*p) + up, least if least is not None else -99) for p in ((x0, y0), (x1, y1))]; return s.wall([(x0, y0), (x1, y1)], z0, zs, 0.25, LIME, WALLK)
def words(edge, text, s_, z_, high, wide, mat="paint#ece4d0@0.08"):
    m, F = outer(O, edge, s_, z_); m.text(text, F(0, -0.02, z_), high, mat, 0.07, right=F.way(1, 0), fit=wide, solid=0.05)

# ---- The public door on the car park: a canopy on four posts, the name, benches.
s.pad(16.4, 14.2, 23.0, 17.2, G, 1.0, PAVED, SIDE, cut=3.4); way_down(s, land, (19.7, 17.2), (0, 1), 4.0, G, over=PAVED)
for x in (16.8, 22.6): post(h, f"porch.p{x}", x, 16.8, G, 3.2, 0, 0.08)
near_ = lambda edge, u, e=2.0: O.at(edge, u, e)[1].name
kit.slab("porch", 16.4, 14.24, 23.0, 17.2, 3.42, 0.2, "steelDeck", 1, ROOFING, "corrugated#8d9088@0.3", kind="roof", inside=False, supports=f"porch.p16.8,porch.p22.6,{near_('front', front(19.7), 3)}", edge=UMBER)
words("front", "FREEMEN", front(9.9), 3.55, 0.6, 5.6); words("front", "AQUATIC BIOLOGY", front(30.4), 3.55, 0.42, 6.6)
s.bench(17.2, 15.4, G, -math.pi / 2); s.bin(22.7, 14.7, G); s.totem(25.4, 19.6, land(25.4, 19.6), math.pi, "FREEMEN", ("AQUATIC BIOLOGY", "VISITORS AT THE DESK", "BOATS AT THE BACK")); s.planter(8.0, 14.7, 15.4, 16.1, land(11, 15) - 0.05, 0.5, LIME, WALLK, seed=3); s.planter(24.2, 14.7, 33.0, 16.1, land(28, 15) - 0.05, 0.5, LIME, WALLK, seed=8)
for x, y in ((14.6, 19.2), (33.0, 20.4), (-28.5, 19.5)): s.lamp(x, y, land(x, y), circuit="walk")
# ---- The other doors of the laboratories: east end, terrace on the slope, boats.
s.pad(38.03, -3.0, 40.2, -0.2, G, 0.8, PAVED, SIDE); way_down(s, land, (40.2, -1.6), (1, 0), 2.4, G, over=PAVED)
TY = -18.2
s.pad(10.4, TY, 24.0, -14.5, G, 2.6, PAVED, LIME, cut=3.6); way_down(s, land, (24.0, -16.4), (1, 0), 2.6, G, always="steps", over=PAVED); way_down(s, land, (14.2, TY), (0, -1), 2.6, G, always="steps", over=PAVED)
for a, c in (((10.48, TY + 0.1), (10.48, -16.45)), ((10.5, TY + 0.08), (12.8, TY + 0.08)), ((15.6, TY + 0.08), (23.9, TY + 0.08)), ((23.92, TY + 0.1), (23.92, -17.8)), ((23.92, -15.0), (23.92, -14.6))): s.pipe_rail((*a, G), (*c, G))
picnic(h, "terrace.t0", 18.3, -17.05, G, 0.0); picnic(h, "terrace.t1", 21.4, -15.4, G, 0.0); s.pot(16.4, -17.6, G, 0.5); s.pot(23.2, -14.85, G, 0.42)
s.pad(29.6, -17.4, 35.4, -14.5, G, 1.9, WORN, SIDE, cut=3.0); s.ramp((32.2, -27.0, land(32.2, -27.0) + 0.01), (32.2, -17.4, G), 4.0, WORN, 1.0)
for a, c in (((29.7, -14.7), (29.7, -17.3)), ((35.3, -14.7), (35.3, -17.3)), ((29.7, -17.32), (30.2, -17.32)), ((34.2, -17.32), (35.3, -17.32))): s.pipe_rail((*a, G), (*c, G))
boat(h, "yard.boat", S_, -37.4, 21.8, land(37.4, -21.8), 0, colour="paint#5d6f7a@0.4"); skip(h, "yard.skip", 28.2, -19.6, land(28.2, -19.6), 0.05); [s.bollard(x, -14.95, G) for x in (30.2, 34.2)]
def tankrow(m, w, d, t): e = -t / 2; m.tube((-w / 2 + 0.2, 0, e + 0.85), (w / 2 - 0.2, 0, e + 0.85), 0.5, "paint#e6e3d6@0.35", 14); [m.box((x - 0.08, -0.45, e), (x + 0.08, 0.45, e + 0.6), CHAR) for x in (-w * 0.28, w * 0.28)]; small(m, "OXYGEN", (0, -0.505, e + 0.85), 0.2, "paint#2f5f3a@0.1", (1, 0, 0), fit=1.4)
s.pad(38.1, -13.6, 40.6, -9.4, land(39.4, -11.5) + 0.14, 0.6, WORN, SIDE); outdoor(h, "oxygen", 39.4, -11.5, land(39.4, -11.5) + 0.14, 3.2, 1.1, 1.4, tankrow, math.pi / 2)
# ---- The wet hall: roller door in a cutting on the south, a stoop on the north, the corner doors.
s.pad(-1.6, -17.6, 2.6, -14.5, L, 0.9, WORN, SIDE, cut=3.2); s.ramp((0.5, -21.2, land(0.5, -21.2) + 0.01), (0.5, -17.6, L), 3.8, WORN, 0.9)
low_wall(-1.72, -14.55, -1.72, -21.0, L - 0.5, 0.16, L + 0.25); low_wall(2.72, -14.55, 2.72, -17.6, L - 1.3, 0.16, L + 0.55); low_wall(2.72, -17.6, 2.72, -21.0, L - 0.9, 0.16, L + 0.35)
s.pad(-7.4, 5.8, -4.6, 7.6, L, 1.1, PAVED, SIDE); way_down(s, land, (-6.0, 7.6), (0, 1), 2.0, L, always="steps", over=PAVED) if L - land(-6, 9) > 0.45 else way_down(s, land, (-6.0, 7.6), (0, 1), 2.0, L, over=PAVED); s.pipe_rail((-7.32, 5.95, L), (-7.32, 7.5, L)); s.pipe_rail((-4.68, 5.95, L), (-4.68, 7.5, L))
e_ = (0.619, -0.785); o_ = (0.785, 0.619); sl = (-21.75 + 2.6 * e_[0], 14.36 + 2.6 * e_[1]); c_ = (sl[0] + o_[0] * 1.0, sl[1] + o_[1] * 1.0); s.pad(c_[0] - 1.2, c_[1] - 1.0, c_[0] + 1.2, c_[1] + 1.0, G, 1.4, PAVED, SIDE, turn=math.atan2(e_[1], e_[0])); way_down(s, land, (sl[0] + 2.0 * o_[0], sl[1] + 2.0 * o_[1]), o_, 1.8, G, over=PAVED)
s.pad(-33.8, 14.36, -31.4, 16.0, G, 0.7, PAVED, SIDE)
# The west door lies below the grass: a small sunk court with a ramp up.
WG = G; s.pad(-41.6, 2.7, -39.1, 5.7, WG, 0.5, "ledgestone#bdb298@0.45", SIDE); s.ramp((-46.0, 4.2, land(-46.0, 4.2) + 0.01), (-41.6, 4.2, WG), 2.9, GRAVEL, 0.9); low_wall(-39.1, 2.58, -45.8, 2.58, -0.3); low_wall(-39.1, 5.82, -45.8, 5.82, -0.3)
# ---- The court between the houses and the ruin, level with the floors.
C_ = [(-31.4, -5.96), (-22.33, -5.96), (-16.2, -12.32), (-19.6, -15.6), (-23.0, -15.8), (-24.0, -14.75), (-31.61, -6.75)]
lab.pieces(kit, b, "court", C_, G, 0.5, "slab", 0, GRAVEL, None, edge=LIME, step=4.4, shown=True)
way_down(s, land, (-18.1, -14.2), (0.68, -0.73), 2.6, G, always="steps", over=PAVED); s.wall([(-16.3, -12.5), (-17.2, -13.3)], -1.9, G + 0.45, 0.3, LIME, WALLK); s.wall([(-19.2, -15.3), (-19.7, -15.75), (-22.9, -15.95)], -2.4, G + 0.45, 0.35, LIME, WALLK)
picnic(h, "court.t", -23.4, -9.4, G, -0.8); s.lamp(-20.4, -13.8, G, circuit="walk"); s.pot(-22.6, -6.9, G, 0.5); [m_.lathe([(0.55, 0), (0.6, 0.5), (0.5, 0.5), (0.45, 0.32), (0, 0.32)], (-22.9, -13.4, G), LIME, 12) for m_ in (stand_on(h, -22.9, -13.4),)]
# ---- A stair up the south wall to the roof.
RL = TOP + 0.03; sw = lambda x: near_("south", south(x), 3)
[post(h, f"rs.p{x}{t}", x, y, land(x, y) - 0.3, RL - 0.1, 0, 0.07) for x in (4.2, 2.95) for t, y in (("a", -15.05), ("b", -16.25))]
stair_to(h, "rs.s", (11.6, -15.65, G), (4.35, -15.65, RL), 1.2, 0, supports="rs.p4.2a,rs.p4.2b"); grate(h, "rs.l", 2.8, -16.35, 4.35, -14.35, RL, 1, "rs.p4.2a,rs.p4.2b,rs.p2.95a,rs.p2.95b")
for q, a, c in (("a", (2.86, -16.3), (4.3, -16.3)), ("b", (2.86, -16.3), (2.86, -14.7))): fence(h, f"rs.r{q}", (*a, RL), (*c, RL), 1, supports="rs.l.0")
s_top = kit.panel("rs.step", "parapet", "steelDeck", (3.6, -13.95, ROOF + 0.11), 0, 0, (1.5, 0.22, 0.7), 2); s_top.mesh(None).box((-0.75, -0.35, -0.11), (0.75, 0.35, 0.11), "steel#6b6e70@0.3")
# ---- The roof: units, vents, a skylight, and the door of the tower.
for i, (x, y, t) in enumerate(((7.6, -8.6, 0.0), (17.0, -11.2, 0.0), (24.6, -5.4, math.pi / 2), (33.6, -11.0, 0.0), (29.5, 9.8, 0.0), (13.2, 10.6, math.pi / 2))): rooftop(h, f"unit{i}", x, y, ROOF, turn=t, fans=1 + i % 2)
def light_(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.12), UMBER, "z-"); [m.box((-w / 2 + 0.1 + i * (w - 0.1) / 4, -d / 2 + 0.1, t / 2 - 0.12), (-w / 2 + (i + 1) * (w - 0.1) / 4, d / 2 - 0.1, t / 2), "paint#a9bcc0@0.15", "z-") for i in range(4)]
for i, (x, y, w, d) in enumerate(((-8, -1.6, 4.4, 1.3), (-8, -10.0, 4.4, 1.3), (-30.5, 9.0, 1.4, 3.6), (19.8, 5.0, 1.6, 3.4))): p = kit.panel(f"sky{i}", "parapet", "steelDeck", (x, y, ROOF + 0.24), 0, 0, (w if w > d else d, 0.48, d if w > d else w), 2) if w > d else kit.panel(f"sky{i}", "parapet", "steelDeck", (x, y, ROOF + 0.24), math.pi / 2, 0, (d, 0.48, w), 2); light_(p.mesh(None), max(w, d), min(w, d), 0.48)
vm = lambda x, y: stand_on(h, x, y, ROOF)
for x, y, r in ((13.6, -8.8, 0.16), (15.2, -8.9, 0.1), (21.8, -12.2, 0.2), (29.4, 3.4, 0.1), (-34.0, -2.6, 0.14), (-27.6, 1.6, 0.14)): m = vm(x, y); m.tube((x, y, ROOF), (x, y, ROOF + 0.9), r, ZINC, 9, caps=False); m.lathe([(r * 1.7, 0.86), (r * 1.7, 0.92), (0, 1.12)], (x, y, ROOF), ZINC, 9)
for edge, u in (("front", front(15.4)), ("front", front(24.2)), ("south", south(19.2)), ("south", south(30.1)), ("south", south(-2.0)), ("wsouth", wsouth(-27.6)), ("west", west(2.4)), ("wnorth", wnorth(-31.0)), ("diag", 7.0), ("east", east(0.2)), ("north", north(-4.4))): sconce(h, O, edge, u, 2.9 if edge != "north" else 1.9, "outside")
for edge, us in (("front", (0.6, 34.2)), ("south", (0.5, 9.2, 24.6, 51.6)), ("east", (0.5, 28.2)), ("west", (0.5, 19.8)), ("wnorth", (0.5,)), ("north", (0.5, 17.6))):  # rain pipes
    for u in us:
        x, y = O.faces[edge].point(u)[:2]; g = land(x, y) + 0.05
        for z0, z1 in ((g, 3.55), (3.55, ROOF)): O.mesh(edge, u, (max(z0, -1) + z1) / 2).box((u - 0.055, 0.04, z0), (u + 0.055, 0.17, z1), UMBER, "z- z+")

# ---- The first hatchery: four walls without a building. u runs along it to the north-east gable, v to the car park.
RA = 0.721; RF = Frame(-34.18, -16.43, RA); RU, RV = 8.4, 5.15; OLD, TRIM = "ledgestone#b3a78c@0.55", "ashlar#c2b69c@0.5"; ro = random.Random(31)
s.pad(RF.x - RU, RF.y - RV, RF.x + RU, RF.y + RV, G, 0.6, "concreteBroken#9f9682@0.6", SIDE, turn=RA, cut=4.3)
def course(name, a, c, z0, za, zc, thick=0.55, supports=None, kind="wall", rough=0.12):
    """A stretch of old wall from a to c (u, v), its broken top falling from za to zc."""
    p0, p1 = RF(*a), RF(*c); l = math.dist(p0, p1); t = thick / 2; k = max(1, round(l / 0.7)); top = [((i / k) * l - l / 2, za + (zc - za) * i / k + (ro.uniform(-rough, rough) if 0 < i < k else 0)) for i in range(k + 1)]; hi = min(za, zc) if abs(za - zc) > 0.6 else (za + zc) / 2
    p = kit.panel(f"old.{name}", kind, "limestone", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (z0 + hi) / 2), math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, (l, hi - z0, thick), 0, supports=supports); m = p.mesh(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0))
    for (x0, e0), (x1, e1) in zip(top, top[1:]): [m.upright([(x0, z0), (x1, z0), (x1, e1), (x0, e0)], o * t, OLD, o) for o in (1, -1)]; m.quad((x0, -t, e0), (x1, -t, e1), (x1, t, e1), (x0, t, e0), TRIM, (0, 0, 1))
    for x, e, o in ((-l / 2, za, -1), (l / 2, zc, 1)): m.quad((x, -t, z0), (x, t, z0), (x, t, e), (x, -t, e), OLD, (o, 0, 0))
    if z0 > 1: m.quad((-l / 2, -t, z0), (l / 2, -t, z0), (l / 2, t, z0), (-l / 2, t, z0), TRIM, (0, 0, -1))
    return p
def oldwall(tag, along, at, lo, spots, gaps, base=-0.5):
    """`spots` are (along, top); `gaps` are (from, to, sill, head) with a lintel where the wall goes on above."""
    q = lambda e: (e, at) if along == "u" else (at, e); top = lambda e: next(z0 + (z1 - z0) * (e - a) / (c - a) for (a, z0), (c, z1) in zip(spots, spots[1:]) if a - 1e-6 <= e <= c + 1e-6); marks = sorted({e for e, _ in spots} | {e for g in gaps for e in g[:2]}); n = 0; solid_ = []; hung = []
    for a, c in zip(marks, marks[1:]):
        g = next((g for g in gaps if g[0] - 1e-6 <= a and c <= g[1] + 1e-6), None); za, zc = top(a), top(c)
        if not g: solid_.append((a, c, course(f"{tag}{n}", q(a), q(c), base, za, zc).name)); n += 1; continue
        if g[2] is not None: course(f"{tag}s{n}", q(a), q(c), base, g[2], g[2], rough=0.02); n += 1
        if min(za, zc) > g[3] + 0.25: hung.append((a, c, g[3], za, zc))
    for a, c, e, za, zc in hung:
        near2 = [nm for x0, x1, nm in solid_ if abs(x1 - a) < 1e-6 or abs(x0 - c) < 1e-6]; course(f"{tag}h{n}", q(a), q(c), e, za, zc, supports=",".join(near2)); n += 1
oldwall("ne", "v", RU, 0, [(-RV, 3.5), (0, 6.1), (RV, 3.5)], [(-0.85, 0.85, None, 2.75), (-3.6, -2.4, 1.15, 2.6), (2.4, 3.6, 1.15, 2.6)], -0.6)
oldwall("sw", "v", -RU, 0, [(-RV, 1.3), (-2.2, 2.2), (0.6, 4.2), (2.6, 3.1), (RV, 2.9)], [(1.0, 2.3, None, 2.6)], -1.2)
oldwall("nw", "u", RV, 0, [(-RU, 2.9), (-5.0, 2.7), (-3.4, 0.9), (-1.2, 1.0), (0.4, 3.45), (RU, 3.5)], [(-3.2, -1.8, None, 3), (2.4, 3.6, 1.15, 2.6), (5.6, 6.8, 1.15, 2.6)], -0.4)
oldwall("se", "u", -RV, 0, [(-RU, 1.3), (-6.0, 1.15), (-4.0, 2.4), (-0.6, 3.0), (0.4, 3.5), (RU, 3.5)], [(-3.0, -1.7, None, 2.45), (2.4, 3.6, 1.15, 2.6), (5.6, 6.8, 1.15, 2.6)], -2.7)
# Half its roof is still up, on two trusses.
for i, u in enumerate((1.0, 4.7)):
    for v in (-RV + 0.55, RV - 0.55): column(h, f"old.p{i}{'a' if v < 0 else 'b'}", *RF(u, v), G, 3.25, 0, 0.12, "planks#6d5238@0.5", square=True, build="woodPost", inside=False)
for i, u in enumerate((1.0, 4.7)): m = next(p for p in kit.panels if p.name == f"old.p{i}a").mesh((0, 0, 0)); [m.beam((*RF(u, a), za), (*RF(u, c), zc), 0.16, 0.2, "planks#6d5238@0.5", caps=False) for a, za, c, zc in ((-RV + 0.3, 3.3, RV - 0.3, 3.3), (-RV - 0.2, 3.35, 0, 5.85), (0, 5.85, RV + 0.2, 3.35), (0, 3.3, 0, 5.8), (-2.4, 3.3, -1.2, 5.1), (2.4, 3.3, 1.2, 5.1))]
RUSTY = "rust#8d5a3f@0.5"; kit_on = lambda u: "old.p0a,old.p0b,old.p1a,old.p1b"
for side, v in (("a", -1), ("b", 1)):
    for i, (u0, u1) in enumerate(((0.7, 3.2), (3.2, 5.8), (5.8, 8.75))):
        if (side, i) == ("a", 0): continue  # one sheet lies inside on the ground
        for p in kit.slope(f"old.roof{side}{i}", [(*RF(u0, v * 5.6), 3.5), (*RF(u1, v * 5.6), 3.5), (*RF(u1, 0), 6.12), (*RF(u0, 0), 6.12)], "trussMetal", 1, RUSTY, step=(99, 99), thickness=0.1, back="planks#7d6144@0.5"): p.props["supports"] = kit_on(u0); p.props["need"] = 0.6
sh = kit.panel("old.sheet", "floor", "metalSheet", (*RF(1.4, -1.9), G + 0.18), RA + 0.5, 0.12, (2.4, 3.0, 0.04), 0); sh.mesh(None).box((-1.2, -1.5, -0.02), (1.2, 1.5, 0.02), RUSTY)
# Stone tanks with the spring still running through them.
for i, u in enumerate((-6.2, 3.3, 6.2)):
    def trough(m, w, d, t): a, c = w / 2, d / 2; [m.box(lo, hi, TRIM, "z-") for lo, hi in (((-a, -c, -t / 2), (a, -c + 0.18, t / 2)), ((-a, c - 0.18, -t / 2), (a, c, t / 2)), ((-a, -c + 0.18, -t / 2), (-a + 0.18, c - 0.18, t / 2)), ((a - 0.18, -c + 0.18, -t / 2), (a, c - 0.18, t / 2)))]; m.face([(-a + 0.18, -c + 0.18, t / 2 - 0.14), (a - 0.18, -c + 0.18, t / 2 - 0.14), (a - 0.18, c - 0.18, t / 2 - 0.14), (-a + 0.18, c - 0.18, t / 2 - 0.14)], WATER, (0, 0, 1))
    q = kit.panel(f"old.tank{i}", "parapet", "limestone", (*RF(u, 2.6 if i else -2.4), G + 0.36), RA, 0, (2.4, 0.72, 1.3), 0); trough(q.mesh(None), 2.4, 1.3, 0.72)
m = stand_on(h, *RF(0, 0.2), G); chan = lambda u0, u1: [(*RF(u0, 0.35), G + 0.012), (*RF(u1, 0.35), G + 0.012), (*RF(u1, 0.7), G + 0.012), (*RF(u0, 0.7), G + 0.012)]; m.face(chan(-7.9, 7.9), WATER, (0, 0, 1))
rubble = lambda x, y, n, r, z0, seed: (lambda q, m: [(lambda a, k, c: m.beam((x + math.cos(a) * k, y + math.sin(a) * k, z0 + c * 0.4), (x + math.cos(a) * k + 0.3 * math.cos(a * 3), y + math.sin(a) * k + 0.3 * math.sin(a * 3), z0 + c * 0.55), c, c * 0.8, OLD))(q.uniform(0, 6.3), q.uniform(0, r), q.uniform(0.14, 0.34)) for _ in range(n)])(random.Random(seed), stand_on(h, x, y, z0))
rubble(*RF(-2.6, 3.9), 14, 1.0, G, 2); rubble(*RF(-7.2, -3.9), 10, 0.8, G, 3); rubble(*RF(2.0, -3.6), 8, 0.6, G, 4)
sg = kit.panel("old.sign", "parapet", "metalSheet", (*RF(10.4, 2.7), G + 0.75), RA + math.pi / 2, 0, (1.3, 1.5, 0.1), 0); poster(sg.mesh(None), Frame(0, 0.0, 0), 0, -0.0, -0.75, ("THE FIRST", "HATCHERY"), ("BUILT 1893 OF STONE", "FROM THIS HILL", "BASS AND CATFISH", "WENT OUT BY RAIL"), 1.2, 1.1, low=0.5); [sg.mesh(None).box((x - 0.04, 0.0, -0.75), (x + 0.04, 0.08, 0.75), CHAR) for x in (-0.55, 0.55)]
# The bank below it: a landing outside the broken door, and a stone stair along the wall down to the raceways.
RD = -2.35; SL = lambda u, v: RF(u, v)
bank = lambda u0, v0, u1, v1, top, deep, over=PAVED, side=LIME: s.pad(*(lambda c, w, d: (c[0] - w / 2, c[1] - d / 2, c[0] + w / 2, c[1] + d / 2))(RF((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0), top, deep, over, side, turn=RA)
bank(-3.3, -7.2, -1.3, -RV - 0.25, G, 3.2); foot = RF(-9.0, -6.3); fz = land(*foot) + 0.02; s.steps((*foot, fz), (*RF(-3.3, -6.3), G), 1.6, round((G - fz) / 0.16), PAVED, cheeks=None, deep=1.6)
low2 = lambda a, c, z0, za, zc: s.wall([RF(*a), RF(*c)], z0, [za, zc], 0.25, LIME, WALLK); low2((-3.3, -7.2), (-1.2, -7.2), -3.0, G + 0.6, G + 0.6); low2((-1.2, -7.2), (-1.2, -RV - 0.2), -3.0, G + 0.6, G + 0.6); low2((-9.0, -7.22), (-3.3, -7.22), -3.2, fz + 0.55, G + 0.6)

# ---- Raceways: four long troughs under a green roof, water let in at the head, grates to walk on.
QA = 0.6; QF = Frame(-30.3, -32.8, QA); AP = -2.62; WT = AP + 0.95; CONC, GREENROOF = "concreteWorn#a9a08e@0.6", "corrugated#4f8268@0.35"
qpad = lambda u0, v0, u1, v1, top, deep, over, side=SIDE, cut=4.0: s.pad(*(lambda c, w, d: (c[0] - w / 2, c[1] - d / 2, c[0] + w / 2, c[1] + d / 2))(QF((u0 + u1) / 2, (v0 + v1) / 2), u1 - u0, v1 - v0), top, deep, over, side, turn=QA, cut=cut)
qpad(-13.2, -6.4, 13.2, 6.4, AP, 0.7, CONC, cut=4.4)
for u0, u1 in ((-2.6, 0.4), (0.4, 3.4), (3.4, 8.3), (8.3, 13.2)): a, c = QF(u0, 6.52), QF(u1, 6.52); s.wall([a, c], AP - 0.4, [max(land(*QF(u, 6.9)), land(*QF(u, 6.4)), AP) + 0.16 for u in (u0, u1)], 0.25, LIME, WALLK)
def bar(name, u0, v0, u1, v1, z0, z1, mat=CONC, build="concrete"): c = QF((u0 + u1) / 2, (v0 + v1) / 2); w, d = u1 - u0, v1 - v0; turn = QA if w >= d else QA + math.pi / 2; w, d = max(w, d), min(w, d); p = kit.panel(name, "parapet", build, (*c, (z0 + z1) / 2), turn, 0, (w, z1 - z0, d), 0); p.mesh(None).box((-w / 2, -d / 2, -(z1 - z0) / 2), (w / 2, d / 2, (z1 - z0) / 2), mat, "z-"); return p
VS = (-4.6, -2.3, 0.0, 2.3, 4.6); qm = lambda u, v: stand_on(h, *QF(u, v), AP)
for i, v in enumerate(VS): [bar(f"race.w{i}{k}", a, v - 0.14, c, v + 0.14, AP, WT) for k, (a, c) in enumerate(((-11.0, -5.5), (-5.5, 0.0), (0.0, 5.0), (5.0, 9.6)))]
bar("race.tail", -11.3, -4.74, -11.0, 4.74, AP, WT - 0.18); bar("race.head0", 9.6, -4.74, 9.9, 4.74, AP, WT + 0.3); bar("race.head1", 11.0, -4.74, 11.3, 4.74, AP, WT + 0.3); [bar(f"race.he{i}", 9.9, v - 0.14, 11.0, v + 0.14, AP, WT + 0.3) for i, v in enumerate((-4.6, 4.6))]
sheet = lambda m, u0, v0, u1, v1, e, mat=WATER: m.face([(*QF(u0, v0), e), (*QF(u1, v0), e), (*QF(u1, v1), e), (*QF(u0, v1), e)], mat, (0, 0, 1))
sheet(qm(10.45, 0), 9.9, -4.5, 11.0, 4.5, WT + 0.18)
for j, (v0, v1) in enumerate(zip(VS, VS[1:])):
    c = (v0 + v1) / 2; WL = WT - 0.24
    for u0, u1 in ((-11.0, -5.5), (-5.5, 0.0), (0.0, 5.0), (5.0, 9.6)):
        m = qm((u0 + u1) / 2, c); sheet(m, u0, v0 + 0.14, u1, v1 - 0.14, WL, (WATER, "paint#3f6e62@0.03")[j % 2]); q_ = random.Random(j * 9 + int(u0))
        for _ in range(7): a, e = q_.uniform(u0 + 0.3, u1 - 1.2), q_.uniform(v0 + 0.3, v1 - 0.3); sheet(m, a, e - 0.015, a + q_.uniform(0.4, 1.1), e + 0.015, WL + 0.006, "paint#8fb3aa@0.02")
        for _ in range(5 if j != 3 else 1): a, e, l = q_.uniform(u0 + 0.4, u1 - 0.4), q_.uniform(v0 + 0.4, v1 - 0.4), q_.uniform(0.25, 0.42); m.face([(*QF(a + l * x, e + l * y), WL + 0.004) for x, y in ((0.5, 0), (0.2, 0.1), (-0.3, 0.05), (-0.5, 0.12), (-0.45, 0), (-0.5, -0.12), (-0.3, -0.05), (0.2, -0.1))], "paint#1f3436@0.05", (0, 0, 1))
    m = qm(9.7, c); F_ = Frame(*QF(9.6, c), QA + math.pi / 2)  # the fall out of the head channel under a sluice board
    m.face([F_(-0.45, 0.02, WT + 0.2), F_(0.45, 0.02, WT + 0.2), F_(0.5, 0.45, WL), F_(-0.5, 0.45, WL)][::-1], "paint#cfe0dc@0.02", (*F_.way(0, 1), 0.5)); m.face([F_(-0.8, 0.4, WL + 0.007), F_(0.8, 0.4, WL + 0.007), F_(0.6, 1.4, WL + 0.007), F_(-0.6, 1.4, WL + 0.007)], "paint#b9d0ca@0.02", (0, 0, 1)); [F_.box(m, (o * 0.55 - 0.05, -0.1, WT + 0.1), (o * 0.55 + 0.05, 0.05, WT + 0.95), CHAR) for o in (-1, 1)]; F_.box(m, (-0.6, -0.08, WT + 0.9), (0.6, 0.04, WT + 1.0), CHAR); F_.box(m, (-0.5, -0.05, WT + 0.3), (0.5, 0.0, WT + 0.62), "planks#7a6a50@0.5"); m.tube(F_(0, -0.02, WT + 0.6), F_(0, -0.02, WT + 1.2), 0.025, STEEL, 5); wheel(m, F_(0, -0.02, WT + 1.1), (0, 0, 1), 0.16, stem=0.08)
    m = qm(-10.8, c); [m.beam((*QF(-10.5, v0 + 0.2 + k * 0.19), WL - 0.3), (*QF(-10.7, v0 + 0.2 + k * 0.19), WT - 0.02), 0.02, 0.02, STEEL, caps=False) for k in range(11)]
def walk(name, u0, v0, u1, v1, e, sup):
    c = QF((u0 + u1) / 2, (v0 + v1) / 2); w, d = u1 - u0, v1 - v0; p = kit.panel(name, "floor", "steelDeck", (*c, e - 0.05), QA, 0, (w, d, 0.1), 1, supports=sup); m = p.mesh(None); m.box((-w / 2, -d / 2, -0.05), (w / 2, d / 2, 0.05), "steel#5c5f61@0.4"); along = w >= d; k = round((w if along else d) / 0.42)
    for i in range(k): t = -(w if along else d) / 2 + (i + 0.5) * (w if along else d) / k; q = [(t - 0.09, -d / 2), (t + 0.09, -d / 2), (t + 0.09, d / 2), (t - 0.09, d / 2)] if along else [(-w / 2, t - 0.09), (w / 2, t - 0.09), (w / 2, t + 0.09), (-w / 2, t + 0.09)]; m.face([(*e_2, 0.053) for e_2 in q], "steel#77797a@0.4", (0, 0, 1))
    return p
for i, u in enumerate((-8.6, -1.2, 6.6)):
    for k, (v0, v1) in enumerate(((-4.75, 0.0), (0.0, 4.75))): walk(f"race.g{i}{k}", u - 0.6, v0, u + 0.6, v1, WT + 0.1, ",".join(f"race.w{j}{t}" for j in ((0, 1, 2) if k == 0 else (2, 3, 4)) for t in ((0,), (1,), (3,))[i]))
    for o in (-1, 1): F_ = Frame(*QF(u, o * 4.76), QA + (0 if o > 0 else math.pi)); s.steps((*F_(0, 1.45), AP), (*F_(0, 0.0), WT + 0.1), 1.2, 6, CONC, deep=0.5)
for k, (a, c, t) in enumerate(((-8.0, -5.5, "20"), (-5.5, -1.8, "21"), (-0.6, 2.6, "22"), (2.6, 6.0, "22"))): walk(f"race.l{k}", a, -0.6, c, 0.6, WT + 0.1, f"race.w{t}")
for u in (-8.6, -1.2, 6.6):
    for o in (-1, 1): a, c = QF(u + o * 0.56, -4.7), QF(u + o * 0.56, 4.7); e = WT + 0.1; [fence(h, f"race.r{u}{o}{j}", (*QF(u + o * 0.56, v0), e), (*QF(u + o * 0.56, v1), e), 1, material="steel#6a7a72@0.4", toe=False, supports=f"race.g{(-8.6, -1.2, 6.6).index(u)}{j}") for j, (v0, v1) in enumerate(((-4.7, -0.65), (0.65, 4.7)))]
# The green roof: posts beside the troughs, two sheets high. A quarter of it is gone.
RP = [(u, v) for u in (-12.2, -4.2, 3.6, 12.2) for v in (-5.5, 5.5)]
for i, (u, v) in enumerate(RP): x, y = QF(u, v); post(h, f"race.p{i}", x, y, AP, 0.45, 0, 0.09, "steel#5d6f66@0.4")
for i, (a, c) in enumerate(((-12.7, -4.2), (-4.2, 3.6), (3.6, 12.7))):
    for side, v in (("a", -1), ("b", 1)):
        if (i, side) == (0, "a"): continue
        for p in kit.slope(f"race.roof{i}{side}", [(*QF(a, v * 5.9), 0.5), (*QF(c, v * 5.9), 0.5), (*QF(c, 0), 1.35), (*QF(a, 0), 1.35)], "steelDeck", 2, GREENROOF, step=(4.4, 99), thickness=0.1, back="corrugated#8aa395@0.3"): p.props["supports"] = ",".join(f"race.p{2 * i + k + (0 if v < 0 else 1)}" for k in (0, 2)); p.props["need"] = 0.6
for i, u in enumerate((-12.2, -4.2, 3.6, 12.2)): m = next(p for p in kit.panels if p.name == f"race.p{2 * i}").mesh((0, 0, 0)); [m.beam((*QF(u, v0), z0), (*QF(u, v1), z1), 0.1, 0.16, "steel#5d6f66@0.4", caps=False) for v0, z0, v1, z1 in ((-5.9, 0.38, 0, 1.22), (0, 1.22, 5.9, 0.38), (-5.5, 0.35, 5.5, 0.35), (0, 0.35, 0, 1.2))]
for i, (u, v) in enumerate(((-4.2, 0.0), (3.6, 0.0))): x, y = QF(u, v); m = next(p for p in kit.panels if p.name == f"race.p{2 + 2 * i}").mesh((0, 0, 0)); m.lathe([(0.22, 0), (0.06, 0.22), (0.06, 0.3)], (x, y, 0.02), CHAR, 10); m.face([(x + 0.17 * math.cos(k), y + 0.17 * math.sin(k), 0.04) for k in (0, 1.05, 2.1, 3.14, 4.19, 5.24)], "paint#fff1cf@0!1", (0, 0, -1)); kit.light((x, y, -0.05), "#ffe9c8", 900, 10, "outside")
for i, (u, v) in enumerate(((-6.4, 5.65), (8.8, 5.65))): F_ = Frame(*QF(u, v), QA); solid(h, f"race.feed{i}", F_, 0, 0.1, AP, 1.0, 0.6, 1.1, 0, "metalSheet", draw=lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.08), "paint#5d7a6a@0.35", "z-"), m.box((-w / 2 - 0.04, -d / 2 - 0.04, t / 2 - 0.08), (w / 2 + 0.04, d / 2 + 0.04, t / 2), CHAR), small(m, "FEED", (0, -d / 2 - 0.005, 0.1), 0.16, WHITE, (1, 0, 0), fit=0.7)))

# ---- The ponds. A stone edge, water, reeds in one corner.
PONDS = [[(-20.6, -31.4), (-15.4, -28.4), (-8.6, -32.2), (-4.4, -38.6), (-5.6, -44.6), (-11.6, -47.4), (-18.8, -44.6), (-22.4, -38.0)], [(-27.6, -46.6), (-23.4, -49.6), (-24.0, -54.6), (-29.4, -56.4), (-33.6, -53.0), (-32.8, -48.4)]]
KT, WZ, BED = -2.42, -2.86, -3.35
for i, ring in enumerate(PONDS):
    cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring); kerbs = []
    for k, (a, c) in enumerate(zip(ring, ring[1:] + ring[:1])):
        n = max(1, round(math.dist(a, c) / 3.6)); pts = [(a[0] + (c[0] - a[0]) * t / n, a[1] + (c[1] - a[1]) * t / n) for t in range(n + 1)]
        for t, (u, v) in enumerate(zip(pts, pts[1:])): l = math.dist(u, v); p = kit.panel(f"pond{i}.{k}{t}", "floor", "limestone", ((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, KT - 0.6), math.atan2(v[1] - u[1], v[0] - u[0]), 0, (l + 0.1, 0.55, 1.2), 0); p.mesh(None).box((-l / 2 - 0.09, -0.275, -0.6), (l / 2 + 0.09, 0.275, 0.6), LIME, "z- z+"); p.mesh(None).box((-l / 2 - 0.1, -0.31, 0.54), (l / 2 + 0.1, 0.31, 0.6), WALLK, "z-"); kerbs.append((p, u, v))
    for p, u, v in kerbs: Turned(p).face([(cx, cy, WZ), (*u, WZ), (*v, WZ)], "paint#3a5a50@0.03" if i == 0 else "paint#4a6650@0.03", (0, 0, 1))
    q_ = random.Random(i + 5)
    for k in range(3 + 4 * (i == 0)): p, u, v = kerbs[(k * 5 + 1) % len(kerbs)]; m = Turned(p); [(lambda a, e, r: m.face([(a + r * math.cos(t), e + r * math.sin(t), WZ + 0.006) for t in (0.3, 1.2, 2.2, 3.2, 4.2, 5.3)], "paint#5f7d45@0.05", (0, 0, 1)))(u[0] + (cx - u[0]) * q_.uniform(0.12, 0.35) + q_.uniform(-0.6, 0.6), u[1] + (cy - u[1]) * q_.uniform(0.12, 0.35) + q_.uniform(-0.6, 0.6), q_.uniform(0.14, 0.3)) for _ in range(6)]
    for k in range(26 if i == 0 else 40): p, u, v = kerbs[(3 + k % 3) % len(kerbs)]; m = Turned(p); a, e, l, w = u[0] + (cx - u[0]) * q_.uniform(0.08, 0.2) + q_.uniform(-0.8, 0.8), u[1] + (cy - u[1]) * q_.uniform(0.08, 0.2) + q_.uniform(-0.8, 0.8), q_.uniform(0.9, 1.7), q_.uniform(0, 6.3); tri = [(a - 0.03 * math.sin(w), e + 0.03 * math.cos(w), WZ), (a + 0.03 * math.sin(w), e - 0.03 * math.cos(w), WZ), (a + 0.2 * math.cos(w), e + 0.2 * math.sin(w), WZ + l)]; m.face(tri, "paint#7d8a4a@0.1", (math.cos(w), math.sin(w), 0)); m.face(tri[::-1], "paint#6f7d42@0.1", (-math.cos(w), -math.sin(w), 0))
# Steps into the ponds, a jetty over the large one, the pipe that fills it.
for i, (x, y, d) in enumerate(((-7.0, -34.6, (-0.8, -0.6)), (-28.2, -46.9, (0.0, -1.0)))): a = math.atan2(d[1], d[0]); [s.block(x + d[0] * (0.45 + 0.34 * k) - 0.18, y + d[1] * (0.45 + 0.34 * k) - 0.7, x + d[0] * (0.45 + 0.34 * k) + 0.18, y + d[1] * (0.45 + 0.34 * k) + 0.7, BED - 0.2, KT - 0.18 * (k + 1), LIME, WALLK, turn=a) for k in range(4)]
JP = [(-22.0, -34.6), (-14.4, -37.2)]; jd = unit((JP[1][0] - JP[0][0], JP[1][1] - JP[0][1], 0)); ja = math.atan2(jd[1], jd[0]); jn = (-jd[1], jd[0]); jl = math.dist(*JP)
for i in range(3): [post(h, f"jetty.p{i}{t}", JP[0][0] + jd[0] * (1.5 + 2.8 * i) + jn[0] * o * 0.7, JP[0][1] + jd[1] * (1.5 + 2.8 * i) + jn[1] * o * 0.7, BED - 0.3, KT - 0.1, 0, 0.09, "planks#6d5a40@0.6") for t, o in (("a", -1), ("b", 1))]
for i in range(2): t = (i + 0.5) / 2 * jl; p = kit.panel(f"jetty.d{i}", "floor", "woodFloor", (JP[0][0] + jd[0] * t, JP[0][1] + jd[1] * t, KT - 0.03), ja, 0, (jl / 2, 1.6, 0.12), 0, supports=f"jetty.p{i}a,jetty.p{i}b,jetty.p{i + 1}a,jetty.p{i + 1}b"); m = p.mesh(None); [m.box((-jl / 4 + k * jl / 24, -0.8, -0.06), (-jl / 4 + (k + 1) * jl / 24 - 0.03, 0.8, 0.06), ("planks#8a7758@0.5", "planks#7e6c50@0.5")[k % 2], "z-") for k in range(12)]
m = Turned(next(p for p in kit.panels if p.name == "jetty.d1")); m.lathe([(0.15, 0), (0.18, 0.32), (0.16, 0.32), (0.14, 0.05), (0, 0.05)], (JP[1][0] - 0.8, JP[1][1] + 0.7, KT + 0.03), "paint#c2521d@0.3", 9)
