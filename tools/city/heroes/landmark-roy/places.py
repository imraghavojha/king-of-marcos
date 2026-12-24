"""Places for the mission, in world coordinates in PLACES.md. Runs inside model.py."""
pl = kit.place


def far(m):
    """The silhouette from more than 300 m."""
    def side_(a, z, lo_, hi, mat, bands=()):
        l = math.dist(a, z); n = ((a[1] - z[1]) / l, (z[0] - a[0]) / l, 0); m.quad((*a, lo_), (*z, lo_), (*z, hi), (*a, hi), mat, n)
        for u, v, z0, z1, col in bands:
            p, q = [(a[0] + (z[0] - a[0]) * t / l + n[0] * 0.06, a[1] + (z[1] - a[1]) * t / l + n[1] * 0.06) for t in (u, v)]; m.quad((*p, z0), (*q, z0), (*q, z1), (*p, z1), col, n)
    def block_(x0, y0, x1, y1, lo_, hi, mat=BRICK, top=RED, bands=None):
        c = box(x0, y0, x1, y1); [side_(a, z, lo_, hi, mat, (bands or {}).get(i, ())) for i, (a, z) in enumerate(zip(c, c[1:] + c[:1]))]; m.face([(*q, hi) for q in c], top, (0, 0, 1))
    W_ = "paint#3a3733@0.1"; r_ = lambda n, ks: [(1.0, n - 1.0, L[k] + (1.0 if k == 4 else 1.3), L[k] + (3.3 if k == 4 else 2.4), W_) for k in ks]
    block_(X0, Y0, X1, Y1, DEEP + 1, RP, bands={0: r_(14.4, (1, 2, 3, 4)), 1: r_(48, (2, 3, 4)), 2: [(1, 14, L[3] + 1.3, L[3] + 2.4, W_), (1, 14, L[4] + 1, L[4] + 3.3, W_), (28.4, 33.4, L[1], Z2, W_), (34.8, 39.8, L[1], Z2, W_)], 3: r_(48, (3, 4)) + [(1.2, 6.2, L[1], Z2, W_), (7.2, 12.2, L[1], Z2, W_)]})
    block_(NX0, Y1, NX1, NY1, DEEP + 1, NROOF + 0.65); block_(TX, -12.27, 29.27, -0.98, 0.4, 26.0); block_(-41.9, LY0, X0, LY1, -3, LTOP + 0.3, "paint#4a5559@0.1", "paint#5b7fa6@0.1"); block_(-42.8, Y0, LX, LY0, -3, NROOF + 0.65); block_(-41, LY1, LX, 11, -4, L[1] + 0.9)
kit.far.append(far)

for n, p, note in (("Forecourt doors, left field, right side", (X1 - 1.0, -17.5, L[1]), "entrance floor, the glass corner"), ("Forecourt doors, right field, right side", (X1 - 1.0, -23.85, L[1]), "entrance floor"), ("Corner doors, south side, near the corner", (24.4, Y0 + 1.0, L[1]), "entrance floor"), ("Corner doors, south side, far", (18.3, Y0 + 1.0, L[1]), "entrance floor"),
                   ("South court door", (X0 + 1.2, -20.25, L[1]), "entrance floor, into the preparation room"), ("Link door to the south court", (-24.8, LY0 + 1.0, L[1]), "entrance floor"), ("Common room door", (LX - 1.0, -20.2, L[1]), "entrance floor"),
                   ("Yard door of the back stair", (-17.5, Y1 - 1.0, L[0]), "yard floor"), ("Sunken court door of the back stair", (X0 + 1.2, 4.7, L[0]), "yard floor"), ("Forge, small yard door", (NX0 + 1.2, 16.3, L[0]), "yard floor"), ("Forge, roll door", (NX0 + 1.4, 21.1, L[0]), "yard floor, 4.6 x 4.6"), ("Gun bay, roll door", (NX0 + 1.4, 33.3, L[0]), "yard floor, 4.6 x 4.6"), ("Street door at the forge level", (-3.5, NY1 - 1.0, L[0]), "yard floor, down four steps from Comanche Street"),
                   ("Machine hall, garden door", (NX1 - 1.0, 20.5, L[1]), "entrance floor"), ("Machine hall, street door", (21.1, NY1 - 1.0, L[1]), "entrance floor, outside stair to Comanche Street"),
                   ("Terrace door of the link", (-36.9, LY1 - 1.0, L[1]), "onto the roof of the switch room"), ("Works roof, door by the back stair side", (3.4, Y1 - 1.0, L[2]), "second floor, onto the roof of the works"), ("Works roof, door at the garden end", (21.7, Y1 - 1.0, L[2]), "second floor, onto the roof of the works"), ("Common room roof door", (-35.9, LY0 + 1.0, L[2]), "second floor of the link")): pl("Doors to the outside", n, p, note)
LEVEL = ("yard", "entrance", "second", "third", "fourth", "roof")
for k in range(1, 5): pl("Stairs", f"Tower stair, {LEVEL[k]} floor: foot", (22.6, -2.3, L[k])); pl("Stairs", f"Tower stair, {LEVEL[k + 1]} {'floor' if k < 4 else 'level'}: head", (22.6, -3.9, LV[k + 1]))
for k in range(0, 5): pl("Stairs", f"Back stair, {LEVEL[k]} floor: foot", (-18.2, 7.2, L[k])); pl("Stairs", f"Back stair, {LEVEL[k + 1]} {'floor' if k < 4 else 'level'}: head", (-16.6, 7.2, LV[k + 1]))
for n, p in (("Grand stair in the hall: foot", (14.75, -27.0, L[1])), ("Grand stair in the hall: head", (14.75, -17.4, L[2])), ("Upper grand stair over the hall: foot", (15.4, -17.6, L[2])), ("Upper grand stair over the hall: head", (25.6, -17.6, L[3])), ("Steel stair in the high bay: foot", (10.25, 39.6, L[0])), ("Steel stair in the high bay: head", (10.25, 27.2, L[1])), ("Lecture hall, lowest row", (-6.6, -22.0, L[1])), ("Lecture hall, top row", (11.8, -22.0, L[2]))): pl("Stairs", n, p)
ROOMS = {0: {"Forge": (1.5, 19.5), "Gun bay": (1.0, 34.0), "Testing laboratory": (15.0, 36.0), "Curing room": (15.0, 19.5), "Works corridor": (-1.0, 12.4), "Bolt store": (-9.8, 7.4), "Pump room": (-1.0, 8.0), "Powder lift room": (9.8, 7.4)},
         1: {"Entrance hall": (24.5, -17.0), "Lift lobby": (19.0, -6.5), "Preparation room": (-14.5, -22.0), "Link, entrance floor": (-28.0, -7.0), "Joint with the twin, foot of the steps": (-41.4, -8.5, 1.2), "Joint with the twin, head of the ramp": (-32.2, -5.4), "Common room": (-37.5, -20.0), "Machine hall, street end": (22.5, 34.0), "Machine hall, welding end": (22.5, 17.2), "Inner room, west": (-3.0, -7.0), "Inner room, east": (10.4, -7.0), "North corridor, middle": (4.0, 1.8), "South corridor, middle": (0.0, -15.0)},
         2: {"Printer room": (-14.5, -21.6), "Clean room": (3.0, -9.6), "Gowning room": (12.2, -3.0), "Hall gallery": (14.8, -14.8), "Link, second floor": (-28.0, -7.0), "Joint with the twin, foot of the steps": (-41.4, -8.5, 6.0), "Joint with the twin, head of the ramp": (-32.2, -5.4), "North corridor, middle": (4.0, 1.8)},
         3: {"Laser laboratory": (-2.0, -9.6), "Dark laboratory": (9.0, -3.0), "South laboratory, middle": (-3.5, -21.6), "Hall gallery": (14.8, -21.0), "Link, third floor": (-28.0, -7.0), "North corridor, middle": (4.0, 1.8)},
         4: {"Seminar room": (-2.2, -7.0), "Reading room": (10.0, -4.0), "Room over the forecourt": (22.0, -21.0), "South office, west": (-14.5, -21.6), "Link, fourth floor": (-28.0, -7.0), "North corridor, middle": (4.0, 1.8)}}
for k, q in ROOMS.items():
    for n, (x, y, *z) in q.items(): pl(f"{LEVEL[k].capitalize()} floor", n, (x, y, z[0] if z else L[k]))
for k in (1, 2, 3, 4):
    for n, x, y in (("Yard side room 1", -12.0, 5.0), ("Yard side room 2", 1.5, 5.0), ("Yard side room 3", 9.6, 5.0), ("Yard side room 4", 25.0, 5.0), ("West room by the link", -14.5, -2.6), ("West room, court side", -14.5, -11.0)): pl(f"{LEVEL[k].capitalize()} floor", n, (x, y, L[k]))
for n, p, note in (("Main roof", (4.0, 2.0, TOP), "open, parapet 0.6"), ("Tower deck", (25.0, -6.0, TOWER), "highest place, 26 m, up the steel stair"), ("Works roof", (8.0, 21.0, NROOF), "plant and pipes to hide behind"), ("Terrace over the switch room", (-36.0, 7.0, L[1]), ""), ("Roof of the common room", (-37.0, -21.0, NROOF), "")): pl("Roofs", n, p, note)
pl("Yard", "Switch room", (-34.5, 8.5, YARD), "")
