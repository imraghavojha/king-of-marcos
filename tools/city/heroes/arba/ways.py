"""The ways out of a block: corridors, stair halls, galleries, and in building 2 the laundry and the shut steel door beside the north passage."""
import math
import random

from dress import Dress
from skins import Look, WallMarks, lay, line_walls

R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}
CLEAR = 2.85


# Every floor has its colour: lower wall, carpet, its border, the doors. The roommates live on the third, in teal.
FLOORS = [("#8c6a3c", "#5b5348", "#3f3a33", "#5a4a38"), ("#7a4436", "#57494a", "#3c3233", "#5c3a34"), ("#3d5f66", "#4a5257", "#31383c", "#3c4e55"), ("#66704a", "#51544a", "#393c34", "#4c5440")]
DOORS = ("flat_six", "flat_two", "flat_plain", "flat_slats", "flat_forced")
DECOR = ("wreath", "dec_wrapped", "dec_garland", "dec_flakes", "dec_board", "dec_menus", "dec_tape", "dec_stickers", "dec_socks", "dec_notice", "dec_photos", "dec_pennant", "dec_hanger", "dec_chain", "dec_poster", "dec_wreath_dead", "dec_ribbon", None, None)


# What hangs in the ways, with the height its lower edge needs. Dealt like the doors: nothing twice on a floor until all have hung once.
PICTURES = [("framed_river", 0.12), ("framed_space", 0.12), ("framed_plants", 0.12), ("hanging_picture_frame_01", 1.25), ("hanging_picture_frame_02", 1.45), ("hanging_picture_frame_03", 1.4), ("framed_plan_a", 0.05), ("framed_plan_c", 0.05), ("framed_map", 0.1),
            ("poster_river", 1.25), ("poster_plants", 1.2), ("poster_concert", 1.2), ("poster_film", 1.2), ("photos_wall", 1.75), ("poster_circuit", 1.2), ("poster_games", 1.2)]


class Deal:
    """Hands out pictures without repeats, in an order of its own for every floor of every block."""

    def __init__(self, b, s, what=""):
        self.r, self.left = random.Random(f"{b.info['slug']}{s}{what}pictures"), []

    def hang(self, d, x, y, face, **kw):
        if not self.left:
            self.left = [p for p in PICTURES if p[0] != "poster_games"]
            self.r.shuffle(self.left)
        name, z = self.left.pop()
        return d.wall(name, x, y, face, z, **kw)


def colours(b, s):
    """Each block begins with another colour, so that no two ground floors look alike. Building 2 keeps teal for the third floor."""
    return FLOORS[(s + {"arba": 0, "arba-one": 1, "arba-three": 2, "arba-four": 3}[b.info["slug"]]) % 4]


def spaces(b):
    """The corridors and stair halls of one floor as rectangles."""
    out = {}
    for w, q in (("n", -1), ("s", 1)):
        ends = [-abs(b.face(0, q * 9.6, 0, -1)) + 0.13, abs(b.face(0, q * 9.6, 0, 1)) - 0.13]
        y = sorted((q * (b.cor[q] - 0.075), q * 8.46))
        out[w] = (ends[0], y[0], ends[1], y[1])
    for w, q in (("w", -1), ("e", 1)):
        x = sorted((q * (b.cross[q] - 0.075), q * 9.45))
        out[w] = (x[0], -8.46, x[1], 8.46)
    for k, (at, f) in b.hall_frames.items():
        p, q = at(0.09, 0.075), at(f["W"] - 0.09, f["depth"])
        out[f"stairs{k}"] = (min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]))
    return out


def battery(b, d, x, y, face, candela=420, reach=9, **more):
    """An emergency light: the only one that stays once the power is gone."""
    d.wall("emergency_light", x, y, face, -0.05, depth="big")
    fx, fy = -math.sin(face), math.cos(face)
    b.lamp(x + fx * 0.16, y + fy * 0.16, d.z + 2.66, candela, 0xffe2b8, reach, d.b.props[-1][9], False, direction=(fx * 0.7, fy * 0.7, -0.72), angle=1.1, softness=0.75, battery=True, shadow=True, **more)


def dress_ways(b):
    """Linings, floors, ceilings and wear of all corridors and stair halls."""
    from marks import Marks
    area = spaces(b)
    looks = {}

    def find(s, x, y):
        w = next((n for n, (x0, y0, x1, y1) in area.items() if x0 - 0.1 <= x <= x1 + 0.1 and y0 - 0.1 <= y <= y1 + 0.1), None)
        if not w or s >= b.levels:
            return None
        if (s, w) not in looks:
            tone = colours(b, s)
            if w.startswith("stairs"):
                looks[s, w] = Look((s, w), Dress(b, f"stairs {w[6:]}.{s}", s).room(near=0.6), "wallpaint#b9b3a5", f"enamel{tone[0]}", 1.15, "flat#d9d2c0", "flat#3a3a38", None)
            else:
                looks[s, w] = Look((s, w), Dress(b, f"corridor {s} {w}", s).room(False, near=0.75, court=True), "wallpaint#cdc5b4", f"boards{tone[0]}", 0.98, "enamel#dcd7ca", "enamel#dcd7ca", "enamel#dcd7ca")
        return looks[s, w]
    line_walls(b, find, CLEAR, ("h", "e", "r", "y", "p", "s", "w"))
    slabs = lambda s: [tuple(r[1:6]) for r in b.rects if r[0] == s]
    for s in range(b.levels):
        r = random.Random(f"{b.info['slug']}{s}wear")
        tone = colours(b, s)
        for w in "nsew":
            d = Dress(b, f"corridor {s} {w}", s).room(False, near=0.75, court=True)
            box = area[w]
            lay(d, [box], slabs(s), s * 3.25 + 0.006, f"carpet{tone[1]}", (f"carpet{tone[2]}", 0.24))
            lay(d, [box], slabs(s + 1), s * 3.25 + CLEAR - 0.006, "acoustic#c9c5b8", down=True)
            # Where everybody walks, and what they brought in
            on = b.floor_at((box[0] + box[2]) / 2 + 0.3, (box[1] + box[3]) / 2, s)
            k = Marks(d, on)
            k.b = type("Flat", (), {"ground": staticmethod(lambda x, y, z=s * 3.25: z)})()
            along = box[2] - box[0] > box[3] - box[1]
            mx, my, L = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, max(box[2] - box[0], box[3] - box[1])
            for i in range(int(L / 4.2)):
                t = -L / 2 + 2.4 + i * 4.2 + r.uniform(-.6, .6)
                x, y = (mx + t, my + r.uniform(-.15, .15)) if along else (mx + r.uniform(-.1, .1), my + t)
                k.add("mark_dirt", x, y, 5.4 if along else 1.3, 1.3 if along else 5.4, 0.0, r.random() < 0.5, lift=0.0095)
                if r.random() < 0.3:
                    k.add(f"mark_oil_{r.randrange(3)}", x + r.uniform(-.5, .5), y + r.uniform(-.4, .4), 0.3, 0.34, r.uniform(0, 6), lift=0.0099)
            k.done("home")
        # Walls: scuffs where furniture goes along, prints where people lean, grease at the corners
        for w in ("n", "s", "e", "w", "stairs0", "stairs1"):
            d = looks[s, w].d if (s, w) in looks else None
            if not d:
                continue
            m = WallMarks(d)
            for name, side in sorted(b.lined):
                p = b.panels[name]
                if p["storey"] != s or p["kind"] == "wall" and name[0] != "y":
                    continue
                t, c, T, W = p["obj"].turn, p["centre"], p["size"][2] / 2 + 0.12, p["size"][0] / 2
                look = find(s, c.x - math.sin(t) * side * T, c.y + math.cos(t) * side * T)
                if not look or look.key != (s, w) or W < 0.6:
                    continue
                hole = p["obj"].get("opening")
                free = lambda u, half: abs(u) + half < W - 0.03 and not (hole and hole[0] - 0.12 - half < u < hole[2] + 0.12 + half)
                for card, chance, z, ww, hh in (("mark_scuff", 0.75, (0.35, 0.85), 1.05, 0.36), ("mark_scuff", 0.4, (1.05, 1.35), 0.8, 0.28), ("mark_shoe", 0.22, (0.28, 0.5), 0.12, 0.27), ("mark_hands", 0.25, (1.05, 1.4), 0.5, 0.42)):
                    u = r.uniform(-W, W)
                    if r.random() < chance and free(u, ww / 2):
                        m.add(name, side, card, u, r.uniform(*z), ww * r.uniform(0.8, 1.1), hh, r.random() < 0.5)
                # Eight winters: a grey band over the rail where shoulders and bags go along, dust under the cornice, faint clouds in the paint
                rail = 1.15 if w.startswith("stairs") else 0.98
                parts = [(-W + 0.03, W - 0.03)] if not hole else [(-W + 0.03, hole[0] - 0.13), (hole[2] + 0.13, W - 0.03)]
                for a, e in parts:
                    if e - a < 0.5:
                        continue
                    m.add(name, side, "mark_edge_wall", (a + e) / 2, rail + 0.075 + 0.17, e - a, 0.34, r.random() < 0.5)
                    m.add(name, side, "mark_edge_wall", (a + e) / 2, CLEAR - 0.09 - 0.10, e - a, -0.20, r.random() < 0.5)
                    # Building 3, where the run comes through, has it worse
                    for _ in range(int((e - a) / 1.7) + (2 if b.info["slug"] == "arba-three" else 1)):
                        ww = min(e - a, r.uniform(1.3, 2.1))
                        m.add(name, side, "mark_dirt_wall", r.uniform(a + ww / 2, e - ww / 2), r.uniform(1.6, 2.0), ww, r.uniform(1.0, 1.4), r.random() < 0.5)
                if hole and hole[1] + c.z < s * 3.25 + 0.3 and hole[2] - hole[0] < 1.3:
                    # Hands on the frame side of the lock, a dent where furniture turned the corner
                    q = hole[2] + 0.26 if r.random() < 0.5 else hole[0] - 0.26
                    if abs(q) < W - 0.15:
                        m.add(name, side, "mark_hands", q, 1.08, 0.34, 0.5)
                        if r.random() < 0.4:
                            m.add(name, side, "mark_dent", q + 0.02, 0.92, 0.1, 0.1)
            m.done()
        leaking(b, s, r)
        # Seats under two windows of the court
        for side, i in ((-1, (s * 2) % 5), (1, (s * 2 + 3) % 5)):
            d = Dress(b, f"corridor {s} {'n' if side < 0 else 's'}", s).room(False, near=0.75, court=True)
            x, y, face = -7.64 + 3.82 * i, side * 8.45, R["down"] if side < 0 else R["up"]
            q = d.put("window_seat", x, y, face, depth="big")
            q.add("scatter_cushion", -0.45, 0.02, 0.43, turn=8, rx=-14, tint=("#b8862f", "#7c3530", "#2f6a70", "#8a8a5a")[(s + i) % 4])
            q.add(("books_pile", "pot_dead", "mug", "folded_stack")[(s + i) % 4], 0.38, 0.1, 0.42, turn=20)
        # Two battery lights a floor in the corridors, one in each stair hall
        for side in (-1, 1):
            d = Dress(b, f"corridor {s} {'n' if side < 0 else 's'}", s).room(False, near=0.75, court=True)
            if s not in getattr(b, "dim", ()):
                battery(b, d, side * -14.8, side * 8.575, R["down"] if side < 0 else R["up"])


def leaking(b, s, r):
    """Once a floor water came through: a stain on the ceiling and the wall, tiles down, a bucket somebody empties."""
    side = -1 if s % 2 == 0 else 1
    d = Dress(b, f"corridor {s} {'n' if side < 0 else 's'}", s).room(False, near=0.75, court=True)
    x = {0: 14.2, 1: -20.0, 2: 15.4, 3: -8.6}[s]
    y = side * (b.cor[side] - 0.62)
    d.ceiling("ceiling_hole", x, y, CLEAR - 0.007, 0.0, depth="big")
    d.put("tile_broken", x + 0.15, y + side * -0.25, r.uniform(0, 6))
    d.put("bucket", x - 0.45, y + side * 0.2, r.uniform(0, 6))
    d.put("WetFloorSign_01", x + 1.05, y + side * 0.15, r.uniform(-.4, .4))
    d.put("towel_dropped", x - 0.1, y + side * 0.1, r.uniform(0, 6), tint="#8a8f8c")
    m = WallMarks(d)
    wall = min((n for n, q in b.lined if n.startswith(f"h{s}.{side}.") and q == -side), key=lambda n: abs(b.panels[n]["centre"].x - x), default=None)
    if wall:
        p = b.panels[wall]
        u = (x - p["centre"].x) * math.cos(p["obj"].turn)
        hole = p["obj"].get("opening")
        if not hole and abs(u) < p["size"][0] / 2 - 0.5:
            m.add(wall, -side, "mark_leak_1", u, 2.12, 0.85, 1.36)
            m.done()


def corridors(b):
    """Every flat's door with what its people leave outside it, and what hangs between the windows."""
    for s in range(b.levels):
        d = {w: Dress(b, f"corridor {s} {w}", s).room(False, near=0.75, court=True) for w in "nsew"}
        deal = random.Random(f"{b.info['slug']}{s}doors")
        decor, tone = list(DECOR), colours(b, s)
        deal.shuffle(decor)
        for n, ((_, side, _k), (x, y)) in enumerate(sorted(((k, v) for k, v in b.doors.items() if k[0] == s), key=str)):
            r = random.Random(f"{b.info['slug']}{s}{side}{x:.1f}")
            if side in (-1, 1):
                sg = -side  # the corridor lies towards the middle
                q, face, fx, fy = d["n" if side < 0 else "s"], R["up"] if side < 0 else R["down"], x, y + sg * 0.075
            else:
                sg = 1 if side == "w" else -1
                q, face, fx, fy = d[side], R["right"] if side == "w" else R["left"], x + sg * 0.075, y
            c, z = math.cos(face), math.sin(face)
            at = lambda u, v: (fx + u * c - v * z, fy + u * z + v * c)
            leaf = next((m for m, p in b.panels.items() if p["kind"] == "door" and p["storey"] == s and abs(p["centre"].x - x) < 0.75 and abs(p["centre"].y - y) < 0.75), None)
            if leaf:
                hx, hy = x - 0.565 * c, y - 0.565 * z
                # No two alike on a floor: the kind of leaf goes round, its shade shifts, and every decoration is dealt once
                shade = 1 + 0.16 * math.sin(n * 2.4 + s)
                tint = "#" + "".join(f"{min(255, round(int(tone[3][i:i + 2], 16) * shade)):02x}" for i in (1, 3, 5))
                kind = DOORS[(n * 2 + s) % 4] if (n + s) % 11 != 7 else "flat_forced"
                q.raw(kind, hx, hy, s * 3.25 + 0.003, face, leaf, tint=tint, depth="big")
                hung = decor[n] if n < len(decor) else None
                if hung:
                    q.raw(hung, x - z * 0.0295, y + c * 0.0295, s * 3.25, face, leaf, depth="big" if hung in ("dec_wrapped", "dec_garland", "wreath") else "home")
            q.wall(f"plate_{n % 8}", *at(0.78, 0), face)
            if r.random() < 0.8:
                q.put(("doormat", "doormat_4", "doormat_2", "doormat_1", "doormat_4", "doormat_3", "doormat_2")[(n * 3 + s) % 7], *at(r.uniform(-.05, .05), 0.03), face + r.uniform(-0.1, 0.1))
            spot = r.choice((-1, 1)) * r.uniform(0.85, 1.05)
            pick = r.random()
            if pick < 0.30:
                q.put(r.choice(("sneakers_a", "sneakers_b", "sneakers_c", "boots", "rubber_boots")), *at(spot, 0.14 if pick < 0.02 else 0.03), face + r.uniform(-0.5, 0.5))
                if r.random() < 0.5:
                    q.put(r.choice(("sneakers_a", "sneakers_c")), *at(spot + 0.33, 0.03), face + r.uniform(-0.3, 0.3))
            elif pick < 0.52:
                q.put(r.choice(("parcel_small", "parcel_big", "parcel_small", "cardboard_box_01")), *at(spot * 1.1, 0.30), face + r.uniform(-0.2, 0.2))
                if r.random() < 0.4:
                    q.put("parcel_small", *at(spot * 1.1 + 0.42, 0.22), face + 0.3)
            elif pick < 0.62:
                q.put("trashbag", *at(spot, 0.32), r.uniform(0, 6), scale=0.85)
            elif pick < 0.70:
                q.put("umbrella", *at(spot, 0.38), face + 0.4, tint=r.choice(("#2d3a52", "#7a2f35", "#c9a04c")))
            elif pick < 0.80:
                q.put("potted_plant_02" if r.random() < 0.4 else "pot_dead", *at(spot, 0.26), r.uniform(0, 6), scale=0.8)
            elif pick < 0.86:
                q.put("basket_full", *at(spot, 0.05), face)
        # Along the inner walls, between the windows
        r = random.Random(f"{b.info['slug']}{s}walls")
        deal = Deal(b, s)
        for side in (-1, 1):
            q = d["n" if side < 0 else "s"]
            for i, x in enumerate((-5.73, -1.91, 1.91, 5.73)):
                face = R["down"] if side < 0 else R["up"]
                if (i + s) % 4 == 1:
                    q.wall("extinguisher_box", x, side * 8.45, face)
                else:
                    deal.hang(q, x, side * 8.45, face)
            for x in (-15.0, -4.0, 8.0, 16.0):
                q.ceiling("sprinkler", x, side * 9.65, depth="small")
            q.ceiling("smoke_alarm", -8.5, side * 9.65)
            q.ceiling("smoke_alarm", 13.0, side * 9.65)
            q.wall("fire_alarm", side * -9.4, side * 8.45, R["down"] if side < 0 else R["up"], 1.35)
        # The long walls between the doors
        for side in (-1, 1):
            q, y, face = d["n" if side < 0 else "s"], side * (b.cor[side] - 0.075), R["up"] if side < 0 else R["down"]
            hall = b.halls[0 if side < 0 else 1]
            doors = [x for (s_, sd, _k), (x, _) in b.doors.items() if s_ == s and sd == side]
            x, i = -22.6, s * 3 + (side > 0)
            while x < 22.6:
                free = min([abs(x - v) for v in doors] + [99]) > 1.75 and not (hall[0] - 0.7 < x < hall[1] + 0.7) and abs(x) < 23
                if free:
                    k = i % 9
                    i += 1
                    if k in (0, 4, 7):
                        deal.hang(q, x, y, face)
                    elif k == 1:
                        m = q.put("shoe_bench", x, y, face)
                        m.add(r.choice(("sneakers_a", "sneakers_c")), -0.2, 0.0, 0.182, depth="small")
                        m.add("boots", 0.22, 0.0, 0.182, depth="small")
                        m.add(r.choice(("backpack_slump", "basket_full", "parcel_small")), 0.1, 0.05, 0.437)
                    elif k == 2:
                        q.wall("notice_board", x, y, face)
                    elif k == 3:
                        q.put("potted_plant_01" if r.random() < 0.5 else "potted_plant_02", x, y - side * 0.36, r.uniform(0, 6), scale=0.85, depth="big")
                        deal.hang(q, x + 0.85, y, face)
                    elif k == 5:
                        q.put("mattress_leaning" if s != 1 else "bike_rust", x, y - side * (0.0 if s != 1 else 0.3), face if s != 1 else R["right"], depth="big")
                    elif k == 6:
                        for u in range(3):
                            q.put("cardboard_box_01", x - 0.45 + u * 0.42, y - side * 0.28, face + r.uniform(-0.2, 0.2) + 1.57, z=0.0)
                        q.put("cardboard_box_01", x - 0.2, y - side * 0.28, face + 1.4, z=0.335, scale=0.9)
                    elif k == 8:
                        q.wall("outlet", x, y, face)
                        q.wall("thermostat", x + 0.4, y, face)
                    q.wall("conduit", x, y, face, CLEAR, depth="small")
                    if i % 3 == 0:
                        q.wall("vent", x + 1.0, y, face, 2.5, depth="small")
                x += 1.9 if free else 0.6
        # The long walls without doors, on both sides of the court
        for side in (-1, 1):
            q, face = d["n" if side < 0 else "s"], R["down"] if side < 0 else R["up"]
            for e in (-1, 1):
                end = abs(b.face(0, side * 9.6, 0, e)) - 0.6
                spots = [u for u in (13.6, 16.0, 18.4, 20.9) if u < end - 0.4]
                bench = r.randrange(len(spots))
                for j, u in enumerate(spots):
                    x, y = e * u, side * 8.575
                    if j == bench:
                        m = q.put("shoe_bench", x, y, face)
                        m.add(r.choice(("books_pile", "folded_stack", "parcel_small", "pot_dead")), r.uniform(-.25, .25), 0.06, 0.437, turn=r.uniform(-30, 30))
                        deal.hang(q, x, y, face)
                    elif not (abs(u - 16.0) < 0.1 and e == side):
                        deal.hang(q, x, y, face)
                        if r.random() < 0.35:
                            q.wall("outlet", x + 0.6, y, face)
        q = d["n"]
        q.ceiling("sign_stairs", 1.9, -9.65, turn=math.pi / 2)
        q.ceiling("sign_stairs", 11.6, -9.65, turn=math.pi / 2)
        d["n"].put("flyer", r.uniform(-15, 2), -9.4, r.uniform(0, 6), depth="small")


def stair_halls(b):
    """Passage, landing and open gallery on every floor of both halls. at(u, v): u across from the passage wall, v outwards from the corridor."""
    for k, (at, f) in b.hall_frames.items():
        P, C, W, depth, A = f["P"], f["C"], f["W"], f["depth"], f["A"]
        o, u1, v1 = at(0, 0), at(1, 0), at(0, 1)
        across, out = math.atan2(u1[1] - o[1], u1[0] - o[0]), math.atan2(v1[1] - o[1], v1[0] - o[0])
        # which way a piece on each wall faces
        FROM_LEFT, FROM_RIGHT, FROM_BACK = across - math.pi / 2, across + math.pi / 2, out - math.pi / 2
        for s in range(b.levels):
            r = random.Random(f"{b.info['slug']}{k}{s}hall")
            d = Dress(b, f"stairs {k}.{s}", s).room(near=0.6)
            wall = lambda name, u, v, face, z=0.0, **kw: d.wall(name, *at(u, v), face, z, **kw)
            put = lambda name, u, v, face, **kw: d.put(name, *at(u, v), face, **kw)
            left = 0.09
            deal = Deal(b, s, f"stairs{k}")
            wall("notice_board", left, 3.3, FROM_LEFT) if s in (0, 2) else deal.hang(d, *at(left, 3.3), FROM_LEFT)
            if s == 0:
                wall("mailboxes", left, 7.0, FROM_LEFT, depth="big")
            wall("extinguisher_box", left, 5.2, FROM_LEFT)
            wall("switch", left, 0.6, FROM_LEFT)
            wall("riser", left, 1.18, FROM_LEFT, depth="big")
            wall(f"level_{s + 1}", left, 4.52, FROM_LEFT, 0.29, depth="big", tint=colours(b, s)[0])
            # Where the run comes through only one of them still works, and badly
            if s not in getattr(b, "dim", ()):
                battery(b, d, *at(left, 2.45), FROM_LEFT, 520, 10)
            elif k:
                battery(b, d, *at(left, 2.45), FROM_LEFT, 900, 11, flicker=0.85)
            deal.hang(d, *at(left, 1.8), FROM_LEFT)
            for v in (2.4, 4.4, 6.4):
                wall("conduit", left, v, FROM_LEFT, CLEAR)
            wall("vent", left, 8.4, FROM_LEFT, 2.5)
            put("leaves", left + 0.02, depth - 0.12, FROM_LEFT, depth="small")
            put("flyer", 1.3, 4.2 + s * 0.6, r.uniform(0, 6), depth="small")
            if s and s % 2 == k % 2:
                m = put("bike_blue", 0.62, 7.6, out - math.pi / 2, depth="big")
            if s in (1, 2):
                put("parcel_big", 0.5, 1.55, FROM_LEFT + 0.1)
                put("parcel_small", 0.42, 1.52, FROM_LEFT + 0.5, z=0.362)
            if s == 0:
                # The partition under the stairs, 1.6 m high. Only flat things on the side of the way, which stays 2.1 m wide; the bicycle stands behind it.
                near = lambda v: min((n for n in b.panels if n.startswith(f"s{k}.0k.")), key=lambda n: math.dist(b.panels[n]["centre"][:2], at(P, v)))
                pin = lambda name, v, z, **kw: d.raw(name, *at(P - 0.06 - 0.014, v), z, FROM_RIGHT, near(v), **kw)
                pin("dec_notice", 2.95, -0.26)
                pin("dec_poster", 3.75, -0.42, depth="big", tint=None)
                pin("notice_single", 4.55, -0.30)
                pin("dec_stickers", 5.35, -0.12)
                pin("dec_photos", 6.55, -0.34)
                m = WallMarks(d)
                for v, card, z, w_, h_ in ((2.6, "mark_scuff", 0.62, 0.6, 0.3), (3.3, "mark_scuff", 0.42, 1.1, 0.36), (4.4, "mark_scuff", 0.85, 1.15, 0.4), (5.2, "mark_shoe", 0.36, 0.12, 0.27), (5.32, "mark_shoe", 0.42, 0.12, 0.27), (6.1, "mark_scuff", 0.5, 1.1, 0.4), (4.9, "mark_hands", 1.4, 0.5, 0.3), (2.5, "mark_dent", 0.95, 0.12, 0.12)):
                    n = near(v)
                    p = b.panels[n]
                    x, y = at(P, v)
                    t = p["obj"].turn
                    un = (x - p["centre"].x) * math.cos(t) + (y - p["centre"].y) * math.sin(t)
                    fx, fy = -math.sin(FROM_RIGHT), math.cos(FROM_RIGHT)
                    side = 1 if fx * -math.sin(t) + fy * math.cos(t) > 0 else -1
                    if abs(un) + w_ / 2 < p["size"][0] / 2 - 0.02:
                        m.add(n, side, card, un, z, w_, h_)
                m.done()
                # The home block's south stair has a walkable recess. Loose
                # storage here would intersect the crouching man and his lens.
                if not (k and b.info["slug"] == "arba"):
                    put("bike_blue", P + 0.42, 4.7, out - math.pi / 2 + 0.03, depth="big")
                    put("cardboard_box_01", P + 0.5, 6.4, 0.3)
                    put("mattress_leaning", P + 0.08, 5.9, FROM_LEFT, depth="big") if k else None
            # The gallery: people use it as a second balcony
            mid = (P + W) / 2
            if s:
                back = C + 0.07
                put("airer" if s == 1 else "plastic_monobloc_chair_01", mid - 0.6, back + 0.95, FROM_BACK + r.uniform(-0.4, 0.4), depth="big")
                put("plastic_monobloc_chair_01" if s == 2 else "folding_wooden_stool", mid + 0.7, back + 0.8, FROM_BACK + r.uniform(-0.6, 0.6), depth="big")
                put("grill" if s != 2 else "small_lpg_tank", W - 0.75, back + 0.62, r.uniform(0, 6), depth="big")
                deal.hang(d, *at(mid + 0.4, back - 0.01), FROM_BACK)
                wall("conduit", mid, back - 0.01, FROM_BACK, CLEAR)
                wall("power_box_01", P + 0.55, back - 0.01, FROM_BACK, 1.25)
                put("shoe_bench", P + 1.55, back, FROM_BACK).add("pot_dead", 0.25, 0.17, 0.437, scale=0.8)
                put("umbrella", W - 0.6, back + 1.5, 2.0, tint="#2d5a54")
                put("ashtray", mid + 0.1, depth - 0.42, 0.0, depth="small")
                put("bottle_beer", mid + 0.3, depth - 0.36, 0.0, depth="small")
                put("bottle_beer", mid + 0.42, depth - 0.42, 2.0, depth="small")
                put("pot_dead", P + 0.35, depth - 0.4, r.uniform(0, 6))
                put("pot_dead", P + 0.72, depth - 0.36, r.uniform(0, 6), scale=0.8)
                for q in (P + 1.1, P + 3.05):
                    x, y = at(q, depth - 0.10)
                    d.raw("bulb_string", x, y, s * 3.25 + 1.05, FROM_BACK + math.pi, b.floor_at(x, y, s))
            else:
                put("bike_rust", W - 0.45, C + 1.5, out - math.pi / 2, depth="big")
                put("bike_blue", W - 1.0, C + 1.42, out - math.pi / 2 + 0.12, depth="big")
                put("trashbag", P + 0.5, depth - 0.45, 1.0)
                put("cardboard_box_01", P + 0.95, depth - 0.4, 0.5, scale=0.9)
                put("leaves", W - 0.12, C + 0.1, FROM_BACK, depth="small")


def service_door(b):
    """The meter room under the north stairs of building 2: steel, shut for good, facing the car park. The arrow goes into it."""
    at, f = b.hall_frames[0]
    d = Dress(b, "service door", 0).room()
    x, y = at(4.05, f["C"] + 0.075)
    d.wall("door_steel", x, y, R["down"], 0.0, depth="big")
    x2, y2 = at(2.72, f["C"] + 0.066)
    d.wall("power_box_01", x2 + 0.35, y2, R["down"], 1.2)
    d.wall("fire_alarm", *at(2.55, f["C"] + 0.066), R["down"], 1.75)
    X, Y, Z = b.world(x - 0.72, y - 0.03, 1.4)
    b.mark("Mission", "Arrow door: middle of the steel leaf, 1.4 m up", x - 0.64, y - 0.03, 1.4, "shut, faces the car park; the wall behind it stays")
    return X, Y, Z


def laundry(b, light):
    """Ground floor, flat north 3: a room for the whole block, open day and night. One dryer is still running."""
    s = 0
    X0, X1, Y0, N = -5.51, 3.31, -20.785, -10.875
    M = b.line(-15.7, 1)
    z0, z1 = 0.0, CLEAR
    a, c = (X0, M), (X1, M)
    b.part("laundry.m", a, c, z0, z1, s, [(b.door_spot(a, c, 8.0, 1.05, 0.12), 1.05, 2.1)], "drywall#c9cfc8")
    d = Dress(b, "laundry", s).room(False, flat="laundry", bounds=(-5.6, -15.7, 3.4, -10.8))
    from lib import M as Mesh
    m = Mesh()
    m.poly([(X0, M + 0.06, 0.008), (X1, M + 0.06, 0.008), (X1, N, 0.008), (X0, N, 0.008)], "tileFloor#b9b6ab@0.5")
    b.attach("laundry floor", m, b.floor_at(-1, -13, s))
    W = M + 0.062
    for i, x in enumerate((-5.1, -4.4, -3.7, -3.0)):
        w = d.put("washer", x, W, R["up"], solid=(0.68, 0.72, 0.96), label=f"washer {i}")
        if i == 1:
            w.add("detergent", 0.1, 0.12, 0.962, turn=12)
        if i == 2:
            w.add("folded_stack", -0.05, 0.2, 0.962, turn=-8)
        if i == 3:
            w.add("basket_full", 0.0, 0.14, 0.962, turn=5)
    for i, x in enumerate((-1.6, -0.9, -0.2, 0.5)):
        q = d.put("dryer_on" if i == 1 else "dryer", x, W, R["up"], solid=(0.68, 0.74, 0.98), label=f"dryer {i}")
        if i == 2:
            q.add("book_open", 0.05, 0.25, 0.982, turn=20, depth="small")
        if i == 3:
            q.add("can_0", -0.15, 0.4, 0.982, depth="small")
    d.wall("duct_dryer", -0.55, W, R["up"], 0.0, depth="big")
    d.wall("notice_single", -2.3, W, R["up"], 0.1)
    b.lamp(-0.9, W + 0.98, 0.52, 95, 0xffb870, 6.5, b.floor_at(-0.9, W + 1, s), False)
    b.lamp(-0.9, W + 1.1, 1.9, 60, 0xffc98a, 6.0, b.floor_at(-0.9, W + 1, s), False)
    t = d.put("fold_table", X1, -13.4, R["left"], solid=(1.6, 0.7, 0.9), label="sorting table")
    t.add("folded_stack", -0.5, 0.28, 0.9, turn=6)
    t.add("folded_stack", -0.1, 0.32, 0.9, turn=-10)
    t.add("shirt_dropped", 0.42, 0.34, 0.9, tint="#5a7a8a")
    t.add("detergent", 0.68, 0.2, 0.9, turn=-20)
    d.put("basket_full", 2.55, -12.25, R["left"] + 0.3)
    v = d.put("vending", 1.05, N, R["down"], solid=(0.92, 0.78, 1.83), label="vending machine", health=700)
    b.lamp(1.05, N - 1.05, 1.1, 40, 0xcfe8ff, 3.8, b.floor_at(1, -12, s), False)
    d.wall("notice_board", -3.6, N, R["down"])
    d.wall("framed_river", X0, -13.9, R["right"], 0.1)
    d.put("shoe_bench", X0, -14.6, R["right"])
    d.put("wicker_basket_01", -0.6, -11.4, 0.4)
    d.wall("wall_clock", -3.6, W, R["up"], 1.95)
    d.wall("extinguisher_box", -2.55, N, R["down"])
    d.put("plastic_monobloc_chair_01", X0 + 0.4, -12.2, R["right"], depth="big")
    d.put("plastic_monobloc_chair_01", X0 + 0.4, -12.95, R["right"] + 0.1, depth="big")
    d.put("bin_kitchen", X0 + 0.05, -11.35, R["right"])
    d.put("WetFloorSign_01", -2.45, -13.6, 0.5)
    d.put("lint_sock", -1.75, -13.55, 0.8, depth="small")
    d.put("lint_sock", 0.6, -12.2, 2.2, depth="small")
    d.put("shirt_dropped", -2.9, -14.05, 0.3, tint="#c9c4b8")
    d.put("bottle_water", -0.2, -14.55, 0, depth="small")
    for x, y in ((-3.6, -13.2), (1.2, -13.2)):
        light(b, f"laundry light {x}", x, y, s, 850)
    # Behind the wall: the store of the block
    e = Dress(b, "laundry store", s).room(False, near=0.6, flat="laundry store", bounds=(-5.6, -21.0, 3.4, -15.7))
    for x in (-4.6, -3.7):
        q = e.put("steel_frame_shelves_02", x, Y0 + 0.3, R["up"], solid=(0.6, 0.5, 2.1), loose=True, back=-0.25)
        q.add("cardboard_box_01", 0, 0, 0.22, turn=80, scale=0.8)
        q.add("cardboard_box_01", 0, 0, 1.0, turn=95, scale=0.7)
        q.add("cleaner_tin_01", 0.1, 0, 1.6)
        q.add("bleach_bottle", -0.12, 0, 1.6)
    e.put("water_heater", 2.7, Y0 + 0.02, R["up"], solid=(0.56, 0.6, 1.5))
    e.put("ladder_sectioned_01", X0 + 0.2, -17.6, R["right"], depth="big")
    e.put("plastic_broom", 1.7, Y0 + 0.3, 0.0, rx=6)
    e.put("parcel_big", -2.6, -20.2, 0.3)
    light(b, "store light", -1, -18.4, s, 500)
    b.mark("Mission", "Laundry: before the running dryer", -0.9, W + 1.62, 0, "kneeling place, 1.5 m clear, facing the dryer")
