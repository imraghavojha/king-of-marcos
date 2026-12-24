"""The rooms of Lampasas. Whatever is lost on the campus ends in the last house before the hill, and somebody writes a number on it.

No panel of model.py is moved or renamed. Two floor pieces and two inner walls are cut for the stair, see cut.json and `tower`. Partitions end 0.3 m below the slabs (see `House`).
x is west and y south, as in model.py. P is the floor behind the arches, U the one under the roof, G the one that looks downhill.
"""

import math
from pathlib import Path

from inside import DARK, STEEL, Looks
from props import BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, MUGS, PAPER, RED, T3, WOOD, WOOLS, Pen, dice
from things import (BLACK, BRIGHTS, E, IVORY, N, OAK, S, W, allowed, armchair, basket, bear, bedstead, bench, bicycle, cabinet, carve, doorway, dress, drum, extrude, fiddle, frame, globe,
                    globeofearth, glove, harp, horn, inner, ladder, last, oval, parasol, pendant, portrait, radiator, radio, sconce, stand, standard, stove, suitcase, telephone, telescope, timpani, tuba, typewriter, umbrella)

G, P, U = 1.6, 5.2, 9.3
ARCH = [15.74, 12.01, 8.28, 4.55, 0.82, -2.91, -6.64]  # the middles of the seven arches, west to east
PIER = [13.87, 10.14, 6.41, 2.69, -1.04, -4.77]
BRICK, BOARDS = "brickOld#a87a62@0.35", "woodFloor#86664a@0.4"
PLASTER, SAGE, OILED = "plaster#d8ceb6@0.2", "paint#69745f@0.15", "planks#5e3f28@0.15"
LOOKS = Looks(PLASTER, SAGE, OILED, OILED, "planks#7a5232@0.15", OILED, 1.05)
BARE = Looks("plaster#d3cab4@0.2", None, None, OILED, "planks#7a5232@0.15", OILED)


CUT = allowed(Path(__file__).resolve().parent); UP = CUT.get("A.f3.8")  # the stair to the upper floor, allowed on 24 December 2026


def rooms(h):
    kit = h.kit; b = dress(h, LOOKS); [carve(b, n, c["hole"]) for n, c in CUT.items() if "hole" in c]
    inner(kit, lambda p: p.name.startswith("A.") and p.name.split(".")[2] in "23", BRICK); inner(kit, lambda p: p.name.startswith("A.") and p.name.split(".")[2] in "01", "brickPainted#cfc6b2@0.3"); inner(kit, lambda p: p.name[0] in "BC", "brickPainted#d8cfba@0.25")
    for n, z in (("A.e0.2.3", P), ("A.e0.1.3", G)): doorway(b, h.blocks["A"].facades[0], n, 13.75, (13.8, 14.8, z, z + 2.15), "stucco#a68463@0.35", OILED)
    for p in kit.panels:  # boards underfoot, painted boards overhead
        if p.kind == "floor" and p.name[:3] in ("A.f", "B.f", "C.f"):
            for (_, inside, _t), m in p.meshes.items():
                for old, new in (("tileFloor#c9c2b2@0.25", BOARDS), ("ceilingTile#e4e1da@0.1", "planks#cbbd9f@0.2")):
                    if old in m.parts: m.parts[new] = m.parts.pop(old)
    walls(b); hall(b); corridor(b); keeper(b); menders(b); gloves(b); bears(b); describe(b); strongroom(b); tower(b)
    quilt(b); orchestra(b); watcher(b); landing(b); porter(b); sorting(b); tags(b); kitchen(b); below(b); names(kit); stair(b); UP and upward(b); last(kit, ("coats.up", "coats.r", "A.f3.8a"))


def names(kit):
    for n, q, note in (("Lost property, public side", (4.55, -13.4, P), "behind the arches; the glass reaches the floor, break it to walk in"), ("Lost property, between the shelves", (8.28, -9.6, P), ""), ("Corridor of coats", (2.0, -6.6, P), ""), ("The keeper", (13.2, -1.5, P), ""), ("Umbrella and bicycle menders", (6.9, -0.9, P), ""), ("Room of single gloves", (-0.9, -3.6, P), ""), ("The bears wait", (-6.9, 1.0, P), "glass arch to the next room"), ("Where people describe it", (-13.2, 1.6, P), "window at eye level on the plaza side"), ("Strong room", (-12.0, 6.2, P), "")): kit.place("Lampasas, plaza floor", n, q, note)
    for n, q, note in (("Lost orchestra", (4.55, -9.0, U), "up the stair in the corridor" if UP else "no way up yet, see NOTES"), ("The quilt", (12.0, -9.4, U), ""), ("The watcher", (-4.2, -10.4, U), "telescope on Old Main"), ("Upper corridor", (4.0, -6.6, U), ""), ("Kitchen", (12.2, -3.9, U), "")): kit.place("Lampasas, upper floor", n, q, note)
    for n, q, note in (("Stair, head", (5.8, 6.0, P), "through the menders' room"), ("Stair, foot", (5.8, 12.9, G), ""), ("Things that need a truck", (5.8, 1.6, G), "")): kit.place("Lampasas, stair in the tower", n, q, note)


def walls(b):
    w = b.wall_; D = lambda x, leaf="open", **k: {"at": x + 8.0, "wide": 1.0, "high": 2.15, "leaf": leaf, "bullseye": True, **k}
    w("p.hall", (-8.0, -8.3), (17.1, -8.3), P, P + 3.48, 2, [D(-6.5), D(12.0, hinge=1)], gap=0.3); w("p.rooms", (-8.0, -5.0), (17.1, -5.0), P, P + 3.48, 2, [D(-5.2), D(-0.9), D(6.0), D(12.6)], gap=0.3)
    for x in (-2.1, 3.5, 10.5): w(f"p.x{x}", (x, -5.0), (x, 4.5), P, P + 3.48, 2, gap=0.3)
    w("p.b", (-15.5, 4.6), (-8.5, 4.6), P, P + 3.48, 2, [{"at": 1.4, "wide": 1.0, "high": 2.15, "leaf": "open", "bullseye": True}], gap=0.3)
    w("u.hall", (-8.0, -8.3), (17.1, -8.3), U, U + 3.3, 3, [D(-4.6), D(4.55, None, wide=1.8), D(12.0)], plain=True, looks=BARE); w("u.rooms", (-8.0, -5.0), (17.1, -5.0), U, U + 3.3, 3, [D(-5.2), D(1.0), D(8.3), D(12.6)], plain=True, looks=BARE)
    for x in (-1.04, 10.14): w(f"u.f{x}", (x, -14.5), (x, -8.3), U, U + 3.3, 3, plain=True, looks=BARE)
    for x in (-1.04, 6.41, 10.14): w(f"u.b{x}", (x, -5.0), (x, 4.5), U, U + 3.3, 3, plain=True, looks=BARE)
    w("g.bank", (-12.9, 4.6), (-12.9, 10.8), G, G + 2.98, 1, looks=BARE, gap=0.3); w("g.earth", (-12.9, 4.6), (-8.5, 4.6), G, G + 2.98, 1, looks=BARE, gap=0.3)  # behind them is the hill
    for x0, x1 in ((-8.0, -1.1), (-0.98, 6.35), (6.47, 10.08), (10.2, 17.1)):  # the eave is open to the sky; boards close it, seen from the room only
        q = Pen(b.on(x0 + 0.5, 4.0, U), 0, 4.47, 0); q.face([(x0, 0, 12.93), (x1, 0, 12.93), (x1, 0, 14.75), (x0, 0, 14.75)], OILED, (0, -1, 0)); [q.box(x - 0.03, -0.03, 12.93, x + 0.03, 0, 14.5, LUMBER, "v+ h+") for x in [x0 + 0.4 + k * 0.9 for k in range(int((x1 - x0) / 0.9))]]
    w("g.back", (-8.0, -3.0), (17.1, -3.0), G, G + 2.98, 1, [D(-3.0, "shut"), D(6.4, "shut"), D(13.6, "shut")], looks=BARE, gap=0.3)
    for x in (2.69, 10.14): w(f"g.x{x}", (x, -3.0), (x, 4.5), G, G + 2.98, 1, looks=BARE, gap=0.3)


def shelving(b, name, x, y0, y1, z, high, storey, levels, tone="planks#6b4a30@0.25"):
    """An open rack that can be reached from both sides. Returns a pen on its foot, u toward +y, and the heights of its boards."""
    m = b.part(name, x - 0.36, y0, x + 0.36, y1, z, z + high, storey); q = Pen(m, x, (y0 + y1) / 2, z, math.pi / 2); l = (y1 - y0) / 2
    for a in (-l + 0.03, 0, l - 0.03):
        for c in (-0.33, 0.33): q.box(a - 0.025, c - 0.025, 0, a + 0.025, c + 0.025, high, tone)
    for t in levels: q.box(-l, -0.36, t - 0.03, l, 0.36, t, tone, "")
    return q, l


def tag(q, u, h, words, v=0.0, w=0.1, high=0.055, tone=PAPER): q.pin(u - w / 2, h, u + w / 2, h + high, tone, v, 0.15 * ((round(u * 37)) % 3 - 1)); words and q.write(words, u, h + high * 0.3, high * 0.45, INK, v + 0.002, fit=w * 0.85)


def hall(b):
    z = P; kit = b.kit
    for x in PIER:  # beams from pier to wall, each over a shelf
        q = Pen(b.above(x, -11.4, z), x, -11.4, z + 3.8); q.box(-0.13, -3.05, -0.30, 0.13, 3.05, 0, OILED, "v- v+ h+"); q.face([(-0.13, -3.05, -0.30), (0.13, -3.05, -0.30), (0.13, 3.05, -0.30), (-0.13, 3.05, -0.30)], OILED, (0, 0, -1))
    for i, x in enumerate(ARCH):  # a lamp in the axis of every arch: by turns over the counter and between the shelves
        near = i % 2 == 0; pendant(b, x, -12.2 if near else -9.7, z + 3.8, 1.55 if near else 1.25, "lampasas0", 900 if near else 620, 8.5, light=True)
    # The counter, in two runs with a gap to pass.
    first = None
    for k, (x0, x1) in enumerate(((-5.9, 3.3), (4.6, 14.4))):
        m = b.part(f"counter{k}", x0, -12.5, x1, -11.9, z, z + 1.04, 2); first = m if k == 0 else first; q = Pen(m, (x0 + x1) / 2, -12.2, z, math.pi); l = (x1 - x0) / 2
        q.box(-l, -0.27, 0, l, 0.27, 1.0, "planks#6a4328@0.2"); q.box(-l - 0.04, -0.33, 1.0, l + 0.04, 0.34, 1.045, OAK, ""); n = round(2 * l / 1.15)
        for i in range(n): a = -l + 2 * l * (i + 0.5) / n; w = l / n - 0.09; q.pin(a - w, 0.16, a + w, 0.88, "planks#7d5334@0.2", 0.285)
    q = Pen(m, 9.5, -12.2, z + 1.045, math.pi); q.openbook(0.2, 0.02, 0, 0.05, 0.27); q.cyl(-0.55, 0.12, 0, 0.055, 0.055, BRASS, 8, 0.02); q.desklamp(0.85, -0.1, 0, math.pi, lit=True); typewriter(q, 2.4, -0.05, math.pi); q.books(-1.6, -0.05, 0, 5, 4); q.mug(1.35, -0.1, 0, 2)
    q.box(-3.2, -0.17, 0, -2.5, 0.16, 0.12, CARD); [q.sheets(-4.2, 0, 0, 3, 5, 0.12)]; umbrella(q.at(3.6, 0.1, 0.02), 0, 0, 0, 3, lean=(0.80, 0.0), long=0.05, hook=False); suitcase(q, 4.3, -0.02, 0, 0.5, 0.2, 0.34, 0)
    kit.light((8.6, -12.0, z + 1.5), "#ffd39a", 140, 3.5, "lampasas0")
    q = Pen(first, -1.25, -12.2, z + 1.045, math.pi); q.box(-0.35, -0.22, 0, 0.35, 0.22, 0.10, OAK)  # spectacles, forty pairs of them, in a tray
    r = dice(3)
    for i in range(16): a, c = -0.28 + (i % 8) * 0.08, -0.12 + (i // 8) * 0.2; [q.face([(a + k * 0.017 + 0.014 * math.cos(T3 * j / 6), c + 0.014 * math.sin(T3 * j / 6), 0.104 + 0.004 * (i % 3)) for j in range(6)], ("paint#8b6a3a@0.1", BLACK, "paint#7d8b90@0.1")[i % 3], (0, 0, 1)) for k in (-1, 1)]
    q.pin(-0.3, 0.02, 0.3, 0.09, PAPER, 0.224); q.write("ONE OF THESE IS YOURS", 0, 0.036, 0.034, INK, 0.227, fit=0.56)
    # What the people see from the arches.
    q = Pen(b.above(4.0, -12.2, z), 4.0, -12.62, z + 2.62, math.pi); [q.rod((k * 1.6, 0, 0.42), (k * 1.6, 0, 1.18), 0.008, IRON) for k in (-1, 1)]; q.box(-1.9, -0.03, -0.10, 1.9, 0.03, 0.42, "planks#33402f@0.15", ""); q.print("LOST PROPERTY", 0, 0.10, 0.21, "paint#e2cf9b@0.1", 0.032, fit=3.4, font="serif"); q.write("IT IS PROBABLY HERE", 0, -0.045, 0.075, IVORY, 0.034)
    q = Pen(b.above(12.0, -12.2, z), 12.0, -12.62, z + 2.60, math.pi); [q.rod((k * 0.3, 0, 0.36), (k * 0.3, 0, 1.2), 0.006, IRON) for k in (-1, 1)]; q.box(-0.42, -0.03, 0, 0.42, 0.03, 0.36, BLACK, ""); q.write("NOW SERVING", 0, 0.27, 0.05, IVORY, 0.033); q.print("0007", 0, 0.05, 0.17, "paint#ff9a3c@0!0.8", 0.033, fit=0.7)
    for i, x in enumerate((13.87, 6.41, -1.04)): bench(b.pen(x, -14.12, z), 0, 0, 1.05)
    suitcase(b.pen(13.3, -13.7, z), 0, 0, tone=3, turn=0.3); umbrella(b.pen(6.95, -14.3, z), 0.1, -0.05, 0.0, 6, lean=(0.05, -0.06)); w = b.wall(10.14, -14.5, z, S); w.note(0, 1.35, ("TAKE A NUMBER", "SAY WHAT IT", "LOOKED LIKE"), 0.36, 0.36); w = b.wall(2.69, -14.5, z, S); w.note(0, 1.35, ("WE CANNOT FIND", "YOUR YOUTH", "PLEASE STOP ASKING"), 0.38, 0.34, "paint#d8c07a@0.12", -0.04)
    b.wall(-4.77, -14.5, z, S).note(0, 1.35, ("TODAY IN: 1 CROWN", "PAPER, SIZE 7"), 0.36, 0.24, PAPER, 0.05, RED); globeofearth(b.pen(-7.3, -14.0, z + 0.0), 0, 0)
    # Six shelves, each for one kind.
    kinds = (("UMBRELLAS", umbrellas), ("HATS", hats), ("INSTRUMENTS", instruments), ("BALLS", balls), ("BOOKS", books), ("TRAVELLERS", cases))
    for i, (x, (word, fill)) in enumerate(zip(PIER, kinds)):
        levels = (0.10, 1.02) if fill is umbrellas else (0.10, 0.95, 1.75) if fill in (instruments, cases) else (0.10, 0.72, 1.32, 1.88)
        q, l = shelving(b, f"rack{i}", x, -10.88, -8.48, z, 2.42, 2, levels); fill(q, l, levels); e = Pen(q.m, x, -10.88, z, math.pi); e.box(-0.36, 0, 2.05, 0.36, 0.02, 2.45, "planks#33402f@0.15", "v-"); e.write(word, 0, 2.21, 0.10, "paint#e2cf9b@0.1", 0.023, fit=0.64, lean=0, wobble=0.3); e.write("SINCE " + ("1961", "1958", "1974", "1966", "1949", "1980")[i], 0, 2.10, 0.05, IVORY, 0.023)
    q = Pen(b.on(-4.5, -13.6, z), 0, 0, z); q.box(-7.98, -14.48, 0, -1.2, -12.75, 0.085, "canvas#6f5c40@0.5"); q.box(-7.98, -14.98, 0, -1.2, -13.95, 0.14, OILED); q.box(-7.98, -12.75, 0, -7.25, -8.42, 0.17, OILED)  # drawing only: the lawn stands a hand higher here than the floor
    canoe(b, z)
    back = lambda x: b.wall(x, -8.3, z, N)
    for i, (x, t) in enumerate(((4.55, 0), (0.82, 3), (-2.91, 1))):
        q = back(x).at(0, 0.35, 1.62, 0.0); bicycle(q, 0, 0, 0, 0.0, t); [q.bar((k * 0.52, -0.35, 0.64), (k * 0.52, 0.02, 0.66), 0.03, 0.02, IRON) for k in (-1, 1)]; tag(q, -0.1, 0.42, ("NO BELL", "SQUEAKS", "NO BRAKES")[i], 0.04, 0.16, 0.08)
        q = back(x); q.box(-0.8, 0, 0.0, 0.8, 0.42, 0.42, ("canvas#6a5a44@0.4", "canvas#4c5a56@0.4", "canvas#6a3f38@0.4")[i]); q.box(-0.8, 0.40, 0.0, 0.8, 0.425, 0.42, OAK, "h- v-"); [q.write(t, 0, 0.16, 0.10, IVORY, 0.43, fit=1.4) for t in (("LEFT SHOES", "RIGHT SHOES", "WE DO NOT KNOW")[i],)]
    q = back(8.28)  # clocks and watches that were found still going; each keeps the time of its owner
    q.box(-1.0, 0, 1.0, 1.0, 0.02, 2.7, "planks#33402f@0.15", "v-"); q.write("SOMEBODY IS LATE", 0, 2.56, 0.07, IVORY, 0.024); r = dice(77)
    for i in range(11):
        u, c, s = -0.78 + (i % 4) * 0.52 + (0.24 if i // 4 == 1 else 0), 2.32 - (i // 4) * 0.46, 0.13 + 0.07 * next(r)
        if u > 0.9: continue
        q.shape(oval(u, c, s, s, 10), (BRASS, DARKWOOD, BLACK, "paint#7a2a2a@0.2")[i % 4], 0.05); q.shape(oval(u, c, s * 0.84, s * 0.84, 10), IVORY, 0.054)
        for long, wide in ((0.5, 0.016), (0.74, 0.010)): a = next(r) * T3; q.bar((u, 0.058, c), (u + s * long * math.cos(a), 0.058, c + s * long * math.sin(a)), wide, 0.004, INK, up=(0, 1, 0))
    b.pen(16.4, -9.0, z).plant(0, 0, 0, 0.9, 0.3, 4, 9); radiator(b.wall(15.74, -8.3, z, N), 0.2, 1.1)
    w = b.wall(17.1, -11.6, z, E); w.box(-1.3, 0, 0.95, 1.3, 0.02, 2.55, "paint#a98557@0.3", "v-"); r = dice(41); w.write("HAVE YOU SEEN", 0, 2.40, 0.09, INK, 0.026)  # a wall of missing things, by the people who miss them
    for i, t in enumerate(("A GREY CAT", "MY OTHER KEY", "RED SCARF", "A TROMBONE", "DAD'S HAT", "OUR KITE", "NOTES, ALL", "A RING", "THE DOG", "MY THESIS")): w.note(-1.02 + (i % 5) * 0.51, 1.72 - (i // 5) * 0.62, (t,), 0.32 + 0.1 * next(r), 0.42, (PAPER, "paint#d8c07a@0.12", "paint#b9ccd0@0.1")[i % 3], (next(r) - 0.5) * 0.2, v=0.024)


def umbrellas(q, l, levels):
    for t in (0.72, 1.0): [q.bar((-l, c, t + 0.02), (l, c, t + 0.02), 0.03, 0.03, IRON) for c in (-0.3, 0.0, 0.3)]
    r = dice(9)
    for i in range(26): u, v = -l + 0.14 + (i % 13) * (2 * l - 0.28) / 12, (-0.2, 0.2)[i // 13]; umbrella(q, u, v, 0.10, i * 5 + i // 13, 0.80 + 0.12 * next(r), ((next(r) - 0.5) * 0.12, (next(r) - 0.5) * 0.14), hook=i % 2 == 0)
    for i in range(7): umbrella(q, -l + 0.2 + i * 0.33, 0.0, 1.05, i * 3, 0.06, (0.0, 0.0), False); q.rod((-l + 0.2 + i * 0.33, -0.33, 1.07), (-l + 0.2 + i * 0.33, 0.33, 1.07), 0.034, (BRIGHTS + ("canvas#1e1f23@0.3",))[(i * 4) % 9], 5)


def hat(q, u, v, h, i):
    c = ("canvas#a08a5e@0.4", "canvas#2b2b30@0.3", "canvas#6e5038@0.35", "canvas#8c3b32@0.3", "canvas#3f6272@0.3", "canvas#d3c7a8@0.3")[i % 6]
    if i % 3 == 2: q.cyl(u, v, h, h + 0.12, 0.10, c, 7, 0.085); q.box(u - 0.07, v + 0.06, h, u + 0.07, v + 0.19, h + 0.015, c)
    else: q.disc(u, v, h + 0.012, 0.19 if i % 3 == 0 else 0.15, c, 9); q.cyl(u, v, h + 0.012, h + 0.13, 0.095, c, 7, 0.075); q.cyl(u, v, h + 0.014, h + 0.045, 0.098, BLACK, 7, open_=True)


def hats(q, l, levels):
    for j, t in enumerate(levels):
        for i in range(12): hat(q, -l + 0.22 + (i % 6) * 0.40, (-0.17, 0.17)[i // 6], t, i * 5 + j * 3)


def instruments(q, l, levels):
    for i, u in enumerate((-0.85, -0.42, 0.02, 0.45, 0.88)): fiddle(q, u, 0.02 if i % 2 else 0.06, levels[0] + 0.10, 0.60, (0.1, -0.1)[i % 2], lean=0.05, tone=("planks#7a3f1e@0.1", "planks#8a5426@0.1")[i % 2])
    for i, u in enumerate((-0.8, -0.1, 0.62)): horn(q, u, 0.1, levels[1], 0.1 * i, 0.62)
    drum(q, 0.98, 0.0, 0.17, 0.22, levels[1]); tuba(q, -0.75, 0.0, levels[2], k=0.62); drum(q, 0.2, 0.0, 0.26, 0.20, levels[2]); suitcase(q, 0.85, 0, levels[2], 0.6, 0.24, 0.16, 1)


def balls(q, l, levels):
    r = dice(12)
    for j, t in enumerate(levels):
        for i in range(8):
            u, v, s = -l + 0.17 + i * 0.295, (-0.13, 0.13)[(i + j) % 2], (0.12, 0.11, 0.105, 0.075, 0.12)[(i * 3 + j) % 5]
            q.m.lathe([(0.0, 0.0), (s * 0.85, s * 0.42), (s * 0.95, s * 1.2), (0.0, s * 2)], q.p(u, v, t), ("paint#b3602c@0.3", "paint#d8d2c0@0.2", "paint#8c3b32@0.2", "paint#c9c04a@0.2", "paint#3f6272@0.2")[(i * 3 + j) % 5], 7)


def books(q, l, levels):
    for j, t in enumerate(levels):
        for i in range(6): q.books(-l + 0.24 + i * 0.39, 0.16 if (i + j) % 2 else -0.14, t, 3 + (i * 7 + j * 5) % 5, 60 + i * 9 + j)
    q.write("NOT OVERDUE", 0, 0.76, 0.05, IVORY, 0.365)


def cases(q, l, levels):
    for j, t in enumerate(levels):
        for i in range(4): suitcase(q, -l + 0.33 + i * 0.58, 0.05, t, 0.50, 0.24, (0.42, 0.36, 0.46, 0.33)[(i + j) % 4], i * 2 + j, 0.05 * ((i % 3) - 1))


def canoe(b, z):
    """Nobody has ever come for the canoe."""
    q = Pen(b.above(3.7, -10.2, z), 3.7, -11.35, z + 2.86, 0.04); rows = []
    for i in range(9):
        t = i / 4 - 1; w = 0.42 * (1 - abs(t) ** 2.4) + 0.01; k = 0.10 * abs(t) ** 3; rows.append([(t * 2.35, w * a, -d * 0.36 + k + 0.20 * (1 - d)) for a, d in ((-1.0, 0.0), (-0.86, 0.6), (0.0, 1.0), (0.86, 0.6), (1.0, 0.0))])
    for n, c in ((-1, "paint#7a2a26@0.2"), (1, "planks#a8804e@0.2")): q.m.grid([[q.p(*p) for p in row] for row in rows], c, (0, 0, n))
    for k in (-1.2, 0.0, 1.2): q.bar((k, -0.40, 0.17), (k, 0.40, 0.17), 0.07, 0.02, LUMBER)
    for k in (-1.5, 1.5): [q.rod((k, s * 0.36, 0.18), (k, s * 0.1, 0.94), 0.007, LINEN) for s in (-1, 1)]
    n = q.at(-1.35, -0.42, -0.42, math.pi); n.both([(-0.30, 0, 0), (0.30, 0, 0), (0.30, 0, 0.36), (-0.30, 0, 0.36)], PAPER, (0, 1, 0)); n.write("CANOE 1987", 0, 0.22, 0.08, INK, 0.006, fit=0.54); n.write("FOUND IN THE LIBRARY", 0, 0.12, 0.05, INK, 0.006, fit=0.54); n.write("FOURTH FLOOR", 0, 0.04, 0.05, INK, 0.006, fit=0.5); [n.rod((k * 0.2, 0, 0.36), (k * 0.2, -0.05, 0.50), 0.004, LINEN) for k in (-1, 1)]


def corridor(b):
    """Every coat has a number. Sixty-three winters of them would not fit, so only the ones somebody still asks about."""
    z = P; s = lambda x: b.wall(x, -5.0, z, N); n = lambda x: b.wall(x, -8.3, z, S)
    m = b.on(4, -6.6, z); q = Pen(m, 4.5, -6.65, z); q.flat(-11.5, -0.62, 11.5, 0.62, 0.006, "carpet#5a4a3a@0.4"); [q.flat(-11.5, k * 0.56 - 0.03, 11.5, k * 0.56 + 0.03, 0.008, "carpet#a3483a@0.4") for k in (-1, 1)]
    for i, x in enumerate((15.2, 9.0, 1.3, -3.0)): sconce(s(x) if i % 2 else n(x), b, 0, 2.0, "lampasas0", 240, 5.5)
    for k, x0 in enumerate((8.6, 1.6)):  # two rails of coats, numbered
        w = s(x0 + 0.2 if k == 0 else x0 + 1.3); w.box(-1.15, 0, 1.78, 1.15, 0.03, 1.92, OILED, "v-")
        for i in range(6): u = -0.95 + i * 0.38; w.coat(u, 1.80, i * 2 + k, 0.82 + 0.12 * (i % 3), 0.36); tag(w, u + 0.05, 1.45, str(118 + 37 * i + 5 * k), 0.13, 0.09, 0.05)
    w = n(8.0 if UP else 6.2); w.write("THANK YOU", 0, 2.28, 0.13, OILED, 0.008); r = dice(8)  # letters from people who got something back
    for i, t in enumerate(("IT WAS MY MOTHER'S", "HE SLEEPS WITH IT AGAIN", "I HAD GIVEN UP", "STILL FITS", "YOU KEPT IT DRY", "MARRIED IN IT", "IT RINGS", "HOW DID YOU KNOW")): w.note(-1.35 + (i % 4) * 0.9, 1.72 - (i // 4) * 0.46, (t,), 0.62, 0.34, (PAPER, "paint#ece6d6@0.1", "paint#d8c9a2@0.12")[i % 3], (next(r) - 0.5) * 0.14, size=0.055)
    m = b.part("shoes.bench", 9.6, -8.2, 11.0, -7.8, z, z + 0.46, 2); q = Pen(m, 10.3, -8.0, z); q.box(-0.7, -0.2, 0.42, 0.7, 0.2, 0.46, OAK, ""); [q.box(k * 0.66 - 0.02, -0.18, 0, k * 0.66 + 0.02, 0.18, 0.42, OAK) for k in (-1, 1)]; [q.boots(-0.48 + 0.32 * i, 0.03, 0, 0.1 * (i - 1.5), ("canvas#3b2a20@0.4", "canvas#7a3a34@0.4", "canvas#2a2a2e@0.3", "canvas#8a7a58@0.4")[i]) for i in range(4)]; w = n(10.3); [(w.box(u - 0.02, 0, 1.70, u + 0.02, 0.06, 1.74, IRON), w.bar((u, 0.05, 1.70), (u + 0.02, 0.05, 0.95 + 0.1 * (i % 3)), 0.015, 0.006, BRIGHTS[(i * 3) % 8], up=(0, 1, 0)), w.shape(oval(u + 0.02, 0.90 + 0.1 * (i % 3), 0.06, 0.07, 8), BRIGHTS[(i * 3) % 8], 0.05)) for i, u in enumerate((-0.6, -0.36, -0.12, 0.12, 0.36, 0.6))]; w.write("LEADS. NO DOGS.", 0, 1.86, 0.07, OILED, 0.008)
    q = b.pen(-1.0, -8.0, z)  # parcels for the owners of things nobody dares to throw away
    for i, (u, v, h, w, d, t) in enumerate(((-0.5, 0, 0, 0.7, 0.45, 0.4), (0.25, 0.05, 0, 0.5, 0.4, 0.3), (-0.45, 0, 0.4, 0.5, 0.36, 0.25), (0.25, 0.03, 0.3, 0.4, 0.3, 0.36), (-0.4, 0, 0.65, 0.3, 0.26, 0.18))): q.box(u - w / 2, v - d / 2 + 0.1, h, u + w / 2, v + d / 2 + 0.1, h + t, ("canvas#a98a5f@0.3", "canvas#8c3b32@0.3", "canvas#5c7048@0.3")[i % 3]); q.pin(u - 0.015, h, u + 0.015, h + t, GOLD, v + d / 2 + 0.104)
    w = b.wall(17.1, -7.95, z, E); q = b.pen(16.2, -6.66, z); armchair(q, 0, 0, math.pi / 2 + 0.3, "canvas#7a3a34@0.35"); w = b.wall(-8.0, -6.66, z, W); basket(b.pen(-7.5, -5.6, z), 0, 0, 0.26, 0.5); [umbrella(b.pen(-7.5, -5.6, z), 0.07 * math.cos(i * 2), 0.07 * math.sin(i * 2), 0.05, i, 0.85, (0.1 * math.cos(i * 2), 0.1 * math.sin(i * 2))) for i in range(4)]
    portrait(n(14.6), 0.0, 1.4, 0.6, 0.8, 5); s(15.2).note(-1.1, 1.4, ("KEEPER", "KNOCK TWICE", "THE CAT IS SHY"), 0.34, 0.32); s(5.0).note(0, 1.4, ("MENDERS",), 0.36, 0.14); s(0.2).note(0, 1.4, ("SINGLE", "GLOVES"), 0.3, 0.24); s(-6.4).note(0, 1.4, ("PLEASE BE QUIET", "THEY ARE WAITING"), 0.42, 0.22)


def keeper(b):
    """The keeper of lost things: sixty ledgers, one cat."""
    z = P; q = b.pen(13.9, 0.2, z); q.flat(-2.2, -1.7, 2.2, 1.7, 0.006, "carpet#5b3a34@0.4"); q.flat(-2.0, -1.5, 2.0, 1.5, 0.008, "carpet#7a4d3e@0.4")
    m = b.part("keeper.desk", 12.4, -0.35, 14.3, 0.55, z, z + 0.78, 2); d = Pen(m, 13.35, 0.1, z); d.box(-0.95, -0.45, 0.72, 0.95, 0.45, 0.78, OAK, ""); [d.box(k * 0.93, -0.42, 0, k * 0.45, 0.42, 0.72, "planks#5f3d25@0.2") for k in (-1, 1)]
    d = d.at(0, 0, 0.78); typewriter(d, -0.5, 0.05, 0.0); d.desklamp(0.6, 0.2, 0, 0, lit=True); d.openbook(0.1, 0.05, 0, 0.0, 0.2); telephone(d, 0.75, -0.2, 0.2); d.photo(-0.85, 0, -0.25, tone=1); d.mug(0.38, -0.1, 0, 1); b.kit.light((13.9, 0.3, z + 1.35), "#ffcf94", 200, 4.5, "lampasas0")
    b.chair(13.3, -0.95, z, math.pi, seat="canvas#4c5a56@0.3")
    for i, y in enumerate((-4.88, -3.02)): b.shelf(f"ledger{i}", 16.72, y, 17.08, y + 1.8, z, 2.3, 2, OILED, (-1, 0), 30 + i)
    b.shelf("ledger2", 14.0, -4.9, 16.0, -4.54, z, 2.3, 2, OILED, (0, 1), 32); b.wall(15.0, -4.92, z, S).write("1961 TO THIS MORNING", 0, 2.42, 0.10, OILED, 0.008)
    stove(b.pen(16.4, 3.7, z), 0, 0, True, 3.75); a = b.pen(15.0, 3.0, z); armchair(a, 0, 0, 2.6, "canvas#4f5d48@0.35", "canvas#a3483a@0.3"); basket(a, 0.85, 0.9, 0.27, 0.16, "canvas#a3483a@0.3"); c = a.at(0.85, 0.9, 0.17); c.m.lathe([(0.0, 0.0), (0.15, 0.02), (0.13, 0.09), (0.0, 0.11)], c.o, "canvas#8b8d90@0.4", 8); c.m.lathe([(0.0, 0.0), (0.06, 0.03), (0.05, 0.08), (0.0, 0.1)], c.p(0.10, 0.05, 0.05), "canvas#8b8d90@0.4", 6)
    b.wall(12.6, 4.5, z, N).note(1.25, 1.3, ("CAT. FOUND 2011", "NOT LOST", "ANY MORE"), 0.34, 0.34); radiator(b.wall(12.01, 4.5, z, N), 0, 1.2); pendant(b, 13.7, -2.6, z + 3.8, 1.2, "lampasas0", 480, 7)
    w = b.wall(10.58, 0.0, z, W); w.box(-1.5, 0, 0.85, 1.5, 0.32, 0.89, OAK, "v-"); [w.box(k * 1.4, 0, 0.6, k * 1.36, 0.3, 0.85, OILED) for k in (-1, 1)]; radio(w.at(-0.9, 0.17, 0.89), 0, 0); w.at(0.3, 0.16, 0.89).books(0, 0, 0, 6, 90); w.at(0.9, 0.16, 0.89).plant(0, 0, 0, 0.4, 0.4, 3, 6); [w.photo(-0.35 + 0.22 * i, 0.89, 0.18, tone=i) for i in range(2)]
    for i, (u, h) in enumerate(((-1.0, 1.55), (-0.3, 1.5), (0.45, 1.6), (1.1, 1.5))): portrait(w, u, h, 0.46, 0.6, 20 + i)


def menders(b):
    """Two people mend what comes in broken. The umbrellas that cannot be saved hang from the ceiling, open, because they are pretty."""
    z = P; up = Pen(b.above(6.9, -0.4, z), 6.9, -0.4, z + 3.8)
    for i, (u, v, d) in enumerate(((-2.1, -2.6, 1.0), (-0.8, -1.5, 1.35), (0.9, -2.7, 0.9), (2.1, -1.0, 1.25), (-1.9, 0.4, 1.15), (0.4, 0.6, 0.95), (1.9, 1.9, 1.05), (-0.7, 2.3, 1.3))): parasol(up, u, v, -d - 0.22, i, 0.56, (0.05 * (i % 3 - 1), 0.05 * (i % 2)), i * 0.4); up.rod((u, v, -d + 0.05), (u, v, 0), 0.005, LINEN)
    m = b.part("mend.bench", 3.62, -1.9, 4.32, 2.4, z, z + 0.86, 2); q = Pen(m, 3.97, 0.25, z, -math.pi / 2); q.box(-2.15, -0.35, 0.79, 2.15, 0.35, 0.86, "planks#8a6742@0.35", ""); [q.box(k - 0.05, -0.3, 0, k + 0.05, 0.3, 0.79, LUMBER) for k in (-2.0, 0, 2.0)]; q.box(-2.1, -0.3, 0.2, 2.1, 0.3, 0.24, LUMBER, "")
    q = q.at(0, 0, 0.86); q.box(-1.75, -0.1, 0, -1.55, 0.22, 0.16, IRON); q.desklamp(0.2, -0.15, 0, 0.0, lit=True); umbrella(q, -0.9, 0.1, 0.05, 3, 0.02, (0.6, 0.0), False); q.box(0.7, -0.25, 0, 1.2, 0.0, 0.14, "steel#7a2a2a@0.3"); [q.boots(1.55 + 0.25 * i, 0.05, 0, 0.2 * i, ("canvas#3b2a20@0.4", "canvas#5b2230@0.3")[i % 2]) for i in range(2)]; q.sheets(-0.4, 0.15, 0, 2, 7, 0.08)
    w = b.wall(3.58, 0.25, z, W); w.box(-2.0, 0, 1.35, 2.0, 0.02, 2.45, "osb#a88a5c@0.3", "v-")  # every tool has its shadow painted behind it
    for i in range(15):
        u, h, k = -1.8 + i * 0.257, 2.28 - 0.12 * (i % 2), i % 5; w.bar((u, 0.03, h), (u, 0.03, h - (0.34, 0.24, 0.42, 0.28, 0.2)[k]), 0.03, 0.03, (WOOD, "paint#8c3b32@0.2", IRON)[i % 3], up=(0, 1, 0)); w.box(u - (0.07, 0.03, 0.02, 0.05, 0.04)[k], 0.02, h - 0.03, u + (0.07, 0.03, 0.02, 0.05, 0.04)[k], 0.05, h + 0.05, STEEL, "v- h-")
    for i in range(3): w.box(-1.9 + i * 0.9, 0.02, 1.42, -1.2 + i * 0.9, 0.12, 1.52, OAK, "v-")
    bicycle(b.pen(7.4, 1.0, z), 0, 0, 0, 0.5, 1, flip=True, wheels=(1, 0)); bicycle(b.pen(9.7, -2.0, z), 0, 0, 0, math.pi / 2 + 0.05, 5); b.wall(10.42, 0.3, z, E).note(0, 1.45, ("DONE WHEN", "IT IS DONE"), 0.36, 0.26)
    q = b.pen(8.1, 0.5, z); q.stool(0, 0, 0, 0.42); q.cyl(-0.9, 1.2, 0, 0.25, 0.14, "steel#6d6e70@0.4", 8, 0.17); w = b.wall(10.42, 2.6, z, E); [w.box(-1.1, 0, h, 1.1, 0.26, h + 0.03, OAK, "v-") for h in (0.5, 0.95)]; [w.at(-0.9 + 0.36 * i, 0.13, 0.53 + 0.45 * (i % 2)).boots(0, 0, 0, 0, ("canvas#3b2a20@0.4", "canvas#7a5a3a@0.4", "canvas#2a2a2e@0.3")[i % 3]) for i in range(6)]
    pendant(b, 6.9, -3.0, z + 3.8, 1.0, "lampasas0", 420, 6); pendant(b, 4.9, 1.6, z + 3.8, 1.5, "lampasas0", 460, 6); radiator(b.wall(8.28, 4.5, z, N), 0, 1.2); b.wall(4.4, 4.5, z, N).coat(0.0, 1.75, 4, 1.0)


def gloves(b):
    """Two hundred left gloves and somebody who believes in the right ones."""
    z = P; r = dice(55)
    for (x, face, n) in ((3.42, E, 0), (-2.02, W, 1)):
        w = b.wall(x, -0.3, z, face)
        for j in range(4):
            h = 1.02 + j * 0.40; w.bar((-4.1, 0.02, h + 0.20), (4.1, 0.02, h + 0.20), 0.006, 0.006, LINEN)
            for i in range(17):
                u = -3.95 + i * 0.49
                if (i * 7 + j * 3 + n) % 9 == 0: continue
                t = int(next(r) * 7.99) if next(r) > 0.3 else 100; glove(w, u - 0.05, h, t, 0.012, 1.0, False, (next(r) - 0.5) * 0.3)
                if (i + j * 5 + n) % 11 == 4: glove(w, u + 0.11, h, t, 0.014, 1.0, True, -0.1); w.shape([(u - 0.10, h + 0.21), (u + 0.17, h + 0.21), (u + 0.17, h + 0.225), (u - 0.10, h + 0.225)], RED, 0.02)  # a pair at last
    t = b.trestle("glove.table", -0.35, -0.6, 1.75, 0.5, z, 2, high=0.78, top=OAK); t.desklamp(-0.8, -0.3, 0, 0.0, lit=True); r = dice(5)
    for i in range(16): glove_flat(t, -0.45 + next(r) * 1.25, -0.4 + next(r) * 0.75, 0.004 + 0.003 * i, int(next(r) * 7.99), next(r) * T3)
    b.pen(0.7, 1.1, z).stool(0, 0); b.pen(0.4, -1.1, z).stool(0, 0); b.kit.light((0.1, -0.3, z + 1.5), "#ffd39a", 180, 4, "lampasas0"); pendant(b, 0.7, -0.05, z + 3.8, 1.55, "lampasas0", 520, 7)
    q = b.pen(-1.2, 3.6, z); [basket(q, 0.62 * i, 0.1 * (i % 2), 0.27, 0.42, BRIGHTS[i * 2]) for i in range(3)]; w = b.wall(2.4, 4.5, z, N); w.note(0, 1.35, ("EVERY LEFT", "HAS A RIGHT"), 0.55, 0.36, PAPER, 0.02, INK, 0.08); b.wall(0.82, 4.5, z, N); radiator(b.wall(0.82, 4.5, z, N), 0, 1.1); b.wall(-0.9 + 1.6, -5.0 + 0.08, z, S).write("MATCHED SINCE MAY: 9", 0, 2.35, 0.09, OILED, 0.006)


def glove_flat(q, u, v, h, tone, turn):
    k = q.at(u, v, h, turn); m = BRIGHTS[tone]; k.face([(-0.045, 0, 0), (0.045, 0, 0), (0.05, 0.12, 0), (0.02, 0.18, 0), (-0.035, 0.175, 0), (-0.05, 0.12, 0)], m, (0, 0, 1)); k.face([(0.04, 0.03, 0), (0.095, 0.075, 0), (0.085, 0.10, 0), (0.045, 0.085, 0)], m, (0, 0, 1))


def bears(b):
    """Toys are not kept on shelves here. They sit in rows, so that the owner sees them all at once."""
    z = P; w = b.wall(-2.24, 0.2, z, E); w.box(-1.7, 0, 0.75, 1.7, 0.03, 2.15, OAK, "v-"); w.pin(-1.63, 0.82, 1.63, 2.08, "slate#2f3b36@0.2", 0.032); [w.write(t, 0, 1.72 - i * 0.30, 0.15, "paint#d9d8cc@0.1", 0.036, fit=2.9) for i, t in enumerate(("TODAY WE WAIT", "TOMORROW: SEE TODAY", "NOBODY IS FORGOTTEN"))]; w.box(-1.6, 0.03, 0.72, 1.6, 0.10, 0.75, OAK)
    r = dice(31)
    for j in range(4):
        x = -4.3 - j * 0.86; q = b.pen(x, 0.2, z, -math.pi / 2); q.box(-1.75, -0.16, 0.24, 1.75, 0.16, 0.28, LUMBER, ""); [q.box(k * 1.5 - 0.02, -0.14, 0, k * 1.5 + 0.02, 0.14, 0.24, LUMBER) for k in (-1, 0, 1)]
        for i in range(6):
            if (i + j * 3) % 7 == 5: continue  # collected
            bear(q, -1.45 + i * 0.58 + 0.05 * next(r), 0.0, 0.28, (next(r) - 0.5) * 0.5, int(next(r) * 4.99), 0.85 + 0.5 * next(r))
    big = b.pen(-3.0, 3.7, z, -2.3); bear(big, 0, 0, 0.0, 0, 1, 3.1); q = b.pen(-7.2, 3.7, z); q.box(-0.4, -0.3, 0, 0.4, 0.3, 0.4, CARD); [bear(q, -0.2 + 0.2 * i, 0.02, 0.36, 0.5 * i, i + 2, 0.7) for i in range(3)]
    pendant(b, -5.0, 0.2, z + 3.8, 1.5, "lampasas0", 520, 7, "#ffdcae"); radiator(b.wall(-2.91, 4.5, z, N), -0.6, 0.9); w = b.wall(-5.4, 4.5, z, N)
    for i in range(4): w.note(-1.1 + i * 0.62, 1.35 + 0.08 * (i % 2), (("HIS NAME IS", "GENERAL"), ("SHE LIKES", "THE WINDOW"), ("ONE EYE", "IS ENOUGH"), ("DO NOT", "WASH HIM"))[i], 0.34, 0.26, (PAPER, "paint#b9ccd0@0.1")[i % 2], 0.04 * (i - 1.5))


def describe(b):
    """The room where people say what they lost. It takes longer than one would think, hence the second chair."""
    z = P; q = b.pen(-12.2, -0.4, z); q.flat(-1.7, -1.5, 1.7, 1.5, 0.006, "carpet#46545a@0.4"); m = b.part("describe.table", -12.7, -0.85, -11.7, 0.05, z, z + 0.72, 2); t = Pen(m, -12.2, -0.4, z); t.cyl(0, 0, 0.68, 0.72, 0.5, OAK, 12); t.rod((0, 0, 0), (0, 0, 0.68), 0.05, OILED, 6); t = t.at(0, 0, 0.72); t.box(-0.13, 0.12, 0, 0.13, 0.26, 0.09, "paint#b9ccd0@0.1"); t.both([(-0.05, 0.19, 0.09), (0.05, 0.19, 0.09), (0.07, 0.17, 0.17), (-0.04, 0.2, 0.18)], "paint#f2efe6@0.05", (0, 1, 0)); t.sheets(-0.12, -0.15, 0, 2, 4, 0.06); t.mug(0.25, -0.05, 0, 3)
    armchair(q, -1.1, 0.1, math.pi / 2 - 0.3 - math.pi, "canvas#4c5a56@0.35"); armchair(q, 1.1, 0.0, math.pi / 2 + 0.2, "canvas#8a6a44@0.35"); standard(q, b, 1.5, 1.0, "lampasas0", 260); globe(b, -12.2, -2.6, z + 3.4 + 0.1, 0.9, "lampasas0", 380, 6)
    w = b.wall(-12.0, 4.52, z, N); r = dice(66); w.write("DRAW IT IF YOU CAN", -0.2, 2.36, 0.10, OILED, 0.006)
    kinds = ("cat", "hat", "key", "star", "fish", "house", "ring", "boat", "sun")
    for i, k in enumerate(kinds): child(w, -1.45 + (i % 5) * 0.62, 1.72 - (i // 5) * 0.56, k, i, (next(r) - 0.5) * 0.14)
    b.shelf("describe.shelf", -9.0, -1.0, -8.62, 1.4, z, 1.9, 2, OAK, (-1, 0), 97); w = b.wall(-8.5, 2.9, z, E); w.write("FOUND BY DESCRIPTION", 0, 2.1, 0.09, OILED, 0.008); [w.photo(-0.5 + 0.34 * (i % 4), 1.25 + 0.36 * (i // 4), 0.02, tone=i) for i in range(8)]; [portrait(b.wall(-15.45, y, z, W), 0, 1.35, 0.5, 0.65, 60 + i) for i, y in enumerate((-3.6, -1.9, 1.7))]
    q = b.pen(-9.1, -4.6, z); q.plant(0, 0, 0, 1.0, 0.35, 9, 10); bench(b.pen(-14.0, -4.35, z), 0, 0, 1.3)


def child(w, u, h, kind, seed, askew):
    """A drawing with thick crayons."""
    c = ("paint#b04a34@0.1", "paint#3f6a8a@0.1", "paint#c9932f@0.1", "paint#4f7a45@0.1", "paint#5a3f6a@0.1")[seed % 5]; w.pin(u - 0.25, h, u + 0.25, h + 0.38, "paint#ece6d6@0.1", 0.006, askew); y = h + 0.17; s = lambda pts, m=c, v=0.011: w.shape([(u + a, y + d) for a, d in pts], m, v)
    if kind == "cat": s([(-0.12, -0.10), (0.08, -0.10), (0.08, 0.02), (-0.12, 0.02)]); s([(0.05, -0.02), (0.17, -0.02), (0.17, 0.10), (0.05, 0.10)]); s([(0.05, 0.10), (0.09, 0.10), (0.06, 0.15)]); s([(0.13, 0.10), (0.17, 0.10), (0.16, 0.15)]); s([(-0.12, 0.0), (-0.10, 0.0), (-0.16, 0.13), (-0.18, 0.12)])
    elif kind == "hat": s([(-0.17, -0.06), (0.17, -0.06), (0.17, -0.03), (-0.17, -0.03)]); s([(-0.09, -0.03), (0.09, -0.03), (0.07, 0.12), (-0.07, 0.12)])
    elif kind == "key": s(oval(-0.09, 0.02, 0.06, 0.06, 8)); s(oval(-0.09, 0.02, 0.03, 0.03, 6), "paint#ece6d6@0.1", 0.013); s([(-0.04, 0.01), (0.16, 0.01), (0.16, 0.035), (-0.04, 0.035)]); s([(0.11, -0.03), (0.13, -0.03), (0.13, 0.01), (0.11, 0.01)])
    elif kind == "star": [s([(0.13 * math.cos(a), 0.02 + 0.13 * math.sin(a)), (0.05 * math.cos(a + 0.7), 0.02 + 0.05 * math.sin(a + 0.7)), (0.05 * math.cos(a - 0.7), 0.02 + 0.05 * math.sin(a - 0.7))]) for a in [T3 * i / 5 + math.pi / 2 for i in range(5)]]; s(oval(0, 0.02, 0.055, 0.055, 5, math.pi / 2 + 0.63))
    elif kind == "fish": s(oval(-0.02, 0.02, 0.12, 0.055, 9)); s([(0.09, 0.02), (0.18, 0.08), (0.18, -0.04)])
    elif kind == "house": s([(-0.10, -0.12), (0.10, -0.12), (0.10, 0.02), (-0.10, 0.02)]); s([(-0.13, 0.02), (0.13, 0.02), (0.0, 0.13)], "paint#7a2a2a@0.1"); s([(-0.03, -0.12), (0.03, -0.12), (0.03, -0.03), (-0.03, -0.03)], PAPER, 0.013)
    elif kind == "ring": s(oval(0, -0.02, 0.09, 0.09, 10)); s(oval(0, -0.02, 0.065, 0.065, 10), "paint#ece6d6@0.1", 0.013); s([(-0.03, 0.07), (0.03, 0.07), (0.045, 0.11), (0, 0.15), (-0.045, 0.11)], "paint#3f6a8a@0.1")
    elif kind == "boat": s([(-0.15, -0.02), (0.15, -0.02), (0.09, -0.09), (-0.09, -0.09)]); s([(0.0, 0.0), (0.0, 0.15), (0.10, 0.0)], "paint#3f6a8a@0.1")
    else: s(oval(0, 0.02, 0.07, 0.07, 9), "paint#d8a52f@0.1"); [s([(0.09 * math.cos(a - 0.1), 0.02 + 0.09 * math.sin(a - 0.1)), (0.09 * math.cos(a + 0.1), 0.02 + 0.09 * math.sin(a + 0.1)), (0.14 * math.cos(a), 0.02 + 0.14 * math.sin(a))], "paint#d8a52f@0.1") for a in [T3 * i / 8 for i in range(8)]]


def strongroom(b):
    """Small things in small drawers, and one dress."""
    z = P
    for i in range(3): cabinet(b, f"strong{i}", -16.9 + i * 1.55, 10.35, -15.45 + i * 1.55, 10.85, z, 2, N, 9, 6, 1.75, ("steel#4d574f@0.3", "steel#565c60@0.3", "steel#4d574f@0.3")[i])
    q = b.pen(-6.2, 8.9, z); q.disc(0, 0, 0.004, 0.75, "carpet#8a7a5a@0.4", 12); q.rod((0, 0, 0), (0, 0, 0.9), 0.02, DARKWOOD, 4); [q.rod((0.25 * math.cos(T3 * i / 3), 0.25 * math.sin(T3 * i / 3), 0), (0, 0, 0.12), 0.015, DARKWOOD) for i in range(3)]; q.m.lathe([(0.52, 0.03), (0.40, 0.45), (0.22, 0.95), (0.15, 1.12), (0.19, 1.32), (0.16, 1.45), (0.05, 1.52), (0.05, 1.60)], q.o, "canvas#e6e0d2@0.15", 12)  # a wedding dress, handed in on a Sunday
    q.both([(-0.12, -0.18, 1.5), (0.12, -0.18, 1.5), (0.5, -0.9, 0.03), (-0.5, -0.9, 0.03)], "canvas#efeae0@0.1", (0, -1, 0.5)); q.at(0.55, 0.35).box(-0.13, 0, 0, 0.13, 0.02, 0.2, PAPER, ""); q.at(0.55, 0.37).write("WHY", 0, 0.07, 0.07, INK, 0.003)
    t = b.trestle("strong.table", -11.6, 7.4, -9.6, 8.2, z, 2, high=0.8, top=OILED); t.box(-0.6, -0.3, 0, 0.2, 0.3, 0.03, "canvas#5a2432@0.25"); r = dice(19)
    for i in range(21): u, v = -0.52 + (i % 7) * 0.107, -0.2 + (i // 7) * 0.2; t.cyl(u, v, 0.03, 0.045, 0.018, GOLD if i % 3 else "steel#b9bcc0@0.2", 6, open_=True)
    t.desklamp(0.6, -0.1, 0, 0, lit=True); t.openbook(0.62, 0.2, 0, 0.1, 0.13); b.kit.light((-10.2, 7.9, z + 1.4), "#ffd39a", 200, 4.5, "lampasas0"); pendant(b, -14.3, 7.6, z + 3.5, 1.1, "lampasas0", 430, 7); w = b.wall(-9.6, 4.68, z, S); w.write("RINGS: 31", -0.4, 2.1, 0.14, OILED, 0.012); w.write("QUARRELS: 31", -0.4, 1.9, 0.09, OILED, 0.012)
    m = b.part("piano", -5.6, 5.02, -4.1, 5.62, z, z + 1.24, 2); q = Pen(m, -4.85, 5.32, z); q.box(-0.75, -0.3, 0, 0.75, 0.02, 1.24, BLACK); q.box(-0.75, 0.02, 0.60, 0.75, 0.30, 0.68, BLACK, ""); [q.box(k * 0.72 - 0.03, 0.02, 0, k * 0.72 + 0.03, 0.28, 0.60, BLACK) for k in (-1, 1)]; q.flat(-0.66, 0.10, 0.66, 0.28, 0.684, "paint#eae4d2@0.1"); [q.box(-0.60 + i * 0.094, 0.09, 0.684, -0.575 + i * 0.094, 0.2, 0.70, BLACK, "v- h-") for i in range(14) if i % 7 not in (2, 6)]; q.pin(-0.3, 0.86, 0.3, 1.14, PAPER, 0.024); q.write("HOW DOES ONE", 0, 1.04, 0.05, INK, 0.027, fit=0.54); q.write("LOSE A PIANO", 0, 0.93, 0.05, INK, 0.027, fit=0.54); q.photo(-0.5, 1.24, -0.12, tone=2); q.at(0, 0.75).stool(0, 0, 0, 0.48, top=BLACK)
    m = b.part("clock.tall", -17.5, 8.0, -17.1, 8.5, z, z + 2.1, 2); q = Pen(m, -17.3, 8.25, z, -math.pi / 2); q.box(-0.24, -0.2, 0, 0.24, 0.2, 2.0, OILED); q.box(-0.28, -0.2, 1.55, 0.28, 0.23, 2.1, OAK, ""); q.shape(oval(0, 1.82, 0.19, 0.19, 12), IVORY, 0.235); q.bar((0, 0.24, 1.82), (0.09, 0.24, 1.90), 0.014, 0.004, INK, up=(0, 1, 0)); q.bar((0, 0.24, 1.82), (-0.02, 0.24, 1.97), 0.010, 0.004, INK, up=(0, 1, 0)); q.pin(-0.13, 0.4, 0.13, 1.35, BLACK, 0.204); q.shape(oval(0.03, 0.75, 0.07, 0.07, 9), BRASS, 0.21); q.pin(0.0, 0.8, 0.012, 1.35, BRASS, 0.208)
    for i in range(9): q = b.pen(-12.0, 5.0, z); q.rod((-1.2 + 0.3 * i, -0.2, 0.0), (-1.2 + 0.3 * i, -0.30, 0.92), 0.013, (OAK, BLACK, DARKWOOD)[i % 3]); q.bar((-1.2 + 0.3 * i, -0.30, 0.92), (-1.12 + 0.3 * i, -0.28, 0.95), 0.03, 0.03, (BRASS, OAK)[i % 2], caps=True)
    b.wall(-12.0, 4.68, z, S).write("THEY WALKED OUT WITHOUT THEM", 0, 1.25, 0.09, OILED, 0.03, fit=2.6); b.wall(-17.6, 7.0, z, W).note(0, 1.4, ("COUNT TWICE", "SAY NOTHING"), 0.36, 0.26); b.pen(-10.6, 6.7, z).stool(0, 0)


def clockface(w, u, h, r, hour, minute):
    w.shape(oval(u, h, r, r, 12), DARKWOOD, 0.03); w.shape(oval(u, h, r * 0.86, r * 0.86, 12), IVORY, 0.036)
    for a, l, wide in ((T3 * hour / 12 + T3 * minute / 720, 0.45, 0.022), (T3 * minute / 60, 0.7, 0.014)): w.bar((u, 0.042, h), (u + r * l * math.sin(a), 0.042, h + r * l * math.cos(a)), wide, 0.004, INK, up=(0, 1, 0))


def tower(b):
    """The stair was taken out in 1987, on the day of the canoe. Somebody has found one and handed it in."""
    q = b.pen(5.6, 13.6, P); q.box(-0.5, -0.4, 0, 0.3, 0.2, 0.5, CARD); q.box(-0.4, -0.35, 0.5, 0.1, 0.1, 0.8, CARD); q = b.pen(7.2, 13.7, P); armchair(q, 0, 0, math.pi + 0.4, "canvas#5c7048@0.35"); q.books(0.75, 0.2, 0, 5, 33)
    w = b.wall(6.4, 14.6, P, N); w.note(0.9, 1.4, ("STAIR", "WENT OUT", "BACK SOON"), 0.4, 0.4, "paint#d8c07a@0.12", 0.03); w.note(0.35, 1.36, ("CAME BACK", "NO QUESTIONS", "ASKED"), 0.4, 0.4, PAPER, -0.05)
    q = b.pen(6.0, 14.0, G); [q.bar((-0.7 + 0.12 * i, 0.4, 0.0), (-0.6 + 0.12 * i, 0.56, 2.2 + 0.1 * (i % 2)), 0.10, 0.03, LUMBER) for i in range(5)]; q.box(0.7, -0.2, 0, 1.4, 0.45, 0.5, CARD); q.box(0.8, -0.1, 0.5, 1.3, 0.35, 0.8, CARD)
    pendant(b, 5.75, 6.0, P + 4.5, 1.6, "lampasas1", 300, 6); pendant(b, 5.75, 12.6, P + 4.5, 1.6, "lampasas1", 260, 6); pendant(b, 5.7, 8.0, G + 3.3, 0.9, "lampasas0", 260, 5.5); pendant(b, 6.4, 13.2, G + 3.3, 0.9, "lampasas0", 260, 5.5)


def stair(b):
    """From the plaza floor to the one that looks downhill, along the west wall of the tower. It carries a tag like everything here."""
    look = {"tread": OAK, "riser": OILED, "stringer": OILED, "rail": {"top": OILED, "bars": "paint#cdbfae@0.1"}}
    b.stairs("tower.down", (7.24, 12.15, G), (7.24, 7.0, P), 1.22, 1, steps=21, open_sides=(-1,), under="planks#cbbd9f@0.2", **look)
    b.rail("tower.r1", (6.5, 7.05), (6.5, 11.05), P, 2, rail=look["rail"]); b.rail("tower.r2", (6.5, 11.05), (7.88, 11.05), P, 2, rail=look["rail"])
    q = b.pen(6.42, 7.35, P, math.pi / 2); q.pin(-0.24, 0.38, 0.24, 0.84, PAPER, 0.03); [q.write(s, 0, 0.72 - 0.085 * i, 0.055, INK, 0.036, fit=0.42) for i, s in enumerate(("STAIR, 21 STEPS", "FOUND BEHIND", "THE THEATRE", "WHO MISSES IT?"))]
    w = b.wall(7.9, 7.0, P, E)  # lost hours: every clock was handed in stopped, and they hang down the wall beside the steps
    for i, (u, hour, minute) in enumerate(((0.4, 8, 5), (1.15, 9, 40), (1.9, 11, 55), (2.75, 2, 20), (4.0, 4, 45))): clockface(w, u, 1.65 - 0.7 * u, 0.2 + 0.03 * (i % 3), hour, minute)


def upward(b):
    """From the corridor of coats to the portraits above it, against the north wall."""
    look = {"tread": OAK, "riser": OILED, "stringer": OILED, "rail": {"top": OILED, "bars": "paint#cdbfae@0.1"}}
    b.stairs("coats.up", (5.8, -7.6, P), (0.2, -7.6, U), 1.18, 2, steps=24, open_sides=(-1,), under="planks#cbbd9f@0.2", **look)
    b.rail("coats.r1", (0.25, -6.96), (3.44, -6.96), U, 3, rail=look["rail"]); b.rail("coats.r2", (3.44, -6.96), (3.44, -8.18), U, 3, rail=look["rail"])


# Under the roof.

def quilt(b):
    """The campus, sewn from the scarves nobody came for. It hangs behind the big windows so that the plaza can see it."""
    z = U; q = b.pen(13.7, -11.6, z, math.pi); hue = {"s": "canvas#7f9aa6@0.35", "S": "canvas#a9b7b4@0.35", "y": "canvas#d0a24a@0.3", "r": "canvas#9a3d30@0.3", "w": "canvas#dcd2b8@0.3", "g": "canvas#6a7a4c@0.35", "G": "canvas#4c5f42@0.35", "b": "canvas#3b5568@0.3", "n": "canvas#4a3a30@0.35", "o": "canvas#b56b3c@0.3"}
    art = ("sSssSsssSsssSsys", "sssrssSssssrssss", "SssrsssSsssrssSs", "ssrrrsrrrsrrrsss", "sSrwrrrwrrrwrsSs", "ssrrrrrrrrrrrsss", "ggrwrwrwrwrwrggs", "GgrrrrrnrrrrrgGg", "gGgGgGgwgGgGgGgG", "bbgggogwwgoggbbb")
    c, s = 5.6 / 16, 3.0 / 10; x = lambda i: -2.8 + i * c; y = lambda i, j: 0.05 * math.sin(i * 1.3 + j * 0.35); r = dice(2)
    for j, row in enumerate(art):
        h = 3.75 - (j + 1) * s
        for i, k in enumerate(row): q.both([(x(i), y(i, j + 1), h), (x(i + 1), y(i + 1, j + 1), h), (x(i + 1), y(i + 1, j), h + s), (x(i), y(i, j), h + s)], hue[k], (0, 1, 0))
    q.rod((-2.95, 0, 3.78), (2.95, 0, 3.78), 0.03, LUMBER, 5); [q.rod((k * 2.7, 0, 3.78), (k * 2.7, 0, 4.5), 0.008, LINEN) for k in (-1, 1)]
    t = b.trestle("quilt.table", 11.2, -10.6, 14.2, -9.7, z, 3, high=0.8, top=OAK); t.sheets(0.9, 0, 0, 2, 3, 0.1); r = dice(23)
    for i in range(9): u, v = -1.3 + i * 0.22, 0.08 * (i % 3 - 1); t.flat(u, v - 0.2, u + 0.17, v + 0.15, 0.004 + 0.003 * i, BRIGHTS[i % 8], 0.3 * next(r))
    typewriter(t, 1.1, 0.1, 0, "paint#2a2a2e@0.1", False); [basket(b.pen(15.4, -9.6, z), 0.55 * (i % 2), -0.62 * (i // 2), 0.27, 0.45, BRIGHTS[i + 1]) for i in range(4)]; b.pen(12.4, -9.1, z).stool(0, 0)
    for x0, y0 in ((13.7, -13.3), (13.7, -9.9)): b.kit.light((x0, y0, z + 3.2), "#ffd9a8", 900 if y0 < -12 else 420, 8, "lampasas1")
    for k in (-1.5, 0, 1.5): lampbar(b, 13.7 + k, -13.4, z)
    w = b.wall(10.22, -11.4, z, W); w.write("912 SCARVES", 0, 2.3, 0.15, OILED, 0.008); w.write("AND ONE SOCK. CAN YOU FIND IT?", 0, 2.10, 0.07, OILED, 0.008); ladder(b.pen(16.2, -12.6, z), (0, 0, 0), (0.0, 0.9, 3.2), 0.42, 9)


def lampbar(b, x, y, z):
    roof = 13.0 + (y + 15) * 3.8 / 13 if y < -2 else 16.8 - (y + 2) * 2.4 / 7; q = b.pen(x, y, z + 3.4); q.rod((0, 0, 0.15), (0, 0, roof - 0.15 - z - 3.4), 0.006, BLACK); q.cyl(0, 0, 0, 0.15, 0.2, "paint#2f4a3c@0.15", 8, 0.05); q.face(q.ring(0, 0, 0.01, 0.18, 8), "paint#fff0d2@0!0.55", (0, 0, -1))


def orchestra(b):
    """Forty years of forgotten instruments, set out as they were meant to sit. They have a conductor's score, and no players."""
    z = U; cx, cy = 4.55, -8.9; q = b.pen(cx, cy, z); q.box(-0.6, -0.45, 0, 0.6, 0.45, 0.2, OILED); stand(q.at(0, 0, 0.2), 0, -0.5, 0.0, high=0.95); q.write("BEGIN WHEN YOU ARE READY", 0, 0.02, 0.05, IVORY, 0.455, fit=1.1)
    def seat(a, r, what, i):
        x, y = cx + r * math.cos(a), cy + r * math.sin(a); t = a + math.pi / 2; b.chair(x, y, z, a - math.pi / 2, seat="planks#7d5334@0.2") if what not in ("bass", "harp", "timp", "drum") else None
        p = b.pen(x, y, z, t)  # v looks at the conductor
        if what == "violin": fiddle(p, 0.02, -0.12, 0.47, 0.5, 0.1, "planks#8a4a22@0.1", 0.35)
        elif what == "cello": fiddle(p, 0, 0.32, 0.14, 1.0, 0.0, "planks#7a3f1e@0.1", -0.12)
        elif what == "bass": fiddle(p, 0, 0, 0.18, 1.55, 0.0, "planks#5e3118@0.1", 0.06); p.stool(0.5, -0.1, 0, 0.7)
        elif what == "horn": horn(p, 0, 0.0, 0.46, 0.3, 0.55)
        elif what == "tuba": tuba(p, 0, 0.0, 0.45, 0.2, k=0.85)
        elif what == "flute": p.rod((-0.3, 0.05, 0.47), (0.3, -0.05, 0.47), 0.012, "steel#b9bcc0@0.2", 5)
        elif what == "harp": harp(p, 0, 0, 0.0)
        elif what == "timp": timpani(p, -0.42, 0); timpani(p, 0.42, 0.05, 0.31)
        elif what == "drum": drum(p, 0, 0, 0.42, 0.42, 0.45); [p.rod((k * 0.3, 0.1, 0), (k * 0.2, 0, 0.5), 0.012, IRON) for k in (-1, 1)]; p.rod((-0.2, 0, 0.88), (0.15, 0.1, 0.88), 0.01, LUMBER)
        if what in ("violin", "cello", "horn", "flute", "tuba"): (i % 2 == 0) and stand(p, 0.32, 0.62, math.pi, True, 0.95)
    for i in range(8): a = math.pi + math.radians(14 + i * 21.7); seat(a, 1.95, "violin" if i < 5 else "cello", i)
    for i in range(9): a = math.pi + math.radians(20 + i * 17.5); seat(a, 3.15, ("harp", "violin", "flute", "horn", "horn", "flute", "tuba", "cello", "bass")[i], i)
    for i, (a, r, k) in enumerate(((214, 5.0, "timp"), (238, 5.35, "bass"), (302, 5.35, "bass"), (326, 5.0, "drum"))): seat(math.radians(a), r, k, 1)
    for i, x in enumerate((7.9, 4.55, 1.2)): lampbar(b, x, -11.6, z); i != 1 and b.kit.light((x, -11.6, z + 3.1), "#ffd9a8", 820, 9, "lampasas1")
    w = b.wall(8.4, -8.38, z, N); w.note(0, 1.4, ("SYMPHONY FOR WHOEVER", "TUNED EVERY FRIDAY"), 0.6, 0.3); w = b.wall(0.6, -8.38, z, N); [w.coat(-0.5 + 0.45 * i, 1.75, 1, 1.0, material="canvas#1c1c20@0.3") for i in range(3)]


def watcher(b):
    """The surprise of this house. Somebody has looked at Old Main every night since the king came, and written down the windows."""
    z = U; q = b.pen(-6.7, -12.9, z); telescope(q, 0, 0, math.atan2(-10.0, -36.0) + math.pi / 2, 0.14); armchair(q, 1.5, 0.7, 2.2, "canvas#4a4038@0.4", "canvas#5b2230@0.3"); m = b.part("watch.table", -4.6, -13.9, -3.6, -13.2, z, z + 0.7, 3); t = Pen(m, -4.1, -13.55, z, math.pi); t.box(-0.5, -0.35, 0.66, 0.5, 0.35, 0.70, OAK, ""); [t.box(a * 0.45 - 0.025, c * 0.3 - 0.025, 0, a * 0.45 + 0.025, c * 0.3 + 0.025, 0.66, OAK) for a in (-1, 1) for c in (-1, 1)]; t = t.at(0, 0, 0.70); t.openbook(0.1, 0.05, 0, 0.1, 0.18); t.cyl(-0.3, -0.05, 0, 0.27, 0.05, "steel#5a6a5e@0.3", 7, 0.045); t.mug(-0.15, -0.18, 0, 4); t.desklamp(0.38, -0.12, 0, 0.0, lit=True); b.kit.light((-4.4, -13.2, z + 1.25), "#ffc98a", 90, 3.5, "lampasas1"); [q.at(2.9 + 0.35 * i, 0.9, 0, 0.4 * i).books(0, 0, 0, 7 + 2 * i, 70 + i) for i in range(3)]
    w = b.wall(-1.12, -11.4, z, E)  # the front of Old Main on brown paper, one square for each window
    w.pin(-2.5, 0.75, 2.5, 3.05, "canvas#c2a676@0.25", 0.006); ink, lit = "paint#4a2f24@0.1", "paint#ffce73@0!0.5"; s = lambda pts, c=ink, v=0.010: w.shape(pts, c, v); line = lambda a, c, t=0.012: w.bar((a[0], 0.010, a[1]), (c[0], 0.010, c[1]), t, 0.004, ink, up=(0, 1, 0))
    for a, c in (((-1.7, 1.05), (1.7, 1.05)), ((-1.7, 1.05), (-1.7, 2.05)), ((1.7, 1.05), (1.7, 2.05)), ((-1.7, 2.05), (-0.45, 2.05)), ((0.45, 2.05), (1.7, 2.05)), ((-0.45, 2.05), (0.0, 2.5)), ((0.0, 2.5), (0.45, 2.05)), ((-1.35, 2.05), (-1.1, 2.3)), ((-1.1, 2.3), (1.1, 2.3)), ((1.1, 2.3), (1.35, 2.05))): line(a, c)
    for k in (-1, 1):
        for a in (1.45, 1.75): line((k * a, 2.05), (k * a, 2.42)); line((k * (a - 0.12 if a > 1.6 else a - 0.12), 2.42), (k * a, 2.80)); line((k * a, 2.80), (k * (a + 0.12), 2.42))
    burning = {(0, 1), (3, 1), (4, 0), (6, 2), (8, 1), (9, 0)}
    for i in range(10):
        for j in range(3): u, h = -1.53 + i * 0.34, 1.12 + j * 0.31; s([(u - 0.055, h), (u + 0.055, h), (u + 0.055, h + 0.19), (u - 0.055, h + 0.19)], lit if (i, j) in burning else ink)
    s(oval(0, 2.22, 0.075, 0.075, 9), lit, 0.012); w.bar((0.1, 0.012, 2.24), (1.0, 0.012, 2.62), 0.01, 0.004, RED, up=(0, 1, 0)); w.write("STILL AWAKE", 0.62, 2.66, 0.085, RED, 0.012); w.write("SEVEN NIGHTS, SAME AS ME", 0.62, 2.55, 0.05, RED, 0.012)
    for i, t_ in enumerate(("MON 03:10", "TUE 03:40", "WED 04:05", "THU 02:50", "FRI 04:20", "SAT 05:00", "SUN  ?")): w.write(t_, 2.4, 2.80 - i * 0.12, 0.05, ink, 0.010, centre=False)
    w.write("OLD MAIN FROM MY CHAIR", 0, 0.84, 0.08, ink, 0.010); w = b.wall(-4.5 + 1.9, -8.38, z, N); w.note(0, 1.35, ("TO THE LAMP", "UNDER THE ROOF:", "GO TO BED.", "I WILL WATCH."), 0.44, 0.52, PAPER, 0.03); w = b.wall(-6.5, -8.38, z, N); w.coat(0.0, 1.78, 0, 1.05); w.coat(-0.6, 1.74, 5, 0.6)


def landing(b):
    """The upper corridor: portraits that were left in trains and lecture rooms. Each has a number, one has flowers."""
    z = U; q = b.pen(4.5, -6.65, z); q.flat(-11.5, -0.62, 11.5, 0.62, 0.006, "carpet#46545a@0.4")
    for i, x in enumerate((15.3, 9.6, 6.9, 2.6, -1.6, -6.9)): w = b.wall(x, -5.08, z, N) if i % 2 else b.wall(x, -8.22, z, S); portrait(w, 0, 1.35, 0.62 + 0.1 * (i % 3), 0.85, 40 + i, (DARKWOOD, "steel#a8874a@0.3")[i % 2]); tag(w, 0, 1.24, str(41 + i * 9), 0.01, 0.12, 0.07)
    for i, x in enumerate((13.4, 3.2, -3.2)): w = b.wall(x, -8.22, z, S); sconce(w, b, 0, 2.0, "lampasas1", 260, 6)
    q = b.pen(2.6, -5.4, z); q.stool(0, 0, 0, 0.55); q.bottle(0, 0, 0.55); [q.rod((0, 0, 0.8), (0.1 * math.cos(i * 2.1), 0.1 * math.sin(i * 2.1), 1.12), 0.005, "paint#4d6b3a@0.3") for i in range(3)]; [q.cyl(0.1 * math.cos(i * 2.1), 0.1 * math.sin(i * 2.1), 1.10, 1.15, 0.03, ("paint#b04a34@0.1", GOLD, "paint#e6dfcc@0.1")[i], 5, 0.05) for i in range(3)]


def porter(b):
    """The night porter's own room."""
    z = U; q = b.pen(-6.9, 2.6, z); bedstead(q, 0.1, 0.6, 0.0, 2, True); q.stool(0.2, -0.3, 0, 0.5); radio(q.at(0.2, -0.3, 0.5), 0, 0); q.boots(1.4, 0.1, 0, 0.3); q.flat(-0.8, -1.2, 1.5, 0.0, 0.006, "carpet#6a4d3a@0.4"); w = b.wall(-1.12, -1.4, z, E); [w.coat(-0.9 + 0.42 * i, 1.78, i * 2, 0.9) for i in range(3)]; w = b.wall(-5.4, 4.5, z, N); frame(w, 0.2, 1.4, 0.9, 0.6, lambda q, u, h, a, c, v: (q.shape([(u - a / 2, h), (u + a / 2, h), (u + a / 2, h + c * 0.4), (u - a / 2, h + c * 0.5)], "paint#4a6f7a@0.1", v), q.shape(oval(u + 0.15, h + c * 0.75, 0.05, 0.05, 8), "paint#e8c46a@0.1", v)), "paint#b8c4bd@0.1")
    q = b.pen(-6.6, -2.2, z); q.flat(-1.0, -1.1, 1.6, 1.3, 0.006, "carpet#7a4038@0.4"); armchair(q, -0.3, 0.3, -math.pi / 2 + 0.3, "canvas#4f5d48@0.35"); standard(q, b, -0.9, -0.5, "lampasas1", 200); q.at(0.8, 0.2).stool(0, 0, 0, 0.45); q.at(0.8, 0.2, 0.45).books(0, 0, 0, 4, 81); [q.at(1.35, -0.75 + 0.1 * i, 0).books(0, 0.4 * i, 0, 6 + i, 84 + i) for i in range(2)]
    q = b.pen(-1.75, 1.6, z); b.shelf("porter.shelf", -1.5, 0.6, -1.14, 2.6, z, 1.9, 3, OAK, (-1, 0), 88); b.wall(-1.5, 3.6, z, E).box(-0.35, 0, 0.0, 0.35, 0.4, 0.8, "paint#c9c2ae@0.2", "v- h-"); w = b.wall(-1.5, 3.6, z, E); w.cyl(0, 0.2, 0.8, 0.92, 0.12, "paint#e6e2d6@0.1", 9, 0.2, open_=True); w.cyl(0.18, 0.12, 0.8, 1.05, 0.06, "paint#e6e2d6@0.1", 7, 0.05); w = b.wall(-1.12, 3.6, z, E); frame(w, 0, 1.35, 0.4, 0.55, None, "steel#aeb9bd@0.05")
    q = b.pen(-4.5, -0.9, z + 2.2); q.bar((-3.4, 0, 0.0), (3.3, 0, 0.0), 0.007, 0.007, LINEN); [q.both([(u - 0.24, 0, 0), (u + 0.24, 0, 0), (u + 0.26, 0.02, -0.68), (u - 0.26, 0.02, -0.68)], c, (0, 1, 0)) for u, c in ((0.2, "canvas#dcd5c2@0.2"), (0.85, "canvas#7f95a0@0.25"), (1.5, "canvas#dcd5c2@0.2"))]
    m = b.part("porter.table", -4.2, 3.4, -3.0, 4.2, z, z + 0.74, 3); t = Pen(m, -3.6, 3.8, z); t.box(-0.6, -0.4, 0.7, 0.6, 0.4, 0.74, OAK, ""); [t.box(a * 0.55 - 0.025, c * 0.35 - 0.025, 0, a * 0.55 + 0.025, c * 0.35 + 0.025, 0.7, OAK) for a in (-1, 1) for c in (-1, 1)]; t = t.at(0, 0, 0.74); [t.box(-0.45 + 0.13 * i, -0.1, 0, -0.36 + 0.13 * i, 0.05, 0.002, PAPER) for i in range(6)]; t.desklamp(0.45, 0.2, 0, math.pi, lit=True); b.chair(-3.6, 3.0, z, math.pi, seat="planks#7d5334@0.2"); b.kit.light((-3.6, 3.2, z + 1.5), "#ffcf94", 260, 5, "lampasas1")


def sorting(b):
    """Scarves by colour, before the quilt."""
    z = U; q = b.pen(2.7, 1.2, z)
    for i in range(8): w = b.wall(6.33, -3.6 + i * 0.95, z, E); w.box(-0.45, 0, 1.76, 0.45, 0.04, 1.80, OILED, "v-"); [w.both([(u - 0.07, 0.05, 1.8), (u + 0.07, 0.05, 1.8), (u + 0.08, 0.07, 0.75 + 0.1 * ((i + k) % 3)), (u - 0.06, 0.07, 0.75 + 0.1 * ((i + k) % 3))], (BRIGHTS[i], "canvas#d3c7a8@0.3")[k == 1 and i % 2], (0, 1, 0)) for k, u in enumerate((-0.3, -0.1, 0.1, 0.3))]
    t = b.trestle("sort.table", 0.6, 0.2, 3.4, 1.2, z, 3, high=0.8, top=OAK); r = dice(14); [t.box(-1.25 + 0.5 * i, -0.3, 0, -0.85 + 0.5 * i, 0.25, 0.08 + 0.12 * next(r), BRIGHTS[(i * 3) % 8]) for i in range(5)]; t.at(1.15, 0.1).mug(0, 0); b.pen(1.2, -0.4, z).stool(0, 0); b.pen(2.6, 1.8, z).stool(0, 0); [basket(b.pen(-0.4, 3.6, z), 0.65 * i, 0.1 * (i % 2), 0.25, 0.4, BRIGHTS[i + 4]) for i in range(3)]
    m = b.part("sort.wall", -0.94, -4.0, -0.52, 1.9, z, z + 2.15, 3); q = Pen(m, -0.73, -1.05, z, -math.pi / 2); q.box(-2.95, -0.2, 0, 2.95, -0.18, 2.15, OAK, "v-"); [q.box(k - 0.015, -0.18, 0, k + 0.015, 0.2, 2.15, OAK, "h-") for k in [-2.935 + i * 0.7337 for i in range(9)]]; [q.box(-2.95, -0.18, h - 0.025, 2.95, 0.2, h, OAK, "v-") for h in (0.10, 0.50, 0.90, 1.30, 1.70, 2.15)]
    for i in range(8):  # one colour to a column, as in a paint shop
        for j in range(5):
            u, h, n = -2.568 + i * 0.7337, 0.10 + 0.4 * j, 2 + (i * 3 + j * 5) % 3; [q.box(u - 0.29, -0.14, h + 0.09 * k, u + 0.29 - 0.03 * ((i + k) % 2), 0.16 - 0.03 * (k % 2), h + 0.09 * (k + 1) - 0.012, BRIGHTS[i] if (j + k) % 3 else BRIGHTS[i].replace("@0.3", "@0.6"), "v- h-") for k in range(n)]
    t = b.trestle("sew.table", 2.4, -3.4, 5.0, -2.6, z, 3, high=0.76, top=OAK)
    for k in (-0.7, 0.55): t.box(k - 0.24, -0.1, 0, k + 0.24, 0.1, 0.05, "paint#1f2a2c@0.1"); t.box(k + 0.12, -0.05, 0.05, k + 0.21, 0.05, 0.27, "paint#1f2a2c@0.1"); t.box(k - 0.22, -0.045, 0.20, k + 0.12, 0.045, 0.29, "paint#1f2a2c@0.1", ""); t.cyl(k + 0.26, 0, 0.12, 0.15, 0.09, STEEL, 8); t.flat(k - 0.5, -0.05, k + 0.1, 0.3, 0.055, BRIGHTS[3 if k < 0 else 0], 0.1)
    b.chair(3.0, -2.2, z, 0.0, seat="planks#7d5334@0.2"); b.chair(4.3, -2.2, z, 0.2, seat="planks#7d5334@0.2"); lampbar(b, 3.7, -3.0, z); b.kit.light((3.7, -3.0, z + 3.1), "#ffd9a8", 380, 6, "lampasas1"); lampbar(b, 2.0, 0.7, z); b.kit.light((2.0, 0.7, z + 3.1), "#ffd9a8", 620, 8, "lampasas1"); radiator(b.wall(4.55, 4.5, z, N), 0, 1.1)


def tags(b):
    """A tag for every thing that was ever given back."""
    z = U; cabinet(b, "tags.a", 6.55, -0.6, 7.05, 2.4, z, 3, W, 10, 9, 1.9, "planks#6b4a30@0.25"); cabinet(b, "tags.b", 9.5, -2.6, 10.0, 0.4, z, 3, E, 10, 9, 1.9, "planks#6b4a30@0.25"); cabinet(b, "tags.c", 6.55, -4.4, 7.05, -1.0, z, 3, W, 10, 10, 1.9, "planks#6b4a30@0.25"); cabinet(b, "tags.d", 9.5, 0.7, 10.0, 3.7, z, 3, E, 10, 9, 1.9, "planks#6b4a30@0.25"); q = b.pen(8.3, 1.2, z); q.flat(-0.6, -4.5, 0.6, 2.0, 0.006, "carpet#7a4038@0.4"); q.sheets(0.2, -1.5, 0.006, 3, 8, 0.3); q = b.pen(8.3, 3.7, z); q.at(0, 0).stool(0, 0, 0, 0.5); q.at(0, 0, 0.5).openbook(0, 0, 0, 0.2); b.wall(8.28 + 1.2, 4.5, z, N).note(0, 1.4, ("RETURNED", "40,112"), 0.36, 0.28); lampbar(b, 8.3, 0.4, z); b.kit.light((8.3, 0.4, z + 3.1), "#ffd9a8", 380, 6, "lampasas1")


def kitchen(b):
    """Breakfast for whoever is on duty. Twelve cups, all found, no two alike."""
    z = U; t = b.trestle("kitchen.table", 12.0, -1.6, 15.2, -0.6, z, 3, high=0.76, top=OAK); [t.mug(-1.35 + 0.54 * i, (-0.3, 0.3)[k], 0, i * 2 + k) for i in range(6) for k in (0, 1)]; t.loaf(0.1, 0, 0, 0.3); t.bowl(-0.6, 0.02, 0, "paint#7a2f24@0.2"); t.candle(0.75, 0.0, 0, 1); [bench(b.pen(13.6, y, z), 0, 0, 2.8, 0 if y < -1 else math.pi, back=False) for y in (-2.1, -0.1)]
    w = b.wall(17.1, 2.4, z, E); w.box(-1.6, 0, 0, 1.6, 0.6, 0.86, "paint#6f7a66@0.2", "v- h-", top=OAK); w.box(-0.4, 0.12, 0.86, 0.2, 0.5, 0.865, "steel#8b8d8f@0.2"); w.bar((-0.1, 0.05, 1.1), (-0.1, 0.25, 1.1), 0.02, 0.02, STEEL); w.box(0.6, 0.08, 0.86, 1.2, 0.55, 0.90, BLACK); w.at(0.9, 0.3, 0.9).cyl(0, 0, 0, 0.17, 0.11, "steel#7a2a26@0.2", 8, 0.09); [w.box(-1.5, 0, h, 1.5, 0.24, h + 0.03, OAK, "v-") for h in (1.5, 1.9)]; [w.bowl(-1.3 + 0.24 * i, 0.12, 1.53 + 0.4 * (i % 2)) for i in range(11)]
    m = b.part("dresser", 14.2, 3.95, 16.4, 4.45, z, z + 2.1, 3); q = Pen(m, 15.3, 4.2, z, math.pi); q.box(-1.1, -0.25, 0, 1.1, 0.25, 0.9, "paint#6f7a66@0.2", top=OAK); q.box(-1.1, -0.25, 0.9, 1.1, -0.1, 2.1, OAK); [q.box(-1.1, -0.1, h, 1.1, 0.06, h + 0.03, OAK, "v-") for h in (1.25, 1.65, 2.07)]; [q.cyl(-0.92 + 0.23 * i, -0.04, h + 0.03, h + 0.05, 0.05, "paint#d8d2c4@0.1", 6) for i in range(9) for h in (1.25,)]; [q.shape(oval(-0.9 + 0.3 * i, h + 0.15, 0.11, 0.11, 9), ("paint#d8d2c4@0.1", "paint#7f95a0@0.1", "paint#c9b48c@0.1")[(i + j) % 3], -0.07) for i in range(7) for j, h in enumerate((1.28, 1.68))]; [q.pin(k * 0.55 - 0.5, 0.06, k * 0.55 + 0.5, 0.84, "paint#7f8a74@0.2", 0.255) for k in (-1, 1)]
    q = b.pen(16.3, -3.9, z); [q.sack(-0.5 * i, 0.1 * (i % 2), 0) for i in range(3)]; q.box(-2.1, -0.4, 0, -1.6, 0.1, 0.35, CARD); [q.cyl(-2.0 + 0.1 * i, -0.15 + 0.13 * (i % 2), 0.30, 0.42, 0.05, "paint#9a3d30@0.2", 5, 0.03) for i in range(4)]; r = b.pen(13.6, 0.6, z + 2.1); r.bar((-1.0, 0, 0), (1.0, 0, 0), 0.03, 0.03, IRON); [r.rod((k, 0, 0), (k, 0, 1.6), 0.005, BLACK) for k in (-0.9, 0.9)]; [(r.rod((k, 0, 0), (k, 0, -0.18), 0.006, IRON), r.cyl(k, 0, -0.30, -0.18, 0.10 + 0.03 * (i % 2), ("steel#a8663a@0.25", IRON)[i % 2], 8, 0.12 + 0.03 * (i % 2))) for i, k in enumerate((-0.7, -0.25, 0.2, 0.7))]
    stove(b.pen(11.0, 3.6, z), 0, 0, True, 3.6); w = b.wall(10.22, -1.0, z, W); w.poster(0, 1.2, 0.9, 0.62, "paint#2f3b36@0.1", None, ("NIGHT WATCH: SEE NIGHT WATCH", "BREAD: YES", "KING: NO COMMENT"), PAPER, 0.075, OILED); lampbar(b, 13.6, -1.1, z); b.kit.light((13.6, -1.1, z + 3.1), "#ffd9a8", 620, 8, "lampasas1"); radiator(b.wall(12.01, 4.5, z, N), 0.0, 1.1)


# Below the plaza, looking downhill.

def below(b):
    z = G; ink = OILED
    for j, y in enumerate((-1.6, 0.2, 2.0)):  # the socks, washed once a month out of respect
        q = b.pen(-2.7, y, z + 2.25); q.bar((-5.1, 0, 0.06), (5.2, 0, 0.0), 0.008, 0.008, LINEN); r = dice(60 + j)
        for i in range(19): u = -4.8 + i * 0.52 + 0.1 * next(r); c = BRIGHTS[int(next(r) * 7.99)]; [q.both(p, c, (0, 1, 0)) for p in ([(u, 0, 0.03), (u + 0.09, 0, 0.03), (u + 0.09, 0.01, -0.28), (u, 0.01, -0.28)], [(u, 0.01, -0.24), (u, 0.01, -0.33), (u + 0.17, 0.01, -0.33), (u + 0.17, 0.01, -0.27), (u + 0.09, 0.01, -0.24)])]
    q = b.pen(-7.1, 3.4, z); [q.cyl(0.85 * i, 0.3, 0, 0.55, 0.34, "steel#8a8f92@0.35", 9, 0.38, top="paint#6d8a92@0.1") for i in range(3)]; b.wall(-1.04, 4.5, z, N).note(0, 1.5, ("SOCKS HAVE", "FEELINGS"), 0.36, 0.26); pendant(b, -5.2, -0.7, z + 3.3, 0.9, "lampasas0", 420, 7); pendant(b, 0.4, 1.1, z + 3.3, 0.9, "lampasas0", 420, 7)
    q = b.pen(1.5, 3.2, z); [q.bar((-0.45 + 0.9 * k, -0.2, 0), (0.45 - 0.9 * k, 0.2, 0.84), 0.03, 0.03, LUMBER) for k in (0, 1)]; q.box(-0.65, -0.2, 0.84, 0.65, 0.2, 0.88, LINEN, ""); q.box(0.2, -0.07, 0.88, 0.45, 0.07, 0.97, IRON); [basket(b.pen(-3.4, 3.7, z), 0.7 * i, 0, 0.28, 0.4, BRIGHTS[(i * 3) % 8]) for i in range(4)]; w = b.wall(-0.6, -2.92, z, S); [w.box(-1.5, 0, h, 1.5, 0.3, h + 0.03, LUMBER, "v-") for h in (0.6, 1.1, 1.6)]; [w.box(-1.4 + 0.29 * i, 0.04, h + 0.03, -1.18 + 0.29 * i, 0.26, h + 0.13 + 0.05 * ((i + j) % 3), BRIGHTS[(i * 3 + j) % 8]) for i in range(10) for j, h in enumerate((0.6, 1.1, 1.6))]; w.write("LEFT.   RIGHT.   BOTH?", 0, 1.98, 0.10, ink, 0.008)
    m = b.part("wardrobe", 8.6, 3.75, 9.9, 4.4, z, z + 2.0, 1); q = Pen(m, 9.25, 4.08, z, math.pi); q.box(-0.65, -0.32, 0, 0.65, 0.32, 2.0, DARKWOOD); q.box(-0.7, -0.32, 1.95, 0.7, 0.37, 2.05, OILED, ""); [q.pin(k * 0.32 - 0.27, 0.15, k * 0.32 + 0.27, 1.85, OILED, 0.325) for k in (-1, 1)]; q = b.pen(8.9, -2.0, z); q.m.lathe([(0.75, 0.35), (0.42, 0.95), (0.55, 0.95), (0.25, 1.55), (0.36, 1.55), (0.0, 2.35)], q.o, "canvas#4c5f42@0.5", 9); q.cyl(0, 0, 0, 0.36, 0.07, LUMBER, 6); [q.cyl(0.52 * math.cos(i * 1.9) * (1 - i / 14), 0.52 * math.sin(i * 1.9) * (1 - i / 14), 0.62 + 0.13 * i, 0.72 + 0.13 * i, 0.045, BRIGHTS[i % 8], 6, 0.03) for i in range(11)]
    q = b.pen(3.5, 0.1, z, -math.pi / 2); q.box(-1.0, -0.42, 0.12, 1.0, 0.36, 0.42, "canvas#7a5a4a@0.4"); q.box(-1.0, -0.5, 0.12, 1.0, -0.36, 0.88, "canvas#7a5a4a@0.4"); [q.box(k * 1.0, -0.5, 0.08, k * 1.18, 0.36, 0.64, "canvas#6a4a3c@0.4") for k in (-1, 1)]; bear(q, -0.6, 0.0, 0.42, 0.2, 0, 1.4); q = b.pen(4.0, -2.2, z); q.box(-0.4, -0.3, 0, 0.4, 0.3, 0.6, "steel#7a2a26@0.3"); [q.pin(-0.33 + 0.24 * i, 0.12, -0.15 + 0.24 * i, 0.5, GOLD, 0.304) for i in range(3)]; q.box(-0.36, -0.26, 0.6, 0.36, 0.2, 1.5, "paint#c9b48c@0.2"); q.shape(oval(0, 1.1, 0.25, 0.25, 12), "paint#ffd28a@0!0.4", 0.205); w = b.wall(6.4, -2.92, z, S); w.write("PLEASE COME WITH A TRUCK", 2.0, 2.35, 0.13, ink, 0.008, fit=3.4)
    q = b.pen(6.4, 0.6, z)  # things too big for the shelves
    for i in range(3): q.at(-2.6 + 0.35 * i, 2.8, 0, 0.0).bar((0, 0, 0), (0.1, 0.55, 2.0), 0.09, 0.02, ("paint#7a2a2a@0.2", "paint#2f5563@0.2", "paint#c9932f@0.2")[i], up=(0, 1, 0))
    for i, (u, v) in enumerate(((-1.6, -1.4), (-1.0, -1.5), (-1.3, -0.8))): q.cyl(u, v, 0.03, 0.62, 0.16, "paint#c8642c@0.2", 7, 0.03); q.box(u - 0.2, v - 0.2, 0, u + 0.2, v + 0.2, 0.03, "paint#c8642c@0.2")
    s = q.at(1.2, -1.0, 0, 0.3); [s.bar((-0.7, k * 0.25, 0.05), (0.7, k * 0.25, 0.05), 0.03, 0.05, IRON) for k in (-1, 1)]; s.bar((0.7, 0, 0.05), (0.95, 0, 0.3), 0.5, 0.03, LUMBER); [s.bar((-0.65, 0.09 * k, 0.3), (0.7, 0.09 * k, 0.3), 0.07, 0.02, "paint#7a2a2a@0.2") for k in (-2, -1, 0, 1, 2)]; [s.box(a - 0.02, -0.25, 0.07, a + 0.02, 0.25, 0.29, LUMBER) for a in (-0.4, 0.4)]
    q.rod((2.4, 1.6, 0), (2.4, 1.6, 2.2), 0.03, STEEL, 5); q.at(2.4, 1.64, 1.75).box(-0.38, 0, 0, 0.38, 0.015, 0.28, "paint#2f5a44@0.1", ""); q.at(2.4, 1.655, 1.75).write("LOST LN", 0, 0.08, 0.10, PAPER, 0.002, fit=0.7); door = q.at(3.0, -2.6, 0, 0.0); door.box(-0.45, -0.12, 0, 0.45, -0.07, 2.05, "planks#3f6272@0.2", ""); door.box(0.32, -0.07, 0.95, 0.37, -0.02, 1.05, BRASS); globeofearth(q, 0.4, 2.0, 0.42); pendant(b, 6.4, 0.6, z + 3.3, 0.9, "lampasas0", 460, 7)
    q = b.pen(14.4, 1.2, z); stove(q, 1.7, -2.9, True, 3.25); r = dice(4); [q.box(1.9 + 0.2 * i - 0.1, 2.0 + 0.1 * (i % 2), 0.14 * (i // 4), 2.0 + 0.2 * (i % 4), 2.9, 0.14 * (i // 4) + 0.13, LUMBER) for i in range(0, 4)]; armchair(q, 0.6, -1.6, -1.0, "canvas#5a4a3a@0.4", "canvas#4a5a72@0.3"); bedstead(q, -2.6, 1.8, 0.0, 4, False); b.kit.light((15.8, -1.4, z + 0.8), "#ff9a50", 260, 5, "lampasas0", flicker=0.2); b.wall(17.1, 1.4, z, E).note(0, 1.45, ("STOKER", "ALSO LOST", "ALSO FOUND"), 0.38, 0.36); pendant(b, 13.4, 1.6, z + 3.3, 1.0, "lampasas0", 300, 6)
    q = b.pen(-11.5, 8.2, z); [q.box(-1.2 + 1.15 * i, 0.6 + 0.1 * (i % 2), 0.72 * j, -0.2 + 1.15 * i, 1.5, 0.72 * j + 0.7, ("osb#b59468@0.35", LUMBER)[(i + j) % 2]) for i in range(5) for j in range(2 if i % 2 else 3)]; [q.at(-0.7 + 1.15 * i, 0.1 * (i % 2) + 0.598, 0, math.pi).write(str(1961 + i * 9), 0, 0.25, 0.16, INK, 0.004) for i in range(5)]; pendant(b, -10.5, 7.2, z + 3.3, 0.8, "lampasas0", 380, 7)
