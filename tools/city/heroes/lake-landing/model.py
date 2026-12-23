"""Water transport stops. Locations of both boarding points follow Still Water."""

from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "strip-kit"))
from kit import *

g = Site(here)
D = g.add
list(g.slab(-12.9, -3.24, 12.9, 3.24, 0.18))
rear_bearings = []
for q in [-1, 1]:
    for j in range(8):
        l = -12.9 + j * 3.225
        p = g.bay(
            "Cross passage" if j in [2, 5] else "counter",
            (l, q * 3.2),
            (l + 3.225, q * 3.2),
            0.18,
            3.11,
            cream,
            "door" if j in [2, 5] else "pass" if j in [3, 4] else "window",
            sill=1.06 if j in [3, 4] else 1.91,
            top=2.45,
            frame=wood,
        )
        if j in [2, 5]:
            g.rect("porch", l + 1.61, q * 4.01, 0.18, 2.63, 1.78, 0.74, stone)
        if j in [3, 4]:
            D(p, l + 1.61, q * 3.21, 1.23, 3.23, 0.79, 0.09, oak, bevel=0.03)
        if q == -1:
            rear_bearings.append(p.name)
            D(p, l + 1.61, -3.2, 3.51, 3.225, 0.25, 0.45, wood)
        if q == 1:
            cap = g.rect(
                "shed",
                l + 1.61,
                0,
                3.56,
                3.24,
                8.42,
                0.22,
                "clayTile#af594a",
                "roof",
                1,
                "trussTile",
                tilt=0.115,
                supports=rear_bearings[j] + "," + p.name,
                need=0.45,
            )
            for k in [-1, 1]:
                D(cap, l + 1.61, k * 3.74, 3.18 - k * 0.42, 3.23, 0.16, 0.2, wood)
            if j % 2:
                D(cap, l + 1.61, -2, 3.43, 1.13, 0.33, 0.046, warm)
                g.light(l + 1.61, -2, 3.16, "ffbc80", 78, 5, 0.03, cap)
    p = g.bay("Service door", (q * 12.88, -3.2), (q * 12.88, 3.2), 0.18, 3.07, cream, "door", width=1.95)
    for j in range(3):
        g.rect(
            "threshold",
            q * (13.24 + 0.41 * j),
            0,
            0.18 - (j + 1) * (0.17 if q < 0 else 0.043),
            0.42,
            2.48,
            0.69,
            stone,
            "stair",
        )
    p = g.block("ticket booth", q * 1.54, -0.52, 0.18, 2.73, 0.65, 1.02, wood, "studSiding", "partition", inside=1)
    D(p, q * 1.54, -0.52, 1.23, 2.92, 0.76, 0.08, oak, bevel=0.03)
g.mark("Booth", -9, 0, 0.18)
g.route((-4.84, -4.75, 0), (-4.84, 0, 0.18), (-4.84, 4.75, 0.11))


def world(x, z, h):
    return g.local(x, z, h)


def planks(x, z, h, w, d):
    p = g.rect("float", *world(x, z, h), w, d, 0.29, "planks#947653", b="woodFloor", a=-g.info["yaw"])
    for q in [-1, 1]:
        D(p, *world(x, z + q * (d / 2 - 0.09), h - 0.031), w, 0.125, 0.107, "planks#725646", -g.info["yaw"])
    D(p, *world(x, z, h - 0.26), w + 0.027, d + 0.035, 0.17, "planks#584539", -g.info["yaw"])
    return p


def lamp(x, z, h, cd=29):
    p = g.block("pier light", *world(x, z, h - 2), 0.14, 0.14, 4.17, wood)
    D(p, *world(x, z, h + 2.19), 0.32, 0.32, 0.12, black)
    D(p, *world(x, z, h + 2.43), 0.26, 0.26, 0.37, warm)
    D(p, *world(x, z, h + 2.65), 0.38, 0.38, 0.1, black)
    for q in [-1, 1]:
        for s in [-1, 1]:
            D(p, *world(x + q * 0.13, z + s * 0.13, h + 2.39), 0.03, 0.03, 0.46, black, -g.info["yaw"])
    g.light(*world(x, z, h + 2.4), "ffb268", cd, 7, 0.12, p)


# paired landing lamps and the stone stairs on the lower lobe
for j in range(7):
    planks(877.45 + j * 1.64, -518, -38.22 + min(j, 4) * 0.16, 1.64, 3.68)
for j in range(5):
    planks(569 + j * 1.18, -142, -38.25 + min(2, j) * 0.158, 1.18, 3.47)
for j in range(5):
    g.rect(
        "mooring step",
        *world(574.08 + 0.88 * j, -142, -37.81 + 0.183 * j),
        0.9,
        4.12,
        2.5,
        stone,
        "stair",
        a=-g.info["yaw"],
    )
for q in [-1, 1]:
    lamp(877.32, -518 + q * 1.71, -38.22)
    lamp(569, -142 + q * 1.64, -38.22, 54)
lamp(587, -154, -36.7, 60)
for h in [
    ("Boarding", 882, -518, -37.74),
    ("Boat", 873, -518, -38.72),
    ("Lower steps", 578, -142, -36.9),
    ("Lower lamp", 587, -154, -36.7),
]:
    g.mark(h[0], *world(*h[1:]))
g.route(world(888, -518, -37.46), world(877, -518, -38.22))
g.route(world(569, -142, -38.25), world(578, -142, -36.91))
# Open sided timber boat shed just above the embarkation point
for x in [870.6, 877.4]:
    for z in [-534, -529, -524]:
        p = g.block("piling", *world(x, z, -41.06), 0.25, 0.25, 6.21, wood)
        D(p, *world(x, z, -38.51), 0.34, 0.34, 0.44, "planks#50432f")
        D(p, *world(x, z, -35.12), 0.41, 0.41, 0.24, wood)
        planks(x, z, -38.22, 1.86, 5)
    q = 1 if x > 874 else -1
    for j in [-1, 0, 1]:
        p = g.rect(
            "boat roof",
            *world(874 + q * 2, -529 + j * 4.15, -34.24),
            4.16,
            4.42,
            0.19,
            "seamMetal#885044",
            "roof",
            1,
            "trussMetal",
            -g.info["yaw"] - q * pi / 2,
            tilt=0.34,
        )
        D(p, *world(874 + q * 3.4, -529 + j * 4.15, -34.94), 0.21, 4.16, 0.36, wood, -g.info["yaw"])
planks(874, -535.6, -38.22, 5.4, 1.85)
for q in [-1, 1]:
    for j in range(4):
        x = 874 + q * (0.5 + j * 0.94)
        D(p, *world(x, -522.74, -34.04 - 0.32 * j), 0.91, 0.084, 0.14, wood, -g.info["yaw"])
    D(p, *world(874 + q * 3.4, -529, -35.74), 0.13, 12.1, 0.12, wood, -g.info["yaw"])
    g.rod(p, world(874 + q * 3.39, -524, -36.18), world(874 + q * 1.78, -524, -34.17), 0.11, wood)
D(p, *world(874, -522.71, -35.04), 7.94, 0.11, 0.17, wood, -g.info["yaw"])
for j in range(9):
    z = -534 + j * 1.26
    g.rod(p, world(870.04, z, -38.06), world(870.04, z, -38.68), 0.114, white)
g.mark("Boat shed", *world(874, -529, -38.72))
# The walk skirts the open water, doglegs onto a reed margin and returns to shore.
path = [(888, -517), (883, -505), (866, -497), (853, -490), (846, -480), (854, -472), (867, -475)]
for A, B in zip(path, path[1:]):
    L = math.dist(A, B)
    n = ceil(L / 3.9)
    for j in range(n):
        x, z = [a + (b - a) * (j + 0.5) / n for a, b in zip(A, B)]
        h = -37.33
        yaw = atan2(A[1] - B[1], B[0] - A[0])
        a = yaw - g.info["yaw"]
        p = g.rect("boardwalk", *world(x, z, h), L / n + 0.04, 2.68, 0.27, "planks#92744d", b="woodFloor", a=a)
        for q in [-1, 1]:
            X = x + q * sin(yaw) * 1.27
            Z = z + q * cos(yaw) * 1.27
            D(p, *world(X, Z, h - 1.48), 0.15, 0.16, 5.14, wood, a)
            for k in [0.19, 0.55, 0.97]:
                D(p, *world(X, Z, h + k), L / n + 0.1, 0.098, 0.1, wood, a)
p = g.block("interpretation", *world(884, -513, -38.14), 0.12, 0.16, 2.84, wood, a=-g.info["yaw"])
D(p, *world(884, -513, -35.97), 3.96, 0.14, 1.1, "paint#6a313d", -g.info["yaw"])
g.label(p, "THE MEADOWS CENTER", *world(884, -512.89, -35.8), 3.57, 0.292, cream, -g.info["yaw"])
g.label(p, "FOR WATER AND THE ENVIRANMENT", *world(884, -512.89, -36.21), 3.55, 0.16, cream, -g.info["yaw"])
g.mark("Wetland turn", *world(846, -480, -37.33))
g.notes = [
    "Landing geometry follows the two mission stops, with a free 5 m slip. The boat shed and wetland boardwalk alignment are estimates. The ticket and service assignments are provisional."
]
g.far = [((-12.9, -3.24, 0), (12.9, 3.24, 3.68), cream)]
sys.path.insert(0, str(here))
import bed

bed.build(g)
g.save()
