"""The set `occupied`: the king's outpost above the greenhouses. Hidden, the house is an office on the day before Christmas again."""
import heraldry

from plan import *
from things import *
from hill import cot, crates, radio

SET, TIMBER, CHAR, FLAME, CANDLE = "occupied", "planks#7a5b3a@0.5", "charred#2c2622@0.9", "#ff9a4a", "#ffb668"
RING = [(-0.5, 0.0), (-0.3, 0.5), (0.3, 0.5), (0.5, 0.0), (0.3, -0.5), (-0.3, -0.5)]


def sacks(name, x, y, z, storey, turn=0.0, long=2.6, rows=3, inside=True, supports=None):
    h = 0.24 * rows; p, m = solid(KIT, name, (x, y), z, (long, 0.48, h), "concrete", turn, storey, SET, inside=inside, health=700, supports=supports); n = round(long / 0.65)
    for r in range(rows):
        s = 0.5 if r % 2 else 0.0
        for i in range(n + (1 if s else 0)): a, b = max(-long / 2, -long / 2 + (i - s) * long / n), min(long / 2, -long / 2 + (i + 1 - s) * long / n); heraldry.sack(m, a, b, 0.45, 0.24 * (r + 0.5), 0.24, RING, ("canvas#9a8a68@0.45", "canvas#a39c8c@0.4", "canvas#8b7c5d@0.5")[(i * 5 + r * 3) % 3])


def lantern(m, at):
    x, y, z = at; m.tube((x, y, z), (x, y, z + 0.05), 0.07, IRON, 7); m.tube((x, y, z + 0.05), (x, y, z + 0.2), 0.045, "paint#ffcf8a@0!0.9", 7, caps=False); m.tube((x, y, z + 0.2), (x, y, z + 0.25), 0.07, IRON, 7, 0.03)


def box_with_lantern(name, x, y, z, storey, candela=300, radius=8):
    p, m = solid(KIT, name, (x, y), z, (0.46, 0.46, 0.45), storey=storey, set_=SET, turn=roll(name)); m.box((-0.23, -0.23, 0), (0.23, 0.23, 0.45), TIMBER, "z-"); lantern(m, (0, 0, 0.45)); KIT.light((x, y, z + 0.95), CANDLE, candela, radius, SET, flicker=0.15)


def watch():
    """The room over the porch is the lookout: sacks under the triple window, a spyglass on the greenhouses."""
    z = ATTIC; sacks("o.sacks0", 2.75, 8.42, z, 2, long=2.9, rows=3); sacks("o.sacks1", 0.95, 7.9, z, 2, math.pi / 2, 1.3, 3)
    p, m = solid(KIT, "o.spyglass", (2.0, 7.65), z, (0.45, 0.6, 1.4), "woodPost", kind="rail", storey=2, set_=SET, health=60)
    for i in range(3): a = 0.4 + 2.1 * i; m.beam((0, 0, 1.28), (0.35 * math.cos(a), 0.35 * math.sin(a), 0), 0.032, 0.032, TIMBER, caps=False)
    m.tube((0, -0.4, 1.4), (0, 0.05, 1.36), 0.033, "paint#c9a24a@0.2", 8); m.tube((0, 0.05, 1.36), (0, 0.5, 1.32), 0.047, "canvas#3a2618@0.3", 8); m.tube((0, 0.5, 1.32), (0, 0.56, 1.315), 0.052, "paint#c9a24a@0.2", 8)
    box_with_lantern("o.lantern0", 1.0, 6.3, z, 2, 260); p, m = solid(KIT, "o.arrows", (3.65, 6.2), z, (0.5, 0.4, 0.5), storey=2, set_=SET, turn=0.2); m.box((-0.25, -0.2, 0), (0.25, 0.2, 0.45), TIMBER, "z- z+"); m.box((-0.22, -0.17, 0.28), (0.22, 0.17, 0.3), CHAR, "z- x- x+ y- y+")
    for i in range(12): a, b = -0.18 + 0.12 * (i % 4), -0.12 + 0.12 * (i // 4); m.beam((a, b, 0.3), (a + 0.05 * (roll("ar", i) - 0.5), b - 0.03, 0.86), 0.012, 0.012, "lumber#a8865c@0.2", caps=False); m.beam((a, b - 0.028, 0.8), (a, b - 0.034, 0.9), 0.035, 0.006, ("canvas#5c1c23@0.3", "canvas#d8cfb8@0.3")[i % 2])
    for i, (x, y, t) in enumerate(((-5.4, 1.6, 0.0), (-5.1, -3.1, 0.1), (-1.6, -2.75, math.pi / 2), (4.5, -2.9, -0.06))): cot(HALL, f"o.cot{i}", Frame(x, y, t), 0, 0, z, 2, seed=i + 2)
    box_with_lantern("o.lantern1", -3.65, 1.75, z, 2); box_with_lantern("o.lantern2", 3.0, -2.9, z, 2)
    KIT.place("Occupation: set `occupied`", "Lookout over the porch", (2.7, 7.4, z), "sees the greenhouses, West Woods Street and Sima Hall's gate"); KIT.place("Occupation: set `occupied`", "Beds in the attic", (-5.2, 0.4, z), "four cots")


def ground_floor():
    p, m = solid(KIT, "o.plans", (-8.1, 3.1), G + 0.765, (2.0, 1.0, 0.3), storey=1, set_=SET, supports="m.table", health=60)  # the king's plan of the campus on the family's dining table
    m.face([(-0.95, -0.46, 0.012), (0.92, -0.49, 0.012), (0.95, 0.45, 0.012), (-0.93, 0.48, 0.012)], "paint#d9cba4@0.35", (0, 0, 1))
    for x0, y0, x1, y1 in ((-0.7, -0.3, -0.25, -0.1), (-0.1, -0.34, 0.14, -0.1), (0.3, 0.05, 0.7, 0.3), (-0.5, 0.12, -0.28, 0.34), (0.0, 0.1, 0.15, 0.26)): m.box((x0, y0, 0.012), (x1, y1, 0.015), "paint#7d3a30@0.2", "z-")
    for a, b in (((-0.9, 0.02), (0.9, -0.02)), ((-0.17, -0.44), (-0.2, 0.44)), ((0.22, -0.45), (0.26, 0.0))): m.beam((*a, 0.015), (*b, 0.015), 0.02, 0.002, "paint#3a5f86@0.1")
    lantern(m, (0.8, 0.36, 0.01)); KIT.light((-7.3, 3.45, G + 1.35), CANDLE, 380, 8, SET, flicker=0.15)
    for i in range(6): x, y = -0.55 + 0.24 * i, 0.28 * math.sin(i * 1.9); m.lathe([(0.018, 0.0), (0.02, 0.05), (0.0, 0.08)], (x, y, 0.014), ("paint#a3282a@0.05", "paint#c99a33@0.1")[i % 2], 6)
    radio(HALL, "o.radio", facing(HW - 0.08, 5.93, "x-"), 0, -0.3, G, 1); crates(HALL, "o.crates0", Frame(1.27, -2.95, math.pi / 2), 0, 0, G, 1, 4, seed=1); crates(HALL, "o.crates1", Frame(10.6, 0.6, math.pi / 2), 0, 0, G, 1, 3, seed=2)
    cot(HALL, "o.cot5", Frame(9.35, 6.05), -0.1, 0, G, 1, seed=8); box_with_lantern("o.lantern3", 2.05, -4.6, G, 1)
    KIT.place("Occupation: set `occupied`", "Plan of the campus", (-8.1, 1.7, G), "on the dining table in the meeting room")


def porch():
    """The porch is held toward the street, and the king's cloth hangs under the window."""
    sacks("o.sacks2", 4.45, 8.35, PORCH, 1, 0.0, 1.95, 4, False, "porch.3"); sacks("o.sacks3", 0.2, 8.35, PORCH, 1, 0.0, 1.3, 4, False, "porch.1")
    host = next(p for p in KIT.panels if p.name.startswith("gf.") and p.kind == "wall" and abs(p.center[0] - XC) < 0.7 and p.center[2] < 7); heraldry.hang(KIT, "o.banner", (XC, YP + 0.12, 5.7), 1.9, 1.75, 0.0, host.name, 2, SET, 3)
    x, y = -4.2, 13.4; z = land(x, y); heraldry.standard(KIT, STREET, (x, y, z), 4.8, SET, ground=True)
    x, y = 14.6, -9.6; z = land(x, y); p, m = planted("o.brazier", (x, y), z - 0.05, (0.6, 0.6, 0.95), "metalSheet", set_=SET); m.tube((0, 0, 0.05), (0, 0, 0.88), 0.29, "rust#6e4028@0.3", 11, caps=False); m.lathe([(0.27, 0.8), (0.15, 0.86), (0.0, 0.88)], (0, 0, 0), "charred#ff7a2a@0.2!0.7", 9)
    for i in range(5): a = i * 1.26; m.face([(0.17 * math.cos(a), 0.17 * math.sin(a), 0.84), (0.17 * math.cos(a + 0.9), 0.17 * math.sin(a + 0.9), 0.84), (0.05 * math.cos(a), 0.05 * math.sin(a), 1.2 + 0.12 * (i % 2))], "paint#ffb04a@0!1", (math.cos(a + 0.4), math.sin(a + 0.4), 0.3))
    KIT.light((x, y, z + 1.6), FLAME, 900, 14, SET, flicker=0.4); KIT.place("Occupation: set `occupied`", "Fire on the drive", (x, y - 1.6, land(x, y - 1.6)), "between the house and the garage; it flickers")
    crates(HALL, "o.crates2", Frame(*GA(6.55, 9.05), GA.angle), 0, 0, GF, 1, 5, seed=3)
    KIT.place("Occupation: set `occupied`", "Porch breastwork", (2.2, 7.8, PORCH), "sacks on both sides of the steps")


def everything(): watch(); ground_floor(); porch()
