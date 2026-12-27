"""The fronts of the blocks: no two windows beside or above each other alike, no two balconies either, and after the stone the damage.

Before the run every pane is whole. What broke is in the set `hurt`, which shows from the signal run/dressed on (arba-props/README.md)."""
import math
import random

from dress import Dress
from skins import Skin, WallMarks

STATES = [None, "win_0", "win_3", "win_1", None, "win_5!1.6&small", "win_4", "win_2", "win_6!0.5&small", None, "win_7!0.7&small"]
HURT = ("win_cracked", "win_broken", "win_burnt!0.02&always")
BALCONIES = ("chairs", "laundry", "empty", "bike", "plants", "grill", "boxes", "lights")


def sheet(card, w=0.955, h=1.495):
    """A card in a window opening, seen from outdoors. The bars of the window stay in front of it."""
    s = Skin()
    pts = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
    s.quad(pts, (0, 1, 0), f"card:{card}", [(1, 0), (0, 0), (0, 1), (1, 1)])
    return s.save()


def side_of(p):
    t = p["obj"].turn
    n = (-math.sin(t), math.cos(t))
    return ("e" if n[0] > 0 else "w") if abs(n[0]) > abs(n[1]) else ("s" if n[1] > 0 else "n")


def deal(places, kinds, r):
    """places: {(front, column, storey): anything}. Gives each a kind that neither the neighbours beside nor those above and below have."""
    out = {}
    for front, col, s in sorted(places):
        taken = {out.get((front, col + a, s + c)) for a, c in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-2, 0))}
        free = [k for k in range(len(kinds)) if k not in taken]
        out[front, col, s] = r.choice(free or range(len(kinds)))
    return out


def windows(b):
    r = random.Random(b.info["slug"] + "windows")
    by = {}
    for name, p in b.panels.items():
        o = p["obj"].get("opening")
        if name[0] == "w" and p["kind"] == "wall" and o and name + "g" in b.panels and abs(o[2] - o[0] - 1.0) < 0.02 and abs(o[3] - o[1] - 1.54) < 0.05:
            by.setdefault(side_of(p), []).append(name)
    places = {}
    for front, names in by.items():
        axis = "x" if front in "ns" else "y"
        columns = sorted({round(getattr(b.panels[n]["centre"], axis) / 0.8) for n in names})
        for n in names:
            p = b.panels[n]
            places[front, columns.index(round(getattr(p["centre"], axis) / 0.8)), p["storey"]] = n
    states, hurt, spots = deal(places, STATES, r), 0, getattr(b, "damage", ())
    made = {c: sheet(c) for c in {*STATES, *HURT} if c}
    for key, name in sorted(places.items()):
        g, wall = b.panels[name + "g"], b.panels[name]
        c, t = g["centre"], g["obj"].turn
        nx, ny = -math.sin(t), math.cos(t)
        mine = b.info["slug"] == "arba" and wall["storey"] == 2 and c.x < 3.4 and c.y < 0  # the roommates' and the neighbour's have real rooms
        d = Dress(b, f"front {key[0]}", 0).room(front=True)
        state = STATES[states[key]]
        if state and not mine:
            d.raw(made[state], c.x + nx * 0.014, c.y + ny * 0.014, c.z, t, name + "g", depth="big")
        # The nearer to where the stones hit, the worse
        close = max((1 - math.dist((c.x, c.y, c.z), q[:3]) / q[3] for q in spots), default=0)
        x = r.random()
        worst = 2 if x < close * 0.75 else 1 if x < close * 1.5 + 0.05 else 0 if x < close * 2.4 + 0.10 else None
        if worst is None or mine:
            continue
        hurt += 1
        e = Dress(b, f"front {key[0]}", 0, set="hurt").room(front=True)
        e.raw(made[HURT[worst]], c.x + nx * 0.018, c.y + ny * 0.018, c.z, t, name + "g", depth="big")
        if worst == 1 and r.random() < 0.6:
            e.raw(f"curtain_out_{r.randrange(3)}", c.x + nx * 0.03, c.y + ny * 0.03, c.z - 0.77, t, name + "g", depth="big")
        if worst == 2:
            m = WallMarks(e)
            u, z = (wall["obj"]["opening"][0] + wall["obj"]["opening"][2]) / 2, c.z + 0.77
            m.add(name, 1, "mark_soot", u, z + 0.62 - wall["storey"] * 3.25, min(1.7, wall["size"][0] - 0.1), 1.3, r.random() < 0.5)
            m.done(depth="big")
    print(f"fronts: {len(places)} windows, {hurt} hurt")


def balconies(b):
    r = random.Random(b.info["slug"] + "balconies")
    places = {}
    for name, p in b.panels.items():
        if name[0] == "w" and name.endswith("d") and p["kind"] == "floor" and p["storey"] and b.balcony_things(name[:-1]):
            c = p["centre"]
            out = max(((abs(c.x) / 31, "e" if c.x > 0 else "w"), (abs(c.y) / 22, "s" if c.y > 0 else "n")))[1]
            places.setdefault((out, round((c.x if out in "ns" else c.y) / 1.5), p["storey"]), name)
    cols = {f: sorted({k[1] for k in places if k[0] == f}) for f in "nsew"}
    places = {(f, cols[f].index(c), s): n for (f, c, s), n in places.items()}
    kinds = deal(places, BALCONIES, r)
    for key, name in sorted(places.items()):
        p = b.panels[name]
        c, t, z = p["centre"], p["obj"].turn, p["storey"] * 3.25
        d = Dress(b, f"balconies {key[0]}", 0).room(front=True, near=0.45)
        at = lambda u, v: (c.x + u * math.cos(t) - v * math.sin(t), c.y + u * math.sin(t) + v * math.cos(t))
        put = lambda n, u, v, a=0.0, h=0.0, **kw: d.raw(n, *at(u, v), z + h, t + a, name, **{"depth": "big", **kw})
        kind = BALCONIES[kinds[key]]
        if kind == "chairs":
            put("plastic_monobloc_chair_01", -0.7, 0.05, math.pi + 0.3)
            put("plastic_monobloc_chair_01", 0.45, 0.1, math.pi - 0.4)
        elif kind == "laundry":
            put("airer", -0.3, 0.05, 0.1)
            put("towel_hung", 0.75, 0.60, math.pi, -0.15, tint=r.choice(("#8f3f38", "#6b7f8a", "#c9b483")))
        elif kind == "bike":
            put("bike_rust" if r.random() < 0.5 else "bike_blue", 0.0, -0.22, math.pi / 2)
        elif kind == "plants":
            for u in (-1.15, -0.7, 0.9):
                put("pot_dead", u, 0.35 + r.uniform(-.1, .1), r.uniform(0, 6))
            put("folding_wooden_stool", 0.2, 0.0, 0.5)
        elif kind == "grill":
            put("grill", 0.8, 0.1, math.pi)
            put("plastic_monobloc_chair_01", -0.5, 0.0, math.pi + 0.7)
        elif kind == "boxes":
            for u, v, h in ((-1.0, 0.1, 0), (-0.55, 0.15, 0), (-0.8, 0.1, 0.335)):
                put("cardboard_box_01", u, v, r.uniform(-.2, .2) + 1.57, h)
            put("trashbag", 0.9, 0.2, 1.0)
        elif kind == "lights":
            put("bulb_string", 0, 0.655, 0.0, 1.05)
            put("plastic_monobloc_chair_01", 0.4, 0.0, math.pi - 0.2)
    print(f"balconies: {len(places)}")


def wet_ceiling(b, d, s, spot, L, width, long, holes):
    """What the broken pipes have done to the ceiling: a stain round every hole and between them, dirt along both walls, soot under the lamps, tiles that
    have let go. One sheet for each slab above, so it goes with the slab."""
    from skins import Skin
    from ways import CLEAR
    r, sheets, last = random.Random(f"{b.info['slug']}{d.cell}ceiling"), {}, 0

    def card(name, t, v, along, across):
        nonlocal last
        x, y = spot(t, v)
        w, h = (along, across) if long else (across, along)
        slab = next((q for q in b.rects if q[0] == s + 1 and q[1] <= x <= q[3] and q[2] <= y <= q[4]), None)
        if not slab:
            return
        # It ends where its slab and the corridor end
        x0, y0, x1, y1 = max(x - w / 2, slab[1]), max(y - h / 2, slab[2]), min(x + w / 2, slab[3]), min(y + h / 2, slab[4])
        (a0, c0), (a1, c1) = spot(0.02, 0.02), spot(L - 0.02, width - 0.02)
        x0, y0, x1, y1 = max(x0, min(a0, a1)), max(y0, min(c0, c1)), min(x1, max(a0, a1)), min(y1, max(c0, c1))
        if x1 - x0 < 0.3 or y1 - y0 < 0.3:
            return
        last += 1
        z, u, v_ = s * 3.25 + CLEAR - 0.009 - 0.0003 * (last % 12), lambda X: (X - x + w / 2) / w, lambda Y: (Y - y + h / 2) / h
        flip = r.random() < 0.5
        sheet = sheets.setdefault(slab[5], Skin())
        c = b.panels[slab[5]]["centre"]
        pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        sheet.quad([(X - c.x, Y - c.y, z - c.z) for X, Y in pts], (0, 0, -1), f"card:{name}", [((1 - u(X)) if flip else u(X), v_(Y)) for X, Y in pts])

    for t, v in holes:
        card("mark_leak_0", t + r.uniform(-.2, .2), v, 2.3, 1.75)
        card("mark_dirt", t, v, 2.6, 1.7)
    t = 1.0
    while t < L - 0.6:
        card("mark_leak_0", t, r.uniform(0.35, width - 0.35), r.uniform(0.7, 1.5), r.uniform(0.6, 1.2))
        card("mark_dirt", t + r.uniform(-.5, .5), r.choice((0.25, width - 0.25)), r.uniform(2.0, 3.2), 0.9)
        t += r.uniform(1.1, 2.3)
    for at_ in (0.3, 0.72):
        t = L * at_ + r.uniform(-.6, .6)
        if all(abs(t - q) > 1.0 for q, _ in holes):
            d.ceiling("tile_hanging", *spot(t, width / 2 + 0.2), CLEAR - 0.008, r.choice((0, math.pi)) + (0.0 if long else math.pi / 2), depth="big")
            card("mark_leak_0", t, width / 2, 1.7, 1.5)
    for slab, sheet in sheets.items():
        c = b.panels[slab]["centre"]
        d.raw(sheet.save(), c.x, c.y, c.z, 0.0, slab, depth="big")


def wreck(b, s=0):
    """The ways of the run after the stone: plaster and tiles on the floor, cracks, a lamp hanging by its cable, wet prints. Everything on the
    floor is flat enough to run over, and what is higher lies within 0.25 m of a wall."""
    from marks import Marks
    from ways import CLEAR, R, spaces
    r, area = random.Random(b.info["slug"] + "wreck"), spaces(b)
    for w in ("w", "s", "e", "n"):
        x0, y0, x1, y1 = area[w]
        long = x1 - x0 > y1 - y0
        d = Dress(b, f"corridor {s} {w}", s, set="hurt").room(False, near=0.75, court=True)
        L, width = max(x1 - x0, y1 - y0), min(x1 - x0, y1 - y0)
        spot = lambda t, v: (x0 + t, y0 + v) if long else (x0 + v, y0 + t)
        holes = []
        t = 1.6
        while t < L - 1.6:
            v = r.choice((0.5, width - 0.5))
            pick = r.random()
            x, y = spot(t, v)
            if pick < 0.4:
                d.put("tile_broken", x, y, r.uniform(0, 6))
                holes.append((t + 0.2, width / 2 + r.uniform(-.3, .3)))
                d.ceiling("ceiling_hole", *spot(*holes[-1]), CLEAR - 0.008, 0.0 if long else math.pi / 2, depth="big")
            elif pick < 0.62:
                d.put("rubble_drywall", *spot(t, 0.72 if v < 1 else width - 0.72), (0.0 if long else math.pi / 2) + r.uniform(-.25, .25), scale=0.72)
            elif pick < 0.8:
                d.put("papers_floor", x, y, r.uniform(0, 6), scale=0.8)
            else:
                d.put("glass_few", x, y, r.uniform(0, 6))
            t += r.uniform(1.5, 2.6)
        wet_ceiling(b, d, s, spot, L, width, long, holes)
        h = L * r.uniform(0.4, 0.6)
        d.ceiling("lamp_hanging", *spot(h, 0.42), CLEAR, 0.0 if long else math.pi / 2, depth="big")
        k = Marks(d, b.floor_at(*spot(L / 2, width / 2), s))
        k.b = type("Flat", (), {"ground": staticmethod(lambda x, y, z=s * 3.25: z)})()
        for i in range(int(L / 1.5)):
            x, y = spot(1 + i * 1.5, width / 2 + 0.25 * math.sin(i * 1.3))
            k.add("mark_foot", x, y, 0.42, 1.25, (-math.pi / 2 if long else 0) + r.uniform(-.1, .1), lift=0.0104)
        for i in range(int(L / 6)):
            k.add("mark_wet", *spot(3 + i * 6, width / 2 + r.uniform(-.5, .5)), 1.6, 1.2, r.uniform(0, 6), lift=0.0102)
        k.done("home")
        m = WallMarks(d)
        for name, side in sorted(b.lined):
            p = b.panels[name]
            c, tn, T, W = p["centre"], p["obj"].turn, p["size"][2] / 2 + 0.12, p["size"][0] / 2
            x, y = c.x - math.sin(tn) * side * T, c.y + math.cos(tn) * side * T
            if p["storey"] != s or not (x0 - 0.1 <= x <= x1 + 0.1 and y0 - 0.1 <= y <= y1 + 0.1) or W < 0.8 or p["size"][1] < 2:
                continue
            hole = p["obj"].get("opening")
            for card, chance, z, ww, hh in (("mark_crack", 0.75, (1.7, 2.1), 1.3, 1.3), ("mark_crack", 0.35, (0.9, 1.3), 1.0, 1.0), ("mark_scuff", 0.8, (0.4, 0.9), 1.1, 0.4)):
                u = r.uniform(-W, W)
                if r.random() < chance and abs(u) + ww / 2 < W - 0.03 and not (hole and hole[0] - 0.1 - ww / 2 < u < hole[2] + 0.1 + ww / 2):
                    m.add(name, side, card, u, r.uniform(*z), ww, hh, r.random() < 0.5)
        m.done()


def build(b):
    b.shows = {"hurt": "run/dressed"}
    windows(b)
    balconies(b)
