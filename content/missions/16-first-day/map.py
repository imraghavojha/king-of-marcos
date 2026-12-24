"""Draws the plans of missions 11, 12 and 16 from the survey. python3 content/missions/16-first-day/map.py 16"""
import json
import math
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, Polygon

ROOT = Path(__file__).resolve().parents[3]
geo = lambda n: json.loads((ROOT / "data/geo" / n).read_text())
PAPER, INK = "#f4f1ea", "#24262b"
GOAL, FOE, RUN, PIECE = "#d98a00", "#c0392b", "#2b8a4b", "#7a3fa0"
ROADS = geo("roads.json")["roads"]


def drive(*stops):
    """The shortest way by real roads past these points."""
    graph = {}
    for r in ROADS:
        if r["class"] in ("footway", "path", "steps", "cycleway", "rail", "track", "motorway"):
            continue
        for a, b in zip(r["points"], r["points"][1:]):
            p, q, d = (round(a[0]), round(a[2])), (round(b[0]), round(b[2])), math.dist(a, b) * (1.5 if r["class"] == "service" else 1)
            graph.setdefault(p, []).append((q, d))
            graph.setdefault(q, []).append((p, d))
    import heapq
    out = []
    ends = [min(graph, key=lambda k: math.dist(k, s)) for s in stops]
    for a, b in zip(ends, ends[1:]):
        best, before, todo = {a: 0}, {}, [(0, a)]
        while todo:
            d, u = heapq.heappop(todo)
            if u == b:
                break
            for v, w in graph[u]:
                if d + w < best.get(v, 1e9):
                    best[v], before[v] = d + w, u
                    heapq.heappush(todo, (d + w, v))
        leg = [b]
        while leg[-1] != a:
            leg.append(before[leg[-1]])
        out += leg[::-1]
    return out


PLANS = {
    "16": dict(
        folder="16-first-day", title="FIRST DAY, January 13, 5:50 in the morning until 9:30", box=(-400, 70, -120, 140), high=11,
        heroes={"c27444": "ALKEK", "c37714": "DERRICK", "c38129": "EVANS", "c26720": "HISTORY", "c30078": "COMAL", "c34018": "CENTENNIAL", "c28175": "FLOWERS", "c21159": "OLD MAIN", "c23509": "Chemistry", "c41152": "Lampasas", "c39534": "Trauth-Huffman", "c27091": "Math", "c22732": "Garage"},
        ways=[
            ("the walk: gate, camp, stockade, twin flights (330 m)", [(-330, 47), (-316, 42), (-296, 34), (-240, 31), (-200, 23), (-145, 12), (-117, 7), (-61, 0), (-34, -7)], "-"),
            ("north: behind Derrick, the lane, behind Comal (397 m)", [(-330, 47), (-324, 30), (-324, -6), (-299, -16), (-265, -25), (-223, -31), (-183, -35), (-141, -36), (-125, -12), (-103, -9), (-61, -9), (-34, -8)], "--"),
            ("south: Evans, Bobcat Trail, up past Lampasas (423 m)", [(-330, 47), (-314, 61), (-289, 65), (-281, 89), (-201, 85), (-170, 68), (-74, 61), (-72, 35), (-65, 9), (-34, -8)], ":"),
        ],
        goals=[(-316, 42, "1", "the wall: hold it, or go out"), (-132, 4, "2", "their stockade, a signal fire on it"), (-34, -7, "3", "Old Main's west door"), (-4, -11, "4", "the ridge: the king"), (-14, -20, "5", "room 201")],
        piece=[(-262, 24, "you light the rockets, the towers burn"), (-206, 15, "you turn their engine round")],
        foes=[[(-60, -3), (-130, 3), (-200, 12), (-285, 26)], [(-215, -100), (-216, -55), (-285, -52), (-330, -50)], [(-120, 72), (-200, 86), (-290, 94)]],
        out=[], labels=[(-240, 34, "the Quad"), (-215, 98, "Bobcat Trail"), (-20, -74, "Old Main Drive"), (25, 48, "the hill")],
    ),
    "12": dict(
        folder="12-quiet-floor", title="QUIET FLOOR, January 9, a quarter past ten at night", box=(-500, -260, -30, 120), high=11,
        heroes={"c27444": "", "c37714": "DERRICK", "c38129": "EVANS", "c27091": "MATH", "c27715": "", "c39534": ""},
        ways=[
            ("north doors, wide open (floor 2)", [(-300, 32), (-335, 44), (-372, 44), (-396, 42), (-402, 33), (-398, 21)], "-"),
            ("their west end, past the coffee bar", [(-300, 30), (-335, 41), (-372, 41), (-400, 45), (-424, 38), (-425, 26), (-404, 21)], "--"),
            ("south lobby: closed, and it rings", [(-300, 36), (-335, 47), (-372, 47), (-398, 51), (-411, 55), (-412, 64), (-420, 86)], ":"),
        ],
        goals=[(-396, 18, "B", "the bell rope, floors 1 to 4"), (-413, 13, "7", "the lit floor: the list"), (-398, 78, "5", "the Archivist, in the dark"), (-411, 58, "X", "the alarmed door"), (-344, 38, "E", "brick circle, a bench")],
        piece=[(-411, 58, "you push the alarmed door, and wait")],
        foes=[[(-280, 25), (-330, 42), (-380, 44)], [(-450, 50), (-430, 48)]],
        out=[(-411, 58), (-404, 49), (-378, 44), (-347, 36)], labels=[(-405, 68, "ALKEK, seven floors"), (-352, 60, "grand steps"), (-306, 15, "the Quad")],
    ),
    "11": dict(
        folder="11-last-mile", title="LAST MILE, January 8, noon until the light goes gold", box=(-1600, 520, -420, 760), high=13,
        heroes={"c27444": "ALKEK", "c21159": "OLD MAIN", "c25155": "LBJ", "c28120": "REC CENTER", "c31604": "BLANCO", "c60091": "INGRAM", "c64495": "MITTE", "c37961": "McCOY", "c37106": "HARRIS", "c32979": "JCK", "c39992": "", "c39534": "", "c37669": "", "c40699": "", "c33447": "", "c38129": "", "c28175": "", "c64508": "", "c33915": "", "c36879": "", "c24985": ""},
        ways=[
            ("over the hill: LBJ Drive, Woods, Comanche, Sessom. Short, steep, narrow (1.7 km)", drive((-181, 684), (-182, 226), (-420, 218), (-560, 205), (-690, 70), (-776, -40), (-900, -100), (-1103, 18), (-1136, 5)), "-"),
            ("south: Hopkins, Lindsey, Academy. Houses, corners (1.4 km)", drive((-181, 684), (-478, 709), (-508, 485), (-700, 364), (-781, 395), (-957, 184), (-1145, -5)), "--"),
            ("the thieves' way: University, Aquarena, Sessom. Long and open (2.8 km)", drive((-181, 684), (60, 186), (442, 32), (216, -133), (-236, -238), (-521, -335), (-726, -191), (-1103, 18)), ":"),
        ],
        goals=[(-181, 684, "S", "the Square: the truck is stolen here"), (-1140, 0, "1", "Academy and Read: the wagon wall"), (-1242, 10, "2", "the soccer field"), (-1500, -190, "E", "Holland Street, a porch light")],
        piece=[(-1150, 0, "the truck goes through it, with you or without")],
        foes=[[(-1330, 60), (-1270, 20), (-1200, 5)], [(330, -190), (300, -110), (230, -125)], [(-640, 560), (-560, 500), (-520, 470)]],
        out=drive((-1145, -5), (-1262, 125), (-1344, 14), (-1500, -190)), labels=[(-300, 660, "Hopkins"), (-150, -300, "Sessom Drive"), (-960, 320, "Academy Street"), (-1420, -300, "Holland Street"), (330, 250, "the river")],
    ),
}

plan = PLANS[sys.argv[1]]
x0, x1, z0, z1 = plan["box"]
high = plan["high"]
fig, ax = plt.subplots(figsize=(high * (x1 - x0) / (z1 - z0) + 0.4, high + 0.8), facecolor=PAPER)
ax.set(xlim=(x0, x1), ylim=(z1, z0), aspect="equal", xticks=[], yticks=[], facecolor=PAPER)
scale = 72 * high / (z1 - z0)
for x in geo("landuse.json"):
    fill = {"pitch": "#c4d8ae", "grass": "#dfe5cf", "wood": "#cbd7ba", "parking": "#e6e1d7"}.get(x["kind"])
    if fill:
        ax.add_patch(Polygon(x["polygon"][0], fc=fill, ec="none", zorder=0.5 if x["kind"] == "pitch" else 0))
for r in ROADS:
    foot = r["class"] in ("footway", "path", "steps", "cycleway")
    if foot and x1 - x0 > 1000:
        continue
    ax.plot([p[0] for p in r["points"]], [p[2] for p in r["points"]], color="#d9cfbd" if foot else "#c3bfb6", lw=max(0.8, r["width"] * scale * (0.6 if foot else 1)), ls=":" if r["class"] == "steps" else "-", zorder=1)
for b in geo("buildings.json"):
    name = plan["heroes"].get(b["id"])
    ax.add_patch(Polygon(b["footprint"][0], fc="#b9a894" if name is not None else "#d3cdc1", ec=INK if name is not None else "none", lw=1, zorder=3))
    for hole in b["footprint"][1:]:
        ax.add_patch(Polygon(hole, fc="#dfe5cf", ec=INK, lw=0.6, zorder=3))
    if name:
        ring = b["footprint"][0]
        ax.text((min(p[0] for p in ring) + max(p[0] for p in ring)) / 2, (min(p[1] for p in ring) + max(p[1] for p in ring)) / 2, name, ha="center", va="center", fontsize=11, weight="bold", color=INK, zorder=8, bbox=dict(fc=PAPER, ec="none", alpha=0.75, pad=1.5))


def line(pts, color, width, style="-", z=6):
    ax.plot([p[0] for p in pts], [p[1] for p in pts], color=color, lw=width, ls=style, zorder=z, alpha=0.9)
    ax.add_patch(FancyArrowPatch(pts[-2], pts[-1], arrowstyle="-|>", mutation_scale=20, color=color, lw=width, zorder=z))


for label, pts, style in plan["ways"]:
    line(pts, RUN, 3, style)
    ax.plot([], [], color=RUN, lw=3, ls=style, label=label)
for pts in plan["foes"]:
    line(pts, FOE, 3.5)
ax.plot([], [], color=FOE, lw=3.5, label="where the army comes from")
if plan["out"]:
    line(plan["out"], GOAL, 4.5)
    ax.plot([], [], color=GOAL, lw=4.5, label="out")
r = (z1 - z0) / 70
for x, z, n, label in plan["goals"]:
    ax.add_patch(Circle((x, z), r, fc=GOAL, ec="white", lw=1.5, zorder=10))
    ax.text(x, z, n, color="white", fontsize=12, weight="bold", ha="center", va="center", zorder=11)
    ax.plot([], [], marker="o", ms=9, ls="", color=GOAL, label=n + "  " + label)
for x, z, label in plan["piece"]:
    ax.add_patch(Circle((x, z), r * 2.2, fc="none", ec=PIECE, lw=3, ls="--", zorder=9))
    ax.plot([], [], marker="o", ms=11, mfc="none", mec=PIECE, mew=2, ls="", label="set piece: " + label)
for x, z, label in plan["labels"]:
    ax.text(x, z, label, fontsize=11, color="#5e5a50", style="italic", ha="center", zorder=7)
bar = 200 if x1 - x0 > 1000 else 50
ax.plot([x0 + bar * 0.2, x0 + bar * 1.2], [z1 - (z1 - z0) / 40] * 2, color=INK, lw=4)
ax.text(x0 + bar * 0.7, z1 - (z1 - z0) / 28, f"{bar} m", ha="center", fontsize=11)
ax.annotate("N", (x1 - (x1 - x0) / 40, z0 + (z1 - z0) / 25), (x1 - (x1 - x0) / 40, z0 + (z1 - z0) / 9), ha="center", fontsize=15, weight="bold", arrowprops=dict(arrowstyle="-|>", color=INK, lw=2))
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.01), ncol=2, fontsize=10.5, framealpha=0.95, facecolor=PAPER).set_zorder(20)
ax.set_title(plan["title"], loc="left", fontsize=19, weight="bold", color=INK)
fig.tight_layout()
fig.savefig(ROOT / "content/missions" / plan["folder"] / "plan.png", dpi=80, facecolor=PAPER, bbox_inches="tight")
print(plan["folder"], "plan.png")
