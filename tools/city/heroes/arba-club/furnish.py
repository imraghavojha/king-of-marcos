"""What stands in the common building, room by room. Mission 1 fights its first gunfight here two minutes after the attack, without power, in winter break.

Doors stand in the middle of their wall panel, not where DOORS in model.py has them: front 3.21, pool 3.75, west -8.48, east -0.59 and -3.56, mail 8.70.
Every room has its own colour and floor, so that one knows where one is: lounge cream and dark teal, bar brick and clay, games room forest green,
gym charcoal, computer room petrol, office sage, mail room straw and blue.

Kept clear for mission 1, 1.6 m wide: pool doors - lounge middle (5.4, 0.6) with 2 m around it - front doors; east door - computer room - lounge;
east door - study door - office (12.4, 4.4) - lounge; and the way through every inner door."""
import hashlib
import json
import math
from pathlib import Path

import numpy as np

from dress import Dress

R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}
CEILING = 3.3
# name: rectangles, wall paint, lower wall (surface, height), floor (None keeps the planks of the building)
ROOMS = {
    "lounge": ([(-2.97, -3.72, 8.83, 10.03)], "#d3cab6", ("boards#2a464a", 0.98), None),
    "hall": ([(-15.63, -3.86, -2.97, 0.31), (-15.63, -6.89, -1.7, -3.86)], "#a86f52", ("boards#d0c6b0", 1.12), "tiles#6d6a64"),
    "games": ([(-15.22, -18.48, -1.58, -7.03), (-1.58, -12.22, 0.36, -7.03)], "#3a4d40", ("boards#26332b", 0.98), "carpet#4a4840"),
    "gym": ([(-15.63, 0.45, -3.11, 9.94), (-8.91, 9.94, -1.3, 13.57)], "#a8a59c", ("rubber#2f3135", 1.2), "rubber#33353a"),
    "computer": ([(8.97, -7.87, 17.34, 1.01)], "#4a6a78", ("boards#cfc9ba", 0.9), "carpet#51585d"),
    "office": ([(8.97, 1.15, 13.15, 10.03), (10.62, 10.03, 13.15, 13.41)], "#87906f", ("boards#5b4334", 0.98), "carpet#6d5a48"),
    "mail": ([(13.15, 1.15, 17.34, 3.99), (13.29, 3.99, 20.23, 13.41)], "#c9bb92", ("boards#3e5468", 1.05), "tiles#9b978c"),
}
TRIM, DARKWOOD = "enamel#dcd7ca", "walnut#6b4a35"


def paint_of(x, y, usual):
    """Wall paint of the room at a point, for the shell."""
    for rects, colour, *_ in ROOMS.values():
        if any(a <= x <= c and b <= y <= d for a, b, c, d in rects):
            return f"drywall{colour}@0"
    return usual


class Skin:
    """Flat things made here instead of in Blender: boards, skirting, floors. Equal shapes are stored once."""

    def __init__(self):
        self.P, self.N, self.U, self.A, self.M, self.specs = [], [], [], [], [], []

    def quad(self, pts, n, spec, uv, ao=(1, 1, 1, 1)):
        if spec not in self.specs:
            self.specs.append(spec)
        e1, e2 = np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])
        order = (0, 1, 2, 0, 2, 3) if np.dot(np.cross(e1, e2), n) > 0 else (0, 2, 1, 0, 3, 2)
        for i in order:
            self.P.append(pts[i]); self.N.append(n); self.U.append(uv[i]); self.A.append(ao[i])
        self.M += [self.specs.index(spec)] * 2

    def box(self, lo, hi, spec, skip=""):
        (a, b, c), (d, e, f) = lo, hi
        for key, n, pts, uv in (("s", (0, -1, 0), [(a, b, c), (d, b, c), (d, b, f), (a, b, f)], (0, 2)), ("n", (0, 1, 0), [(a, e, c), (d, e, c), (d, e, f), (a, e, f)], (0, 2)),
                                ("w", (-1, 0, 0), [(a, b, c), (a, e, c), (a, e, f), (a, b, f)], (1, 2)), ("e", (1, 0, 0), [(d, b, c), (d, e, c), (d, e, f), (d, b, f)], (1, 2)),
                                ("b", (0, 0, -1), [(a, b, c), (d, b, c), (d, e, c), (a, e, c)], (0, 1)), ("t", (0, 0, 1), [(a, b, f), (d, b, f), (d, e, f), (a, e, f)], (0, 1))):
            if key not in skip:
                self.quad(pts, n, spec, [(p[uv[0]], p[uv[1]]) for p in pts])

    def save(self):
        if not self.P:
            return None
        P, n = np.round(np.array(self.P, np.float32), 4), len(self.P)
        key = "skin-" + hashlib.sha1(P.tobytes() + np.round(np.array(self.U, np.float32), 3).tobytes() + repr((self.specs, self.M)).encode()).hexdigest()[:12]
        data = {}
        for lod in (0, 1):
            data.update({f"p{lod}": P, f"n{lod}": np.array(self.N, np.float32), f"u{lod}": np.array(self.U, np.float32), f"m{lod}": np.array(self.M, np.int32), f"a{lod}": np.array(self.A, np.float32)})
        np.savez(Path("/tmp/arba/props") / f"{key}.npz", specs=json.dumps(self.specs), size=P.max(0) - P.min(0), **data)
        return key


def room_of(x, y):
    return next((n for n, (rects, *_) in ROOMS.items() if any(a <= x <= c and b <= y <= d for a, b, c, d in rects)), None)


def cell(b, room):
    return Dress(b, f"club {room}", 0).room(near=0.5)


def linings(b):
    """Paint, skirting, boards with a rail, casings and a cornice on every wall face that looks into a room. A wall that borders on two rooms changes between them."""
    made = set()
    b.own_paint = True
    for name, p in list(b.panels.items()):
        if p["storey"] != 0 or p["kind"] not in ("wall", "partition") or p["size"][1] < 2 or not name.startswith(("w", "i.")):
            continue
        W, T = p["size"][0] / 2, p["size"][2] / 2
        c, turn = p["centre"], p["obj"].turn
        ux, uy = math.cos(turn), math.sin(turn)
        hole = p["obj"].get("opening")
        z0 = -c.z  # the floor in the panel's own axes
        for side in ((1, -1) if p["kind"] == "partition" else (-1,)):
            nx, ny = -uy * side, ux * side
            # Which room each stretch looks into
            steps = max(2, round(2 * W / 0.04))
            at = [room_of(c.x + ux * u + nx * (T + 0.12), c.y + uy * u + ny * (T + 0.12)) for u in (-W + 2 * W * (i + 0.5) / steps for i in range(steps))]
            spans, k = [], 0
            while k < steps:
                q = k
                while q < steps and at[q] == at[k]:
                    q += 1
                if at[k]:
                    spans.append((-W + 2 * W * k / steps, -W + 2 * W * q / steps, at[k]))
                k = max(q, k + 1)
            for lo, hi, room in spans:
                _, colour, (low, high), _ = ROOMS[room]
                s, n, f = Skin(), (0, side, 0), side * T

                def slab(x0, x1, za, zb, deep, spec, skip=""):
                    x0, x1 = max(x0, lo), min(x1, hi)
                    if x1 - x0 > 0.01:
                        a, e = sorted((f, f + side * deep))
                        s.box((x0, a, z0 + za), (x1, e, z0 + zb), spec, skip + ("s" if side > 0 else "n") + "b" * (za == 0))

                def sheet(x0, x1, za, zb, off, spec, ao=None):
                    if ao is None:  # darker towards the ceiling, the same at one height on every piece of wall
                        if za < 2.3 < zb:
                            sheet(x0, x1, za, 2.3, off, spec)
                            za = 2.3
                        ao = [1 - 0.25 * max(0, v - 2.3) for v in (za, za, zb, zb)]
                    x0, x1 = max(x0, lo), min(x1, hi)
                    if x1 - x0 > 0.01 and zb - za > 0.01:
                        y = f + side * off
                        pts = [(x0, y, z0 + za), (x1, y, z0 + za), (x1, y, z0 + zb), (x0, y, z0 + zb)]
                        s.quad(pts, n, spec, [(q[0] + W, q[2] - z0) for q in pts], ao)
                door = hole and hole[1] < z0 + 0.3
                trim = TRIM if room not in ("games", "office") else DARKWOOD
                paint = f"wallpaint{colour}"
                runs = [(lo, hi, None)] if not hole else [(lo, hole[0], None), (hole[2], hi, None)] if door else [(lo, hole[0], None), (hole[0], hole[2], hole[1] - z0), (hole[2], hi, None)]
                for x0, x1, cap in runs:
                    top = min(high, cap - 0.06) if cap else high
                    sheet(x0, x1, 0.12, top, 0.010, low, (0.62, 0.62, 1, 1))
                    slab(x0, x1, 0, 0.13, 0.022, "enamel#26282b" if room in ("gym", "games") else TRIM, "we")
                    if not cap:
                        slab(x0, x1, top - 0.01, top + 0.045, 0.026, trim, "we")
                        sheet(x0, x1, top, CEILING, 0.006, paint)
                if hole:
                    a, z, e, t = hole[0], max(0, hole[1] - z0), hole[2], hole[3] - z0
                    sheet(a, e, t, CEILING, 0.006, paint)
                    for q in ((a - 0.075, a, z, t), (e, e + 0.075, z, t), (a - 0.075, e + 0.075, t, t + 0.075)):
                        slab(*q, 0.026, TRIM)
                    if not door:
                        slab(a - 0.1, e + 0.1, z - 0.035, z, 0.09, TRIM)
                slab(lo, hi, CEILING - 0.09, CEILING, 0.035, TRIM, "we")
                key = s.save()
                if key:
                    made.add(key)
                    cell(b, room).raw(key, c.x, c.y, c.z, turn, name, depth="big")
    print(f"linings: {len(made)} shapes")


def ceilings(b):
    """Smooth paint in the rooms people are proud of, lay-in tiles in the others."""
    for name, (lo, hi) in b.spans.items():
        if name[0] != "c":
            continue
        for room, (rects, *_) in ROOMS.items():
            s = Skin()
            for x0, y0, x1, y1 in rects:
                a, q, e, f = max(lo[0], x0), max(lo[1], y0), min(hi[0], x1), min(hi[1], y1)
                if e - a < 0.02 or f - q < 0.02:
                    continue
                pts = [(a, q), (e, q), (e, f), (a, f)]
                s.quad([(u - lo[0], v - lo[1], 0) for u, v in pts], (0, 0, -1), "wallpaint#cbc5b7" if room in ("lounge", "games") else "acoustic#c9c7be", pts, (0.85,) * 4)
            key = s.save()
            if key:
                cell(b, room).raw(key, lo[0], lo[1], CEILING - 0.006, 0.0, name, depth="big")


def floors(b):
    """Floor coverings, cut along the slabs under them, darker along the walls."""
    slabs = [(n, p) for n, p in b.panels.items() if p["kind"] == "floor" and p["storey"] == 0 and n[0] == "f" and n[1:2].isdigit()]
    for room, (rects, _, _, spec) in ROOMS.items():
        if not spec:
            continue
        d = cell(b, room)
        for name, p in slabs:
            c, w, h = p["centre"], p["size"][0] / 2, p["size"][1] / 2 if len(p["size"]) > 1 else 0
            lo, hi = b.spans[name]
            s = Skin()
            for x0, y0, x1, y1 in rects:
                a, q, e, f = max(lo[0], x0), max(lo[1], y0), min(hi[0], x1), min(hi[1], y1)
                if e - a < 0.02 or f - q < 0.02:
                    continue
                xs = sorted({a, e, *(v for v in (x0 + 0.4, x1 - 0.4) if a < v < e)})
                ys = sorted({q, f, *(v for v in (y0 + 0.4, y1 - 0.4) if q < v < f)})
                shade = lambda x, y: 0.55 + 0.45 * min(1, min(x - x0, x1 - x, y - y0, y1 - y) / 0.4)
                for i in range(len(xs) - 1):
                    for j in range(len(ys) - 1):
                        pts = [(xs[i], ys[j], 0), (xs[i + 1], ys[j], 0), (xs[i + 1], ys[j + 1], 0), (xs[i], ys[j + 1], 0)]
                        s.quad([(u - lo[0], v - lo[1], 0) for u, v, _ in pts], (0, 0, 1), spec, [(u, v) for u, v, _ in pts], [shade(u, v) for u, v, _ in pts])
            key = s.save()
            if key:
                d.raw(key, lo[0], lo[1], 0.006, 0.0, name, depth="big")


class Prints:
    """Marks lying on the floor of a room, see arba/marks.py."""

    def __init__(self, d, on):
        from marks import Marks
        self.m = Marks(d, on)
        self.m.b = type("Flat", (), {"ground": staticmethod(lambda x, y: 0.0)})()

    def walk(self, pts, step=0.74):
        """Wet boots along a line, drying up."""
        total, done = sum(math.dist(p, q) for p, q in zip(pts, pts[1:])), 0
        for p, q in zip(pts, pts[1:]):
            L = math.dist(p, q)
            t = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
            for i in range(int(L / (2 * step))):
                k = (i + 0.5) * 2 * step / L
                self.m.add("mark_foot", p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0.42, 1.25, t + 0.06 * math.sin(i * 2.1), lift=0.010)
            done += L

    def add(self, card, x, y, w, h, turn=0.0):
        self.m.add(card, x, y, w, h, turn, lift=0.0095)

    def done(self):
        self.m.done("home")


def drapes(d, x, y, face, tint, wide=0.98, torn=False):
    """A rod over a 1.9 m window and two curtains, scaled up from the ones at home."""
    c, s = math.cos(face), math.sin(face)
    d.wall("curtain_rod", x, y, face, -0.02, scale=1.21, depth="big")
    for q in (-1, 1):
        u = q * wide + 0.30
        d.wall("curtain_side", x + u * c, y + u * s, face, 0.0, scale=1.2, tint=tint, depth="big", **(dict(ry=9, rx=0) if torn and q > 0 else {}))


def battery(b, d, x, y, face, reach=11, candela=700):
    """An emergency light over a door: the only light that stays once the power is gone."""
    d.wall("emergency_light", x, y, face, depth="big")
    fx, fy = -math.sin(face), math.cos(face)
    panel = d.b.props[-1][9]
    b.lamp(x + fx * 0.16, y + fy * 0.16, 2.74, candela, 0xffe2b8, reach, panel, False, direction=(fx * 0.78, fy * 0.78, -0.62), angle=1.05, softness=0.75, battery=True, shadow=True)


def exit_(d, x, y, face):
    d.ceiling("exit_sign", x, y, CEILING, face, depth="big")


def lounge(b, down):
    d = cell(b, "lounge")
    W, E, S_, N = -2.97, 8.83, -3.72, 10.03
    # Television wall, sofas round a rug. The back of the long sofa is the edge of the way from the front doors to the pool.
    for y in (4.5, 5.7, 6.9):
        d.wall("slat_wall", W, y, R["right"], depth="big")
    d.wall("tv_wall", W + 0.036, 5.7, R["right"], 1.18, depth="big")
    c = d.put("modern_wooden_cabinet", W + 0.33, 5.7, R["right"], solid=(2.44, 0.52, 0.68), back=-0.26, label="tv cabinet")
    c.add("books_a", -0.8, -0.1, 0.68)
    c.add("speaker", 0.95, -0.05, 0.68)
    c.add("wine_bottles_01", 0.6, 0.0, 0.68, depth="small")
    c.add("standing_picture_frame_01", -0.3, 0.05, 0.68, turn=100, depth="small")
    d.put("rug", -0.5, 5.7, R["up"], scale=1.5, depth="big")
    s = d.put("sofa_long", 1.38, 5.7, R["left"], solid=(2.5, 0.92, 0.8), label="lounge sofa", health=1500, tint="#59626a")
    s.add("scatter_cushion", -0.85, 0.36, 0.44, turn=-14, rx=-22, tint="#b8862f")
    s.add("blanket_sofa", 0.35, 0.0, 0.0, turn=3, tint="#8a4a34")
    t = d.put("modern_coffee_table_01", -0.62, 5.75, 0.0, solid=(0.6, 1.2, 0.39), back=-0.6, label="lounge low table")
    t.add("mug", -0.12, 0.2, 0.392, tint="#c7b070", depth="small")
    t.add("books_pile", 0.05, -0.32, 0.392, turn=20)
    t.add("bowl_popcorn", 0.06, 0.34, 0.392, depth="small")
    d.put("mid_century_lounge_chair", -1.0, 3.75, R["up"] + 0.35, solid=(0.9, 0.95, 0.6), back=-0.5, loose=True, depth="big")
    d.put("mid_century_lounge_chair", -0.35, 7.65, R["down"] + 0.5, z=0.44, rx=-96, depth="big")  # went over
    d.put("side_table_01", -2.35, 3.75, 0.2)
    d.put("pachira_aquatica_01", -2.35, 8.05, 0.4, depth="big", scale=1.15)
    d.put("bowl_popcorn", 0.1, 7.05, 1.0, z=0.09, rx=140, depth="small")
    # The tree, and what the residents left under it
    d.put("tree_small", -1.75, 9.05, 0.6, scale=1.95, depth="big")
    for n, x, y, a in (("gift_a", -1.0, 8.85, 0.3), ("gift_b", -1.25, 8.35, 1.2), ("gift_c", -2.3, 8.7, 0.1), ("gift_b", 0.45, 8.6, 2.3)):
        d.put(n, x, y, a)
    # Reception: stone and walnut, the name in brass on slats behind it
    k = d.put("reception_desk", 7.0, 8.45, R["left"], solid=(2.6, 0.75, 1.07), label="reception", health=1600)
    k.add("monitor_off", -0.55, 0.12, 0.735, turn=170)
    k.add("keyboard", -0.55, 0.05, 0.735, turn=184, depth="small")
    k.add("mug", 0.15, 0.2, 0.735, tint="#28464a", depth="small")
    k.add("mail_pile", 0.75, 0.24, 0.735, turn=20)
    k.add("binder_notebook", 0.35, 0.56, 1.07, turn=14)
    k.add("potted_plant_04", 1.1, 0.55, 1.07)
    k.add("clipboard", -0.9, 0.56, 1.07, turn=-24)
    k.add("stationery_supplies", -0.2, 0.55, 1.07, turn=8, depth="small")
    k.add("garland", 0.0, 0.672, 1.05, scale=1.15)
    for y in (7.85, 9.05):
        d.wall("slat_wall", E, y, R["left"], depth="big")
    d.wall("logo_letters", E - 0.034, 8.45, R["left"], depth="big")
    q = d.put("tv_bench", E - 0.04, 8.45, R["left"], solid=(1.9, 0.44, 0.41), label="reception shelf")
    q.add("books_b", -0.6, 0.03, 0.41)
    q.add("paper_roll", 0.2, 0.1, -0.1, depth="small")
    q.add("parcel_small", 0.6, 0.2, 0.41, turn=15)
    d.put("chair_task", 7.75, 7.55, 2.2, z=0.3, rx=84, depth="big")
    d.put("papers_floor", 5.75, 7.75, 0.6, scale=1.15)
    # Flats to let, on the long wall between the two doors
    for i, (n, y) in enumerate((("framed_plan_a", 1.15), ("framed_plan_b", 1.95), ("framed_plan_c", 2.75))):
        d.wall(n, E, y, R["left"], 0.0, depth="big", **(dict(ry=0) if i != 1 else dict(ry=-7)))
    d.wall("framed_map", E, 4.05, R["left"], 0.05, depth="big")
    d.wall("brochure_rack", E, 4.98 - 0.0, R["left"], depth="big")
    d.wall("arrow_stuck", E, 3.35, R["left"], 1.95, depth="big")
    p = d.put("shoe_bench", E, 2.9, R["left"], solid=(1.0, 0.34, 0.44), loose=True, depth="big")
    p.add("bag_paper", 0.3, 0.05, 0.44)
    # A table for laptops with the only lamp that still burns: mission 1 has its light at (4.97, 3.54, 1.3)
    dx, dy = settle(b, (4.4, 3.05), (5.6, 3.85), 0.2)
    t = d.put("dining_table", 5.0 + dx, 3.05 + dy, R["up"], solid=(1.2, 0.8, 0.75), label="lounge table", scale=1.0)
    t.add("lantern_led", -0.03, 0.48, 0.75, depth="big")
    t.add("laptop", 0.33, 0.35, 0.75, turn=20)
    t.add("mug", -0.36, 0.5, 0.75, tint="#a9654a", depth="small")
    t.add("clipboard", -0.35, 0.2, 0.75, turn=33, depth="small")
    b.lamp(4.97 + dx, 3.54 + dy, 1.02, 34, 0xffc98a, 7, "lounge table", False, battery=True, shadow=True)
    d.put("dining_chair_02", 5.15, 4.25, R["down"] + 0.25)
    d.put("dining_chair_02", 4.05, 3.55, R["right"] + 0.5, z=0.22, rx=88)
    d.put("dining_chair_02", 6.1, 3.35, R["left"] + 0.1)
    # Corners by the pool windows
    d.put("modern_arm_chair_01", 7.95, -2.95, R["left"] - 0.6, solid=(0.8, 0.9, 0.6), back=-0.45, loose=True, depth="big")
    d.put("side_table_01", 7.1, -3.35, 0.0)
    d.put("potted_plant_01", 8.35, -0.0, 0.8, depth="big")
    d.put("modern_arm_chair_01", -0.6, -3.0, R["up"] - 0.5, solid=(0.8, 0.9, 0.6), back=-0.45, loose=True, depth="big")
    d.put("Ottoman_01", 0.35, -2.55, 0.4, z=0.31, rx=90, depth="big")
    # The short wall beside the gym
    d.wall("notice_board", W, 1.35, R["right"], depth="big")
    d.wall("wall_clock", 3.75, S_, R["up"], 2.55, scale=1.4)
    d.wall("hanging_picture_frame_01", 5.5, S_, R["up"], 1.25)
    d.wall("hanging_picture_frame_02", 1.95, S_, R["up"], 1.45)
    d.wall("hanging_picture_frame_03", 1.72, N, R["down"], 1.4, scale=1.4)
    d.wall("switch", 4.6, N, R["down"])
    for x, torn in ((0.29, False), (6.11, True), (9.02 - 1.2, None)):
        if torn is not None:
            drapes(d, x, N, R["down"], "#6f3a30", torn=torn)
    drapes(d, 0.21, S_, R["up"], "#6f3a30")
    drapes(d, 7.29, S_, R["up"], "#6f3a30")
    for x in (0.29, 6.11):
        d.wall("garland", x, N, R["down"], 3.12, depth="big", scale=1.1)
    d.wall("wreath", 3.21, N, R["down"], 1.32)
    d.put("easel_sign", 0.75, 7.75, 0.5, z=0.24, rx=80, depth="big")
    d.put("umbrella", 1.15, 9.6, 2.0, tint="#28464a")
    # The broken front to the pool
    for x in (0.21, 7.29):
        d.wall("glass_jag", x, S_ - 0.1, R["up"], 0.75, depth="big")
        d.put("glass_floor", x, S_ + 0.1, 0.0)
    d.put("glass_floor", 3.75, S_ + 0.1, 0.0, depth="home")
    d.put("glass_few", 5.6, -2.2, 0.4)
    d.put("glass_few", 0.4, -1.4, 2.0)
    d.put("leaves", 1.9, -3.2, 0.3)
    d.put("leaves", 3.3, -2.0, 2.0)
    for x, y in ((-0.6, 1.0), (6.6, 5.0), (2.2, 8.6)):
        d.ceiling("sprinkler", x, y, CEILING, depth="small")
    d.ceiling("smoke_alarm", 2.4, 2.0, CEILING)
    for x, y in ((3.75, -3.2), (3.21, 9.4), (8.35, 6.15)):
        exit_(d, x, y, R["left"] if x > 8 else 0.0)
    battery(b, d, 7.55, N, R["down"], 13, 990)
    battery(b, d, W, 2.9, R["right"], 10, 600)
    # Cover against the pool door, open behind: a sofa on its back
    dx, dy = settle(b, (0.625, -1.45), (2.575, -0.67))
    d.put("sofa_02", 1.6 + dx, -1.45 + dy, R["down"], z=0.45, rx=90, scale=1.1, solid=(1.95, 0.78, 0.9), back=-0.78, label="lounge cover", health=1500, tint="#6a4a38", depth="big")
    # On the lanes only what one walks over
    d.put("rug_round", 5.2, 0.7, 0.3, depth="big")
    d.put("entry_mat", 3.21, 9.2, 0.0, depth="big")
    d.put("entry_mat", 3.75, -2.75, 0.04, depth="big")
    d.wall("hanging_picture_frame_02", 8.1, N, R["down"], 1.5)
    # Beams, one piece to a ceiling slab
    for name, p in b.panels.items():
        if name.startswith("c3."):
            (x0, y0), (x1, y1) = b.spans[name]
            for y in (-1.6, 2.6, 6.8):
                if y0 <= y < y1 and x1 > W:
                    s = Skin()
                    a = max(x0, W) - x0
                    s.box((a, -0.09, -0.17), (x1 - x0, 0.09, 0.0), "walnut#5b4030", "t")
                    d.raw(s.save(), x0, y, CEILING, 0.0, name, depth="big")
    m = Prints(d, b.floor_at(2.6, -2.0, 0))
    m.add("mark_wet", 3.75, -3.0, 2.6, 1.7)
    m.add("mark_wet", 5.7, 7.6, 1.5, 1.1, 1.0)
    m.add("mark_dirt", 2.3, 3.0, 2.6, 7.0)
    m.add("mark_dirt", 6.2, -0.8, 5.0, 2.0)
    m.walk([(3.9, -3.2), (4.3, 0.6), (7.0, 5.4), (8.5, 6.1)])
    m.walk([(3.4, -3.2), (2.6, 1.0), (3.1, 9.2)])
    m.walk([(2.0, -2.6), (-2.6, -1.2)])
    m.done()


def hall(b, down):
    d = cell(b, "hall")
    S_, N, W = -6.89, 0.31, -15.2
    # Brick behind the bar
    for name, p in b.panels.items():
        if name.startswith("i.games."):
            c, w = p["centre"], p["size"][0] / 2
            x0, x1 = max(c.x - w, -11.7), min(c.x + w, -4.95)
            if x1 - x0 > 0.2 and p["obj"].turn == 0:
                s = Skin()
                y = p["size"][2] / 2 + 0.028
                try:
                    hole = p["obj"]["opening"]
                except (KeyError, TypeError):
                    hole = None
                if hole:
                    if hole[0] + c.x > x0 + 0.5:
                        x1 = min(x1, c.x + hole[0] - 0.08)
                    else:
                        x0 = max(x0, c.x + hole[2] + 0.08)
                pts = [(x0 - c.x, y, -c.z), (x1 - c.x, y, -c.z), (x1 - c.x, y, CEILING - 0.02 - c.z), (x0 - c.x, y, CEILING - 0.02 - c.z)]
                s.quad(pts, (0, 1, 0), "brick#8a5240", [(q[0] + c.x, q[2]) for q in pts], (0.6, 0.6, 1, 0.85))
                d.raw(s.save(), c.x, c.y, c.z, 0.0, name, depth="big")
    y = S_ + 0.03
    f = d.put("fridge_shut", -10.85, y, R["up"], solid=(0.82, 0.72, 1.75), loose=True, depth="big")
    for x in (-9.3, -7.2):
        k = d.put("kitchen_run", x, y, R["up"], solid=(2.1, 0.64, 0.92), label=f"bar {x}", depth="big")
        if x < -9:
            k.add("coffee_maker", -0.55, 0.1, 0.92)
            k.add("mugs_tree", -0.15, 0.2, 0.92)
        else:
            k.add("toaster", 0.6, 0.2, 0.92)
            k.add("croissant", -0.6, 0.35, 0.93, depth="small")
            k.add("plates_stack", -0.3, 0.25, 0.92)
    d.wall("menu_board", -5.55, y, R["up"], depth="big")
    i = d.put("bar_island", -8.4, -4.7, R["up"], solid=(3.4, 0.6, 1.02), label="bar island", health=1600, depth="big")
    i.add("bag_paper", 1.2, 0.3, 1.02, turn=20)
    i.add("mug", 0.4, 0.45, 1.02, tint="#c7b070", depth="small")
    i.add("mug", -0.2, 0.55, 1.02, tint="#28464a", depth="small")
    i.add("bottle_water", 0.75, 0.3, 1.02, depth="small")
    i.add("strawberry_chocolate_cake", -1.1, 0.35, 1.02)
    for x, a in ((-9.6, 0.1), (-8.75, -0.3), (-7.1, 0.2)):
        d.put("bar_chair_round_01", x, -3.55, R["down"] + a, depth="big")
    d.put("bar_chair_round_01", -7.7, -2.9, 0.9, z=0.24, rx=90, depth="big")
    d.put("mug_broken", -7.45, -3.4, 0.0, depth="small")
    for x in (-9.5, -8.4, -7.3):
        d.ceiling("pendant", x, -4.35, CEILING, depth="big")
    # Breakfast tables
    for x, y, a in ((-13.35, -4.3, 0.0), (-12.6, -1.55, 0.12)):
        t = d.put("dining_table", x, y, a, solid=(1.2, 0.8, 0.75), label=f"breakfast {y}")
        t.add("plate_3", -0.3, 0.3, 0.75, depth="small")
        t.add("glass", 0.1, 0.5, 0.75, depth="small")
        t.add("cereal_1", 0.35, 0.3, 0.75, turn=15)
        d.put("dining_chair_02", x - 0.25, y + 1.05, R["down"] + 0.2)
        d.put("dining_chair_02", x + 0.3, y - 0.25, R["up"] - 0.15)
    d.put("dining_chair_02", -11.35, -2.6, 0.5, z=0.22, rx=88)
    # The wall towards the gym: a drinks machine, prints in two sizes, coats
    d.put("vending", -14.55, N, R["down"], solid=(0.92, 0.78, 1.83), loose=True, depth="big")
    for x, n, z in ((-13.35, "framed_plants", 0.1), (-12.7, "framed_river", 0.12), (-12.0, "framed_space", 0.1), (-10.85, "poster_river", 1.3), (-10.2, "poster_concert", 1.3)):
        d.wall(n, x, N, R["down"], z, depth="big")
    d.wall("photos_wall", -9.2, N, R["down"], 1.8, depth="big")
    c = d.put("shoe_bench", -9.2, N, R["down"], solid=(1.0, 0.34, 0.44), loose=True, depth="big")
    c.add("backpack_slump", 0.1, 0.02, 0.44, tint="#7a4636")
    d.put("water_cooler", -7.95, N, R["down"], solid=(0.34, 0.34, 1.35), loose=True, depth="big")
    d.wall("extinguisher_box", -7.3, N, R["down"], depth="big")
    d.wall("fire_alarm", -4.45, N, R["down"], 1.4)
    d.put("potted_plant_01", -3.55, 0.1, 0.5, depth="big")
    for y_ in (-5.58, -2.69):
        drapes(d, W, y_, R["right"], "#b98b45")
    drapes(d, -1.72, -5.35, R["left"], "#b98b45")
    d.wall("garland", -9.5, S_ + 0.03, R["up"], 2.75, depth="big")
    d.wall("garland", -7.5, S_ + 0.03, R["up"], 2.75, depth="big")
    exit_(d, -12.55, -6.2, 0.0)
    exit_(d, -3.6, -1.6, R["left"])
    battery(b, d, -3.95, N, R["down"], 12, 720)
    for x in (-13.0, -5.0):
        d.ceiling("sprinkler", x, -2.0, CEILING, depth="small")
    m = Prints(d, b.floor_at(-6.0, -2.0, 0))
    m.add("mark_wet", -7.5, -3.2, 1.3, 1.0)
    m.add("mark_dirt", -8.0, -1.6, 9.0, 2.2)
    m.walk([(-3.0, -1.4), (-9.0, -1.9), (-12.5, -6.2)])
    m.done()


def games(b, down):
    d = cell(b, "games")
    N, W, S_ = -7.03, -15.21, -18.47
    p = d.put("pool_table", -8.6, -13.0, R["up"], solid=(2.5, 1.4, 0.84), label="billiards", health=1800, depth="big")
    d.put("rug", -8.6, -12.3, R["left"], scale=1.9, depth="big")
    for x, y in ((-6.6, -11.0), (-10.4, -14.4), (-6.1, -11.3)):
        d.put("ball_loose", x, y, 0.0, depth="small")
    d.put("cue", -6.3, -10.6, 0.7)
    d.wall("cue_rack", -8.6, N, R["down"], depth="big")
    for x in (-10.95, -10.2):
        d.put("arcade", x, N, R["down"] + (0.04 if x > -10.5 else 0), solid=(0.68, 0.8, 1.75), loose=True, depth="big")
    d.wall("dartboard", -6.6, N, R["down"], 1.5, depth="big")
    d.wall("framed_space", -5.75, N, R["down"], 0.1, depth="big")
    d.wall("framed_river", -7.55, N, R["down"], 0.15, depth="big")
    t = d.put("ping_pong", -5.4, -17.1, R["up"], solid=(2.74, 1.52, 0.76), label="table tennis", depth="big")
    s = d.put("sofa_03", W + 0.52, -15.7, R["right"], solid=(2.7, 0.92, 0.7), back=-0.46, label="games sofa", tint="#6a4a38", depth="big")
    s.add("throw_pillows_01", 0.6, 0.0, 0.42)
    t = d.put("modern_coffee_table_01", -13.1, -15.7, 0.0, solid=(0.6, 1.2, 0.39), back=-0.6, label="games low table")
    t.add("chess_set", 0.0, 0.1, 0.392)
    t.add("can_2", 0.15, -0.4, 0.392, depth="small")
    t.add("pizza_box", 0.0, -0.32, 0.392, turn=12)
    d.put("beanbag", -12.6, -17.6, 0.6, tint="#8a4a34", depth="big")
    d.put("beanbag", -11.4, -17.9, -0.4, tint="#59626a", depth="big")
    for i, (x, y) in enumerate(((-3.3, -9.2), (-13.6, -11.7))):
        d.put("table_round", x, y, 0.0, depth="big")
        d.raw("can_1", x + 0.1, y + 0.1, 1.062, 0.4, d.b.props[-1][9], depth="small")
        d.raw("bottle_beer", x - 0.12, y, 1.062, 1.4, d.b.props[-1][9], depth="small")
        for a in (0.4, 2.6):
            d.put("metal_stool_01", x + 0.62 * math.cos(a + i), y + 0.62 * math.sin(a + i), a)
    d.put("metal_stool_01", -4.6, -10.3, 1.0, z=0.18, rx=90, depth="big")
    for x in (-13.62, -10.14, -6.66, -3.18):
        drapes(d, x, S_, R["up"], "#8a7440")
    for y in (-17.17, -14.27, -11.38):
        drapes(d, W, y, R["right"], "#8a7440")
    d.put("potted_plant_02", -2.2, -17.8, 0.4, depth="big")
    d.wall("bulb_string", -12.0, N, R["down"], 2.95, depth="big")
    d.wall("bulb_string", -10.0, N, R["down"], 2.95, depth="big")
    d.wall("bulb_string", -8.0, N, R["down"], 2.95, depth="big")
    d.wall("bulb_string", -6.0, N, R["down"], 2.95, depth="big")
    d.put("papers_floor", -12.4, -9.4, 1.0, scale=0.8)
    d.put("leaves", -14.6, -8.5, 0.2)
    exit_(d, -2.2, -13.92, R["left"])
    exit_(d, -14.5, -8.48, R["left"])
    battery(b, d, -12.55 + 1.25, N, R["down"], 13, 780)
    m = Prints(d, b.floor_at(-10.0, -9.6, 0))
    m.add("mark_dirt", -8.0, -8.9, 12.0, 1.8)
    m.walk([(-14.6, -8.5), (-10.0, -9.0), (-2.4, -13.4)])
    m.done()


def gym(b, down):
    d = cell(b, "gym")
    N, W, S_, E = 9.94, -15.24, 0.45, -3.11
    for i in range(4):
        d.put("treadmill", -13.7 + i * 1.45, N - 0.12, R["down"], solid=(0.85, 1.9, 0.4), label=f"treadmill {i}", depth="big")
    for i, x in enumerate((-12.7, -9.9)):
        d.put("weight_bench", x, 2.2, 0.04 * i, solid=(1.1, 1.5, 0.5), label=f"bench {i}", depth="big")
    d.put("dumbbell_rack", -7.4, S_ + 0.02, R["up"], solid=(2.2, 0.45, 0.95), loose=True, depth="big")
    # Mirrors behind the weights
    for x in (-13.7, -12.2, -10.7, -9.2, -7.7):
        s = Skin()
        s.box((-0.735, 0, 0), (0.735, 0.012, 1.9), "enamel#8d999b&0.95", "s")
        d.wall(s.save(), x, S_, R["up"], 0.42, depth="big")
    d.wall("gym_rules", E, 7.2, R["left"], depth="big")
    d.wall("poster_lift", E, 5.6, R["left"], 1.35, depth="big", scale=1.2)
    d.wall("whiteboard", E, 8.6, R["left"], depth="big")
    d.put("shoe_bench", E, 4.6, R["left"], solid=(1.0, 0.34, 0.44), loose=True, depth="big").add("towel_dropped", 0.1, 0.1, 0.44, tint="#c9c2b0")
    d.put("gym_ball", -4.0, 8.9, 0.0, depth="big")
    d.put("gym_ball", -6.6, 6.0, 0.0, depth="big", tint=None, scale=0.85)
    d.put("gym_mats", -8.35, 13.5, R["down"], depth="big")
    for x, y, a in ((-6.9, 11.9, 0.0), (-5.6, 11.8, 0.05), (-3.6, 11.6, 0.7)):
        d.put("gym_mat_flat", x, y, a)
    d.put("dumbbells", -10.9, 4.9, 0.6)
    d.put("bottle_water", -11.6, 4.1, 0.0, depth="small")
    d.put("towel_dropped", -8.6, 4.4, 1.0, tint="#a86f52")
    d.put("water_cooler", E, 9.55, R["left"], solid=(0.34, 0.34, 1.35), loose=True, depth="big")
    d.wall("wall_clock", E, 6.4, R["left"], 2.4, scale=1.4)
    exit_(d, -5.65, 1.2, 0.0)
    battery(b, d, E, 3.95, R["left"], 13, 780)


def computer(b, down):
    d = cell(b, "computer")
    N, S_, W, E = 1.01, -7.87, 8.97, 17.34
    for i, x in enumerate((10.6, 12.35, 14.1, 15.85)):
        t = d.put("desk_oak", x, S_ + 0.04, R["up"], solid=(1.25, 0.64, 0.75), label=f"pc {i}", scale=1.0)
        t.add("monitor_off" if i != 2 else "monitor_cad", 0.0 if i != 1 else 0.1, 0.12, 0.75, turn=(0, 14, -6, 4)[i])
        t.add("keyboard", 0.0, 0.42, 0.75, turn=(0, 9, 0, -12)[i], depth="small")
        if i % 2:
            t.add("office_notepads", 0.0, 0.3, 0.75, scale=0.35, depth="small")
            t.add("mug", 0.45, 0.4, 0.75, tint="#c7b070", depth="small")
    for x, y, a, over in ((10.5, -6.6, 0.3, 0), (12.6, -6.4, -0.5, 0), (14.9, -5.6, 1.9, 1), (15.9, -6.55, 0.1, 0)):
        d.put("chair_task", x, y, R["down"] + a, z=0.3 if over else 0.0, rx=84 if over else 0, depth="big")
    # Cover against the east door: a table on its side
    dx, dy = settle(b, (13.2, -2.94), (14.06, -1.56))
    d.put("dining_table", 13.2 + dx, -2.25 + dy, R["left"], rx=90, scale=1.15, solid=(1.38, 0.86, 0.92), back=-0.86, label="computer cover", health=900, depth="big")
    t = d.put("metal_office_desk", 12.9, -4.1, R["up"], solid=(2.0, 0.94, 0.79), back=-0.47, label="study table", health=1500, depth="big")
    t.add("classic_laptop", -0.5, 0.0, 0.79, turn=20, scale=0.7)
    t.add("books_pile", 0.55, 0.0, 0.79, turn=30)
    t.add("exam", 0.1, 0.1, 0.792, rx=90, turn=12)
    d.put("copier", E, -5.35, R["left"], solid=(0.62, 0.62, 1.1), loose=True, depth="big")
    d.put("papers_floor", 15.9, -5.2, 0.3, scale=0.85)
    d.put("cardboard_box_01", E - 0.35, -6.2, 0.2)
    d.wall("whiteboard", 10.7, N, R["down"], depth="big")
    d.put("shelf_books", 12.1, N, R["down"], solid=(0.8, 0.28, 1.8), loose=True, depth="big")
    d.put("shelf_books", 12.95, N, R["down"], solid=(0.8, 0.28, 1.8), loose=True, depth="big")
    d.put("potted_plant_02", 16.7, 0.55, 0.4, depth="big")
    d.wall("poster_space", E, -2.08, R["left"], 1.4, depth="big")
    d.wall("framed_plants", W, -2.75, R["right"], 0.1, depth="big")
    for x in (10.45, 13.25, 16.05):
        drapes(d, x, S_, R["up"], "#8d9ba0", torn=x > 16)
    d.put("glass_few", 16.6, -0.9, 1.6)
    exit_(d, 16.6, -0.6, R["left"])
    battery(b, d, 14.75 - 1.15, N, R["down"], 11, 720)
    m = Prints(d, b.floor_at(13.0, -2.0, 0))
    m.walk([(16.8, -0.7), (9.4, -1.1)])
    m.walk([(16.6, -3.4), (14.8, 0.6)])
    m.done()


def office(b, down):
    d = cell(b, "office")
    W, E, S_ = 8.97, 13.15, 1.15
    d.put("rug", 11.1, 9.9, R["up"], scale=1.2, depth="big")
    t = d.put("metal_office_desk", 11.2, 9.3, R["down"], solid=(2.0, 0.94, 0.79), back=-0.47, label="office desk", health=1500, depth="big")
    t.add("monitor_off", 0.4, -0.15, 0.79, turn=196)
    t.add("keyboard", 0.35, -0.38, 0.79, turn=180, depth="small")
    t.add("desk_lamp_arm_01", -0.8, 0.0, 0.79, turn=70, scale=0.8)
    t.add("mail_pile", -0.3, 0.1, 0.79, turn=33)
    t.add("binder_notebook", -0.1, -0.2, 0.79, turn=12)
    t.add("mug", 0.85, 0.1, 0.79, tint="#7d2a2a", depth="small")
    d.put("chair_task", 11.5, 10.6, R["down"] + 0.7, depth="big")
    d.put("dining_chair_02", 10.55, 8.25, R["up"] + 0.2)
    d.put("dining_chair_02", 12.4, 8.35, 0.9, z=0.22, rx=88)
    d.put("drawer_cabinet", E - 0.25, 11.0, R["left"], solid=(1.14, 0.48, 1.88), back=-0.24, loose=True, depth="big")
    d.put("shelf_books", E, 12.2, R["left"], solid=(0.8, 0.28, 1.8), loose=True, depth="big")
    d.put("potted_plant_01", 11.1, 12.9, 0.3, depth="big")
    d.wall("key_cabinet", E, 9.2, R["left"], depth="big")
    d.wall("framed_award", W, 8.0, R["right"], depth="big")
    d.wall("framed_award", W, 8.45, R["right"], -0.12, depth="big")
    d.wall("framed_map", W, 9.3, R["right"], 0.05, depth="big")
    # South half: where clients sit, and the caretaker's shelf
    d.put("sofa_02", W + 0.46, 3.0, R["right"], solid=(1.8, 0.82, 0.65), back=-0.41, label="office sofa", tint="#6a5a48", depth="big")
    d.wall("hanging_picture_frame_02", W, 3.0, R["right"], 1.5, depth="big")
    s = d.put("steel_frame_shelves_01", 11.0, S_ + 0.27, R["up"], solid=(1.1, 0.5, 2.1), back=-0.25, loose=True, depth="big")
    s.add("cardboard_box_01", 0.28, 0.0, 0.12)
    s.add("binder_notebook", -0.2, 0.0, 1.12)
    d.put("metal_toolbox", 12.1, 1.75, 0.5)
    d.put("papers_floor", 10.4, 7.75, 2.0)
    d.put("exam", 12.2, 6.9, 1.0, rx=90, z=0.012, depth="small")
    d.wall("notice_single", W, 7.2, R["right"], depth="big")
    drapes(d, 12.12, 13.41, R["down"], "#6d5a48")
    drapes(d, 10.62, 11.86, R["right"], "#6d5a48", torn=True)
    exit_(d, 9.45, 6.15, R["left"])
    battery(b, d, E, 5.85, R["left"], 11, 720)
    m = Prints(d, b.floor_at(10.5, 6.0, 0))
    m.walk([(9.3, 6.1), (12.9, 6.9)])
    m.done()


def mail(b, down):
    d = cell(b, "mail")
    W, E, N, S_ = 13.29, 20.23, 13.41, 1.15
    for i in range(4):
        y = 8.65 + i * 1.25
        d.put("parcel_lockers", W + 0.012, y, R["right"], solid=(1.24, 0.40, 1.72), loose=True, depth="big")
        d.wall("mailboxes", W + 0.012, y, R["right"], depth="big")
    for x in (15.42, 18.72 - 0.2):
        s = d.put("steel_frame_shelves_01", x + 1.65 if x < 16 else E - 0.8, N - 0.28, R["down"], solid=(1.1, 0.5, 2.1), back=-0.25, loose=True, depth="big")
        for j, h in enumerate((0.12, 0.62, 1.12, 1.62)):
            s.add("parcel_big", -0.22, 0.0, h, turn=j * 7 - 8)
            s.add("parcel_small", 0.22, 0.03, h, turn=20 - j * 11)
            if j % 2:
                s.add("parcel_small", 0.2, 0.0, h + 0.13, turn=j * 9)
    t = d.put("sorting_table", 17.3, 9.9, R["up"], solid=(1.8, 0.8, 0.9), label="sorting table", health=1200, depth="big")
    t.add("parcel_big", -0.5, 0.35, 0.90, turn=12)
    t.add("parcel_small", 0.05, 0.4, 0.90, turn=-20)
    t.add("clipboard", 0.4, 0.3, 0.90, turn=16)
    t.add("mail_pile", 0.62, 0.45, 0.90, turn=40)
    t.add("cardboard_box_01", 0.1, 0.4, 0.24, turn=8)
    d.put("hand_truck", 19.3, 11.4, R["left"] + 0.3, depth="big")
    d.put("parcel_big", 18.8, 11.35, 0.3, depth="big")
    d.put("parcel_big", 18.8, 11.35, 0.5, z=0.36, depth="big")
    for x, y, a, z, rx in ((15.4, 7.1, 0.4, 0.0, 0), (15.9, 6.6, 1.4, 0.0, 0), (16.5, 8.2, 2.0, 0.2, 90), (18.4, 5.0, 0.2, 0.0, 0), (18.9, 5.2, 0.9, 0.0, 0), (18.6, 5.1, 0.5, 0.36, 0)):
        d.put("parcel_big" if a < 1.5 else "parcel_small", x, y, a, z=z, rx=rx, depth="big") if x > 16 or x < 16 and y > 7.5 else None
    for x, y in ((14.4, 9.4), (15.1, 10.8), (14.7, 12.0)):
        d.put("mail_pile", x, y, x * 3, z=0.008)
    d.put("papers_floor", 14.9, 9.9, 0.4, scale=0.8)
    d.wall("notice_board", W + 0.0, 5.05, R["right"], depth="big")
    d.put("WetFloorSign_01", 18.7, 8.1, 0.5)
    d.put("umbrella", 19.6, 7.6, 1.0, tint="#7a2f35")
    for y in (5.47, 11.93):
        drapes(d, E, y, R["left"], "#3e5468")
    exit_(d, 19.5, 8.7, R["left"])
    battery(b, d, 14.75 + 1.3, S_, R["up"], 13, 720)
    m = Prints(d, b.floor_at(16.0, 8.0, 0))
    m.add("mark_wet", 19.0, 8.6, 1.6, 1.4)
    m.walk([(19.4, 8.6), (14.0, 7.0)])
    m.done()


def settle(b, lo, hi, reach=0.3):
    """The smallest shift of a solid piece after which no step of the soldiers' path grid grazes it. Grazing steps are what they hang on."""
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2)
    X, _, Z = b.world(*c, 0)
    bx, bz, w, h = math.floor(X), math.floor(Z), (hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2
    pts = {(i, j): b.local(bx + i / 20 + 0.5, bz + j / 20 + 0.5) for i in range(-80, 81) for j in range(-80, 81) if i % 20 == 0 or j % 20 == 0}

    def grazes(dx, dy):
        gap = lambda i, j: max(abs(pts[i, j][0] - c[0] - dx) - w, abs(pts[i, j][1] - c[1] - dy) - h)
        n = 0
        for i in range(-80, 80, 20):
            for j in range(-80, 80, 20):
                for u, v in ((1, 0), (0, 1)):
                    if gap(i, j) < 0.32 or gap(i + 20 * u, j + 20 * v) < 0.32 or gap(i + 10 * u, j + 10 * v) < 0.25:
                        continue
                    n += min(gap(i + k * u, j + k * v) for k in range(21)) < 0.30
        return n
    steps = [k * 0.05 for k in range(-round(reach / 0.05), round(reach / 0.05) + 1)]
    best = min(((grazes(dx, dy) * 10 + math.hypot(dx, dy), dx, dy) for dx in steps for dy in steps))
    if best[0] >= 10:
        print(f"soldiers may hang on the piece at {c[0]:.1f},{c[1]:.1f}")
    return best[1], best[2]


def build(b):
    linings(b)
    floors(b)
    ceilings(b)
    for f in (lounge, hall, games, gym, computer, office, mail):
        f(b, None)
