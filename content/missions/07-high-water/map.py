"""Draws the level plans of missions 5, 6 and 7 from the survey. python3 content/missions/07-high-water/map.py 07
07b is mission 7 again after the wave, when the park is a lake.
The same drawing as 13-bus-loop/map.py, with water."""
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, Polygon

ROOT = Path(__file__).resolve().parents[3]
geo = lambda n: json.loads((ROOT / "data/geo" / n).read_text())
PAPER, INK, DIM = "#f4f1ea", "#24262b", "#8b887f"
GOAL, FOE, RUN, PIECE = "#d98a00", "#c0392b", "#2b8a4b", "#7a3fa0"

PLANS = {
    "05": dict(
        folder="05-still-water", title="STILL WATER, January 1, fog, first light", box=(520, 940, -620, -90),
        heroes={"c38240": "THE OLD HOTEL", "c34991": "", "c64504": "TICKETS", "c39884": ""},
        ways=[
            ("through: the hotel, lobby, boat stairs", [(907, -480), (885, -520), (869, -557), (850, -544), (849, -537), (855, -530), (858, -529)], "-"),
            ("along the shore: old slip, reeds, boardwalk", [(907, -482), (893, -500), (882, -518), (868, -524), (858, -527)], "--"),
            ("through the water, cold and slow", [(905, -474), (880, -486), (862, -506), (856, -524)], ":"),
        ],
        goals=[(858, -529, "B", "the glass-bottom boat"), (794, -477, "1", "first bell: the reeds"), (706, -432, "2", "second bell: the raft"), (590, -286, "3", "third bell: the island"), (640, -370, "S", "the sky under the glass"), (587, -154, "E", "a lamp on the far bank")],
        piece=[(640, -370, "you ring the last bell, and it opens")],
        foes=[[(728, -436), (690, -410), (662, -388)], [(545, -200), (548, -240), (560, -275)]],
        out=[(636, -360), (610, -329), (590, -290), (545, -255), (542, -185), (572, -143), (587, -152)],
        labels=[(700, -500, "Spring Lake"), (880, -580, "Aquarena Springs Drive")],
    ),
    "06": dict(
        folder="06-home-court", title="HOME COURT, January 2, overcast", box=(505, 705, 25, 195),
        heroes={"c38384": "STRAHAN ARENA"},
        ways=[
            ("front: the star, the lobby", [(652, 90), (645, 79), (631, 79), (618, 80)], "-"),
            ("back: the loading dock, under the seats", [(640, 40), (600, 36), (558, 45), (556, 78), (567, 81), (572, 84)], "--"),
            ("below: Jowers, lockers, weights", [(655, 100), (650, 150), (610, 166), (598, 151), (607, 123), (606, 100)], ":"),
        ],
        goals=[(594, 74, "1", "pen: the coach"), (594, 89, "2", "pen: the nurse"), (603, 73, "3", "pen: the janitor"), (604, 89, "4", "pen: the student"), (606, 83, "H", "the buzzer"), (645, 78, "E", "the star")],
        piece=[(599, 81, "you drop the scoreboard")],
        foes=[[(530, 60), (545, 75), (562, 81)], [(690, 60), (668, 72), (640, 79)], [(600, 190), (598, 172), (598, 158)]],
        out=[(612, 80), (631, 79), (646, 78), (668, 86)],
        labels=[(530, 110, "the army's yard"), (672, 112, "forecourt"), (606, 186, "Jowers")],
    ),
    "07": dict(
        folder="07-high-water", title="HIGH WATER, January 3, storm, dusk", box=(355, 560, 0, 250),
        heroes={"c28484": "RIVER CENTER", "c64092": "HIRE"},
        ways=[
            ("east bank: tables, camps, the road", [(503, 190), (489, 165), (492, 130), (497, 95), (489, 66), (479, 46)], "-"),
            ("west bank: over a footbridge", [(500, 192), (462, 150), (450, 132), (441, 121), (440, 92), (444, 60), (451, 46)], "--"),
            ("through: the riverbed, among them", [(484, 107), (476, 105), (471, 90), (468, 72), (465, 52)], ":"),
        ],
        goals=[(477, 121, "1", "the edge: 300 men where the river was"), (456, 46, "W", "the wedge, half sawn through"), (464, 46, "P", "the king post, and under it the last pin"), (472, 46, "E", "the brace, on a chain to the bus"), (468, 84, "D", "their drum"), (429, 203, "3", "the bridge that breaks"), (437, 214, "E2", "out, on the bank")],
        piece=[(464, 44, "you let the river go")],
        foes=[[(424, 153), (440, 138), (458, 129), (472, 117), (475, 104), (470, 88), (467, 66)], [(395, 60), (420, 40), (446, 31)], [(530, 28), (505, 31), (480, 31)]],
        out=[(464, 36), (467, 66), (472, 92), (476, 106), (465, 124), (446, 134), (427, 146), (426, 165), (433, 186), (429, 203), (437, 214)],
        labels=[(463, 12, "the river, held back"), (500, 150, "Sewell Park"), (420, 100, "west lawn"), (415, 25, "University Drive"), (381, 164, "courts"), (505, 243, "Jowers")], legend="lower right", last="the way the water takes",
    ),
    "07b": dict(
        folder="07-high-water", title="HIGH WATER, after the wave", box=(355, 560, 0, 250), file="plan-lake.png",
        lake=[(515, 30), (512, 84), (510, 118), (503, 140), (499, 165), (491, 180), (481, 194), (475, 206), (466, 216), (440, 222), (404, 222), (396, 190), (400, 150), (402, 112), (408, 84), (428, 60), (444, 40), (452, 0), (478, 0), (482, 30)],
        heroes={"c28484": "RIVER CENTER", "c64092": "HIRE"},
        ways=[
            ("up the lawn on a door", [(447, 207), (454, 197), (467, 189), (475, 179), (471, 163)], "-"),
            ("the first round: table, lamp, lamp, grass", [(470, 158), (463, 146), (448, 116), (436, 88), (418, 118), (416, 172), (450, 170), (464, 146), (489, 140), (495, 114), (490, 158), (466, 180), (461, 206)], "--"),
            ("the second: roof, drum, horse, grass", [(459, 206), (466, 166), (468, 156), (463, 140), (448, 117), (424, 118), (446, 116), (460, 138), (464, 162), (458, 202)], ":"),
        ],
        goals=[(433, 86, "1", "one in all his iron, on a picnic table"), (416, 176, "2", "somebody with a tub of wild rice, on a lamp post"), (498, 111, "3", "two men, one lamp post"), (474, 154, "4", "the one who shot at the door"), (420, 118, "5", "a sergeant in a drum"), (457, 141, "6", "a horse"), (466, 40, "7", "a bus, four men on its roof"), (472, 170, "8", "a man who fishes, when his door goes the wrong way"), (460, 210, "G", "the grass, where everybody gets out")],
        piece=[], foes=[[(427, 187), (440, 187)]], foe="those who want the boat",
        out=[(467, 26), (468, 90), (467, 126), (457, 174), (438, 203), (392, 206), (357, 208)],
        labels=[(505, 60, "road under water"), (388, 130, "west lawn"), (505, 243, "Jowers"), (365, 222, "the jam")], legend="upper right", last="the bus, with the current",
    ),
}

plan = PLANS[sys.argv[1]]
x0, x1, z0, z1 = plan["box"]
high = 15
fig, ax = plt.subplots(figsize=(high * (x1 - x0) / (z1 - z0) + 0.4, high + 0.8), facecolor=PAPER)
ax.set(xlim=(x0, x1), ylim=(z1, z0), aspect="equal", xticks=[], yticks=[], facecolor=PAPER)
scale = 72 * high / (z1 - z0)
for x in geo("landuse.json"):
    fill = {"pitch": "#c4d8ae", "grass": "#dfe5cf", "wood": "#cbd7ba", "parking": "#e6e1d7"}.get(x["kind"])
    if fill:
        ax.add_patch(Polygon(x["polygon"][0], fc=fill, ec="none", zorder=0.5 if x["kind"] == "pitch" else 0))
for r in geo("roads.json")["roads"]:
    foot = r["class"] in ("footway", "path", "steps", "cycleway")
    ax.plot([p[0] for p in r["points"]], [p[2] for p in r["points"]], color="#d9cfbd" if foot else "#c3bfb6", lw=max(0.8, r["width"] * scale * (0.6 if foot else 1)), ls=":" if r["class"] == "steps" else "-", zorder=1)
for w in geo("water.json")["polygons"]:
    for ring in w["polygon"][:1]:
        ax.add_patch(Polygon(ring, fc="#a9bfc4", ec="#7f999f", lw=0.8, zorder=1.5))
if plan.get("lake"):
    ax.add_patch(Polygon(plan["lake"], fc="#8a6f4d", ec="#5f4a30", lw=1.2, alpha=0.38, zorder=2))
for b in geo("buildings.json"):
    name = plan["heroes"].get(b["id"])
    ax.add_patch(Polygon(b["footprint"][0], fc="#b9a894" if name is not None else "#d3cdc1", ec=INK if name else "none", lw=1.2, zorder=3))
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
ax.plot([], [], color=FOE, lw=3.5, label=plan.get("foe", "where the army comes from"))
line(plan["out"], GOAL, 4.5)
ax.plot([], [], color=GOAL, lw=4.5, label=plan.get("last", "out"))
r = (z1 - z0) / 75
for x, z, n, label in plan["goals"]:
    ax.add_patch(Circle((x, z), r, fc=GOAL, ec="white", lw=1.5, zorder=10))
    ax.text(x, z, n, color="white", fontsize=12, weight="bold", ha="center", va="center", zorder=11)
    ax.plot([], [], marker="o", ms=9, ls="", color=GOAL, label=n + "  " + label)
for x, z, label in plan["piece"]:
    ax.add_patch(Circle((x, z), r * 2.2, fc="none", ec=PIECE, lw=3, ls="--", zorder=9))
    ax.plot([], [], marker="o", ms=11, mfc="none", mec=PIECE, mew=2, ls="", label="set piece: " + label)
for x, z, label in plan["labels"]:
    ax.text(x, z, label, fontsize=10, color="#5e5a50", style="italic", ha="center", zorder=7)
ax.plot([x0 + 15, x0 + 65], [z1 - 12] * 2, color=INK, lw=4)
ax.text(x0 + 40, z1 - 17, "50 m", ha="center", fontsize=11)
ax.annotate("N", (x1 - 15, z0 + 12), (x1 - 15, z0 + 40), ha="center", fontsize=15, weight="bold", arrowprops=dict(arrowstyle="-|>", color=INK, lw=2))
ax.legend(loc=plan.get("legend", "upper left"), fontsize=10.5, framealpha=0.93, facecolor=PAPER)
ax.set_title(plan["title"], loc="left", fontsize=20, weight="bold", color=INK)
fig.tight_layout()
fig.savefig(ROOT / "content/missions" / plan["folder"] / plan.get("file", "plan.png"), dpi=80, facecolor=PAPER)
print(plan["folder"], plan.get("file", "plan.png"))
