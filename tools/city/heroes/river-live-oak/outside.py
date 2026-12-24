# Live Oak: terraces, yard, garden court, roof. Run by model.py.
land = terrain(HERE); f_ = lambda x, y: (x, y, land(x, y) + 0.015)
PAVED, BRICKSIDE = "concrete#c4baa7@0.4", BUFFDARK

# ---- The front of the long hall: ribs, a row of openings like the edge of a film, the name.
f = O.faces["front"]
for i in range(9):
    u = 9.3 + i * 4.25
    for z0, z1 in ((BASE + 0.02, U - 0.01), (U + 0.01, TOP - 0.12)): O.mesh("front", u, (z0 + z1) / 2).box((u - 0.07, 0, z0), (u + 0.07, 0.11, z1), DARK2, "y- z- z+")
for i in range(33): u = 9.95 + i * 1.03; O.mesh("front", u, 8.7).box((u - 0.2, 0, 8.55), (u + 0.2, 0.025, 8.95), "paint#b9b2a2@0.2", "y-")
def words(edge, text, s_, z_, high, wide, mat="paint#e6dfcc@0.08"):
    m, F = outer(O, edge, s_, z_); m.text(text, F(0, -0.02, z_), high, mat, 0.07, right=F.way(1, 0), fit=wide, solid=0.05)
words("front", "LIVE OAT HALL", front(-3.4), 6.55, 0.95, 12.6); words("yard", "STAGE A", yard(4.6), 6.3, 0.62, 4.0); words("yard", "SHOP", yard(-5.4), 4.35 + 0.05, 0.4, 2.6); words("plaza", "FILM AND TELEVISION", plaza(-5.4), 3.35, 0.36, 8.5)
for edge, us in (("front", (8.7, 26.5, 43.2)), ("yard", (24.6,)), ("back", (0.4, 12.2)), ("court", (0.5, 23.3)), ("plaza", (0.5, 14.6))):
    for u in us:
        for z0, z1 in ((0.0, U), (U, ROOF)): z0 = max(z0, land(*O.faces[edge].point(u)[:2]) + 0.05); m = O.mesh(edge, u, (z0 + z1) / 2); m.box((u - 0.055, 0.02, z0), (u + 0.055, 0.16, z1), CHAR, "z- z+")
        O.mesh(edge, u, 8).box((u - 0.15, 0.0, ROOF - 0.25), (u + 0.15, 0.24, ROOF + 0.02), CHAR)
for i, (y, t, l, c, k) in enumerate(((-11.6, "OAK|KING", "COMING IN SPRING", "paint#33402e@0.1", "paint#c9a02c@0.05"), (-8.4, "NIGHT|BUS", "A STUDENT FILM 2024", "paint#6b1f2a@0.1", None), (-5.2, "TIN|ROOF", "A STUDENT FILM 2022", "paint#7a3a2a@0.1", None))):
    m, F = outer(O, "plaza", plaza(y), 1.5); film_poster(m, Frame(*F(0, -0.075), F.angle), 0, 0, G - 0.25, t, l, c, "paint#f0e2c4@0.05", 1.2, 1.75, 0.9, sun=k)
for edge, u in (("front", front(-5.6)), ("front", front(9.6)), ("yard", yard(-0.2)), ("yard", yard(-3.0)), ("shopside", 4.6), ("legside", 5.4)): sconce(h, O, edge, u, 3.0, "outside")
for x in (-16.9, -12.4): m, F = outer(O, "front", front(x), 3.0); sconce(h, O, "front", front(x), 3.55, "outside", candela=700)
m, F = outer(O, "yard", yard(13.0 - 0.75), 2.0)

# ---- The great door of stage A, slid aside on its rail.
dp = O.at("yard", yard(4.4), 2)[1].name; door_ = kit.panel("greatdoor", "door", "metalDoor", (X1 + 0.24, 4.35, G + 2.6), -math.pi / 2, 0, (5.3, 5.2, 0.2), 0, supports=dp); m = door_.mesh(None); m.box((-2.65, -0.1, -2.6), (2.65, 0.1, 2.6), "seamMetal#6d2a26@0.3")
for x in (-2.6, 0, 2.6): m.box((x - 0.05, 0.1, -2.6), (x + 0.05, 0.13, 2.6), CHAR, "y-")
for e in (-2.5, 0, 2.5): m.box((-2.65, 0.1, e - 0.06), (2.65, 0.13, e + 0.06), CHAR, "y-")
m.text("A", (0.0, 0.135, -1.3), 2.2, "paint#e6dfcc@0.2", 0.004, right=(-1, 0, 0), fit=5); m.box((-2.45, 0.1, -1.7), (-2.35, 0.22, -0.9), STEEL)
rail_ = O.mesh("yard", yard(7.0), 5.6); u0, u1 = yard(12.5), yard(1.6)
for a, c in ((u0, yard(7.0)), (yard(7.0), u1)): O.mesh("yard", (a + c) / 2, 5.7).box((a, 0.0, 5.52), (c, 0.36, 5.7), CHAR, "y-")
for u in (yard(2.0), yard(4.4), yard(6.7)): O.mesh("yard", u, 5.65).box((u - 0.1, 0.12, 5.4), (u + 0.1, 0.3, 5.56), STEEL)

# ---- The terrace round the glass corner: steps to the plaza and the road, a ramp along the wall.
TX, TY = -24.6, 15.5
T_ = [(TX, 2.0, X0, 7.0), (TX, 7.0, X0, Y1), (TX, Y1, X0, TY), (X0, Y1, -12.4, TY)]
for r_ in T_: s.pad(*r_, G, 1.3, PAVED, BRICKSIDE, cut=4.4)
way_down(s, land, (TX, 8.7), (-1, 0), 4.6, G, always="steps", over=PAVED); way_down(s, land, (-15.6, TY), (0, 1), 4.6, G, always="steps", over=PAVED)
gz = land(-23.1, -7.2); s.ramp((-23.1, -7.2, gz + 0.01), (-23.1, 2.0, G), 1.9, PAVED)
s.pipe_rail((-24.0, -7.0, gz + 0.02), (-24.0, 2.0, G)); s.pipe_rail((TX + 0.08, 2.1, G), (TX + 0.08, 6.3, G)); s.pipe_rail((TX + 0.08, 11.1, G), (TX + 0.08, TY - 0.1, G)); s.pipe_rail((TX + 0.1, TY - 0.08, G), (-18.0, TY - 0.08, G)); s.pipe_rail((-12.48, Y1 + 0.2, G), (-12.48, TY - 0.1, G))
s.planter(-20.9, 13.9, -18.4, 15.2, G, 0.5, BUFF, "stucco#d2c8b2@0.4", seed=4); s.planter(-24.3, 12.4, -23.1, 15.0, G, 0.5, BUFF, "stucco#d2c8b2@0.4", seed=9)
s.bench(-22.0, 4.4, G, -math.pi / 2); s.bin(-24.1, 5.9, G); s.totem(-27.6, 14.4, land(-27.6, 14.4), math.radians(-52), "LIVE OAT", ("FILM AND TELEVISION", "DELIVERIES IN THE YARD"))
for x, y in ((-28.2, 1.5), (-9.6, 18.4), (12.4, 18.6)): s.lamp(x, y, land(x, y), circuit="walk")
# The two doors of the stages on the road side.
for x, w in ((-5.6, 3.0), (9.6, 2.4)): s.pad(x - w / 2, Y1, x + w / 2, 14.5, G, 1.0, PAVED, BRICKSIDE); way_down(s, land, (x, 14.5), (0, 1), w - 0.4, G, over=PAVED)
s.pipe_rail((-7.05, Y1 + 0.1, G), (-7.05, 14.4, G)); s.pipe_rail((-4.15, Y1 + 0.1, G), (-4.15, 14.4, G))

# ---- The yard: a level apron bent up to the service drive.
YX, YE, YS = 27.2, 31.8, [12.88, 10.0, 7.2, 4.4, 1.6, -1.2, -4.0, -6.8, -9.2]
s.pad(X1, -9.2, YX, 12.88, G, 0.5, WORN, WORN, cut=4.6); skirt(h, "drive", [(YX, y, G) for y in YS], [f_(YE, y) for y in YS])
s.wall([(X1 + 0.1, -9.35), (YX, -9.35), (YE, -9.35)], -0.2, [land(X1, -9.6) + 0.35, land(YX, -9.6) + 0.3, land(YE, -9.6) + 0.12], 0.3, "ledgestone#b5a88e@0.5", STONE)
for y in (12.5, 6.85, 1.2, -1.6): s.bollard(X1 + 0.55, y, G)
lz = land(29.0, 15.2); lorry(h, "gripvan", 27.0, 16.0, land(27, 16) - 0.02, math.pi / 2, words=("OAK KING", "GRIP AND LIGHTS"))
skip(h, "skip0", 24.0, -7.9, G, math.pi, colour="paint#3a5a44@0.4"); skip(h, "skip1", 26.3, -7.95, G, math.pi + 0.06, colour="paint#4a4d50@0.4")
def generator(m, w, d, t): e = -t / 2; m.box((-w / 2, -d / 2, e + 0.5), (w / 2, d / 2, t / 2), "paint#c9a02c@0.35"); [m.upright([(x, e + 0.75), (x + 0.5, e + 0.75), (x + 0.5, t / 2 - 0.2), (x, t / 2 - 0.2)], o * (d / 2 + 0.004), CHAR, o) for x in (-w / 2 + 0.2, w / 2 - 0.7) for o in (1, -1)]; [wheel_(m, (x, y, e + 0.33), 0.33, 0.2) for x in (0,) for y in ()]; [m.tube((0, o * d / 2, e + 0.33), (0, o * (d / 2 + 0.18), e + 0.33), 0.33, "paint#1a1a1b@0.4", 12) for o in (1, -1)]; m.beam((-w / 2, 0, e + 0.6), (-w / 2 - 0.9, 0, e + 0.45), 0.08, 0.08, CHAR); m.tube((w / 2 - 0.4, 0, t / 2), (w / 2 - 0.4, 0, t / 2 + 0.3), 0.05, CHAR, 8); small(m, "QUIET 60 KW", (0, -d / 2 - 0.005, e + 1.0), 0.14, BLACK, (1, 0, 0), fit=1.0)
outdoor(h, "generator", 25.4, 10.9, G, 2.5, 1.2, 1.6, generator, 0.12); lo = lambda x, y: stand_on(h, x, y)
m = lo(24.5, 10); cable(m, [(24.4, 10.7, G + 0.02), (23.6, 9.6, G + 0.02), (22.4, 9.4, G + 0.02)], 0.02); [m.box((22.7 + i * 0.55, 9.05, G), (23.2 + i * 0.55, 9.85, G + 0.06), YELLOW if i % 2 else BLACK, "z-") for i in range(2)]
for x, y in ((24.2, 8.1), (25.9, 7.4), (24.0, 12.3), (30.4, 6.2)): (lambda zz: cone(lo(x, y), x, y, zz))(G if x < YX else G + (land(YE, y) - G) * (x - YX) / (YE - YX))
def flats_(m, w, d, t): [m.box((-w / 2 + 0.1 * (i % 3), -d / 2 + i * 0.09, -t / 2), (w / 2 - 0.12 * ((i + 1) % 3), -d / 2 + i * 0.09 + 0.05, t / 2 - 0.25 * (i % 2)), (PLY, "ashlar#8f897a@0.5", "lumber#a98557@0.4")[i % 3], "z-") for i in range(5)]
m = lo(24.6, -5.4); pallet(m, Frame(), 25.9, -5.2, G, "sacks", 0.65, 3); pallet(m, Frame(0, 0, 0.12), 25.6, -3.6 - 3.1, G); s.block(25.35, -5.7, 26.45, -4.7, G, G + 0.75, BLACK, draw=lambda m, w, d, t: None)

# ---- The garden court: a walk under the windows, gravel, grasses, a low wall against the slope, the crew's lunch table.
CN = -12.7
s.pad(-14.07, -8.1, 9.7, -6.26, G, 0.7, PAVED, PAVED, cut=4.0); s.pad(4.9, CN, 9.7, -8.1, G, 0.6, PAVED, PAVED, cut=4.8); s.pad(-14.07, -14.4, -12.2, -8.1, G, 0.7, PAVED, PAVED, cut=4.2)
s.pad(-12.2, CN, 4.9, -8.1, G - 0.06, 0.6, "gravelRoof#b9a98a@0.4", PAVED, cut=4.4)
s.wall([(-9.0, CN - 0.15), (-2.0, CN - 0.15), (6.3, CN - 0.15)], -0.3, [G + 0.05, 0.62, 0.95], 0.34, "ledgestone#b5a88e@0.5", STONE); s.wall([(8.7, CN - 0.15), (9.6, CN - 0.15)], -0.3, 1.05, 0.34, "ledgestone#b5a88e@0.5", STONE)
gz = land(7.5, CN - 0.95); s.steps((7.5, CN, G), (7.5, CN - 0.75, gz + 0.02), 2.3, 3, PAVED); s.pad(6.3, CN - 2.3, 8.7, CN - 0.75, gz + 0.02, 0.5, PAVED, PAVED)
for i, (x0, y0, x1, y1) in enumerate(((-10.6, -12.2, -7.4, -10.6), (-5.6, -12.2, -1.4, -10.9), (0.6, -12.2, 4.2, -10.4))): s.planter(x0, y0, x1, y1, G - 0.06, 0.42, "ledgestone#b5a88e@0.5", STONE, seed=20 + i)
picnic(h, "lunch0", -8.4, -9.35, G - 0.06, 0.1); picnic(h, "lunch1", 2.4, -9.2 + 0.1, G - 0.06, -0.2); m = lo(-3, -9.6); track(m, Frame(), -5.6, -0.4, -9.55, G - 0.06); stand(m, -11.4, -9.6, G - 0.06, 2.2, 0.5); apple(m, Frame(), -1.2, -10.4, G - 0.06, 3, 0.3); s.bin(9.0, -9.3 - 1.6, G)
# The steel stair on the court side: to the camera room on the second floor, and on to the roof.
SY, SW = -7.0, 1.2
def landing_(name, x0, x1, z, k, posts):
    names = []
    for i, x in enumerate(posts):
        for j, y in enumerate((SY - 0.72, SY + 0.6)): names.append(f"{name}.p{i}{j}"); q = post(h, names[-1], x, y, G, z - 0.1, 0, 0.06)
    p = grate(h, name, x0, SY - 0.74, x1, SY + 0.68, z, k, ",".join(names))[0]; return p
L1 = landing_("cs.land1", -2.95, -1.45, U, 1, (-2.8, -1.6)); L2 = landing_("cs.land2", -11.4, -9.95, TOP + 0.08, 2, (-11.3, -10.05))
stair_to(h, "cs.a", (4.45, SY, G), (-1.45, SY, U), SW, 0); stair_to(h, "cs.b", (-2.95, SY, U), (-9.95, SY, TOP + 0.08), SW, 1, supports=L1.name)
fence(h, "cs.r1", (-2.95, SY - 0.7, U), (-1.45, SY - 0.7, U), 1, supports=L1.name); fence(h, "cs.r2", (-11.4, SY - 0.7, TOP + 0.08), (-9.95, SY - 0.7, TOP + 0.08), 2, supports=L2.name); fence(h, "cs.r3", (-11.36, SY - 0.7, TOP + 0.08), (-11.36, SY + 0.7, TOP + 0.08), 2, supports=L2.name)
for x in (-5.2, -7.6): [post(h, f"cs.q{x}{j}", x, y, G, U + (TOP - U) * (-2.95 - x) / 7.0 - 0.35, 0, 0.06) for j, y in enumerate((SY - 0.55, SY + 0.55))]
st = kit.panel("cs.down", "floor", "steelDeck", (-10.67, -5.75, ROOF + 0.13), 0, 0, (1.4, 0.7, 0.26), 2); st.mesh(None).box((-0.7, -0.35, -0.13), (0.7, 0.35, 0.13), "steel#7d8083@0.35", "z-")

# ---- The roof: the seam between the two halves, six air handlers in a row, the shop's three, vents.
for i in range(10): x0 = X0 + 0.35 + i * 4.33; m = b.above(x0 + 2, 0.98, 6); p_ = min((q for q in kit.panels if q.name.startswith("roof.") and q.center[1] > 1), key=lambda q: math.dist(q.center[:2], (x0 + 2.1, 3))); p_.box_mesh().box((x0, 0.86, ROOF), (x0 + 4.33, 1.12, ROOF + 0.22), PALE_COPE, "z- x- x+")
onroof = lambda x, y: min((q for q in kit.panels if q.name.startswith("roof.")), key=lambda q: max(0, abs(q.center[0] - x) - q.props["size"][0] / 2) + max(0, abs(q.center[1] - y) - q.props["size"][1] / 2))
for i, x in enumerate((-13.0, -8.4, -4.6, 0.0, 4.2, 8.8)): rooftop(h, f"ahu{i}", x, -2.55 + 0.25 * (i % 2), ROOF, 2.6 if i % 3 == 0 else 2.0, 1.8, 1.4 if i % 2 else 1.6, 2, supports=onroof(x, -2.5).name)
for i, (x, y) in enumerate(((14.6, -8.6), (17.4, -9.1), (20.1, -8.4))): rooftop(h, f"unit{i}", x, y, ROOF, 1.7, 1.5, 1.15, 2, supports=onroof(x, y).name)
for x, y in ((-17.6, -10.6), (-17.0, -4.4), (18.6, -3.4)): m = onroof(x, y).box_mesh(); m.lathe([(0.2, 0), (0.2, 0.45), (0.32, 0.5), (0.3, 0.62), (0.0, 0.72)], (x, y, ROOF), ZINC, 12)
for x0, x1 in ((-11.7, -9.6), (-3.4, -1.2), (5.3, 7.5)): m = onroof((x0 + x1) / 2, -2.4).box_mesh(); m.box((x0, -2.75, ROOF + 0.35), (x1, -2.15, ROOF + 0.8), ZINC)
for i in range(6): x = X0 + 4 + i * 6.6; m = onroof(x, 6.8).box_mesh(); m.box((x - 0.35, 6.45, ROOF), (x + 0.35, 7.15, ROOF + 0.3), ZINC, "z-")
