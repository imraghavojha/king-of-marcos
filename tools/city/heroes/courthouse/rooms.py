# Furniture, lamps and marks indoors. Runs inside model.py.
g.power = "courthouse"
WARM, SOFT = "#ffd3a0", "#ffe3bd"


def pendant(x, y, z, drop=.9, candela=900, radius=8.5, size=.2, color=SOFT, owner=None):
    m = M(); m.tube([(x, y, z), (x, y, z - drop + size)], .012, "steel#7d6332", 5); m.lathe((x, y, z - .05), [(.09, 0), (.09, .05)], "steel#7d6332", 10)
    m.lathe((x, y, z - drop + size * .8), [(size * .55, 0), (size * .6, .03), (.03, .1)], "steel#7d6332", 10)
    f = min((q for q in g.flats if abs(q[4] - z) < .6), key=lambda q: max(q[0] - x, x - q[2], 0) + max(q[1] - y, y - q[3], 0))[5]
    g.add(m, "pendant", f, inside=1)
    g.lamp(x, y, z - drop - .02, "globe", color, candela, radius, size, owner=f, direction=[0, -1, 0], angle=1.5, softness=.7)


def room(z, x0, y0, x1, y1, n=(2, 1), c=900, top=3.95):
    for i in range(n[0]):
        for j in range(n[1]):
            pendant(x0 + (x1 - x0) * (i + .5) / n[0], y0 + (y1 - y0) * (j + .5) / n[1], z + top, .95, c)


def office(z, x, y, t, seat=True):
    """A desk with its chair behind it. The desk faces +y before turning."""
    c, s = math.cos(t), math.sin(t)
    g.put("desk", F.desk, x, y, z, t, (1.5, .75, .76), build="studSiding")
    g.put("chair", F.chair, x + s * .75, y - c * .75, z, t)
    if seat:
        g.put("visitor", F.chair, x - s * .95 + c * .3, y + c * .95 + s * .3, z, t + pi + .3)


# ---- ground floor
for sx in (-1, 1):
    for sy in (-1, 1):
        pendant(CX + sx * 4.2, CY + sy * 4.2, F1 - .34, .8, 620, 8)
        pendant(CX + sx * 4.2, CY + sy * 4.2, F2 - .34, .8, 620, 8)
        pendant(CX + sx * 4.2, CY + sy * 4.2, AT - .34, .8, 620, 8)
for y0, y1 in ((-4.6, -1.1),):
    for x in (-13.6, -9.0, 9.0, 13.6):
        pendant(x, -2.85, F1 - .34, .8, 560, 7)
for y in (4.0, 8.0, 12.2):
    pendant(-.1, y, F1 - .34, .8, 640, 7.5); pendant(-.1, y, F2 - .34, .8, 640, 7.5); pendant(-.1, y, AT - .34, .8, 640, 7.5)
pendant(-.1, -10.4, F1 - .34, .8, 500, 6)
for s, z in enumerate((F0, F1, F2)):
    room(z, 5.55, -1.1, 15.5, 5.3, (2, 1), 1000); room(z, 5.55, -11.4, 15.5, -8.8, (2, 1), 800); room(z, -9.6, 1.8, -2.4, 14.3, (1, 3), 900)
    pendant(13.8, -6.5, z + 3.95, .95, 700, 6); pendant(4.5, 3.9, z + 3.95, .95, 700, 7); pendant(8.0, 10.5, z + 3.95, .95, 380, 6)
room(F0, -15.7, -11.4, -5.8, -4.7, (2, 1), 1000); room(F0, -15.7, -1.0, -5.8, 5.3, (2, 1), 1000)
for sx, sy in ((-3.9, -8.3), (3.7, -8.3), (3.7, .5), (-3.9, .5)):
    g.put("palm", F.plant, sx, sy, F0, h=1.7)
for x, y, t in ((-5.2, -6.6, -pi / 2), (5.0, -1.2, pi / 2), (5.0, -6.6, pi / 2), (-5.2, -1.2, -pi / 2)):
    g.put("hallbench", F.bench, x, y, F0, t, (1.8, .5, .9))
for z in (F0, F1, F2):
    for y in (3.6, 6.4, 10.0):
        g.put("print", F.picture, -2.18, y, z, -pi / 2, w=.62, h=.8, z=1.35)
g.put("clock", F.clock, -.1, -9.23, F0, 0, z=3.72, r=.27)
# Security desk just inside the north door.
g.put("post", F.counter, 1.0, 12.4, F0, pi / 2, (1.6, .6, 1.05), w=1.6)
# Clerk's office: public counter, then desks and files.
g.put("clerkcounter", F.counter, -4.6, 5.0, F0, -pi / 2, (4.2, .6, 1.05), w=4.2, build="woodDoor")
g.put("till", F.register, -4.6, 6.2, F0, pi / 2)
office(F0, -7.4, 4.0, -pi / 2); office(F0, -7.4, 7.2, -pi / 2); office(F0, -5.2, 12.6, pi, False)
for i in range(5):
    g.put("files", F.cabinet, -9.25, 9.3 + i * .5, F0, -pi / 2, (.46, .6, 1.32), build="metalSheet")
g.put("deeds", F.shelf, -6.8, 13.95, F0, pi, (2.4, .4, 2.3), w=2.4, h=2.3, d=.4, boards=6, kind="books", mat=WALNUT)
# South-west: treasurer. North-west: surveyor's maps. North-east: public waiting. South-east: old sheriff's office.
office(F0, -13.6, -8.2, 0); office(F0, -9.6, -8.4, 0); g.put("safe", F.fridge, -15.2, -10.6, F0, -pi / 2, (.9, .8, 1.5), build="steelColumn", w=.85, h=1.5, mat="paint#2c3b36")
for x in (-8.6, -7.0):
    g.put("ledgers", F.shelf, x, -12.92, F0, 0, (1.5, .4, 2.3), w=1.5, h=2.3, boards=6, kind="books", mat=WALNUT)
g.put("cab", F.cabinet, -6.05, -6.0, F0, pi / 2, (.46, .6, 1.32), build="metalSheet"); g.put("sofa", F.sofa, -12.5, -5.2, F0, pi, (1.9, .85, .85), w=1.9)
g.put("maptable", F.table, -10.8, 2.6, F0, 0, (2.6, 1.3, .8), w=2.6, d=1.3, h=.8, post=False, top=WALNUT, leg=WALNUT)
g.put("maps", lambda m: [F.papers(m, .81, .9, 9), m.tube([(-1.0, .3, .84), (.2, .42, .84)], .035, "paint#e6dfcc", 8)], -10.8, 2.6, F0)
g.put("mapshelf", F.shelf, -14.0, 4.95, F0, pi, (2.6, .5, 2.2), w=2.6, h=2.2, d=.5, boards=7, kind="cloth", mat=WALNUT)
for y in (.6, 2.2, 3.8):
    for x in (8.2, 11.6):
        g.put("wait", F.pew, x, y, F0, 0, (2.4, .5, .95), w=2.4)
g.put("notice", F.sheet, 15.4, 4.2, F0, pi / 2, w=1.2, h=.9, back="planks#9a7a50", ink=(CREAM := "paint#e6dfcc", "paint#e9e7e0"), n=12)
g.put("water", F.cabinet, 14.9, .1, F0, pi / 2, (.4, .4, 1.1), w=.4, d=.4, h=1.1, n=1)
office(F0, 9.0, -10.0, 0); office(F0, 13.6, -8.6, pi / 2, False)
g.put("rifles", F.rifles, 13.0, -11.38, F0, 0, w=2.2, n=8); g.put("cab", F.cabinet, 6.2, -12.6, F0, 0, (.46, .6, 1.32), build="metalSheet"); g.put("cab", F.cabinet, 6.8, -12.6, F0, 0, (.46, .6, 1.32), build="metalSheet")
g.put("boxes", F.file_boxes, 8.6, -12.7, F0, .2); g.put("boxes", F.file_boxes, 7.7, 8.0, F0, .4); g.put("boxes", F.file_boxes, 8.4, 9.2, F0, 1.4)
g.put("rack", F.shelf, 5.2, 13.95, F0, pi, (2.8, .4, 2.2), w=2.8, kind="boxes"); g.put("vaultshelf", F.shelf, -14.9, 9.3, F0, -pi / 2, (3.6, .5, 2.4), w=3.6, h=2.4, d=.5, boards=6, kind="books")
g.put("vaultshelf", F.shelf, -10.75, 9.3, F0, pi / 2, (3.6, .5, 2.4), w=3.6, h=2.4, d=.5, boards=6, kind=("books", "boxes")); pendant(-12.8, 9.2, AN - .34, .6, 420, 6)

# ---- courtroom, first and second floors of the west wing
J = F1
dais = g.floor("dais", -15.7, -7.4, -12.6, 1.4, J + .35, "woodFloor", OAK, WALNUT, .33, 1, edge=WALNUT, supports=",".join(o[5].name for o in g.flats if o[4] == F1 and o[0] < -12 and o[3] < 6)[:0] or g.under(-14, -3, F1).name, inside=1)


def bench_(m):
    m.box((-1.75, -.35, 0), (1.75, .35, 1.1), WALNUT, "z").box((-1.9, -.4, 1.1), (1.9, .5, 1.16), WALNUT)
    for i in range(5):
        a = -1.65 + .67 * i
        m.box((a, .35, .15), (a + .58, .385, .95), "planks#6e4a30@0.1", "y").box((a + .08, .385, .25), (a + .5, .4, .85), WALNUT, "y")
    m.lathe((1.2, 0, 1.16), [(.09, 0), (.02, .03), (.02, .3)], "steel#a98a4c", 8).lathe((1.2, 0, 1.44), [(.13, 0), (.07, .13), (0, .14)], "paint#33523f", 10)
    F.papers(m, 1.165, .5)


g.put("judge", bench_, -13.6, -3.0, J + .35, -pi / 2, (3.6, .7, 1.16), storey=1, build="studBrick")
g.put("judgechair", F.sofa, -14.7, -3.0, J + .35, -pi / 2, (.95, .8, 1.0), storey=1, w=.95, mat="paint#4b2420")
g.put("witness", F.counter, -13.0, -.1, J + .35, -pi / 2, (1.2, .5, .95), storey=1, w=1.2, d=.45, h=.95, top=WALNUT, face=WALNUT); g.put("wchair", F.chair, -13.7, -.1, J + .35, -pi / 2, mat=WALNUT)
g.put("clerk", F.desk, -12.0, -5.6, J, -pi / 2, (1.5, .75, .76)); g.put("clerkchair", F.chair, -12.7, -5.6, J, -pi / 2)
for y in (-5.9, -.4):
    g.put("counsel", F.table, -10.9, y, J, 0, (1.0, 2.2, .78), w=1.0, d=2.2, h=.78, post=False, top=WALNUT, leg=WALNUT); g.put("papers", lambda m: F.papers(m, .785, .3, 7), -10.9, y, J)
    for d in (-.55, .55):
        g.put("cchair", F.chair, -10.15, y + d, J, pi / 2, mat=WALNUT, seat="paint#6b2a25")
for r_ in range(2):                                      # jury box along the north wall
    for i in range(6):
        g.put("juror", F.chair, -15.0 + i * .62, 4.75 - r_ * .85, J, pi, mat=WALNUT, seat="paint#6b2a25")
rail("jurybar", (-15.5, 3.2), (-11.4, 3.2), J, 1, .95, WALNUT, WALNUT)
for a, b in (((-9.75, -11.3), (-9.75, -8.6)), ((-9.75, -7.0), (-9.75, -4.0)), ((-9.75, -2.0), (-9.75, .7)), ((-9.75, 2.3), (-9.75, 5.2))):
    rail(f"bar{a[1]}", a, b, J, 1, .9, WALNUT, WALNUT)
for x in (-9.0, -7.9, -6.8):
    for y, w in ((-9.95, 2.4), (-5.6, 2.6), (-.65, 2.4), (3.9, 2.6)):         # rows end where the gates in the bar are
        g.put("pew", F.pew, x, y, J, pi / 2, (w, .5, .95), w=w)
for y0, y1 in ((-11.3, -8.4), (-8.4, -5.5), (-5.5, -2.6), (-2.6, .3), (.3, 3.0), (3.0, 5.25)):
    rail(f"galleryfront{y0}", (-8.95, y0), (-8.95, y1), F2, 2, 1.0, WALNUT, WALNUT)
for y, w in ((-10.0, 2.2), (-4.0, 3.6), (3.4, 2.6)):
    g.put("gpew", F.pew, -6.9, y, F2, pi / 2, (w, .5, .95), w=w)
m = M()
for y in (-9.2, -6.1, -3.0, .1, 3.2):
    m.box((-15.77, y - .16, AT - .72), (-9.0, y + .16, AT - .34), WALNUT, "Z")
m.box((-15.77, -4.6, F1 + 2.0), (-15.7, -1.4, F1 + 4.6), "canvas#5d211f").box((-15.7, -3.6, F1 + 2.6), (-15.67, -2.4, F1 + 3.8), "paint#b8944a")
g.add(m, "beams", min((q for q in g.flats if abs(q[4] - AT) < .1), key=lambda q: abs(q[0] + 14) + abs(q[1] + 5))[5], inside=1)
for x in (-14.0, -10.9):
    for y in (-8.5, -3.0, 2.6):
        pendant(x, y, AT - .34, 3.1, 1500, 11, .3)
for y in (-9.0, -3.0, 3.0):
    pendant(-7.3, y, F2 - .3, .7, 520, 6.5); pendant(-7.3, y, AT - .34, .8, 520, 6.5)

# ---- first and second floor rooms
office(F1, 12.4, 2.4, -pi / 2); g.put("lawbooks", F.shelf, 9.2, 4.95, F1, pi, (3.0, .4, 2.6), w=3.0, h=2.6, boards=6, kind="books", mat=WALNUT); g.put("rug", F.rug, 12.0, 2.2, F1, 0, w=3.2, d=2.6); g.put("sofa", F.sofa, 8.6, -.4, F1, 0, (1.9, .85, .85), w=1.9)
office(F1, 9.0, -10.0, 0); office(F1, 13.7, -9.6, 0); g.put("cab", F.cabinet, 12.5, -6.0, F1, -pi / 2, (.46, .6, 1.32), build="metalSheet")
for z in (F1,):
    for y in (3.9, 6.1, 8.3, 10.5):
        g.put("stack", F.shelf, -6.4, y, z, 0, (3.0, .45, 2.4), w=3.0, h=2.4, d=.45, boards=6, kind=("books", "boxes", "books"))
g.put("jurytable", F.table, -6.0, 11.2, F2, 0, (3.4, 1.3, .77), w=3.4, d=1.3, post=False, top=WALNUT, leg=WALNUT)
for i in range(5):
    for sgn in (-1, 1):
        g.put("jchair", F.chair, -7.4 + i * .7, 11.2 + sgn * 1.0, F2, pi if sgn > 0 else 0, mat=WALNUT)
office(F2, -7.2, 4.6, -pi / 2); g.put("maps", F.shelf, -9.35, 6.4, F2, -pi / 2, (2.0, .4, 2.2), w=2.0, kind="cloth")
for x in (8.6, 11.0, 13.4):
    office(F2, x, 2.6, 0, False)
g.put("copier", F.fridge, 6.4, 4.7, F2, pi, (1.0, .75, 1.1), w=1.0, h=1.1, mat="paint#c9c7bd"); g.put("store", F.shelf, 9.6, -11.1, F2, 0, (3.0, .4, 2.2), w=3.0, kind="boxes"); g.put("store", F.shelf, 13.4, -11.1, F2, 0, (2.8, .4, 2.2), w=2.8, kind="books")
for x, y, t in ((9.0, 1.2, .3), (10.2, -.4, .9), (8.0, .3, 0)):
    g.put("trunk", F.crate, x, y, AT, t, (.7, .5, .45), w=.7, d=.5, h=.45)
for k in range(8):                                       # lamps round the drum
    a = TAU * (k + .5) / 8; g.lamp(CX + 4.7 * math.cos(a), CY + 4.7 * math.sin(a), 17.6, "globe", WARM, 260, 8, .09)

P = g.place
P("Rotunda", CX, CY, F0, "room"); P("South vestibule", AX, -10.4, F0, "room"); P("North hall", -.1, 6.0, F0, "room"); P("Clerk's counter", -3.4, 7.6, F0, "room"); P("Treasurer", -11.6, -6.5, F0, "room")
P("Map room", -9.0, 1.2, F0, "room"); P("Waiting room", 13.9, 2.0, F0, "room"); P("Sheriff's office", 11.4, -10.6, F0, "room"); P("Main stair foot", 5.6, 5.6, F0, "stair"); P("Service stair foot", 6.4, -6.0, F0, "stair")
P("First floor ring", CX + 4.3, CY, F1, "room"); P("Courtroom well", -11.6, -3.0, F1, "room"); P("Courtroom door south", -6.15, -7.65, F1, "door"); P("Courtroom door north", -6.15, -.15, F1, "door"); P("Judge", -14.0, -4.9, F1 + .35, "spot")
P("Courtroom gallery", -8.3, -7.4, F2, "room"); P("Judge's chambers", 10.6, .5, F1, "room"); P("Records", -9.2, 5.0, F1, "room"); P("Second floor ring", CX + 4.3, CY, F2, "room"); P("Jury room", -4.0, 12.8, F2, "room")
P("Attic", 8.4, -2.6, AT, "room"); P("Dome gallery east", 4.0, CY, GAL, "roof"); P("Dome gallery south", CX, CY - 4.2, GAL, "roof"); P("Dome gallery west", CX - 4.2, CY, GAL, "roof"); P("North roof", -3.6, 9.6, AT, "roof"); P("Stair house door", 1.5, 5.8, AT, "door")
P("South door", AX, -12.6, F0, "door"); P("North door", AX, 15.6, F0, "door"); P("East door", 16.6, -2.85, F0, "door"); P("West door", -16.9, -2.85, F0, "door")
R_ = g.route
main = lambda z0, z1: [(5.775, 6.0, z0), (5.775, 10.8, (z0 + z1) / 2), (3.425, 10.8, (z0 + z1) / 2), (3.425, 5.8, z1)]
serv = lambda z0, z1: [(6.7, -7.82, z0), (11.2, -7.82, (z0 + z1) / 2), (11.2, -6.18, (z0 + z1) / 2), (6.5, -6.18, z1)]
R_("south door to rotunda", (AX, -21.6, g.ground(AX, -21.6)), (AX, -17.1, F0), (AX + 3.18, -17.05, F0), (AX + 3.18, -12.9, F0), (AX, -12.7, F0), (AX, -10.4, F0), (CX, CY, F0))
R_("main stair to the roof", (-.1, 4.0, F0), (3.4, 4.6, F0), (5.775, 5.4, F0), *main(F0, F1), (5.775, 5.5, F1), *main(F1, F2), (5.775, 5.5, F2), *main(F2, AT), (1.4, 5.8, AT), (-.1, 6.4, AT), (-.1, 2.6, GAL), (-.1, .2, GAL))
R_("service stair to the attic", (6.45, -3.0, F0), (6.45, -5.2, F0), *serv(F0, F1), (6.45, -7.82, F1), *serv(F1, F2), (6.45, -7.82, F2), *serv(F2, AT), (6.5, -4.97, AT), (8.4, -4.97, AT), (8.4, CY, AT), (4.2, CY, GAL))
R_("east to west through the rotunda", (17.4, -2.85, F0), (9.0, -2.85, F0), (4.6, -3.4, F0), (-5.0, -3.4, F0), (-10, -2.85, F0), (-17.0, -2.85, F0))
