"""Draws the plans of missions 2 and 3 on the aerial photo of the real place (USDA NAIP, public domain).
python3 content/missions/02-toll-road/map.py"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon
from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
ORTHO = ROOT / "data/geo/ortho"
meta = json.loads((ORTHO / "index.json").read_text())
buildings = json.loads((ROOT / "data/geo/buildings.json").read_text())
GOAL, WAY, FOE, SET, SAFE = "#ffd23f", "#7fe08a", "#ff6b5e", "#ff9f1c", "#8fd3ff"


def aerial(x0, x1, z0, z1):
    px, size = meta["pixelSize"], meta["tileSize"]
    ox, oz = meta["x"], meta["z"]
    a, b = int((x0 - ox) / px), int((z0 - oz) / px)
    c, d = int((x1 - ox) / px), int((z1 - oz) / px)
    out = Image.new("RGB", (c - a, d - b))
    for i in range(a // size, c // size + 1):
        for j in range(b // size, d // size + 1):
            f = ORTHO / f"{i}_{j}.jpg"
            if f.exists():
                out.paste(Image.open(f), (i * size - a, j * size - b))
    return out


def plan(path, title, box, acts, ways, marks, foes, size=(20, 17)):
    x0, x1, z0, z1 = box
    fig, ax = plt.subplots(figsize=size, facecolor="#16181c")
    ax.imshow(aerial(*box), extent=(x0, x1, z1, z0), alpha=0.72)
    ax.set_facecolor("black")
    for b in buildings:
        ring = b["footprint"][0]
        if x0 < ring[0][0] < x1 and z0 < ring[0][-1] < z1:
            ax.add_patch(Polygon([(p[0], p[-1]) for p in ring], fc="none", ec="white", lw=0.8, alpha=0.7))
    note = dict(color="white", fontsize=11, bbox=dict(fc="#16181ccc", ec="none", pad=3))
    for name, ring, colour in acts:
        ax.add_patch(Polygon(ring, fc=colour, ec=colour, alpha=0.13, lw=0))
        ax.add_patch(Polygon(ring, fc="none", ec=colour, lw=1.4, ls="--"))
        ax.text(ring[0][0], ring[0][1], name, color=colour, fontsize=14, weight="bold", bbox=dict(fc="#16181ccc", ec="none", pad=3))
    for name, points, colour in ways:
        ax.plot([p[0] for p in points], [p[1] for p in points], color=colour, lw=3, alpha=0.9)
        ax.annotate("", points[-1], points[-2], arrowprops=dict(arrowstyle="-|>", color=colour, lw=3))
        m = points[len(points) // 2]
        ax.text(m[0], m[1], name, color=colour, fontsize=10, bbox=dict(fc="#16181ccc", ec="none", pad=2))
    for name, (x, z), colour in marks:
        ax.plot(x, z, "o", ms=12, mfc=colour, mec="black")
        ax.text(x + 5, z, name, va="center", **note)
    for x, z in foes:
        ax.plot(x, z, "v", ms=8, mfc=FOE, mec="black")
    ax.plot([x0 + 15, x0 + 65], [z1 - 12] * 2, color="white", lw=4)
    ax.text(x0 + 15, z1 - 17, "50 m, north is up", color="white")
    ax.set_xlim(x0, x1), ax.set_ylim(z1, z0), ax.set_xticks([]), ax.set_yticks([])
    ax.set_title(title, color="white", fontsize=18, loc="left")
    fig.savefig(path, dpi=75, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)


plan(
    HERE / "plan.png", "02 Toll Road: December 30, rain, late afternoon", (2310, 2850, -745, -285),
    [
        ("1 The line", [(2800, -735), (2836, -706), (2600, -400), (2546, -450)], GOAL),
        ("2 The strip", [(2335, -430), (2550, -436), (2550, -386), (2462, -338), (2420, -318), (2335, -330)], WAY),
        ("3 The gate", [(2520, -436), (2592, -436), (2592, -384), (2520, -388)], SET),
        ("4 Bring them in", [(2592, -432), (2690, -480), (2756, -440), (2756, -330), (2690, -330), (2592, -392)], FOE),
        ("5 The motel", [(2724, -482), (2792, -492), (2792, -462), (2764, -430), (2726, -452)], SAFE),
    ],
    [
        ("through the wall", [(2738, -630), (2597, -451), (2562, -407), (2515, -345), (2440, -375), (2410, -384)], GOAL),
        ("west bank", [(2690, -568), (2610, -525), (2540, -505), (2480, -440), (2410, -390)], WAY),
        ("east bank, under", [(2690, -568), (2690, -490), (2658, -420), (2600, -431), (2530, -431), (2440, -410)], SAFE),
        ("convoy", [(2424, -404), (2551, -411), (2660, -408), (2738, -428), (2748, -459)], SET),
    ],
    [
        ("start: four in the truck", (2738, -630), GOAL), ("shield wall, tents, toll beam", (2590, -443), FOE), ("burger sign: goal of 2", (2357, -370), GOAL),
        ("travellers in the dining room", (2377, -363), WAY), ("gate and chain", (2551, -411), SET), ("windlass, from behind", (2556, -402), SET),
        ("foot gap", (2551, -432), SAFE), ("pumps", (2709, -373), FOE), ("motel lounge, a door to shut", (2768, -474), SAFE), ("Tapo Bell, mission 3", (2663, -329), "#c792ea"),
    ],
    [(2650, -515), (2632, -497), (2574, -427), (2572, -400), (2408, -384), (2402, -350), (2470, -428), (2446, -432), (2658, -410), (2726, -350), (2749, -372)],
)
plan(
    ROOT / "content/missions/03-dine-in/plan.png", "03 Dine In: the same night, rain and neon", (2585, 2790, -440, -285),
    [
        ("1 Among them", [(2770, -424), (2770, -400), (2690, -345), (2668, -350), (2600, -345), (2600, -418)], GOAL),
        ("2 Supper, 3 The house", [(2646, -336), (2664, -348), (2682, -326), (2664, -310)], "#c792ea"),
        ("4 The lane, 5 Almost home", [(2682, -326), (2720, -375), (2715, -424), (2660, -424), (2640, -385), (2664, -348)], FOE),
    ],
    [
        ("walk in", [(2759, -414), (2696, -408), (2654, -367), (2650, -341), (2659, -333)], GOAL),
        ("kitchen, loading door", [(2663, -328), (2667, -322), (2676, -312), (2692, -335)], WAY),
        ("hatch, roof", [(2668, -322), (2664, -331), (2669, -340), (2680, -350)], SAFE),
        ("drive-through", [(2663, -331), (2670, -331), (2676, -343), (2690, -370)], SET),
        ("home", [(2690, -370), (2684, -398)], FOE),
    ],
    [("start", (2759, -414), GOAL), ("neon sign", (2641, -351), GOAL), ("booth: supper", (2661, -333), "#c792ea"), ("cooler: the cook", (2671, -328), WAY), ("the net", (2684, -398), FOE)],
    [(2698, -400), (2650, -397), (2612, -399), (2620, -343), (2654, -367), (2638, -383)],
    size=(20, 15),
)
