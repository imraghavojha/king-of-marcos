"""The ways out of a block: corridors, stair halls, galleries, and in building 2 the laundry and the shut steel door beside the north passage."""
import math
import random

from dress import Dress

R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}
CLEAR = 2.85


def corridors(b):
    """Every flat's door with what its people leave outside it, and what hangs between the windows."""
    for s in range(b.levels):
        d = {w: Dress(b, f"corridor {s} {w}", s).room(False, near=0.75) for w in "nsew"}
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
                q.raw("door_flat", hx, hy, s * 3.25 + 0.003, face, leaf, depth="big")
                if r.random() < 0.34:
                    q.raw("wreath", x - z * 0.0225, y + c * 0.0225, s * 3.25, face, leaf)
                elif r.random() < 0.25:
                    q.raw("notice_single", x - z * 0.026, y + c * 0.026, s * 3.25, face, leaf)
            q.wall(f"plate_{n % 8}", *at(0.78, 0), face)
            if r.random() < 0.72:
                q.put("doormat", *at(r.uniform(-.05, .05), 0.03), face + r.uniform(-0.08, 0.08))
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
        hang = ["framed_river", "extinguisher_box", "framed_plants", "framed_space", "framed_river", "extinguisher_box"]
        for side in (-1, 1):
            q = d["n" if side < 0 else "s"]
            for i, x in enumerate((-5.73, -1.91, 1.91, 5.73)):
                q.wall(hang[(i + s * 2 + (side > 0)) % 6], x, side * 8.45, R["down"] if side < 0 else R["up"])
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
                        q.wall(("framed_river", "framed_space", "framed_plants")[(i + s) % 3], x, y, face, 0.12)
                    elif k == 1:
                        m = q.put("shoe_bench", x, y, face)
                        m.add(r.choice(("sneakers_a", "sneakers_c")), -0.2, 0.0, 0.182, depth="small")
                        m.add("boots", 0.22, 0.0, 0.182, depth="small")
                        m.add(r.choice(("backpack_slump", "basket_full", "parcel_small")), 0.1, 0.05, 0.437)
                    elif k == 2:
                        q.wall("notice_board", x, y, face)
                    elif k == 3:
                        q.put("potted_plant_01" if r.random() < 0.5 else "potted_plant_02", x, y - side * 0.36, r.uniform(0, 6), scale=0.85, depth="big")
                        q.wall("framed_space", x + 0.75, y, face, 0.12)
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
            wall("notice_board" if s in (0, 2) else "framed_river", left, 3.3, FROM_LEFT)
            if s == 0:
                wall("mailboxes", left, 7.0, FROM_LEFT, depth="big")
            wall("extinguisher_box", left, 5.2, FROM_LEFT)
            wall("switch", left, 0.6, FROM_LEFT)
            wall("framed_plants" if s % 2 else "framed_space", left, 1.75, FROM_LEFT, 0.1)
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
            # The gallery: people use it as a second balcony
            mid = (P + W) / 2
            if s:
                back = C + 0.07
                put("airer" if s == 1 else "plastic_monobloc_chair_01", mid - 0.6, back + 0.95, FROM_BACK + r.uniform(-0.4, 0.4), depth="big")
                put("plastic_monobloc_chair_01" if s == 2 else "folding_wooden_stool", mid + 0.7, back + 0.8, FROM_BACK + r.uniform(-0.6, 0.6), depth="big")
                put("grill" if s != 2 else "small_lpg_tank", W - 0.75, back + 0.62, r.uniform(0, 6), depth="big")
                wall("framed_river", mid + 0.4, back - 0.01, FROM_BACK, 0.05)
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
