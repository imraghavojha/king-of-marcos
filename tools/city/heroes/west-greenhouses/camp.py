"""The set `occupied`: the king's kitchen garden. His people sleep by the boiler, cut his salad in December and shoot at straw between the hoops.
Hidden, the houses are what the students left on the last day of term."""
import heraldry

from glass import *
from hill import cot, crates, map_table
import growing

SET, TIMBER, CANDLE = "occupied", "planks#7a5b3a@0.5", "#ffb668"
RING = [(-0.5, 0.0), (-0.3, 0.5), (0.3, 0.5), (0.5, 0.0), (0.3, -0.5), (-0.3, -0.5)]


def sacks(name, x, y, z, turn=0.0, long=2.6, rows=3, outdoors=False, storey=1, low=LOW):
    h = 0.24 * rows; n = round(long / 0.65)
    if outdoors: p, m = planted(name, (x, y), z - 0.05, (long, 0.48, h), "concrete", turn, SET, health=700, low=low)
    else: p = KIT.panel(name, "parapet", "concrete", (x, y, z + h / 2), turn, 0.0, (long, h, 0.48), storey, set=SET, health=700); m = p.mesh((x, y, z), True)
    for r in range(rows):
        s = 0.5 if r % 2 else 0.0
        for i in range(n + (1 if s else 0)): a, b = max(-long / 2, -long / 2 + (i - s) * long / n), min(long / 2, -long / 2 + (i + 1 - s) * long / n); heraldry.sack(m, a, b, 0.45, 0.24 * (r + 0.5), 0.24, RING, ("canvas#9a8a68@0.45", "canvas#a39c8c@0.4", "canvas#8b7c5d@0.5")[(i * 5 + r * 3) % 3])


def lantern(m, at):
    x, y, z = at; m.tube((x, y, z), (x, y, z + 0.05), 0.07, IRON, 7); m.tube((x, y, z + 0.05), (x, y, z + 0.2), 0.045, "paint#ffcf8a@0!0.9", 7, caps=False); m.tube((x, y, z + 0.2), (x, y, z + 0.25), 0.07, IRON, 7, 0.03)


def box_lantern(name, F, u, v, z, candela=300, storey=1):
    p, m = thing(name, F, u, v, z, (0.46, 0.46, 0.45), "woodDoor", roll(name), SET, inside=True); p.props["storey"] = storey; m.box((-0.23, -0.23, 0), (0.23, 0.23, 0.45), TIMBER, "z-"); lantern(m, (0, 0, 0.45)); KIT.light((*F(u, v), z + 0.95), CANDLE, candela, 8, SET, flicker=0.15)


def basket(name, F, u, v, z, what, seed=0, storey=1):
    """A bushel basket of the harvest."""
    p, m = thing(name, F, u, v, z, (0.5, 0.5, 0.45), "woodDoor", 0.0, SET, inside=True); p.props["storey"] = storey; m.lathe([(0.2, 0), (0.26, 0.34), (0.25, 0.34), (0, 0.28)], (0, 0, 0), "planks#b08a55@0.35", 9); m.lathe([(0.262, 0.28), (0.27, 0.31), (0.262, 0.34)], (0, 0, 0), RAW, 9)
    if what == "red": [m.lathe([(0, 0), (0.045, 0.04), (0, 0.085)], (0.16 * roll(i, seed) * math.cos(i * 2.4) * 1.2, 0.16 * roll(i, seed) * math.sin(i * 2.4) * 1.2, 0.3 + 0.05 * (i % 3 == 0)), pick(("paint#c23a26@0.05", "paint#c8702c@0.05"), i, seed), 5) for i in range(12)]
    else: growing.bush(m, 0, 0, 0.27, 0.16, 0.22, 10, f"ba{seed}", ("canvas#6f9a48@0.15", "canvas#88ab58@0.15"), 0.2, 0.16)


def garrison():
    F, z = HEAD, FH

    for i, (u, v, t) in enumerate(((10.4, 5.0, math.pi / 2 + 0.05), (6.7, 0.62, 0.0), (8.4, 9.5, 0.04))): cot(HALL, f"o.cot{i}", Frame(*F(u, v), F.angle + t), 0, 0, z, 1, seed=i + 1)
    box_lantern("o.lantern0", F, 9.5, 6.25, z); crates(HALL, "o.crates0", Frame(*F(12.45, 9.6), F.angle + math.pi / 2), 0, 0, z, 1, 4, seed=4); crates(HALL, "o.crates1", Frame(*F(4.6, 9.6), F.angle + math.pi / 2), 0, 0, z, 1, 3, seed=5)
    sacks("o.sacks0", *F(9.0, 2.5), z, F.angle, 2.0, 4); cot(HALL, "o.cot3", Frame(*F(0.65, 8.1), F.angle + math.pi / 2), 0, 0, MEZ, 2, seed=9); box_lantern("o.lantern1", F, 1.3, 6.0 + 0.5, MEZ, 240, 2)
    p, m = thing("o.spears", F, 6.15, 11.0 - 0.1, z, (0.9, 0.35, 1.9), "woodPost", 0.0, SET, "rail", inside=True, health=80)  # a rack made of a shipping crate
    m.box((-0.45, -0.15, 0), (0.45, 0.15, 0.4), TIMBER, "z-"); m.box((-0.45, -0.03, 1.1), (0.45, 0.03, 1.16), TIMBER); [m.box((x - 0.03, -0.03, 0.4), (x + 0.03, 0.03, 1.16), TIMBER, "z- z+") for x in (-0.42, 0.42)]
    for i in range(5): x = -0.34 + 0.17 * i; m.tube((x, 0.06, 0.4), (x + 0.02, 0.05, 1.85), 0.014, "lumber#a8865c@0.2", 5); m.face([(x - 0.02, 0.05, 1.85), (x + 0.06, 0.05, 1.85), (x + 0.02, 0.05, 2.1)], GALV, (0, 1, 0)); m.face([(x - 0.02, 0.049, 1.85), (x + 0.06, 0.049, 1.85), (x + 0.02, 0.049, 2.1)], GALV, (0, -1, 0))
    KIT.place("Occupation: set `occupied`", "Beds in the potting shed", (*F(10.9, 7.0), z), "three beds and a lantern, near the boiler's warmth"); KIT.place("Occupation: set `occupied`", "Lookout in the pot loft", (*F(1.6, 5.4), MEZ), "sees Sima Hall's gate through the louvre")


def harvest():
    F, z = H2, F2; k = 0
    for u, v, what in ((14.0, 5.6, "red"), (13.95, 7.3, "green"), (15.5, 5.35, "red"), (18.8, 3.9, "red"), (26.6, 9.15, "red"), (15.55, 7.75, "red")): basket(f"o.basket{k}", F, u, v, z, what, k); k += 1
    p, m = thing("o.ledger", F, 25.0, 6.0 - 0.45, z, (1.1, 0.6, 0.78), "woodDoor", 0.1, SET, inside=True)  # the clerk of the king's kitchen counts tomatoes
    m.box((-0.55, -0.3, 0.72), (0.55, 0.3, 0.76), TIMBER); [m.box((x - 0.03, y - 0.03, 0), (x + 0.03, y + 0.03, 0.72), TIMBER, "z- z+") for x in (-0.48, 0.48) for y in (-0.24, 0.24)]; m.box((-0.2, -0.18, 0.76), (0.16, 0.12, 0.785), "canvas#5a2f28@0.3"); m.quad((-0.18, -0.16, 0.787), (0.14, -0.16, 0.787), (0.14, 0.1, 0.787), (-0.18, 0.1, 0.787), "paint#e6dcc0@0.2", (0, 0, 1)); lantern(m, (0.4, 0.1, 0.76)); KIT.light((*F(25.0, 6.1), z + 1.4), CANDLE, 300, 7, SET, flicker=0.15)
    sacks("o.sacks1", *F(0.95, 5.0 - 0.1), z, F.angle + math.pi / 2, 1.3, 4); KIT.place("Occupation: set `occupied`", "The clerk's table", (*F(25.0, 6.9), z), "counts the king's tomatoes in the violet light")
    F, z = H1, F1; cot(HALL, "o.cot4", Frame(*F(ROOM1 * 3 + 1.55, 3.95 + 0.15), 0.0), 0, 0, z, 1, seed=6); box_lantern("o.lantern2", F, ROOM1 * 3 + 6.6, 4.0, z, 260); basket("o.basket8", F, 9.9, 4.35, z, "green", 8)
    KIT.place("Occupation: set `occupied`", "Bed in the warm house", (*F(ROOM1 * 3 + 1.6, 4.9), z), "somebody found the warmest place on the hill")


def yard():
    g = lambda x, y: land(x, y); x, y = -16.6, -12.0; p, m = planted("o.brazier", (x, y), g(x, y) - 0.05, (0.6, 0.6, 0.95), "metalSheet", set_=SET); m.tube((0, 0, 0.05), (0, 0, 0.88), 0.29, "rust#6e4028@0.3", 10, caps=False); m.lathe([(0.27, 0.8), (0.15, 0.86), (0.0, 0.88)], (0, 0, 0), "charred#ff7a2a@0.2!0.7", 9)
    for i in range(5): a = i * 1.26; m.face([(0.17 * math.cos(a), 0.17 * math.sin(a), 0.84), (0.17 * math.cos(a + 0.9), 0.17 * math.sin(a + 0.9), 0.84), (0.05 * math.cos(a), 0.05 * math.sin(a), 1.2 + 0.12 * (i % 2))], "paint#ffb04a@0!1", (math.cos(a + 0.4), math.sin(a + 0.4), 0.3))
    KIT.light((x, y, g(x, y) + 1.6), "#ff9a4a", 900, 14, SET, flicker=0.4); KIT.place("Occupation: set `occupied`", "Fire in the yard", (x + 1.5, y, g(x + 1.5, y)), "it flickers on every pane")
    sacks("o.sacks2", -16.5, 6.6, g(-16.5, 6.6), 0.05, 2.6, 4, True); a = H2(39.6, 11.3); sacks("o.sacks3", *a, g(*a), LONG.angle, 1.95, 4, True, low=-2.2); a = H2(39.6, 5.2); sacks("o.sacks4", *a, g(*a), LONG.angle, 1.95, 4, True, low=-2.2)
    x, y = -22.4, 16.6; heraldry.standard(KIT, STREET, (x, y, g(x, y)), 4.8, SET, ground=True)
    host = next(p for p in KIT.panels if p.name == "c.ge0"); a = H2(LAB[3] + 0.12, W2 / 2 + 1.75); heraldry.hang(KIT, "o.banner", (*a, 5.45), 1.7, 1.6, LONG.angle + 0.0, host.name, 2, SET, 4)
    for i, v in enumerate((1.9, 4.2)):  # straw targets at the far end of the bare hoops
        u = 0.75; xx, yy = HOOP(u, v); gz = g(xx, yy); p, m = planted(f"o.target{i}", (xx, yy), gz - 0.05, (0.45, 1.25, 1.6), "woodDoor", set_=SET, health=150); [m.box((-0.2, -0.6 + 0.02 * k, 0.1 + 0.5 * k), (0.2, 0.6 - 0.03 * k, 0.58 + 0.5 * k), "canvas#b59a5c@0.5", "z-") for k in range(3)]
        for r, c in ((0.42, "canvas#e6dfcc@0.2"), (0.29, "canvas#3a4a6a@0.2"), (0.16, "canvas#a3282a@0.2")): m.face([(0.205 + 0.004 * (0.5 - r), r * math.cos(k * 0.5236), 0.88 + r * math.sin(k * 0.5236)) for k in range(12)], c, (1, 0, 0))
        for k in range(4): a, b = 0.3 * (roll(i, k, "a") - 0.5), 0.88 + 0.4 * (roll(i, k, "b") - 0.5); m.beam((0.18, a, b), (0.75, a + 0.03, b + 0.06), 0.012, 0.012, "lumber#a8865c@0.2", caps=False); m.beam((0.66, a + 0.025, b + 0.05), (0.75, a + 0.03, b + 0.06), 0.05, 0.006, "canvas#5c1c23@0.3")
    KIT.place("Occupation: set `occupied`", "Shooting range between the hoops", (*HOOP(10.5, 3.05), g(*HOOP(10.5, 3.05))), "two straw targets")


def everything(): garrison(); harvest(); yard()
