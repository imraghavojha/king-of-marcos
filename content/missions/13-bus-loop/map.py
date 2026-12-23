"""Draws the level plans of missions 13, 14 and 15 from the survey. python3 content/missions/13-bus-loop/map.py 13"""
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
    "13": dict(
        folder="13-bus-loop", title="BUS LOOP, January 10, hard rain", box=(-790, -330, -215, 305),
        heroes={"c25155": "LBJ\nSTUDENT CENTER", "c37669": "GARAGE\n4 decks", "c37073": "JACKSON", "c24985": "TOWER\nHALL", "c23683": "", "c60091": "Ingram", "c64495": "Mitte", "c39992": "Supple", "c37961": "McCoy"},
        ways=[
            ("through: main doors, vault stair", [(-455, 52), (-517, 38), (-531, 24), (-547, 9), (-545, -8), (-551, -25), (-576, -36)], "-"),
            ("under: amphitheatre, Georgy's", [(-500, 45), (-518, 9), (-534, -17), (-509, -52), (-530, -62), (-575, -52)], "--"),
            ("around: up the Mall, through the garage", [(-455, 54), (-545, 58), (-603, 72), (-618, 20), (-612, -8), (-604, -36)], ":"),
        ],
        goals=[(-591, -43, "B", "the bus: horn, lamps"), (-537, -12, "1", "ballroom: 9 people"), (-546, -82, "2", "Jackson: 5 people"), (-641, -52, "3", "top deck: 4 people"), (-409, 250, "E", "Tower Hall: a lit lobby")],
        piece=[(-600, -62, "the siege tower falls here")],
        foes=[[(-745, -45), (-690, -72), (-640, -92), (-604, -66)], [(-478, -50), (-509, -88), (-540, -100)]],
        out=[(-600, -57), (-622, -82), (-660, -78), (-705, -60), (-712, 0), (-700, 60), (-640, 120), (-566, 183), (-535, 240), (-480, 228), (-411, 238)],
        labels=[(-560, 72, "LBJ Mall"), (-700, -86, "Student Center Drive"), (-660, 150, "Comanche Street"), (-470, 215, "Woods Street"), (-590, -12, "bus loop")],
    ),
    "14": dict(
        folder="14-office-hours", title="OFFICE HOURS, January 11, overcast", box=(-900, -480, -80, 300),
        heroes={"c60091": "INGRAM\nforge", "c39992": "SUPPLE\nchemistry store", "c64495": "MITTE\nthe gun", "c37961": "McCOY\nway out", "c40699": "Joann Cole Mitte", "c21082": "Encino", "c36879": "Woods St Garage"},
        ways=[
            ("street: Woods, Comanche", [(-500, 228), (-560, 205), (-600, 178), (-690, 100), (-735, 85), (-760, 66)], "-"),
            ("upper path: garage roof, Lindsey, Supple", [(-488, 197), (-560, 226), (-690, 240), (-745, 200), (-790, 172), (-800, 100), (-790, 70)], "--"),
            ("through: atrium, labs, service lane", [(-610, 200), (-648, 196), (-690, 175), (-743, 145), (-760, 100), (-782, 60)], ":"),
        ],
        goals=[(-648, 200, "1", "the hammering: makerspace"), (-743, 144, "2", "yellow smoke: the store"), (-782, 53, "3", "the gun"), (-558, 135, "E", "McCoy, a door that closes")],
        piece=[(-760, 80, "you fire it")],
        foes=[[(-900, -8), (-850, 10), (-810, 40)], [(-640, 290), (-650, 250), (-650, 225)]],
        out=[(-770, 72), (-735, 72), (-700, 84), (-640, 118), (-600, 138), (-575, 138)],
        labels=[(-660, 262, "Woods Street"), (-650, 95, "Comanche Street"), (-830, 118, "Science lot")],
    ),
    "15": dict(
        folder="15-open-gym", title="OPEN GYM, January 12, late sun", box=(-1530, -960, -330, 370),
        heroes={"c28120": "REC CENTER\nstable", "c37106": "HARRIS\nkitchen", "c31604": "BLANCO HALL\nofficers", "c38110": "Blanco Garage", "c33447": "Sayers", "c21186": "Speck St Garage", "c64508": "First Five Freedom"},
        ways=[
            ("through: lobby, courts", [(-1000, 135), (-1050, 135), (-1085, 100), (-1136, 71), (-1190, 30)], "-"),
            ("over: climbing wall, track, roof", [(-1000, 88), (-1070, 40), (-1120, 20), (-1165, 60), (-1200, 90)], "--"),
            ("around: Harris kitchen, Read Street", [(-1000, 145), (-1110, 146), (-1190, 130), (-1225, 80), (-1215, 40)], ":"),
        ],
        goals=[(-1136, 71, "1", "the courts: 200 horses"), (-1242, 10, "2", "the field"), (-1296, 217, "3", "Blanco: the war banner"), (-1500, -185, "E", "Holland Street, the ridge")],
        piece=[(-1195, 25, "the stampede goes this way")],
        foes=[[(-1330, -60), (-1290, -30), (-1262, 0)], [(-1400, 250), (-1350, 230), (-1320, 215)]],
        out=[(-1300, 175), (-1355, 60), (-1392, -20), (-1405, -110), (-1430, -170), (-1500, -190)],
        labels=[(-1242, -20, "soccer field"), (-1310, -100, "West fields"), (-1105, 165, "Bobcot Trail"), (-1470, -225, "Holland Street")],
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
ax.plot([], [], color=FOE, lw=3.5, label="where the army comes from")
line(plan["out"], GOAL, 4.5)
ax.plot([], [], color=GOAL, lw=4.5, label="out")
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
ax.legend(loc="upper left", fontsize=10.5, framealpha=0.93, facecolor=PAPER)
ax.set_title(plan["title"], loc="left", fontsize=20, weight="bold", color=INK)
fig.tight_layout()
fig.savefig(ROOT / "content/missions" / plan["folder"] / "plan.png", dpi=80, facecolor=PAPER)
print(plan["folder"], "plan.png")
