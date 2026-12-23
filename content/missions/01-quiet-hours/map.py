"""Draws the level plan of Quiet Hours from the survey. python3 content/missions/01-quiet-hours/map.py"""
import json
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, Polygon, Rectangle

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
geo = lambda n: json.loads((ROOT / "data/geo" / n).read_text())
roads, buildings, water = geo("roads.json")["roads"], geo("buildings.json"), geo("water.json")

PAPER, INK, DIM = "#f4f1ea", "#24262b", "#8b887f"
WALL, HERO, TAR = "#cfcac0", "#b9a894", "#e3dfd5"
WRONG, GUN, RUN, FOE, GOAL = "#7a3fa0", "#1f6fb2", "#2b8a4b", "#c0392b", "#d98a00"

fig = plt.figure(figsize=(22, 25), facecolor=PAPER)
top = fig.add_axes([0.02, 0.30, 0.96, 0.655])
low = fig.add_axes([0.02, 0.135, 0.96, 0.15])
key = fig.add_axes([0.02, 0.005, 0.96, 0.125])


def base(ax, x0, x1, z0, z1, names=False):
    ax.set_facecolor(PAPER)
    ax.set_xlim(x0, x1)
    ax.set_ylim(z1, z0)
    ax.set_aspect("equal")
    ax.set_xticks([])
    ax.set_yticks([])
    for s in ax.spines.values():
        s.set_color(DIM)
    scale = ax.get_window_extent().width / (x1 - x0) * 72 / fig.dpi
    for p in water["polygons"]:
        ax.add_patch(Polygon(p["polygon"][0], fc="#bcd6e2", ec="none", zorder=0))
    for r in roads:
        if r["class"] in ("footway", "path", "steps", "cycleway"):
            continue
        xs, zs = [p[0] for p in r["points"]], [p[2] for p in r["points"]]
        if max(xs) < x0 or min(xs) > x1 or max(zs) < z0 or min(zs) > z1:
            continue
        big = "motorway" in r["class"]
        ax.plot(xs, zs, color="#c9c2b2" if big else TAR, lw=max(1.2, r["width"] * scale), solid_capstyle="round", zorder=2 if big else 1)
    for b in buildings:
        ring = b["footprint"][0]
        if max(p[0] for p in ring) < x0 or min(p[0] for p in ring) > x1:
            continue
        hero = (b["name"] or "").startswith("Arba")
        ax.add_patch(Polygon(ring, fc=HERO if hero else WALL, ec=INK if hero else "none", lw=1.4, zorder=3))
        for hole in b["footprint"][1:]:
            ax.add_patch(Polygon(hole, fc="#d5e0c8", ec=INK, lw=0.8, zorder=3))


def tag(ax, x, z, text, color=INK, size=11, dx=0, dz=0, **kw):
    ax.annotate(text, (x, z), (x + dx, z + dz), color=color, fontsize=size, ha=kw.get("ha", "center"), va="center", zorder=9, weight=kw.get("weight", "bold"),
                arrowprops=dict(arrowstyle="-", color=color, lw=1) if dx or dz else None, bbox=dict(fc=PAPER, ec="none", alpha=0.82, pad=1.6))


def mark(ax, x, z, n, color):
    ax.add_patch(Circle((x, z), 3.1, fc=color, ec="white", lw=1.5, zorder=10))
    ax.text(x, z + 0.1, n, color="white", fontsize=13, weight="bold", ha="center", va="center", zorder=11)


def way(ax, pts, color, lw=3, style="-", z=6, head=True):
    ax.plot([p[0] for p in pts], [p[1] for p in pts], color=color, lw=lw, ls=style, alpha=0.85, zorder=z, solid_capstyle="round")
    if head:
        ax.add_patch(FancyArrowPatch(pts[-2], pts[-1], arrowstyle="-|>", mutation_scale=20, color=color, lw=lw, zorder=z))


def sight(ax, a, b):
    ax.plot([a[0], b[0]], [a[1], b[1]], color=WRONG, lw=1.3, ls=(0, (2, 3)), alpha=0.75, zorder=5)


# ---- The complex
base(top, 3385, 3745, -470, -135)
for x, z, t in ((3452, -341, "BUILDING 1\n3 floors"), (3520, -273, "BUILDING 2\nhome, floor 3 of 4"), (3578, -301, "BUILDING 3\n4 floors"), (3566, -379, "BUILDING 4\n4 floors"), (3512, -356, "CLUBHOUSE")):
    tag(top, x, z, t, size=13)
top.add_patch(Polygon([(3527, -349), (3546, -352), (3552, -338), (3540, -334), (3530, -342)], fc="#8cc4d6", ec=INK, lw=1, zorder=4))
top.text(3540, -344, "pool", fontsize=11, ha="center", zorder=6)
top.add_patch(Polygon([(3521, -324), (3528, -321), (3537, -335), (3529, -340)], fc="#c9987a", ec=INK, lw=1, zorder=4))
top.text(3528, -331, "court", fontsize=10, ha="center", zorder=6)
for x, z in ((3499.8, -303.3), (3536.5, -236.7), (3552.1, -251.9), (3468, -303), (3484.4, -319.3)):
    top.add_patch(Rectangle((x - 8, z - 1.7), 16, 3.4, angle=45 if (x, z) in ((3499.8, -303.3), (3468, -303), (3484.4, -319.3), (3536.5, -236.7)) else 45, rotation_point="center", fc="#ffffff", ec=DIM, hatch="///", lw=1, zorder=4))
tag(top, 3484, -319.3, "carports", DIM, 10, -30, 16)
tag(top, 3464, -412, "Aquarena Springs Drive", DIM, 12, weight="normal")
tag(top, 3718, -330, "River Road", DIM, 12, weight="normal")
tag(top, 3700, -180, "floodplain, fog\nBlanco River beyond", DIM, 12, weight="normal")
for x, z, t in ((3488, -390, "front entry"), (3580, -153, "back gate")):
    tag(top, x, z, t, INK, 11, 24, -6)

# Stairs and ground exits: every way in and out.
for x, z in ((3508.3, -275.7), (3536.4, -270), (3466.2, -338), (3438.3, -344.6)):
    top.add_patch(Rectangle((x - 2.2, z - 2.2), 4.4, 4.4, fc=INK, zorder=8))
    top.text(x, z, "S", color="white", ha="center", va="center", fontsize=10, zorder=9)
for x, z in ((3533.4, -298.2), (3547, -284.6), (3497.6, -261.5), (3511.3, -248), (3503.1, -285.3), (3541.4, -260.7), (3440.7, -317.1), (3427.6, -331.1), (3477, -351.5), (3463.9, -365.4), (3470.5, -328.7), (3434, -353.8), (3542.4, -330), (3550.2, -348.6), (3557, -337.4), (3532.8, -366.3), (3506.6, -342.2), (3506.5, -368.5), (3516.8, -359)):
    top.plot(x, z, marker="o", ms=7, mfc="white", mec=INK, zorder=8)

# Three ways from the flat to the truck.
way(top, [(3517.4, -300), (3516, -304), (3528, -321), (3541, -333), (3556, -337), (3585, -344), (3603, -362), (3617, -374)], RUN)
way(top, [(3524, -293), (3531, -279), (3536, -270), (3541.5, -260.6), (3562, -262), (3590, -268), (3615, -300), (3630, -340), (3624, -369)], RUN, style=(0, (1, 1.4)))
way(top, [(3524, -293), (3520, -285), (3508, -279), (3503, -287), (3492, -318), (3497, -350), (3492, -380), (3532, -392), (3570, -420), (3606, -394), (3618, -381)], RUN, style=(0, (6, 2)))
tag(top, 3585, -334, "over: balcony, pool deck", RUN, 11)
tag(top, 3632, -312, "through: south stairs, east lot", RUN, 11)
tag(top, 3548, -424, "around: north stairs, front", RUN, 11)
# Office and glovebox.
way(top, [(3503, -286), (3499, -318), (3506, -342), (3513, -350), (3514, -368)], GUN, 2)
way(top, [(3503, -286), (3488, -298), (3465, -297)], GUN, 2)

# What is wrong, and where it is seen from.
wrong = {"1": (3502.3, -317), "2": (3509.5, -292), "3": (3500, -283), "4": (3513.8, -283), "5": (3668, -240), "6": (3448, -402)}
for n, p in wrong.items():
    mark(top, *p, n, WRONG)
balcony, gallery, south = (3517.4, -300.9), (3501.8, -281.8), (3542.6, -263.9)
for a, b in ((balcony, "1"), (gallery, "1"), (balcony, "2"), ((3502, -286), "2"), (balcony, "6"), (south, "5"), ((3542, -259.6), "5"), ((3504, -370), "6")):
    sight(top, a, wrong[b])
mark(top, 3518.3, -287, "R", GUN)
mark(top, 3461, -296.6, "P", GUN)
mark(top, 3514, -372, "S", GUN)
mark(top, 3622, -376, "T", GOAL)
top.add_patch(Circle((3622, -376), 22, fc="none", ec=GOAL, lw=2.5, ls="--", zorder=7))

# Fights.
for x, z, r in ((3496, -316, 17), (3536, -345, 17), (3622, -300, 20), (3508, -279, 8)):
    top.add_patch(Circle((x, z), r, fc=FOE, alpha=0.13, ec=FOE, lw=1.5, zorder=4))
way(top, [(3476, -432), (3486, -398), (3488, -372), (3494, -336)], FOE, 4)
way(top, [(3660, -218), (3646, -262), (3638, -330)], FOE, 4)
way(top, [(3652, -452), (3640, -425), (3630, -396)], FOE, 4)
tag(top, 3470, -442, "riders through the front", FOE, 12)
tag(top, 3664, -206, "foot from the river", FOE, 12)
tag(top, 3672, -440, "riders over the grass", FOE, 12)
top.plot(3489, -338, marker="X", ms=20, mfc=FOE, mec="white", zorder=10)
tag(top, 3489, -338, "the stone takes\nthis corner", FOE, 11, -46, -34)
# Out.
way(top, [(3626, -372), (3651, -347), (3658, -300), (3656, -262), (3630, -215), (3592, -215), (3580, -156), (3609, -168), (3640, -203), (3668, -240), (3693, -280), (3711, -320), (3722, -365), (3720, -408), (3706, -452)], GOAL, 5)
top.set_title("QUIET HOURS: the level", loc="left", fontsize=26, weight="bold", color=INK, pad=12)
top.plot([3392, 3442], [-141, -141], color=INK, lw=4)
top.text(3417, -145, "50 m", ha="center", fontsize=12)
top.annotate("N", (3735, -462), (3735, -445), ha="center", fontsize=16, weight="bold", arrowprops=dict(arrowstyle="-|>", color=INK, lw=2))

# ---- The way out
base(low, 2180, 3790, -575, -120)
drive = [(3622, -376), (3656, -262), (3580, -155), (3609, -168), (3640, -203), (3668, -240), (3693, -280), (3711, -320), (3722, -365), (3720, -408), (3700, -470), (3641, -464), (3595, -452), (3550, -440), (3505, -427), (3460, -411), (3421, -389), (3385, -362), (3353, -330), (3320, -297), (3287, -264), (3255, -231), (3222, -198), (3187, -171), (3146, -158), (3105, -162), (3065, -179), (3025, -199), (2984, -220), (2944, -241), (2906, -265), (2871, -289), (2837, -317), (2804, -347), (2769, -375), (2731, -393), (2700, -405), (2672, -450), (2680, -480), (2672, -512), (2655, -524), (2640, -505), (2600, -456), (2578, -428)]
way(low, drive, GOAL, 4)
low.text(3530, -300, "ARBA", fontsize=15, weight="bold", ha="center", zorder=9)
for x, z, t, dx, dz in ((3715, -430, "riders on both sides", 0, 60), (3255, -231, "cart block: ram it,\ngo round, or shoot it", 90, 70), (2906, -265, "camp in the road", 60, -100), (2655, -515, "up the grass bank", 150, -20)):
    tag(low, x, z, t, FOE if "bank" not in t else GOAL, 11, dx, dz)
mark(low, 2575, -424, "", GOAL)
tag(low, 2575, -424, "I-35 overpass, sunrise behind you", INK, 13, 90, 90)
low.add_patch(Polygon([(2190, -480), (2440, -500), (2480, -380), (2430, -290), (2190, -330)], fc=FOE, alpha=0.28, ec=FOE, zorder=4))
low.text(2320, -400, "THE HOST", color=FOE, fontsize=17, weight="bold", ha="center", zorder=9)

# ---- Key
key.axis("off")
key.set_xlim(0, 100)
key.set_ylim(0, 10)
cols = [
    (WRONG, "WRONG, in any order", "1  the horse at the hedge\n2  the neighbour on the next balcony\n3  the arrow in the steel door\n4  the man at the dryer, ground floor\n5  rows of lights by the river\n6  rows of lights on Aquarena"),
    (GUN, "GUNS, found", "R  hunting rifle, closet in bedroom 4\nP  pistol, glovebox under carport 1\nS  shotgun, maintenance locker in the office\nT  old double barrel, behind the truck's seat"),
    (GOAL, "GOAL, seen and heard", "T  the truck: headlights in the fog, a dead\n    battery cranking, an amber light that sweeps\n    the walls. Ring: within 22 m it charges by itself,\n    hands on the cables make it faster\nThen the back gate, the front, or over the grass"),
    (RUN, "WAYS from the flat to the truck", "over      balcony, court gate, pool deck\nthrough  south stairs, between the buildings, east lot\naround   north stairs, clubhouse, behind building 4\nEvery other pair of places has at least three too:\nwhite dots are ground exits and gates, S are stairs"),
    (FOE, "WAR", "red rings   where fights form: carports, pool deck,\n                east lot, the north stairwell\narrows       where the army comes from\nX              the first stone"),
]
for i, (c, head, body) in enumerate(cols):
    key.text(i * 20 + 0.5, 9.4, head, color=c, fontsize=14.5, weight="bold", va="top")
    key.text(i * 20 + 0.5, 7.7, body, color=INK, fontsize=12, va="top", linespacing=1.5)
fig.savefig(HERE / "plan.png", dpi=80, facecolor=PAPER)
print("plan.png")
