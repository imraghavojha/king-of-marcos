"""The rooms of Trauth-Huffman. The army holds the two rooms over the arch, and counts everybody who walks under it.

No panel of model.py is moved or renamed. Six floor pieces of the west wing are cut for the stair, see cut.json and `stair`. Partitions end 0.3 m below the slabs (see `House`).
x is west and y south, as in model.py. A and B are the floors over the arch, D the one beside the forecourt, C the one under it.
"""

import math
from pathlib import Path

from halls import switchback
from inside import STEEL, Looks
from props import BRASS, CARD, DARKWOOD, GOLD, INK, IRON, LINEN, LUMBER, MUGS, PAPER, RED, T3, WOOD, WOOLS, Pen, dice
from things import (BLACK, BRIGHTS, E, IVORY, N, OAK, S, W, allowed, armchair, bags, basket, bear, bedstead, bench, cabinet, carve, dress, drum, fiddle, frame, globe, globeofearth, horn, inner, ladder, last, oval,
                    pendant, portrait, radiator, radio, rifle, sconce, standard, stove, suitcase, telephone, telescope, typewriter, umbrella)

A, B, D, C, TOP = 12.2, 15.7, 0.6, -4.4, 14.8
BOARDS, OLD, LINO = "woodFloor#86664a@0.4", "woodFloor#6f4c34@0.3", "tileFloor#a9a08c@0.25"
CREAM, GREEN, OILED, KHAKI = "plaster#d8ceb6@0.2", "paint#69745f@0.15", "planks#5e3f28@0.15", "canvas#77704f@0.35"
LOOKS = Looks(CREAM, GREEN, OILED, OILED, "planks#7a5232@0.15", OILED, 1.05)
BARE = Looks("plaster#d3cab4@0.2", None, None, OILED, "planks#7a5232@0.15", OILED)
TILE, CEILING = "tileFloor#c9c2b2@0.25", "ceilingTile#e4e1da@0.1"


CUT = allowed(Path(__file__).resolve().parent); LOWER = CUT.get("U.f1.4")  # the stair between the two rooms over the arch is ready and waits for this one piece


def rooms(h):
    kit = h.kit; b = dress(h, LOOKS); [carve(b, n, c["hole"]) for n, c in CUT.items() if "hole" in c]
    low = lambda p: p.name.split(".")[0] in "WE" and len(p.name.split(".")) > 2 and p.center[2] < 5.3
    inner(kit, lambda p: p.name[:2] in ("W.", "E.") and low(p), "brickRed#93594a@0.3"); inner(kit, lambda p: p.name[:2] in ("W.", "E.") and not low(p), "brickPainted#d3c8ad@0.25"); inner(kit, lambda p: p.name[:2] == "U.", "brickPainted#cdc3ab@0.3")
    for p in kit.panels:  # boards underfoot, painted boards overhead
        n = p.name.split(".")
        if n[0] in ("W", "E", "U") and (p.kind == "floor" or n[1] == "roof"):
            wood = {"U": OLD, "W": BOARDS, "E": BOARDS}[n[0]] if n[0] == "U" or n[1] in (("f0",) if n[0] == "W" else ("f1",)) or p.center[2] > 14 else LINO
            for (_, inside, _t), m in p.meshes.items():
                for old, new in ((TILE, wood), (CEILING, "planks#b9a988@0.2" if n[0] == "U" else "planks#cbbd9f@0.2")):
                    if inside and old in m.parts: m.parts[new] = m.parts.pop(old)
    walls(b); galleries(b); watch(b); quarters(b); drill(b); mess(b)
    exam(b); confiscated(b); sharpener(b); marking(b); nervous(b); questions(b); bigprint(b); waiting(b)
    advising(b); corridor(b); hats(b); pairs(b); gowns(b); jar(b); plants(b); abroad(b); excuses(b); forms(b); hammock(b); fiveminutes(b)
    keys(b); signposts(b); upstairs(b); names(kit); stair(h, b); LOWER and downward(b); last(kit)


def names(kit):
    g = "Trauth-Huffman, over the arch"
    for n, q, note in (("The count, middle of the room", (18.4, 6.6, A), "down the stair from the bunks" if LOWER else "no way in yet, see NOTES"), ("Window to the Quad", (18.4, 2.6, A), "signal lamp; looks north over the forecourt"), ("Window to town", (15.2, 9.9, A), "telescope; looks down the road"), ("Bunks", (14.6, 5.8, B), "up the stair in the waiting hall, through the thin wall into the drill hall, through the window"), ("Behind the banners", (23.2, 5.6, B), "twelve coats, twelve suitcases")): kit.place(g, n, q, note)
    for n, q, note in (("The long exam", (31.6, -13.5, D), "break a window beside the forecourt to walk in"), ("What you may not take in", (31.0, 4.6, D), ""), ("Waiting hall", (40.6, -2.2, D), ""), ("Advising", (4.6, -1.6, D), "break a window beside the forecourt to walk in"), ("Corridor of the advisers", (-28.0, 0, D), "")): kit.place("Trauth-Huffman, ground floor", n, q, note)
    for n, q, note in (("Stair, foot", (39.3, -1.6, D), "in the waiting hall"), ("Stair, first floor", (40.1, -1.4, 5.4), ""), ("Stair, second floor", (40.1, -1.4, 10.0), ""), ("Stair, head", (40.1, -1.4, TOP), "the wall to the drill hall is drywall and falls to a few shots"), ("Drill hall", (31.5, 2.0, TOP), "")): kit.place("Trauth-Huffman, stair in the west wing", n, q, note)


def walls(b):
    w = b.wall_; T = D + 4.18
    def door(at, leaf="open", **k): return {"at": at, "wide": 1.0, "high": 2.15, "leaf": leaf, "bullseye": True, **k}
    w("g.wx", (36.3, -23.0), (36.3, 13.1), D, T, 0, [door(11.0), door(21.5, None, wide=1.8), door(31.0)], gap=0.3); w("g.wy", (26.9, -3.0), (36.3, -3.0), D, T, 0, [door(3.6, None, wide=1.8)], gap=0.3)
    w("g.wn", (36.3, -9.2), (54.1, -9.2), D, T, 0, [door(4.2), door(13.2)], gap=0.3); w("g.ws", (36.3, 5.0), (54.1, 5.0), D, T, 0, [door(4.2), door(13.2)], gap=0.3); w("g.wm", (45.2, -23.0), (45.2, 13.1), D, T, 0, [door(20.6)], gap=0.3)
    w("g.e0", (-0.2, -12.9), (-0.2, 13.6), D, T, 1, [door(12.9, None, wide=2.2)], gap=0.3)
    for y in (-2.0, 2.0): w(f"g.e{y}", (-55.5, y), (-0.2, y), D, T, 1, [door(5.4 + 11.05 * i + (0.9 if y > 0 else 0), hinge=i % 2) for i in range(5)], gap=0.3)
    for i in range(1, 5):
        for a, c in ((-12.9, -2.0), (2.0, 13.6)): w(f"g.ex{i}.{a}", (-55.5 + 11.06 * i, a), (-55.5 + 11.06 * i, c), D, T, 1, gap=0.3, looks=BARE)
    w("c.hill", (-48.1, -12.9), (-48.1, 13.6), C, C + 4.38, 0, looks=BARE, gap=0.3); w("c.mid", (-55.5, 0.4), (-48.1, 0.4), C, C + 4.38, 0, [door(4.6)], looks=BARE, gap=0.3)  # behind them is the hill
    for k, z in enumerate((5.4, 10.0, TOP)):  # upstairs: one long wall a storey, so that nobody sees through the house
        high = z + (3.98 if k < 2 else 4.0); w(f"u{k}.w", (36.3, -23.0), (36.3, 13.1), z, high, 1 + k, looks=BARE, plain=True, gap=0.3 if k < 2 else 0.0); w(f"u{k}.e", (-55.5, 0.3), (-0.2, 0.3), z, high, 1 + k, looks=BARE, plain=True, gap=0.3 if k < 2 else 0.0); w(f"u{k}.x", (-0.2, -12.9), (-0.2, 13.6), z, high, 1 + k, looks=BARE, plain=True, gap=0.3 if k < 2 else 0.0)


def deck(b, name, x0, y0, x1, y1, high, face, storey, steps=()):
    """A timber gallery along a wall. Under it lies the hill, which cannot be cut there without moving the lawn outdoors. `steps` are places along its edge."""
    along = abs(face[1]) > 0; lo, hi = (x0, x1) if along else (y0, y1); n = max(1, round((hi - lo) / 4.4)); z = D
    for i in range(n):
        a, c = lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n; q0 = (a, y0, c, y1) if along else (x0, a, x1, c)
        m = b.part(f"{name}.{i}", *q0, z, z + high, storey); q = Pen(m, 0, 0, z); q.box(*q0[:2], 0, *q0[2:], high, OILED, "", top="planks#8a6843@0.25")
        e = Pen(m, *((a + c) / 2, y1 if face[1] > 0 else y0) if along else (x1 if face[0] > 0 else x0, (a + c) / 2), z, math.atan2(-face[0], face[1])); w = (c - a) / 2
        e.box(-w, 0, high - 0.07, w, 0.05, high, OAK, "v-"); [e.box(-w + 2 * w * (k + 0.5) / 5 - 0.03, 0, 0, -w + 2 * w * (k + 0.5) / 5 + 0.03, 0.03, high - 0.07, DARKWOOD, "v- h+") for k in range(5)]
    for k, s in enumerate(steps):
        count = math.ceil(high / 0.36) - 1
        for j in range(count):
            d0, d1 = 0.32 * j + 0.06, 0.32 * (j + 1) + 0.06; hh = high * (count - j) / (count + 1); edge = {(0, 1): y1, (0, -1): y0, (1, 0): x1, (-1, 0): x0}[face]; sign = face[1] or face[0]; u, v = sorted((edge + sign * d0, edge + sign * d1)); q0 = (s - 0.8, u, s + 0.8, v) if along else (u, s - 0.8, v, s + 0.8)
            m = b.part(f"{name}.s{k}{j}", *q0, z, z + hh, storey); Pen(m, 0, 0, z).box(*q0[:2], 0, *q0[2:], hh, OILED, "", top=OAK)


def galleries(b):
    """The windows look out at the height of the lawn, and the floor lies more than a metre lower. Galleries make up for it."""
    deck(b, "gal.n1", 26.9, -23.0, 36.2, -19.6, 1.40, S, 0, (34.6,)); deck(b, "gal.e1", 26.9, -19.6, 29.2, -10.0, 1.36, W, 0, (-14.4,)); deck(b, "gal.e2", 26.9, -10.0, 29.85, -3.1, 1.00, W, 0, (-6.0,)); deck(b, "gal.e3", 26.9, -2.9, 28.0, 2.6, 0.46, W, 0, (-0.6,))
    deck(b, "gal.n2", 36.4, -23.0, 45.1, -19.6, 1.40, S, 0, (43.8,)); deck(b, "gal.n3", 45.3, -23.0, 54.1, -19.6, 1.40, S, 0, (46.6,)); deck(b, "gal.w1", 50.6, -19.6, 54.1, -9.3, 1.36, E, 0, (-14.2,)); deck(b, "gal.w2", 50.7, -9.1, 54.1, -4.6, 1.30, E, 0, (-6.8,)); deck(b, "gal.w3", 50.8, -4.6, 54.1, 4.9, 0.90, E, 0, (1.2,)); deck(b, "gal.w4", 51.1, 5.1, 54.1, 7.4, 0.26, E, 0)
    deck(b, "gal.a1", -0.1, -12.9, 9.8, -9.2, 1.36, S, 1, (1.2,)); deck(b, "gal.a2", 5.6, -9.2, 9.8, -4.6, 1.20, E, 1, (-6.4,)); deck(b, "gal.a3", 6.0, -4.6, 9.8, -1.2, 0.62, E, 1, (-2.4,)); deck(b, "gal.a4", 7.0, -1.2, 9.8, 2.7, 0.34, E, 1); deck(b, "gal.a5", -8.6, -12.9, -0.3, -10.5, 1.02, S, 1, (-6.4,))
    pot = lambda x, y, h, k: b.pen(x, y, D + h).plant(0, 0, 0, 0.8, 0.15, k)
    [pot(*q) for q in ((27.5, -22.4, 1.4, 1), (35.6, -22.4, 1.4, 2), (53.5, -19.0, 1.36, 3), (53.5, -8.6, 1.3, 4), (53.5, 4.3, 0.9, 5), (9.2, -12.3, 1.36, 6), (-8.0, -12.4, 1.02, 7))]
    for x, y, h, turn, tone in ((28.0, -16.6, 1.36, -math.pi / 2, 0), (40.6, -21.6, 1.40, 0, 2), (52.4, -11.4, 1.36, math.pi / 2, 5), (2.0, -11.8, 1.36, 0, 3), (52.6, -1.6, 0.9, math.pi / 2, 7)): armchair(b.pen(x, y, D + h, turn), 0, 0, 0, BRIGHTS[tone])


def table(b, name, x0, y0, x1, y1, z, storey, high=0.76, top=OAK, turn=0.0, set_=None):
    """Four legs and a board. Returns a pen on the board."""
    m = b.part(name, x0, y0, x1, y1, z, z + high, storey, set_); q = Pen(m, (x0 + x1) / 2, (y0 + y1) / 2, z, turn); w, d = ((x1 - x0) / 2, (y1 - y0) / 2) if abs(math.cos(turn)) > 0.5 else ((y1 - y0) / 2, (x1 - x0) / 2)
    q.box(-w, -d, high - 0.05, w, d, high, top, ""); [q.box(i * (w - 0.1) - 0.035, j * (d - 0.1) - 0.035, 0, i * (w - 0.1) + 0.035, j * (d - 0.1) + 0.035, high - 0.05, DARKWOOD) for i in (-1, 1) for j in (-1, 1)]
    return Pen(m, q.o[0], q.o[1], z + high, turn)


def tally(w, u0, u1, h1, groups, per, seed, high):
    """Strokes in fives, as somebody makes them who has nothing else to do."""
    r = dice(seed); step = (u1 - u0) / per
    for i in range(groups):
        u, h = u1 - step * (i % per + 0.8), h1 - (high + 0.075) * (i // per + 1)
        for k in range(4): a = u + 0.055 * (1.5 - k) + 0.01 * next(r); w.face([(a - 0.008, 0.016, h), (a + 0.008, 0.016, h), (a + 0.018, 0.016, h + high * (0.85 + 0.2 * next(r))), (a + 0.002, 0.016, h + high)], INK, (0, 1, 0))
        w.face([(u + 0.12, 0.017, h + 0.03), (u + 0.12, 0.017, h + 0.05), (u - 0.11, 0.017, h + high - 0.02), (u - 0.11, 0.017, h + high - 0.045)], INK, (0, 1, 0))


# Over the arch: the count.

def watch(b):
    """Twelve soldiers were told to hold the gate. Nobody told them what to do with it, so they count."""
    z = A; kit = b.kit; ceil = z + 3.2
    for i, x in enumerate((15.2, 18.4, 21.6)):
        for y in (2.4, 9.2): pendant(b, x, y, ceil, 0.75, "trauth0", 620, 7.5, light=(i == 1) or (y < 5) == (i == 0))
    for x in (13.4, 16.8, 20.0, 23.4): q = Pen(b.above(x, 5.7, z), x, 5.7, ceil); q.box(-0.11, -5.4, -0.24, 0.11, 5.4, 0, OILED, "v- v+ h+"); q.face([(-0.11, -5.4, -0.24), (0.11, -5.4, -0.24), (0.11, 5.4, -0.24), (-0.11, 5.4, -0.24)], OILED, (0, 0, -1))
    # The two walls belong to the neighbours: tan brick, limewashed as high as an arm reaches, and covered with strokes.
    out, back = b.wall(10.22, 5.7, z, W), b.wall(26.48, 5.7, z, E)
    for w, words, n in ((out, "WENT OUT", 286), (back, "CAME BACK", 61)):
        w.pin(-5.0, 1.06, 5.0, 2.56, "plaster#ded6c2@0.3", 0.012); w.write(words, 0, 2.33, 0.17, RED, 0.016, thick=0.16); tally(w, -4.9, 4.9, 2.30, n, 44, n, 0.115)
    out.write("TOWN 6,214. THEN WE STOPPED ADDING UP", -2.3, 1.09, 0.06, INK, 0.017, fit=5.0); back.write("ALL OF THESE ASKED FOR SOUP", 1.6, 1.5, 0.09, INK, 0.017, fit=4.2)
    # The counter's place: a table in the middle, a book as thick as a doorstep, two clickers.
    t = table(b, "count.table", 17.0, 5.1, 19.8, 6.3, z, 3, turn=0.0); q = b.pen(18.4, 5.7, z); q.flat(-2.3, -1.6, 2.3, 1.6, 0.006, "carpet#5a4a3a@0.4")
    t.box(-0.34, -0.24, 0, 0.34, 0.24, 0.10, "paint#5a2a26@0.2"); t.openbook(0, 0, 0.10, math.pi, 0.30); t.desklamp(0.65, -0.3, 0, 2.6, lit=True); kit.light((19.0, 5.5, z + 1.25), "#ffcf90", 240, 5, "trauth0"); t.mug(-0.6, 0.2, 0, 1); t.candle(1.1, 0.35, 0, 2)
    for k, words in ((-1, "OUT"), (1, "IN")): c = t.at(k * 0.95, 0.05); c.box(-0.09, -0.06, 0, 0.09, 0.06, 0.09, STEEL); c.pin(-0.07, 0.025, 0.07, 0.07, IVORY, 0.062); c.rod((0.05, 0, 0.09), (0.05, 0, 0.13), 0.012, RED, 4); c.write(words, 0, 0.12, 0.05, INK, 0.003, flat=True)
    b.chair(18.4, 6.9, z, math.pi, "canvas#5a4a3a@0.4", DARKWOOD); b.pen(20.5, 5.4, z).stool(0, 0); b.pen(16.3, 6.0, z).stool(0, 0)
    # North: the Quad. Sandbags under two windows, the signal lamp in the middle one.
    bags(b, "bags.n1", 14.0, 0.62, 16.4, 1.02, z, 0.72, 3); bags(b, "bags.n2", 20.4, 0.62, 22.8, 1.02, z, 0.72, 3, seed=4)
    s = b.pen(18.4, 1.35, z, math.pi); [s.rod((0, 0, 1.25), (0.42 * math.cos(T3 * i / 3 + 0.5), 0.42 * math.sin(T3 * i / 3 + 0.5), 0), 0.022, LUMBER, 4) for i in range(3)]; s.m.tube(s.p(0, -0.16, 1.42), s.p(0, 0.22, 1.45), 0.19, "steel#4c5446@0.3", 10); s.m.tube(s.p(0, 0.22, 1.45), s.p(0, 0.24, 1.45), 0.16, "paint#fff0c8@0!0.7", 10)
    [s.bar((-0.17, 0.235, 1.33 + 0.08 * i), (0.17, 0.235, 1.33 + 0.08 * i), 0.012, 0.05, IRON) for i in range(4)]; kit.light((18.4, 0.8, z + 1.45), "#ffe8b8", 260, 4, "trauth0")
    w = b.wall(18.4, 0.55, z, S); w.poster(1.62, 1.35, 0.72, 0.9, "paint#2f3b36@0.1", None, ("WE ASK: ORDERS?", "OLD MAIN: WAIT", "WE ASK: HOW LONG?", "OLD MAIN: ....."), PAPER, 0.075, OILED); w.poster(-1.62, 1.3, 0.62, 0.9, PAPER, None, ("IF THEY RUN", "WAVE. IF THEY", "WAVE, WAVE"), INK, 0.075)
    # South: the road to town.
    telescope(b.pen(15.2, 10.2, z, 0.0), 0, 0, math.pi / 2, 0.0, 1.32); bags(b, "bags.s", 20.4, 10.42, 22.8, 10.82, z, 0.72, 3, seed=9); q = b.pen(18.4, 10.35, z, math.pi); bench(q, 0, 0, 1.8, 0, back=False); q.mug(-0.5, 0, 0.45, 2); q.mug(0.6, 0.05, 0.45, 3); q.openbook(0.1, 0, 0.45, 0.1)
    w = b.wall(18.4, 11.05, z, N); w.poster(1.62, 1.3, 0.66, 0.95, "paint#d8c9a2@0.12", None, ("TODAY", "2 BICYCLES", "1 DOG", "SAME DOG"), INK, 0.095); w.note(-1.62, 1.7, ("CAPTAIN SAYS", "THE DOG COUNTS"), 0.42, 0.26)
    # Rifles by the wall, further from the table than the teapot.
    m = b.part("rack", 11.3, 0.62, 13.3, 0.98, z, z + 1.25, 3); q = Pen(m, 12.3, 0.8, z, 0.0); q.box(-1.0, -0.17, 0, 1.0, 0.17, 0.10, WOOD); q.box(-1.0, -0.17, 0.86, 1.0, -0.08, 0.98, WOOD, ""); [q.box(k * 0.98 - 0.03, -0.17, 0.1, k * 0.98 + 0.03, 0.1, 1.2, WOOD) for k in (-1, 1)]; [rifle(q, (-0.8 + 0.23 * i, 0.06, 0.12), (-0.8 + 0.23 * i, -0.1, 1.2)) for i in range(8) if i != 5]; q.note(0.35, 0.55, ("NUMBER 6 IS", "A BROOM"), 0.26, 0.17, v=0.0); q.stick((0.35, 0.12, 0.1), (0.35, -0.06, 1.25))
    stove(b.pen(24.7, 5.7, z), 0, 0, True, 3.1); q = b.pen(24.7, 5.7, z); q.box(-0.6, -0.6, 0.002, 0.6, 0.6, 0.015, "steel#5a5c5e@0.4"); [q.box(0.9, -0.9 + 0.17 * i, 0.12 * j, 1.3, -0.76 + 0.17 * i, 0.12 * j + 0.11, LUMBER) for i in range(5) for j in range(3 - i % 2)]; kit.light((24.3, 5.7, z + 0.6), "#ff9a50", 200, 4.5, "trauth0", flicker=0.2)
    for i in range(3): b.crate(f"box{i}", 11.0 + 0.75 * i, 10.1, 11.68 + 0.75 * i, 10.7, z, 0.5, 3, material="osb#b59468@0.35", mark=None); c = b.pen(11.34 + 0.75 * i, 10.09, z, math.pi); c.write(("SOUP", "SOUP", "TURNIP")[i], 0, 0.2, 0.12, INK, 0.006, fit=0.55)
    q = b.pen(23.6, 9.0, z, -0.5); q.box(-0.6, -0.4, 0, 0.6, 0.4, 0.34, KHAKI, ""); q = b.pen(23.6, 9.0, z + 0.34); telephone(q, -0.15, 0.05, 0.3); radio(q, 0.35, -0.05, 0.2)


# Over the arch, upper room: bunks this side of the king's banners. Behind them is what nobody reports.

def quarters(b):
    """Eight beds, eight people. Behind three banners twelve civilian coats are pressed and ready."""
    z = B; kit = b.kit; ceil = z + 3.2; r = dice(5)
    for i, x in enumerate((12.0, 13.95, 15.9, 17.85)):
        for j, y in enumerate((1.75, 9.75)):
            k = i * 2 + j; bedstead(b.pen(x, y, z, math.pi / 2 if j == 0 else -math.pi / 2), 0, 0, 0, k, k % 3 != 1); f = b.pen(x + 0.72, 1.0 if j == 0 else 10.5, z); f.box(-0.2, -0.2, 0, 0.2, 0.2, 0.5, WOOD); f = f.at(0, 0, 0.5, 0.0 if j == 0 else math.pi)
            (lambda: f.candle(0, 0, 0, 1), lambda: f.books(0, 0, 0, 4, 3), lambda: bear(f, 0, 0, 0, 0.1, 1, 0.8), lambda: f.plant(0, 0, 0, 0.35, 0.3, 4), lambda: radio(f, 0, 0, 0), lambda: f.photo(0, 0, 0, 0.18, 0.24, 2), lambda: f.mug(0, 0, 0, 3), lambda: globeofearth(f, 0, 0, 0.11))[k]()
            (b.pen(x - 0.3, 3.15 if j == 0 else 8.35, z)).boots(0, 0, 0, 0.0 if j else math.pi) if k != 4 else None
    fiddle(b.pen(13.9, 8.7, z + 0.55), 0, 0, 0, 1.0, 0.4)
    t = table(b, "cards", 14.2, 5.2, 15.8, 6.2, z, 4); [t.flat(-0.45 + 0.16 * i, -0.1, -0.35 + 0.16 * i, 0.05, 0.004, PAPER, 0.1 * (i % 3 - 1)) for i in range(6)]; t.bottle(0.5, 0.2); [t.mug(a, c, 0, i) for i, (a, c) in enumerate(((-0.6, 0.3), (0.6, -0.3), (0.1, 0.35)))]; [b.pen(x, y, z).stool(0, 0) for x, y in ((14.5, 4.7), (15.6, 6.8), (13.7, 5.8), (16.4, 5.4))]
    pendant(b, 15.0, 5.7, ceil, 1.15, "trauth0", 620, 7.5); pendant(b, 12.4, 5.7, ceil, 0.9, "trauth0", 320, 6, light=False); stove(b.pen(17.9, 5.7, z), 0, 0, True, 3.1); kit.light((17.5, 5.7, z + 0.6), "#ff9a50", 180, 4.5, "trauth0", flicker=0.2)
    q = b.pen(13.0, 7.6, z + 2.0); q.bar((-2.4, 0, 0.02), (5.6, 0, 0.02), 0.006, 0.006, LINEN); [q.both([(u, 0, 0), (u + 0.09, 0, 0), (u + 0.09, 0.01, -0.3), (u, 0.01, -0.3)], WOOLS[i % 6], (0, 1, 0)) for i, u in enumerate((-1.9, -1.7, -1.2, -1.02, 0.1, 0.9, 1.08, 3.2, 3.38))]
    w = b.wall(15.2, 0.55, z, S); w.note(1.55, 1.75, ("LIGHTS OUT AT TEN", "THE ARCH TOO"), 0.42, 0.3); b.wall(16.8, 11.05, z, N).poster(0, 1.3, 0.62, 0.8, PAPER, None, ("DAYS SINCE", "ANYBODY SHOT", "ANYBODY: 97"), INK, 0.08)
    # The banners: a wall of the king's cloth from gable to gable, with one gap where a person can slip through.
    m = b.part("banners", 19.72, 0.7, 19.8, 0.78, z, z + 2.9, 4); q = Pen(m, 19.76, 5.7, z, -math.pi / 2); q.bar((-5.1, 0, 2.86), (5.1, 0, 2.86), 0.03, 0.03, IRON); [q.banner(1.9, 2.78, u, 2.84, 0.0, i) for i, u in enumerate((-4.05, -2.05, 1.95, 3.95))]; q.bar((-5.06, 0, 0), (-5.06, 0, 2.9), 0.04, 0.04, LUMBER, up=(0, 1, 0))
    # Behind them.
    m = b.part("rail", 21.0, 9.72, 25.6, 10.3, z, z + 1.8, 4); q = Pen(m, 23.3, 10.0, z, math.pi); q.bar((-2.3, 0, 1.76), (2.3, 0, 1.76), 0.03, 0.03, STEEL); [q.rod((k * 2.28, 0, 0), (k * 2.28, 0, 1.76), 0.02, STEEL, 4) for k in (-1, 1)]
    for i in range(12): q.at(-2.09 + 0.38 * i, 0.0, 0, 0.0).coat(0, 1.7, i, 1.0 - 0.12 * (i % 3), 0.34, 0.02, BRIGHTS[(i * 3 + 1) % 8]); q.pin(-2.14 + 0.38 * i, 1.32, -2.04 + 0.38 * i, 1.40, PAPER, 0.17)
    s = b.pen(23.3, 8.9, z, math.pi); [suitcase(s, -2.05 + 0.75 * (i % 6), 0.42 * (i // 6), 0, 0.6, 0.2, 0.42, i) for i in range(12)]
    t = table(b, "sewing", 21.4, 3.0, 23.2, 3.9, z, 4); t.box(-0.25, -0.11, 0, 0.25, 0.11, 0.05, BLACK); t.box(-0.25, -0.06, 0.05, -0.13, 0.06, 0.28, BLACK); t.box(-0.25, -0.05, 0.22, 0.24, 0.05, 0.30, BLACK); t.box(0.17, -0.04, 0.05, 0.24, 0.04, 0.24, BLACK); t.m.tube(t.p(-0.29, 0, 0.2), t.p(-0.25, 0, 0.2), 0.09, BRASS, 8)
    t.m.grid([[t.p(u, v, 0.055 if v < 0.4 else -0.55) for v in (-0.2, 0.2, 0.46, 0.47)] for u in (0.05, 0.5, 0.85)], "canvas#eeeadd@0.1", (0, 0.3, 1), smooth=False); b.chair(22.1, 4.6, z, math.pi, "canvas#5a4a3a@0.4", DARKWOOD)
    q = b.pen(23.2, 1.75, z + 2.45, math.pi); q.bar((-3.0, 0, 0.02), (3.0, 0, 0.02), 0.006, 0.006, LINEN); [q.both([(u, 0, 0), (u + 0.62, 0, 0), (u + 0.62, 0.02, -0.46), (u, 0.02, -0.46)], "canvas#eeeadd@0.1", (0, 1, 0)) for u in (-2.85, -2.05, -1.25, -0.45, 0.35, 1.15, 1.95)]
    w = b.wall(23.2, 0.55, z, S); w.poster(0, 0.95, 0.96, 0.62, PAPER, None, ("WHITE FLAGS: 7 OF 12", "NOT THE KING'S SHEETS", "HE COUNTS THEM"), INK, 0.07); q = b.pen(24.6, 4.0, z); basket(q, 0, 0, 0.3, 0.3, "canvas#eeeadd@0.1")
    w = b.wall(21.6, 11.05, z, N); w.poster(-1.62, 1.95, 0.7, 0.75, "paint#d8c9a2@0.12", None, ("WHO GOES HOME", "FIRST:", "THE YOUNGEST"), INK, 0.085); w.poster(1.62, 1.95, 0.7, 0.75, PAPER, None, ("THE DAY", "SOMEBODY SAYS", "ENOUGH"), RED, 0.085)
    pendant(b, 22.4, 5.4, ceil, 0.95, "trauth0", 560, 7, tone="paint#d9d2c0@0.15")


# The wings at the height of the arch.

def drill(b):
    """West: a drill hall. The steps on the floor are not the army's."""
    z = TOP; q = b.pen(31.5, -5.0, z)
    for i in range(14):  # a waltz in white paint, down the hall and round
        a = i * 0.9; u, v = 2.1 * math.sin(a * 0.7), -11.0 + 1.75 * i; turn = 0.6 * math.sin(a)
        for k, tone in ((-1, IVORY), (1, "paint#8c3b32@0.2")):
            f = q.at(u + 0.22 * k, v + 0.32 * k * (1 if i % 2 else -1), 0.005, turn); f.face([(-0.05, -0.15, 0), (0.05, -0.15, 0), (0.065, 0.10, 0), (0, 0.17, 0), (-0.065, 0.10, 0)], tone, (0, 0, 1))
        if i % 2 == 0: q.at(u + 0.8, v, 0, math.pi / 2).write(str(i % 3 + 1), 0, 0, 0.22, IVORY, 0.006, flat=True)
    w = b.wall(36.22, -5.0, z, E); w.poster(0, 1.1, 3.0, 1.6, "paint#2f3b36@0.1", None, ("MORNING DRILL", "SLOW, SLOW, QUICK QUICK", "RIFLES STAY ON THE HOOKS"), PAPER, 0.17, OILED); [rifle(w, (4.0 + 0.2 * k, 0.05, 0.9 + 0.3 * k), (5.4 + 0.2 * k, 0.05, 0.95 + 0.3 * k)) for k in range(4)]
    g = b.pen(34.9, 1.2, z); g.box(-0.35, -0.35, 0, 0.35, 0.35, 0.75, OAK); g = g.at(0, 0, 0.75, -math.pi / 2); g.box(-0.22, -0.22, 0, 0.22, 0.22, 0.16, DARKWOOD); g.cyl(0, 0, 0.16, 0.18, 0.18, BLACK, 10); g.m.tube(g.p(0.15, -0.1, 0.25), g.p(-0.1, 0.28, 0.62), 0.05, BRASS, 8, 0.27, caps=False); drum(b.pen(34.6, 4.2, z), 0, 0); horn(b.pen(35.2, 3.4, z), 0, 0)
    [bench(b.pen(35.6, y, z, math.pi / 2), 0, 0, 2.2, 0) for y in (-14.0, 8.0)]; [pendant(b, 31.5, y, z + 4.5, 1.7, "trauth0", 700, 9, light=y != -10.6) for y in (-18.6, -10.6, -3.0, 5.0)]


def mess(b):
    """East: the kitchen of the watch. One mountain of potatoes, twelve spoons."""
    z = TOP; q = b.pen(3.6, -3.4, z); r = dice(77)
    for k in range(5):
        n = 13 - 3 * k; rad = 1.15 - 0.24 * k
        for i in range(n): a = T3 * i / n + k * 0.4; s = 0.10 + 0.04 * next(r); q.m.lathe([(0.0, 0.0), (s, s * 0.5), (s * 0.9, s * 1.2), (0.0, s * 1.6)], q.p(rad * math.cos(a), rad * math.sin(a), 0.15 * k), ("paint#a5824f@0.3", "paint#8f6d40@0.3", "paint#b8965f@0.3")[int(next(r) * 2.99)], 5)
    q.cyl(0, 0, 0, 0.5, 0.95, "paint#7a5d38@0.4", 9, 0.3); [q.at(1.9 * math.cos(a), 1.9 * math.sin(a)).stool(0, 0) for a in (0.4, 1.3, 5.4)]; basket(q, 1.7, 0.5, 0.25, 0.3, "canvas#cdbb8c@0.3")
    t = b.trestle("mess", 2.0, 2.4, 7.6, 3.4, z, 4, high=0.76, top=OAK); [(t.bowl(-2.4 + 0.96 * i, k * 0.28, 0, "paint#b08a4a@0.2" if (i + k) % 3 else None), t.bar((-2.2 + 0.96 * i, k * 0.18, 0.01), (-2.2 + 0.96 * i, k * 0.38, 0.01), 0.02, 0.01, STEEL)) for i in range(6) for k in (-1, 1)]; [bench(b.pen(4.8, y, z), 0, 0, 5.2, 0, back=False) for y in (1.9, 3.9)]
    m = b.part("range", 0.1, 6.6, 0.9, 9.4, z, z + 0.9, 4); q = Pen(m, 0.5, 8.0, z, -math.pi / 2); q.box(-1.4, -0.4, 0, 1.4, 0.4, 0.9, IRON); [q.pin(u - 0.3, 0.25, u + 0.3, 0.6, "steel#3c3e42@0.4", 0.402) for u in (-0.9, 0, 0.9)]; [q.cyl(u, 0, 0.9, 0.9 + hh, rr, STEEL, 9, top="paint#b08a4a@0.2") for u, hh, rr in ((-0.8, 0.55, 0.32), (0.05, 0.3, 0.24), (0.75, 0.22, 0.2))]
    w = b.wall(-0.12, -3.4, z, W); w.poster(0, 1.2, 2.2, 1.2, "paint#2f3b36@0.1", None, ("MONDAY: POTATO", "TUESDAY: THE OTHER POTATO", "SUNDAY: HOPE"), PAPER, 0.14, OILED); [pendant(b, 4.8, y, z + 4.5, 1.7, "trauth0", 640, 8.5) for y in (-3.0, 3.0, 9.0)]; [b.pen(8.6, 6.6 + 0.6 * i, z).sack(0, 0, 0) for i in range(4)]


# Ground floor, west: the testing center.

def desk(q, seat=True):
    q.box(-0.36, -0.26, 0.70, 0.36, 0.26, 0.735, OAK, ""); [q.box(i * 0.32 - 0.02, j * 0.22 - 0.02, 0, i * 0.32 + 0.02, j * 0.22 + 0.02, 0.70, STEEL, "h- h+") for i in (-1, 1) for j in (-1, 1)]


def exam(b):
    """The last exam. It began on a Friday in May, and nobody has said stop."""
    z = D; r = dice(12)
    for i in range(3):
        for j in range(7):
            x, y = (30.55, 33.0, 34.75)[i], -17.4 + 2.1 * j
            if (i, j) in ((1, 5), (2, 2), (2, 3)): continue  # the last two would stand in the door
            q = b.pen(x, y, z, 0.06 * (next(r) - 0.5)); desk(q); b.chair(x, y + 0.62, z, math.pi, ("planks#8a6238@0.2", "planks#7b5a3c@0.25")[j % 2], STEEL); t = q.at(0, 0, 0.737); k = i * 7 + j
            if k % 9 == 4: continue
            t.sheets(0.05, 0.03, 0, 1 + k % 3, k, 0.05); t.rod((-0.2, 0.05, 0.006), (-0.12, 0.17, 0.006), 0.005, GOLD)
            if k % 6 == 0: t.mug(-0.26, -0.12, 0, k)
            elif k % 6 == 1: t.face([(0.18, -0.16, 0.004), (0.26, 0.10, 0.004), (0.22, 0.06, 0.05)], PAPER, (1, 0, 1)); t.face([(0.18, -0.16, 0.004), (0.12, 0.10, 0.004), (0.22, 0.06, 0.05)], PAPER, (-1, 0, 1))
            elif k % 6 == 2: t.plant(0.25, -0.12, 0, 0.3, 0.2, k, 5)
            elif k % 6 == 3: t.books(-0.22, -0.1, 0, 4, k)
            elif k % 6 == 4: bear(t, 0.25, -0.12, 0, math.pi, k, 0.6)
    w = b.wall(31.6, -22.98, z, S); w.poster(2.35, 1.95, 1.7, 1.5, "paint#2f3b36@0.1", None, ("QUESTION 1", "WHAT IS A KING FOR?", "SHOW YOUR WORK"), PAPER, 0.13, OILED); w.shape(oval(-2.0, 3.0, 0.62, 0.62, 18), DARKWOOD, 0.03); w.shape(oval(-2.0, 3.0, 0.56, 0.56, 18), IVORY, 0.04); [w.bar((-2.0 + 0.47 * math.sin(T3 * i / 12), 0.05, 3.0 + 0.47 * math.cos(T3 * i / 12)), (-2.0 + 0.53 * math.sin(T3 * i / 12), 0.05, 3.0 + 0.53 * math.cos(T3 * i / 12)), 0.03, 0.01, INK, up=(0, 1, 0)) for i in range(12)]; w.write("NO HANDS LEFT", -2.0, 2.17, 0.12, INK, 0.012)
    # The invigilator's high chair, and the scarf that was knitted in it since May.
    q = b.pen(31.55, -20.3, z + 1.4); [q.bar((k * 0.34, e * 0.34, 0), (k * 0.24, e * 0.22, 1.35), 0.05, 0.05, LUMBER) for k in (-1, 1) for e in (-1, 1)]; q.box(-0.28, -0.26, 1.33, 0.28, 0.26, 1.39, LUMBER, ""); q.box(-0.28, -0.28, 1.39, 0.28, -0.23, 2.0, LUMBER, ""); [q.bar((-0.3, 0.33 - 0.025 * i, 0.3 + 0.32 * i), (0.3, 0.33 - 0.025 * i, 0.3 + 0.32 * i), 0.04, 0.03, LUMBER) for i in range(3)]
    q.cyl(0.0, 0.05, 1.39, 1.55, 0.13, BRIGHTS[0], 8, 0.09); [q.rod((-0.1, 0.0, 1.5), (0.16, 0.15 + 0.1 * k, 1.66), 0.006, STEEL) for k in (0, 1)]
    path = [(0.0, 0.24, 1.42), (0.0, 0.40, 0.75), (0.02, 0.50, 0.03), (0.04, 0.78, 0.012), (0.05, 0.80, -0.7), (0.08, 0.95, -1.38), (0.1, 1.3, -1.388)] + [(0.1 + 0.16 * math.sin(i * 0.9), 1.3 + 0.7 * i, -1.388) for i in range(1, 24)]; tones = BRIGHTS
    for i, (a, c) in enumerate(zip(path, path[1:])):
        for k in range(2): p, e = [tuple(a[n] + (c[n] - a[n]) * f for n in range(3)) for f in (k / 2, (k + 1) / 2)]; q.face([(p[0] - 0.15, p[1], p[2]), (p[0] + 0.15, p[1], p[2]), (e[0] + 0.15, e[1], e[2]), (e[0] - 0.15, e[1], e[2])], tones[(i * 2 + k) % 8], (0, 0.3, 1))
    [pendant(b, x, y, z + 4.5, 1.6, "trauth1", 640, 8, light=(x < 31) == (j % 2 == 0)) for j, y in enumerate((-19.0, -14.8, -10.6, -6.4)) for x in (29.6, 34.0)]


def watchface(w, u, h, r, k):
    w.shape(oval(u, h, r, r, 8), (BRASS, STEEL, BLACK, RED)[k % 4], 0.02); w.shape(oval(u, h, r * 0.8, r * 0.8, 8), IVORY, 0.024); w.pin(u - r * 0.35, h - r * 3, u + r * 0.35, h - r * 0.9, (OILED, BLACK, "canvas#8a6a4a@0.3")[k % 3], 0.012); w.pin(u - r * 0.35, h + r * 0.9, u + r * 0.35, h + r * 2.6, (OILED, BLACK, "canvas#8a6a4a@0.3")[k % 3], 0.012); a = k * 1.7; w.bar((u, 0.028, h), (u + r * 0.6 * math.sin(a), 0.028, h + r * 0.6 * math.cos(a)), 0.012, 0.004, INK, up=(0, 1, 0))


def confiscated(b):
    """What you may not take in. Everything was going to be given back."""
    z = D; m = b.part("give.counter", 28.2, 2.2, 33.4, 2.9, z, z + 1.05, 0); q = Pen(m, 30.8, 2.55, z, math.pi); q.box(-2.6, -0.35, 0, 2.6, 0.35, 1.0, "planks#6b4a30@0.25"); q.box(-2.68, -0.42, 1.0, 2.68, 0.42, 1.05, OAK, ""); t = q.at(0, 0, 1.05); t.openbook(0.3, 0, 0, 0); telephone(t, -1.8, 0, 0.2); [t.box(1.3 + 0.3 * i, -0.2, 0, 1.52 + 0.3 * i, 0.1, 0.05 + 0.03 * i, (BLACK, STEEL, IVORY)[i]) for i in range(3)]; q.write("YOU MAY KEEP YOUR HANDS", 0, 0.45, 0.16, PAPER, 0.36, fit=4.4)
    w = b.wall(36.22, 6.0, z, E); [watchface(w, 3.0 - 0.36 * (i % 17) - 0.12 * (i // 17 % 2), 2.75 - 0.42 * (i // 17), 0.085, i * 5 + i // 7) for i in range(68)]; w.write("68 WATCHES. NO TWO AGREE", 0, 0.95, 0.13, INK, 0.012, fit=4.0)
    m = b.part("cubby", 28.0, 12.55, 35.2, 13.1, z, z + 2.0, 0); q = Pen(m, 31.6, 12.83, z, math.pi); q.box(-3.6, -0.27, 0, 3.6, -0.23, 2.0, OAK); [q.box(-3.6 + 0.6 * i - 0.015, -0.23, 0, -3.6 + 0.6 * i + 0.015, 0.27, 2.0, OAK) for i in range(13)]; [q.box(-3.6, -0.23, h, 3.6, 0.27, h + 0.03, OAK) for h in (0.0, 0.48, 0.97, 1.46, 1.97)]; r = dice(31)
    for i in range(12):
        for j in range(4):
            u, h, k = -3.3 + 0.6 * i, 0.03 + 0.485 * j, int(next(r) * 7); c = q.at(u, 0, h)
            if k == 0: c.box(-0.2, -0.15, 0, 0.2, 0.15, 0.3, BRIGHTS[(i + j) % 8])
            elif k == 1: bear(c, 0, 0, 0, 0, i, 0.8)
            elif k == 2: c.roll(0, 0, 0, 0.4, 0.1, i)
            elif k == 3: c.books(0, 0, 0, 4, i + j)
            elif k == 4: c.cyl(0, 0, 0, 0.26, 0.09, BRIGHTS[i % 8], 6)
    b.pen(28.0, 8.4, z).box(-0.02, -0.3, 0, 0.02, 0.3, 0.02, OAK); bench(b.pen(31.0, 7.8, z), 0, 0, 3.0, 0); suitcase(b.pen(33.6, 8.0, z), 0, 0, 0, tone=2); suitcase(b.pen(34.2, 8.4, z), 0, 0, 0, tone=4); [pendant(b, x, y, z + 4.5, 1.6, "trauth1", 620, 8, light=(x < 31) == (y < 4)) for x in (29.6, 33.6) for y in (1.0, 7.6)]; q = b.pen(30.8, 6.4, z); q.flat(-2.8, -2.8, 2.8, 2.6, 0.006, "carpet#4a5a55@0.4")


def sharpener(b):
    """The last sharpener of pencils, and what is left of forty years."""
    z = D; q = b.pen(38.4, 11.6, z); q.m.lathe([(1.5, 0), (1.15, 0.45), (0.6, 0.95), (0.0, 1.25)], q.o, "planks#c79d68@0.5", 11); [q.flat(-1.5 + 0.37 * i, -1.9 + 0.22 * (i % 4), -1.35 + 0.37 * i, -1.78 + 0.22 * (i % 4), 0.004, "planks#c79d68@0.5", 0.5 * i) for i in range(9)]
    t = table(b, "sharp", 40.0, 7.8, 42.6, 8.8, z, 0); t.box(-0.12, -0.1, 0, 0.12, 0.1, 0.18, RED); t.m.tube(t.p(0.12, 0, 0.1), t.p(0.18, 0, 0.1), 0.07, BRASS, 8); t.rod((0.18, 0.05, 0.1), (0.3, 0.05, 0.1), 0.012, IRON, 4)
    for i in range(6): c = t.at(-1.1 + 0.34 * i + (0.5 if i > 2 else 0), 0.25); c.cyl(0, 0, 0, 0.14 - 0.012 * i, 0.06, "paint#9fb2b0@0.1", 7); [c.rod((0.03 * math.cos(a), 0.03 * math.sin(a), 0.02), (0.06 * math.cos(a), 0.06 * math.sin(a), 0.30 - 0.03 * i), 0.006, (GOLD, "paint#8c3b32@0.2", "paint#3f6272@0.2")[k % 3]) for k, a in enumerate((0.2, 1.5, 2.7, 4.0, 5.2))]
    b.pen(41.3, 9.3, z).stool(0, 0); w = b.wall(45.1, 9.0, z, E); [w.box(-2.6, 0, h, 2.6, 0.24, h + 0.03, OAK, "v-") for h in (1.2, 1.65, 2.1)]; [w.cyl(-2.45 + 0.35 * i, 0.12, h + 0.03, h + 0.09 + 0.03 * (15 - i) / 2, 0.055, (GOLD, "paint#8c3b32@0.2", "paint#3f6272@0.2")[k], 5) for k, h in enumerate((1.2, 1.65, 2.1)) for i in range(15)]; w.write("LONGEST TO SHORTEST. LIKE A LIFE", 0, 2.55, 0.13, INK, 0.012, fit=4.8); pendant(b, 41.2, 8.6, z + 4.5, 1.9, "trauth1", 640, 8)


def marking(b):
    """Three piles. The third is the highest."""
    z = D
    for i, (words, n) in enumerate((("RIGHT", 7), ("WRONG", 4), ("INTERESTING", 17))):
        q = b.pen(47.4 + 2.2 * i, 11.4, z, math.pi); r = dice(i + 90); [q.box(-0.36 + 0.06 * next(r), -0.3 + 0.05 * next(r), 0.13 * k, 0.3 + 0.06 * next(r), 0.26 + 0.05 * next(r), 0.13 * k + 0.12, (PAPER, "paint#d8c9a2@0.12")[k % 2]) for k in range(n)]; b.wall(47.4 + 2.2 * i, 13.08, z, N).write(words, 0, 2.6, 0.2, RED, 0.012, fit=2.0)
    t = table(b, "mark", 48.4, 7.0, 51.0, 8.1, z, 0); t.sheets(0, 0.1, 0, 9, 5, 0.3); t.desklamp(-0.9, -0.3, 0, 2.6, lit=True); t.mug(0.9, 0.1, 0, 1); t.bottle(1.05, -0.3, 0, "paint#7a2a2a@0.1"); b.chair(49.7, 8.7, z, math.pi, "canvas#6b4866@0.3", DARKWOOD); q = b.pen(49.7, 8.4, z); q.flat(-2.2, -1.9, 2.2, 1.5, 0.005, "carpet#6a4038@0.4"); armchair(b.pen(52.6, 9.4, z, 1.0), 0, 0, 0, "canvas#5a6b52@0.35"); pendant(b, 49.7, 8.8, z + 4.5, 1.9, "trauth1", 640, 8)


def nervous(b):
    """For those who feel sick before. Cushions, fish, and somebody who was sick before every exam and passed."""
    z = D; q = b.pen(48.2, -2.6, z); q.flat(-2.3, -2.6, 2.3, 2.6, 0.005, "carpet#4f6b6a@0.4"); [q.at(1.6 * math.cos(a), 1.8 * math.sin(a), 0, a).box(-0.38, -0.38, 0, 0.38, 0.38, 0.2, BRIGHTS[i], top=BRIGHTS[(i + 3) % 8]) for i, a in enumerate((0.2, 1.1, 2.1, 3.2, 4.2, 5.3))]
    m = b.part("fish", 46.0, 3.9, 48.2, 4.6, z, z + 1.5, 0); q = Pen(m, 47.1, 4.25, z, math.pi); q.box(-1.1, -0.35, 0, 1.1, 0.35, 0.75, DARKWOOD); q.box(-1.05, -0.3, 0.75, 1.05, 0.3, 1.42, "paint#5f9aa0@0.1!0.12"); q.box(-1.08, -0.33, 1.42, 1.08, 0.33, 1.5, DARKWOOD, ""); [(q.shape(oval(u, h, 0.09, 0.045, 7), c, 0.305), q.shape([(u + 0.08, h), (u + 0.16, h + 0.05), (u + 0.16, h - 0.05)], c, 0.305)) for u, h, c in ((-0.6, 1.1, "paint#d0702c@0.1"), (0.1, 1.25, GOLD), (0.5, 0.95, "paint#d0702c@0.1"))]; b.kit.light((47.1, 3.7, z + 1.2), "#a8dcd8", 160, 4, "trauth1")
    w = b.wall(45.28, -6.2, z, W); w.write("BREATHE IN", 0, 2.3, 0.2, INK, 0.012); w.write("BREATHE OUT", 0, 1.95, 0.2, INK, 0.012); w.write("NOBODY HAS EVER DIED OF ALGEBRA", 0, 1.5, 0.11, INK, 0.012, fit=4.2); pendant(b, 48.4, -2.4, z + 4.5, 1.9, "trauth1", 520, 8)


def questions(b):
    z = D; [cabinet(b, f"bank{i}", 37.0 + 1.5 * i, -19.5, 38.3 + 1.5 * i, -19.0, z, 0, S, 8, 4, 0.85 if i % 2 == 0 else 0.85) for i in range(4)]
    w = b.wall(36.38, -14.6, z, W); w.poster(0, 1.0, 4.2, 1.9, "paint#2f3b36@0.1", None, ("QUESTIONS WE NEVER ASKED", "WHO ASKED YOU TO COME?", "WHAT DID YOU GIVE UP FOR IT?", "HAVE YOU EATEN?"), PAPER, 0.17, OILED); t = b.trestle("bank.t", 39.4, -15.4, 42.6, -14.2, z, 0, high=0.76, top=OAK); t.sheets(0, 0, 0, 12, 8, 0.5); typewriter(t, -1.1, 0, 0.1); t.desklamp(1.2, -0.3, 0, 2.6); b.chair(41.0, -13.6, z, math.pi, "canvas#8a5a3a@0.3", DARKWOOD); b.pen(41.0, -14.8, z).flat(-2.4, -1.6, 2.4, 1.9, 0.005, "carpet#5a4a5c@0.4"); pendant(b, 41.0, -14.8, z + 4.5, 1.9, "trauth1", 640, 8)


def bigprint(b):
    """Exams for those who see little: one letter to a sheet."""
    z = D
    for i, ch in enumerate("READ"): q = b.pen(46.2 + 1.36 * i, -11.8 - 0.3 * (i % 2), z, math.pi); q.bar((-0.55, -0.1, 0), (0, 0.06, 2.0), 0.04, 0.04, LUMBER); q.bar((0.55, -0.1, 0), (0, 0.06, 2.0), 0.04, 0.04, LUMBER); q.box(-0.65, 0.08, 0.55, 0.65, 0.11, 2.0, PAPER, ""); q.write(ch, -0.0, 0.8, 0.95, INK, 0.115, wobble=0)
    w = b.wall(45.28, -15.2, z, W); [w.write(c, 1.8 - 0.62 * i, 1.5, 0.42 - 0.055 * i, INK, 0.012) for i, c in enumerate("SLOWLY")]; t = table(b, "lens", 46.8, -17.0, 49.4, -15.9, z, 0); t.openbook(0, 0, 0, math.pi, 0.45); [(t.rod((k, -0.3, 0), (k, -0.3, 0.45), 0.012, IRON, 4), t.m.tube(t.p(k, 0.0, 0.44), t.p(k, 0.02, 0.45), 0.17, BRASS, 10)) for k in (-0.9, 0.9)]; b.chair(48.1, -15.3, z, math.pi, "canvas#4a5a72@0.3", DARKWOOD); pendant(b, 48.4, -15.6, z + 4.5, 1.9, "trauth1", 640, 8)


def waiting(b):
    z = D
    for k, (x, y) in enumerate(((43.6, -6.6), (43.6, -4.2), (41.0, 2.4), (43.2, 2.4))): bench(b.pen(x, y, z), 0, 0, 1.9, 0); k < 3 and umbrella(b.pen(x - 1.3 if y > 0 else x + 1.15, y, z), 0, 0, 0.0, k)
    w = b.wall(45.1, -5.6, z, E); w.poster(0, 1.3, 1.9, 1.0, BLACK, None, ("NOW SERVING", "7"), "paint#ff9a50@0!0.5", 0.26, OILED); q = b.pen(38.0, 1.2, z); q.cyl(0, 0, 0, 1.1, 0.07, STEEL, 6); q.box(-0.14, -0.12, 1.1, 0.14, 0.12, 1.36, RED); q.write("TAKE ONE", 0, 1.2, 0.05, PAPER, 0.122, fit=0.25); q.pin(-0.03, 0.98, 0.03, 1.12, PAPER, 0.13); [pendant(b, x, y, z + 4.5, 1.9, "trauth1", 560, 8) for x, y in ((43.4, -5.4), (40.8, 1.6))]


def stair(h, b):
    """The way up for everybody who has waited long enough. Each landing asks for a little less noise, because of what is over the arch."""
    B1, B2 = 5.4, 10.0; w = b.wall_; kit = b.kit; shut = lambda at: {"at": at, "wide": 1.0, "high": 2.15, "leaf": "shut", "bullseye": True}
    for k, (z0, z1) in enumerate(((D, B1), (B1, B2), (B2, TOP))): switchback(h, f"way{k}", 40.1, -3.0, z0, z1, k, (0, -1), tread="planks#7d5b3b@0.25", side="paint#4c5a50@0.2")
    for k, z in enumerate((B1, B2, TOP)):
        for i, (p, q) in enumerate((((38.46, -3.0), (38.46, -8.24)), ((38.46, -8.24), (41.74, -8.24)), ((41.74, -8.24), (41.74, -3.0)))): b.rail(f"way{k}.r{i}", p, q, z, k + 1, rail={"top": OILED, "bars": "steel#4a4c50@0.2", "steel": True})
        if k == 2: b.rail("way2.r3", (38.46, -3.0), (40.08, -3.0), z, 3, rail={"top": OILED, "bars": "steel#4a4c50@0.2", "steel": True})  # nothing leads further up
        high = z + (3.98 if k < 2 else 4.0); gap = 0.3 if k < 2 else 0.0  # the hall round the stair; behind its doors nobody has been for years
        w(f"s{k}.n", (36.38, -9.6), (45.2, -9.6), z, high, 1 + k, [shut(6.9)], gap=gap); w(f"s{k}.s", (36.38, 1.6), (45.2, 1.6), z, high, 1 + k, [shut(4.0)], gap=gap); w(f"s{k}.w", (45.2, -9.6), (45.2, 1.6), z, high, 1 + k, gap=gap)
        for x, y in ((43.5, -5.6), (38.4, -0.7)): pendant(b, x, y, z + (4.3 if k < 2 else 4.45), 1.5, f"trauth{2 + k}", 420, 7)
        s = b.wall(45.12, -3.0, z, E); s.write(("QUIET", "QUIETER", "QUIETEST")[k], 0, 2.2, 0.42 - 0.12 * k, INK, 0.012)
    first(b, B1); second(b, B2); third(b, TOP)


def first(b, z):
    """Whoever failed may sit here until the face is dry. Somebody fills the box of handkerchiefs."""
    bench(b.pen(44.6, -3.0, z, math.pi / 2), 0, 0, 2.4, 0); bench(b.pen(44.6, -6.4, z, math.pi / 2), 0, 0, 2.4, 0); q = b.pen(44.5, -4.7, z); q.stool(0, 0, 0, 0.5); q = q.at(0, 0, 0.5); q.box(-0.13, -0.08, 0, 0.13, 0.08, 0.09, "paint#8fa6ad@0.1"); q.both([(-0.06, 0, 0.08), (0.06, 0, 0.08), (0.03, 0.01, 0.2), (-0.04, 0.01, 0.18)], PAPER, (0, 1, 0)); basket(b.pen(44.6, -1.2, z), 0, 0, 0.2, 0.34)
    s = b.wall(42.4, 1.52, z, N); s.poster(0.0, 1.05, 1.5, 1.0, "paint#2f3b36@0.1", None, ("FAILED? SIT.", "THE NEXT DATE IS", "ON THE OTHER SIDE"), PAPER, 0.13, OILED); s = b.wall(36.38, -5.4, z, W); r = dice(23)  # what people wrote while they sat
    for i, words in enumerate((("TWICE", "NOW"), ("ME TOO",), ("IT WAS THE", "COMMAS"), ("MY FATHER", "FAILED HERE", "IN 1961"), ("PASSED", "4TH TIME"), ("WHO FILLS", "THE BOX?"), ("I DO",), ("THANK YOU",))): s.note(-1.5 + 1.0 * (i % 4), 1.75 - 0.5 * (i // 4) + 0.06 * next(r), words, 0.44, 0.32, (PAPER, "paint#d8c9a2@0.12", "paint#c9d3cc@0.12")[i % 3], (next(r) - 0.5) * 0.14, size=0.05)


def second(b, z):
    """The soldiers' boots stay on this floor. Over the arch one goes in socks."""
    r = dice(31); q = b.pen(44.8, -4.4, z, math.pi / 2); q.box(-2.6, -0.2, 0.3, 2.6, 0.2, 0.34, WOOD, ""); [q.box(u - 0.03, -0.18, 0, u + 0.03, 0.18, 0.3, WOOD) for u in (-2.5, 0, 2.5)]
    for i in range(11): q.boots(-2.3 + 0.46 * i, 0.0, 0.34 if i % 2 else 0.0, 0.2 * (next(r) - 0.5), ("canvas#3b2a20@0.4", "canvas#4a3a2a@0.5", "canvas#2a2a2e@0.3")[i % 3])
    s = b.wall(45.12, -5.6, z, E); s.note(0.9, 1.5, ("BOOTS OFF.", "THE ARCH", "HEARS YOU"), 0.44, 0.4); s = b.wall(42.4, 1.52, z, N); [s.coat(-0.9 + 0.45 * i, 1.8, 0, 1.0 - 0.05 * (i % 2), 0.4, 0.03, KHAKI) for i in range(5)]; suitcase(b.pen(43.9, 0.9, z), 0, 0, 0, 0.6, 0.2, 0.42, 3); q = b.pen(37.2, -6.0, z); [q.box(-0.4, -0.5 + 0.62 * i, 0, 0.4, 0.02 + 0.62 * i, 0.42, KHAKI) for i in range(3)]; q.box(-0.4, -0.2, 0.42, 0.4, 0.3, 0.84, KHAKI)
    s = b.wall(36.38, -3.2, z, W); s.write("ELEVEN PAIRS. TWELVE SOLDIERS.", 0, 1.9, 0.15, INK, 0.012, fit=3.4); s.write("WHO IS ALREADY IN SOCKS?", 0, 1.62, 0.1, INK, 0.012, fit=2.6)


def third(b, z):
    """The drill hall is next door, and there is no door. The wall is thin, and someone has drawn what is missing. The drawing hangs on the wall and falls with it."""
    p = next(q for q in b.kit.panels if q.name == "u2.w.6"); y = p.center[1]; s = Pen(p.mesh(None, True), 0, -0.08, z - p.center[2], math.pi); chalk = "paint#f2efe4@0.05"
    s.pin(-0.62, 0.0, 0.62, 2.2, "paint#54605a@0.2", 0.008); [s.bar(a, c, 0.035, 0.004, chalk, up=(0, 1, 0)) for a, c in (((-0.5, 0.016, 0.02), (-0.5, 0.016, 2.08)), ((-0.51, 0.016, 2.08), (0.5, 0.016, 2.1)), ((0.5, 0.016, 2.1), (0.49, 0.016, 0.02)))]; s.shape(oval(0.36, 1.02, 0.05, 0.05, 8), chalk, 0.016); s.write("DOOR", 0, 1.5, 0.2, chalk, 0.016, fit=0.8); s.write("ORDERED 1987", 0, 1.3, 0.07, chalk, 0.016, fit=0.8)
    s = b.wall(36.38, y - 2.6, z, W); s.poster(0, 1.2, 1.3, 0.95, PAPER, None, ("TO THE ARCH", "THIS WALL IS THIN.", "KNOCK HARD."), INK, 0.12); q = b.pen(37.0, y + 2.0, z); q.box(-0.3, -0.25, 0, 0.3, 0.25, 0.4, LUMBER); q.bar((-0.1, 0, 0.42), (0.35, 0.3, 0.42), 0.03, 0.03, WOOD); q.box(0.3, 0.2, 0.4, 0.44, 0.4, 0.5, IRON)  # a hammer, for the polite
    s = b.wall(42.4, 1.52, z, N); s.poster(0, 1.2, 1.4, 0.9, "paint#d8c9a2@0.12", None, ("BAND PRACTISES", "NEXT DOOR", "PLEASE CRY SOFTLY"), INK, 0.11); bench(b.pen(44.6, -4.6, z, math.pi / 2), 0, 0, 2.0, 0); horn(b.pen(44.4, -1.6, z), 0, 0)


def downward(b):
    """From the bunks to the count: a ship's stair at the east end."""
    look = {"tread": OAK, "riser": OILED, "stringer": OILED, "rail": {"top": OILED, "bars": "steel#4a4c50@0.2", "steel": True}}
    b.stairs("arch.down", (12.5, 8.9, A), (12.5, 3.9, B), 1.16, 3, steps=20, open_sides=(-1, 1), under="planks#cbbd9f@0.2", **look)
    for i, (p, q) in enumerate((((11.85, 3.95), (11.85, 7.35)), ((11.85, 7.35), (13.15, 7.35)), ((13.15, 7.35), (13.15, 3.95)))): b.rail(f"arch.r{i}", p, q, B, 4, rail=look["rail"])


# Ground floor, east: advising.

def advising(b):
    """How to become anything. The lines on the floor start together."""
    z = D; q = b.pen(0, 0, z); r = 0.05
    for i, pts in enumerate((((6.2, -1.2), (5.2, -1.2), (4.4, -4.6), (3.2, -4.6), (3.2, -6.8)), ((6.2, -0.95), (5.0, -0.95), (4.6, 3.0), (6.6, 6.4), (6.6, 9.6)), ((6.2, -0.7), (4.8, -0.7), (3.4, 2.2), (3.4, 6.2), (2.0, 9.6)), ((6.2, -0.45), (4.6, -0.45), (4.0, -0.2), (0.0, -0.2)), ((6.2, -0.2), (6.0, 0.4), (6.8, 1.6), (6.0, 2.6), (5.2, 1.6), (5.6, 0.6), (6.4, 0.2)))):
        for (a, c), (e, f) in zip(pts, pts[1:]): l = math.hypot(e - a, f - c); nx, ny = -(f - c) / l * r, (e - a) / l * r; h = 0.006 + 0.002 * i; q.face([(a + nx, c + ny, h), (a - nx, c - ny, h), (e - nx, f - ny, h), (e + nx, f + ny, h)], ("paint#8c3b32@0.2", "paint#3f6272@0.2", "paint#c9932f@0.2", "paint#5c7048@0.2", "paint#6b4866@0.2")[i], (0, 0, 1))
    for i, (x, y, words, turn) in enumerate(((3.2, -7.4, "ENGINEER", 0), (6.6, 10.6, "NURSE", math.pi), (2.0, 10.6, "TEACHER", math.pi))):
        t = table(b, f"adv{i}", x - 1.0, y - 0.4, x + 1.0, y + 0.4, z, 1, turn=turn); t.sheets(0, 0, 0, 5, i, 0.2); t.desklamp(-0.7, 0.1, 0, 2.6, lit=i == 1); t.mug(0.6, 0.1, 0, i); t.box(-0.4, 0.34, 0, 0.4, 0.37, 0.16, OILED); t.write(words, 0, 0.04, 0.09, PAPER, 0.375, fit=0.7); s = -1 if turn == 0 else 1; b.chair(x, y + s * 0.75, z, 0 if s < 0 else math.pi, "canvas#8a5a3a@0.3", DARKWOOD); b.chair(x, y - s * 0.95, z, math.pi if s < 0 else 0, "canvas#3f6272@0.3", STEEL)
    w = b.wall(-0.12, -5.6, z, W); w.pin(-3.0, 0.95, 3.0, 3.1, "paint#e0d8c4@0.12", 0.01); w.write("HOW TO BECOME ANYTHING", 0, 2.78, 0.2, INK, 0.014, fit=5.4); dots = [(-2.6 + 0.65 * i, 1.25 + 0.42 * ((i * 2 + j * 3) % 4)) for i in range(9) for j in (0, 1)]
    for i, (u, h) in enumerate(dots): w.shape(oval(u, h, 0.11, 0.11, 8), BRIGHTS[i % 8], 0.02); u2, h2 = dots[(i + 3) % len(dots)]; w.bar((u, 0.014, h), (u2, 0.014, h2), 0.02, 0.004, INK, up=(0, 1, 0))
    w.write("YOU ARE HERE", 2.2, 1.02, 0.09, RED, 0.014); bench(b.pen(0.6, 6.0, z, -math.pi / 2), 0, 0, 2.4); b.pen(0.6, 13.0, z).plant(0, 0, 0, 0.9, 0.4, 8); globeofearth(b.pen(8.9, 8.6, z), 0, 0, 0.35)
    [pendant(b, x, y, z + 4.5, 1.6, "trauth1", 640, 8, light=(x < 5) == (k % 2 == 0)) for k, y in enumerate((-9.4, -3.4, 3.4, 9.6)) for x in (2.8, 7.2)]


def corridor(b):
    """Everybody who ever got through, one hand each on the wall."""
    z = D; r = dice(44)
    for side, y in ((S, -1.92), (N, 1.92)):
        for i in range(10):
            x = -52.6 + 5.53 * i; w = b.wall(x, y, z, side)
            if (i + (side is N)) % 2:
                for k in range(9): u, h, t = -1.0 + 0.24 * k, 1.25 + 0.5 * next(r), BRIGHTS[int(next(r) * 7.99)]; w.shape(oval(u, h, 0.05, 0.055, 6), t, 0.012); [w.bar((u + 0.022 * (f - 1.5), 0.012, h + 0.04), (u + 0.034 * (f - 1.5), 0.012, h + 0.13 - 0.012 * abs(f - 1.6)), 0.016, 0.003, t, up=(0, 1, 0)) for f in range(4)]
    for i in range(6): globe(b, -50.0 + 9.6 * i, 0, z + 4.5, 1.3, "trauth1", 460, 8)
    q = b.pen(-28, 0, z); q.flat(-26.5, -0.55, 26.5, 0.55, 0.006, "carpet#6a3c36@0.4"); [bench(b.pen(-55.0 + 11.06 * i + 9.1, -1.55, z), 0, 0, 1.5) for i in range(5)]


def hats(b):
    """Careers. Try one on."""
    z = D; w = b.wall(-5.6, -2.09, z, N); r = dice(8)
    for i in range(24):
        u, h = 1.4 + 0.44 * (i % 8), 1.35 + 0.55 * (i // 8); t = BRIGHTS[(i * 5) % 8]; k = i % 4; w.rod((u, 0, h), (u, 0.10, h + 0.02), 0.01, OAK); c = w.at(u, 0.16, h - 0.02)
        if k == 0: c.cyl(0, 0, 0, 0.015, 0.16, t, 9); c.cyl(0, 0, 0.015, 0.13, 0.095, t, 8, 0.085)
        elif k == 1: c.m.lathe([(0.15, 0), (0.13, 0.08), (0.07, 0.14), (0, 0.155)], c.o, ("paint#d6a93a@0.15", "paint#c8c8c4@0.15", "paint#b8442e@0.15")[i % 3], 8)
        elif k == 2: c.cyl(0, 0, 0, 0.09, 0.09, "canvas#e8e4d8@0.2", 8); c.m.lathe([(0.10, 0.09), (0.15, 0.17), (0.10, 0.25), (0, 0.27)], c.o, "canvas#e8e4d8@0.2", 8)
        else: c.cyl(0, 0, 0, 0.09, 0.10, t, 8); c.box(-0.08, 0.05, 0, 0.08, 0.2, 0.015, BLACK, "")
    w.write("TRY ONE ON", 3.0, 2.95, 0.18, INK, 0.012); m = b.part("mirror", -10.6, -8.0, -10.5, -7.0, z, z + 1.9, 1); q = Pen(m, -10.55, -7.5, z, -math.pi / 2); q.box(-0.5, -0.05, 0, 0.5, 0.03, 1.9, OILED); q.pin(-0.42, 0.1, 0.42, 1.82, "paint#a9b8bb@0.03", 0.035)
    t = table(b, "hats.t", -7.0, -8.6, -4.6, -7.5, z, 1); t.openbook(0, 0, 0, 0); t.mug(0.7, 0.2, 0, 2); t.desklamp(-0.9, -0.2, 0, 2.6); b.chair(-5.8, -6.9, z, math.pi, "canvas#8a5a3a@0.3", DARKWOOD); b.chair(-5.2, -9.4, z, 0, "canvas#3f6272@0.3", STEEL); pendant(b, -5.7, -7.6, z + 4.5, 1.8, "trauth1", 640, 8)


def pairs(b):
    """Tutoring: whoever knows it by noon teaches it after noon."""
    z = D
    for i in range(6):
        x, y = -20.2 + 3.2 * (i % 3), -10.4 + 3.6 * (i // 3); t = table(b, f"pair{i}", x - 0.5, y - 0.5, x + 0.5, y + 0.5, z, 1); (t.sheets(0, 0, 0, 3, i, 0.15), t.mug(0.35, 0.3, 0, i)) if i != 3 else (t.books(0, 0, 0, 6, 3)); b.chair(x, y - 0.8, z, 0, BRIGHTS[i], STEEL); b.chair(x + 0.1, y + 0.8, z, math.pi, BRIGHTS[(i + 3) % 8], STEEL)
    b.wall(-22.1, -7.4, z, W).poster(0, 0.95, 3.4, 1.6, "paint#2f3b36@0.1", None, ("I DON'T GET IT  =  GOOD, START", "SAY IT TO THE BEAR FIRST", "THEN SAY IT TO ME"), PAPER, 0.15, OILED); bear(b.pen(-20.9, -4.6, z), 0, 0, 0, 0, 2, 2.2); [pendant(b, x, -8.4, z + 4.5, 1.8, "trauth1", 560, 8) for x in (-19.4, -14.6)]


def gowns(b):
    """Twenty gowns for whoever finishes. The caps are up already."""
    z = D; m = b.part("gown.rail", -31.8, -11.8, -24.2, -11.3, z, z + 1.8, 1); q = Pen(m, -28.0, -11.55, z); q.bar((-3.8, 0, 1.76), (3.8, 0, 1.76), 0.03, 0.03, STEEL); [q.rod((u, 0, 0), (u, 0, 1.76), 0.02, STEEL, 4) for u in (-3.78, 0, 3.78)]; [q.coat(-3.55 + 0.375 * i, 1.7, 0, 1.25, 0.36, 0.02, (BLACK, "canvas#2a1f33@0.3", "canvas#5a1d26@0.3")[(i * 7) % 3]) for i in range(20)]
    r = dice(3)
    for i in range(26): c = b.pen(-32.0 + 8.0 * next(r), -10.0 + 6.4 * next(r), z + 2.5 + 1.5 * next(r), 6 * next(r)); c.rod((0, 0, 0.05), (0, 0, z + 4.48 - c.o[2]), 0.003, LINEN); c.cyl(0, 0, -0.07, 0.0, 0.10, BLACK, 7, open_=True); c.box(-0.15, -0.15, 0.0, 0.15, 0.15, 0.015, BLACK, ""); c.rod((0, 0, 0.02), (0.17, 0.12, -0.12), 0.006, GOLD)
    t = table(b, "gown.t", -29.4, -6.6, -26.8, -5.6, z, 1); t.sheets(0.3, 0, 0, 4, 6); t.box(-0.9, -0.2, 0, -0.5, 0.2, 0.1, BLACK); t.rod((-0.2, 0, 0.01), (0.1, 0.15, 0.01), 0.012, STEEL); b.wall(-33.2, -7.0, z, W).write("THROW IT. IT WILL COME DOWN", 0, 1.9, 0.18, INK, 0.012, fit=5.0); pendant(b, -28.1, -6.8, z + 4.5, 2.1, "trauth1", 640, 8)


def jar(b):
    """The scholarship office. One jar, coins, and what they paid for."""
    z = D; q = b.pen(-38.8, -7.4, z); q.box(-0.5, -0.5, 0, 0.5, 0.5, 0.7, OILED); q.cyl(0, 0, 0.7, 1.55, 0.36, "paint#8fa6a4@0.05", 11, open_=True); q.cyl(0, 0, 0.71, 1.18, 0.345, "steel#b8903e@0.3", 11, top="steel#c9a34e@0.3"); q.cyl(0, 0, 1.55, 1.62, 0.28, STEEL, 11); q.write("FOR SOMEBODY", 0, 0.32, 0.1, PAPER, 0.505, fit=0.9)
    w = b.wall(-44.26, -7.4, z, W); r = dice(19)
    for i in range(36): u, h = -3.4 + 0.76 * (i % 9) + 0.1 * next(r), 1.15 + 0.5 * (i // 9); w.pin(u - 0.15, h, u + 0.15, h + 0.38, (OILED, BLACK, OAK)[i % 3], 0.012); w.pin(u - 0.12, h + 0.03, u + 0.12, h + 0.35, ("paint#cfc4a6@0.1", "paint#b9b39d@0.1", "paint#c9b58c@0.1")[i % 3], 0.018); w.shape([(u - 0.09, h + 0.03), (u + 0.09, h + 0.03), (u + 0.05, h + 0.17), (u - 0.05, h + 0.17)], BRIGHTS[(i * 5) % 8], 0.022); w.shape(oval(u, h + 0.22, 0.045, 0.055, 7), ("paint#8a5f43@0.2", "paint#c99c78@0.2", "paint#5c3d2c@0.2", "paint#dcb796@0.2")[i % 4], 0.024)
    w.write("THESE ARE THE COINS", 0, 3.25, 0.2, INK, 0.012); [armchair(b.pen(x, y, z, a), 0, 0, 0, c) for x, y, a, c in ((-41.0, -9.6, 0.5, "canvas#5a6b52@0.35"), (-36.6, -9.2, -0.6, "canvas#6b4a3a@0.35"))]; q.flat(-2.8, -2.6, 2.8, 2.0, 0.005, "carpet#5a3f34@0.4"); pendant(b, -38.8, -7.4, z + 4.5, 1.6, "trauth1", 700, 8)


def plants(b):
    """The advisers' plants, carried down when the lifts stopped. One person has a watering can and forty names to remember."""
    z = D; r = dice(66)
    for k, (x0, y, n) in enumerate(((-54.2, -11.6, 9), (-53.8, -9.0, 8), (-54.0, -6.4, 8))):
        t = b.trestle(f"plants{k}", x0, y - 0.35, x0 + 7.6, y + 0.35, z, 1, high=0.76 - 0.14 * k, top=LUMBER)
        for i in range(n): t.plant(-3.5 + 7.0 * i / (n - 1), 0.1 * (next(r) - 0.5), 0, 0.35 + 0.45 * next(r), 0.05 + 0.3 * next(r), i + k * 9, 6); t.pin(-3.55 + 7.0 * i / (n - 1), 0.0, -3.42 + 7.0 * i / (n - 1), 0.07, PAPER, 0.36)
    q = b.pen(-45.6, -5.0, z); q.cyl(0, 0, 0, 0.3, 0.14, "steel#6d8a7a@0.25", 8); q.rod((0.12, 0, 0.08), (0.42, 0, 0.34), 0.02, "steel#6d8a7a@0.25", 5); b.wall(-49.9, -2.09, z, N).poster(-2.6, 1.3, 1.5, 1.0, PAPER, None, ("DO NOT WATER GEORGE", "GEORGE IS PLASTIC", "HE IS SENSITIVE"), INK, 0.095); [pendant(b, x, -8.0, z + 4.5, 1.8, "trauth1", 560, 8, light=x < -50) for x in (-52.4, -47.4)]


def abroad(b):
    """Going abroad. The suitcase is packed, the road is counted."""
    z = D; w = b.wall(-5.6, 2.09, z, S); w.pin(1.0, 1.0, 4.6, 2.9, "paint#8fb0b4@0.1", 0.012); [w.shape([(u + a * sx, h + c * sy) for a, c in ((-0.5, 0.1), (-0.2, 0.42), (0.3, 0.38), (0.5, 0.0), (0.15, -0.45), (-0.15, -0.35))], t, 0.02) for u, h, sx, sy, t in ((1.7, 2.35, 0.9, 0.8, BRIGHTS[4]), (1.95, 1.55, 0.5, 0.9, BRIGHTS[3]), (3.0, 2.4, 0.6, 0.6, BRIGHTS[1]), (3.05, 1.65, 0.7, 1.0, BRIGHTS[7]), (3.9, 2.3, 1.1, 0.9, BRIGHTS[4]), (4.15, 1.35, 0.5, 0.4, BRIGHTS[0]))]
    for i, (u, h) in enumerate(((1.5, 2.3), (3.05, 2.45), (3.9, 2.2), (2.0, 1.4), (4.15, 1.35))): w.bar((1.9, 0.03, 2.0), (u, 0.03, h), 0.012, 0.004, RED, up=(0, 1, 0)); w.shape(oval(u, h, 0.03, 0.03, 6), RED, 0.034)
    q = b.pen(-6.6, 8.0, z); [suitcase(q, 1.2 + 0.7 * (i % 3), -1.0, 0.45 * (i // 3), 0.6, 0.24, 0.42, i) for i in range(5)]; globeofearth(q, -1.5, -1.0, 0.45); t = table(b, "abroad", -8.0, 9.4, -5.4, 10.5, z, 1); t.sheets(0, 0, 0, 6, 2); telephone(t, -1.0, 0, 0.2); t.mug(0.9, 0.2, 0, 3); b.chair(-6.7, 11.1, z, math.pi, "canvas#8a5a3a@0.3", DARKWOOD); q.flat(-2.6, -2.2, 3.4, 3.6, 0.005, "carpet#4a5a72@0.4")
    b.wall(-11.18, 8.0, z, W).write("COME BACK AND TELL US", 0, 1.9, 0.2, INK, 0.012, fit=4.5); pendant(b, -5.7, 8.0, z + 4.5, 1.8, "trauth1", 640, 8)


def excuses(b):
    """All excuses since 1903, in order of beauty."""
    z = D; r = dice(23); w = b.wall(-22.1, 7.8, z, W)
    for i in range(70): u, h = -4.6 + 0.66 * (i % 14) + 0.2 * next(r), 0.95 + 0.42 * (i // 14) + 0.1 * next(r); w.pin(u, h, u + 0.24 + 0.1 * next(r), h + 0.3, (PAPER, "paint#d8c9a2@0.12", "paint#c9d3d4@0.1")[i % 3], 0.006 + 0.002 * (i % 3), 0.2 * (next(r) - 0.5)); w.pin(u + 0.05, h + 0.12, u + 0.2, h + 0.135, INK, 0.014); w.pin(u + 0.05, h + 0.18, u + 0.18, h + 0.195, INK, 0.014)
    w = b.wall(-11.18, 7.8, z, E); [w.poster(2.8 - 2.8 * i, 1.2, 2.2, 1.35, PAPER, None, words, INK, 0.13, OILED) for i, words in enumerate((("MY DOG ATE IT", "I AM THE DOG"), ("THE RIVER TOOK IT", "AND SAID THANKS"), ("I FELL IN LOVE", "ON THE STAIRS")))]
    t = table(b, "excuse", -18.0, 7.0, -15.4, 8.1, z, 1); t.sheets(0, 0, 0, 10, 4, 0.4); t.desklamp(0.9, -0.3, 0, 2.6, lit=True); t.openbook(-0.7, 0, 0, 0); b.chair(-16.7, 8.7, z, math.pi, "canvas#6b4866@0.3", DARKWOOD); b.pen(-16.7, 7.6, z).flat(-2.4, -1.8, 2.4, 1.8, 0.005, "carpet#5b3a34@0.4"); pendant(b, -16.7, 7.8, z + 4.5, 1.8, "trauth1", 640, 8)


def forms(b):
    """Forms, unused. Somebody built the skyline of the town out of them."""
    z = D; r = dice(91); q = b.pen(-27.8, 8.4, z); q.flat(-3.6, -2.7, 3.6, 2.7, 0.005, "paint#6f8a70@0.3"); q.flat(-3.6, -0.5, 3.6, -0.1, 0.008, "paint#5f8a96@0.15")
    for i in range(11):
        for j in range(6):
            if j == 3 or next(r) < 0.16: continue
            u, v, hh = -3.3 + 0.62 * i + 0.1 * next(r), -2.35 + 0.8 * j, 0.15 + 0.9 * next(r) ** 2 + (0.8 if (i, j) in ((5, 1), (6, 1)) else 0); q.box(u - 0.17, v - 0.24, 0, u + 0.17, v + 0.24, hh, (PAPER, "paint#d8c9a2@0.12", "paint#d9c0b8@0.12", "paint#c9d3d4@0.1")[int(next(r) * 3.99)]); hh > 0.4 and q.pin(u - 0.171, hh * 0.45, u + 0.171, hh * 0.45 + 0.05, RED, v + 0.243)
    b.pen(-24.0, 5.6, z).stool(0, 0); basket(b.pen(-24.2, 11.6, z), 0, 0, 0.35, 0.5, LINEN); b.wall(-33.2, 7.8, z, W).write("FORM 12 B: REQUEST FOR FORM 12 B", 0, 2.0, 0.17, INK, 0.012, fit=6.0); pendant(b, -27.8, 8.4, z + 4.5, 1.6, "trauth1", 700, 8.5)


def hammock(b):
    """Rest, by order of a doctor who is also a poet."""
    z = D
    for k, (x, tone) in enumerate(((-42.4, BRIGHTS[0]), (-39.4, BRIGHTS[2]), (-36.4, BRIGHTS[1]))):
        m = b.part(f"hammock{k}", x - 0.9, 5.4, x + 0.9, 5.5, z, z + 1.9, 1); q = Pen(m, x, 7.4, z, math.pi / 2); [q.bar((s * 1.95, 0, 0), (s * 1.95, 0, 1.9), 0.09, 0.09, LUMBER, up=(0, 1, 0)) for s in (-1, 1)]; [q.bar((s * 1.95, -0.6, 0.04), (s * 1.95, 0.6, 0.04), 0.08, 0.08, LUMBER) for s in (-1, 1)]
        g = [(u, 0.75 + 0.42 * (u / 1.4) ** 2) for u in (-1.4, -0.8, 0, 0.8, 1.4)]; [q.m.grid([[q.p(u, v, h + 0.18 * (v / 0.42) ** 2) for v in (-0.42, 0, 0.42)] for u, h in g], tone, (0, 0, s), smooth=False) for s in (1, -1)]; [q.rod((s * 1.4, 0, 1.2), (s * 1.92, 0, 1.75), 0.01, LINEN) for s in (-1, 1)]; q.box(-1.15, -0.18, 1.02, -0.8, 0.18, 1.12, "canvas#e2dcca@0.2")
    w = b.wall(-38.7, 2.09, z, S); w.write("LIE DOWN. THE WORLD CAN BE SAVED AT FOUR", 2.9, 2.35, 0.14, INK, 0.012, fit=3.2); q = b.pen(-37.6, 11.4, z, math.pi); standard(q, b, 0, 0, "trauth1", 260); armchair(q, 0.8, 0.2, -0.3, "canvas#5a6b52@0.35", WOOLS[2]); q.books(1.5, 0, 0, 5, 3); pendant(b, -38.8, 7.8, z + 4.5, 1.5, "trauth1", 380, 8)


def fiveminutes(b):
    """The adviser who has been away for five minutes since 1987 lives here."""
    z = D; b.wall(-49.9, 2.09, z, S).note(-0.9, 1.6, ("BACK IN", "5 MINUTES"), 0.4, 0.3); bedstead(b.pen(-53.9, 11.4, z), 0, 0, 0, 3, True); t = table(b, "five", -52.0, 6.6, -49.4, 7.7, z, 1); t.sheets(-0.6, 0, 0, 7, 3); t.desklamp(0.9, -0.3, 0, 2.6, lit=True); t.loaf(0.4, 0.1, 0, 0.3); t.mug(0.1, 0.25, 0, 0); b.chair(-50.7, 8.3, z, math.pi, "canvas#6b4866@0.3", DARKWOOD); b.pen(-50.7, 7.6, z).flat(-2.6, -1.9, 2.6, 1.9, 0.005, "carpet#5a3f34@0.4")
    w = b.wall(-44.26, 7.8, z, E); r = dice(87)
    for i in range(39): u, h = -3.9 + 0.62 * (i % 13), 1.2 + 0.55 * (i // 13); w.pin(u, h, u + 0.42, h + 0.42, PAPER, 0.01); w.pin(u, h + 0.34, u + 0.42, h + 0.42, RED, 0.012); w.write(str(1987 + i), u + 0.21, h + 0.12, 0.1, INK, 0.013, fit=0.36)
    stove(b.pen(-46.2, 11.6, z), 0, 0, True, 4.45); b.kit.light((-46.6, 11.2, z + 0.7), "#ff9a50", 220, 5, "trauth1", flicker=0.2); w = b.wall(-52.0, 13.5, z, N); w.coat(-0.6, 1.75, 2, 1.0); umbrella(b.pen(-45.0, 3.0, z), 0, 0, 0, 1); [w.shape(oval(3.6, 1.75, 0.2, 0.2, 10), IVORY, 0.02)]; pendant(b, -50.0, 8.0, z + 4.5, 1.8, "trauth1", 640, 8)


# The storey under the hill, two rooms at its east end.

def keys(b):
    """A key for every door of the campus. Which one, nobody wrote down."""
    z = C; w = b.wall(-48.18, -6.2, z, E); r = dice(29)
    for i in range(110): u, h = -4.6 + 0.42 * (i % 22), 1.0 + 0.36 * (i // 22) + 0.05 * next(r); t = (BRASS, STEEL, IRON)[int(next(r) * 2.99)]; w.shape(oval(u, h, 0.03, 0.03, 6), t, 0.02); w.pin(u - 0.007, h - 0.13, u + 0.007, h - 0.02, t, 0.02); w.pin(u, h - 0.13, u + 0.03, h - 0.10, t, 0.021)
    w.write("ONE OF THESE OPENS OLD MAIN", 0, 2.95, 0.2, INK, 0.012, fit=6.0); t = table(b, "keys", -51.8, -7.4, -49.2, -6.2, z, 0); [t.rod((-1.0 + 0.2 * i, 0.1 * (i % 3), 0.01), (-0.9 + 0.2 * i, 0.12 + 0.1 * (i % 3), 0.01), 0.01, BRASS) for i in range(9)]; t.desklamp(1.0, -0.3, 0, 2.6, lit=True); b.pen(-50.5, -5.6, z).stool(0, 0); q = b.pen(-54.8, -0.6, z, math.pi); [q.stick((-0.5 * i, 0, 0), (-0.5 * i - 0.05, -0.3, 1.45)) for i in range(4)]; q.cyl(-2.4, 0, 0, 0.32, 0.17, STEEL, 9, 0.2, open_=True); pendant(b, -50.6, -6.6, z + 4.7, 1.9, "trauth1", 620, 8)


def signposts(b):
    """Signs of the town, taken in so that the army would lose its way. It did."""
    z = C; r = dice(37)
    for i, words in enumerate(("HOME", "SOUP", "NOT HERE", "RIVER", "ASK MOE", "BACK", "SEA: FAR", "LOST")):
        q = b.pen(-54.4 + 0.8 * i, 7.0 + 1.5 * (i % 3), z, 0.5 * (next(r) - 0.5)); q.rod((0, 0, 0), (0, 0, 2.2), 0.03, LUMBER, 5); q.cyl(0, 0, 0, 0.1, 0.22, "concrete#a8a298@0.4", 7)
        for k, f in ((0, 0.0), (1, math.pi)): s = q.at(0, 0, 1.75, f + 0.3 * i); s.face([(-0.45, 0.035, 0), (0.35, 0.035, 0), (0.5, 0.035, 0.14), (0.35, 0.035, 0.28), (-0.45, 0.035, 0.28)], ("paint#2f5a44@0.1", "paint#7a2a2a@0.15", "paint#d8d2c4@0.1")[i % 3], (0, 1, 0)); s.write(words, 0, 0.08, 0.12, PAPER if i % 3 < 2 else INK, 0.04, fit=0.7)
    pendant(b, -50.8, 5.0, z + 4.7, 1.9, "trauth1", 620, 8); t = b.trestle("signs", -53.6, 2.2, -50.0, 3.2, z, 0, top=LUMBER); [t.cyl(-1.4 + 0.3 * i, 0.1, 0, 0.16, 0.08, STEEL, 7, top=BRIGHTS[i]) for i in range(5)]; t.box(0.4, -0.2, 0, 1.4, 0.2, 0.02, "paint#2f5a44@0.1"); t.write("GO HOME", 0.9, 0.05, 0.12, PAPER, 0.025, flat=True, fit=0.8)


# The other storeys: nobody can get there. Lamps at every second window and what stands on the sills, so that the house is not hollow from the road.

def upstairs(b):
    r = dice(2)
    runs = [("w", (28.4, y), (26.95, y), W) for y in (-20.0, -12.4, -4.8, 2.8, 10.0)] + [("w", (x, 11.4), (x, 13.05), N) for x in (33.5, 40.5, 47.5)] + [("w", (52.6, y), (54.05, y), E) for y in (9.8, 2.4, -5.0, -12.4, -20.0)] + [("w", (x, -21.4), (x, -22.95), S) for x in (47.5, 40.5, 33.5)]
    runs += [("e", (x, 11.8), (x, 13.55), N) for x in (-50.4, -41.2, -33.8, -26.6, -19.2, -11.8, -4.5, 2.8)] + [("e", (x, -11.2), (x, -12.85), S) for x in (4.7, -4.5, -11.8, -19.2, -26.6, -33.8, -41.2, -50.4)] + [("e", (8.3, y), (9.75, y), E) for y in (6.2, -1.6)] + [("e", (-53.9, y), (-55.45, y), W) for y in (6.2, -1.6)]
    for k, z in enumerate((5.4, 10.0, TOP)):
        for i, (wing, (x, y), (a, c), face) in enumerate(runs):
            if k == 2 and (wing == "w" and x < 36 or wing == "e" and x > 0): continue  # the drill hall and the mess have their own
            globe(b, x, y, z + 4.25 if k < 2 else z + 4.5, 0.9, f"trauth{2 + k}", 420, 7.5, light=(i + k) % 3 == 0)
            w = b.wall(a, c, z, face); s = (i * 5 + k * 3) % 8
            if s == 0: w.at(0, 0.45).box(-0.5, -0.25, 0, 0.5, 0.25, 0.8, OAK); w.at(0, 0.45, 0.8).plant(0, 0, 0, 0.6, 0.3, i)
            elif s == 1: w.at(0, 0.45).box(-0.7, -0.25, 0, 0.7, 0.25, 0.8, OAK); [w.at(0, 0.45, 0.8).books(u, 0, 0, 3 + int(4 * next(r)), i + k) for u in (-0.4, 0.05, 0.45)]
            elif s == 2: armchair(w, 0, 0.9, math.pi, BRIGHTS[i % 8])
            elif s == 3: w.at(0, 0.45).box(-0.5, -0.25, 0, 0.5, 0.25, 0.8, OAK); globeofearth(w.at(0, 0.45, 0.8), 0, 0, 0.2)
            elif s == 4: telescope(w.at(0, 0.8), 0, 0, -math.pi / 2, 0.0, 1.35)
            elif s == 5: ladder(w, (0, 0.9, 0), (0, 0.25, 2.6))
            elif s == 6: w.at(0, 0.45).box(-0.5, -0.25, 0, 0.5, 0.25, 0.8, CARD); bear(w.at(0, 0.45, 0.8), 0, 0, 0, math.pi, i, 1.2)
