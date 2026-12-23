"""Every other flat in the four blocks. The rooms repeat, the tenants do not: each flat belongs to one of TENANTS.

A flat is laid out along the corridor wall (living side) and the windows (bedrooms). Pieces come from the prop library, so a flat nobody is
near costs nothing, and an open one is worth going into.
"""
import math
import random

from dress import Dress

R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}

# cover, sofa, curtains; what hangs on the walls; what lies about: (piece, where) with where = t table, k worktop, f floor, d desk, s sofa, w by the wall
TENANTS = [
    dict(who="musician", cover="#3a3f55", sofa="#6a4a3a", curtain="#4a3f55", art=("poster_concert", "poster_film"), things=(("boombox", "w"), ("Ukulele_01", "s"), ("cassette_player", "t"), ("headset", "d"), ("bottle_beer", "t"), ("bottle_beer", "k"), ("speaker", "d"), ("ashtray", "t"))),
    dict(who="nursing student", cover="#7f9ea6", sofa="#8a8478", curtain="#d5d0c2", art=("calendar", "poster_plants"), things=(("medical_box", "w"), ("books_pile", "t"), ("binder_notebook", "d"), ("mug", "t"), ("book_open", "t"), ("folded_stack", "s"), ("alarm_clock_01", "d"), ("mug", "d"))),
    dict(who="climber", cover="#a8562f", sofa="#4f5a4a", curtain="#6d7378", art=("poster_river", "photos_wall"), things=(("rubber_boots", "w"), ("backpack_stand", "f"), ("small_plastic_torch", "t"), ("modified_thermos", "k"), ("bananas", "k"), ("small_lpg_tank", "w"), ("folding_wooden_stool", "w"))),
    dict(who="party", cover="#6d2a30", sofa="#2f3d58", curtain="#2f3a50", art=("poster_concert", "dartboard"), things=(("pizza_box", "t"), ("pizza_box", "k"), ("can_1", "t"), ("can_0", "f"), ("bottle_beer", "f"), ("can_3", "f"), ("bottle_beer", "t"), ("trashbag", "w"), ("can_1", "k"), ("beanbag", "f"), ("bottle_beer", "k"), ("bowl_popcorn", "s"))),
    dict(who="moving out", cover="#b9b2a2", sofa="#77736b", curtain=None, art=(), things=(("parcel_big", "f"), ("parcel_big", "w"), ("cardboard_box_01", "f"), ("cardboard_box_01", "w"), ("parcel_small", "k"), ("vintage_suitcase", "w"), ("measuring_tape_01", "t"), ("plastic_broom", "w"), ("hand_truck", "w"))),
    dict(who="young family", cover="#c9a04c", sofa="#7c6a86", curtain="#c9b98a", art=("photos_wall", "framed_plants"), things=(("football", "f"), ("rubber_duck_toy", "f"), ("basket_full", "w"), ("jug_milk", "k"), ("cereal_0", "t"), ("cereal_2", "k"), ("tree_small", "w"), ("parcel_small", "f"), ("strawberry_chocolate_cake", "k"), ("sneakers_b", "w"))),
    dict(who="chess and tea", cover="#5a6a4a", sofa="#5a3a34", curtain="#7a6a52", art=("framed_river", "wall_clock"), things=(("chess_set", "t"), ("tea_set_01", "k"), ("books_pile", "d"), ("round_spectacles", "d"), ("potted_plant_02", "w"), ("wicker_basket_01", "f"))),
    dict(who="night shift", cover="#33363c", sofa="#55575a", curtain="#26282c", art=("poster_lift",), things=(("ramen_cup", "t"), ("ramen_cup", "d"), ("ramen_cup", "k"), ("can_1", "d"), ("can_1", "d"), ("clothes_b", "f"), ("dumbbells", "f"), ("tub_powder", "k"), ("boots", "w"))),
    dict(who="gardener", cover="#74866a", sofa="#8a7a66", curtain="#a8a48c", art=("poster_plants", "poster_river"), things=(("pachira_aquatica_01", "w"), ("potted_plant_01", "w"), ("calathea_orbifolia_01", "t"), ("watering_can_metal_01", "f"), ("potted_plant_04", "k"), ("potted_plant_04", "d"), ("pot_dead", "f"))),
    dict(who="ball player", cover="#8a2f2a", sofa="#4a4c50", curtain="#6b3a35", art=("poster_lift", "photos_wall"), things=(("football", "f"), ("baseball_bat", "f"), ("baseball_01", "d"), ("sneakers_a", "w"), ("sneakers_c", "f"), ("backpack_slump", "w"), ("bottle_water", "t"), ("clothes_a", "f"))),
]


def tenant(b, key):
    r = random.Random(f"{b.info['slug']}{key}who")
    return TENANTS[r.randrange(len(TENANTS))]


def bedroom(b, d, r, who, bed, desk, art=None, first=True):
    """bed and desk are (x, y, turn)."""
    q = d.put("bedframe", *bed, solid=(1.05, 2.0, 0.6), loose=True)
    q.add("mattress", depth="big")
    q.add(r.choice(("duvet_thrown", "duvet_made", "duvet_made")), tint=who["cover"], depth="big")
    q.add(r.choice(("pillow_head", "pillow_full")), r.uniform(-0.05, 0.05), 0.32, 0.555, turn=r.uniform(-8, 8), depth="big")
    k = d.put("desk_oak", *desk, solid=(1.25, 0.64, 0.75), loose=True)
    if r.random() < 0.7:
        k.add(r.choice(("monitor_off", "monitor_off", "monitor_code", "monitor_chat")), 0.0, 0.08, 0.745, depth="big")
        k.add("keyboard", 0.0, 0.37, 0.745, turn=r.uniform(-6, 6))
    else:
        k.add("laptop", 0.0, 0.2, 0.745, turn=r.uniform(-12, 12))
    k.add("books_pile", 0.46 * r.choice((-1, 1)), 0.1, 0.745, turn=r.uniform(-20, 20))
    x, y = k.at(r.uniform(-0.2, 0.2), 0.98)
    d.put("chair_task", x, y, desk[2] + math.pi + r.uniform(-0.8, 0.8), tint=r.choice(("#4a5a70", "#6a6660", "#3c3e42")), depth="big")
    if first:
        spots = [(-0.45, 0.38), (0.36, 0.44), (-0.30, 0.52), (0.5, 0.5)]
        for name in [n for n, w in who["things"] if w == "d"][:4]:
            u, v = spots.pop(0)
            k.add(name, u, v, 0.745, turn=r.uniform(0, 360), depth="small", **({"scale": 0.8} if name in ("round_spectacles", "alarm_clock_01") else {}))
    if art:
        d.wall(who["art"][art[3] % len(who["art"])] if who["art"] else "calendar", art[0], art[1], art[2], hang_height(who["art"][art[3] % len(who["art"])] if who["art"] else "calendar"))
    x, y = q.at(r.choice((-1, 1)) * r.uniform(0.8, 0.95), r.uniform(1.2, 2.0))
    d.put(r.choice(("clothes_a", "clothes_b", "shirt_dropped", "sneakers_c", "towel_dropped")), x, y, r.uniform(0, 6))


def hang_height(name):
    return dict(whiteboard=0.0, photos_wall=1.75, wall_clock=1.9, dartboard=1.5, framed_plants=0.0, framed_river=0.0).get(name, 1.3)


def scatter(d, r, who, spots, table, kitchen, sofa, walls):
    """Lays out what the tenant owns. walls: list of (x, y, turn) against which big things stand."""
    walls, spots = list(walls), list(spots)
    n = dict(t=0, k=0)
    for name, where in who["things"]:
        a = r.uniform(0, 360)
        kw = dict(scale=0.8) if name in ("calathea_orbifolia_01", "potted_plant_01", "vintage_radio_transceiver", "small_lpg_tank", "tree_small") else {}
        if where == "t" and table:
            u, v = ((0.02, 0.28), (-0.12, -0.32), (0.14, -0.1), (-0.15, 0.05), (0.1, 0.5))[n["t"] % 5]
            n["t"] += 1
            table.add(name, u, v, 0.392, turn=a, depth="small" if name.startswith(("can", "bottle", "mug")) else "home", **kw)
        elif where == "k" and kitchen:
            u = (-0.72, 0.42, 0.72, 0.95, -0.95)[n["k"] % 5]
            n["k"] += 1
            kitchen.add(name, u, 0.24, 0.918, turn=a, **kw)
        elif where == "s" and sofa:
            sofa.add(name, 0.4, 0.42, 0.44, turn=a, **(dict(rx=-80) if name == "Ukulele_01" else {}))
        elif where == "w" and walls:
            x, y, t = walls.pop(0)
            d.put(name, x, y, t, **kw)
        elif where == "f" and spots:
            x, y = spots.pop(0)
            d.put(name, x, y, math.radians(a), z=0.033 if name.startswith(("can", "bottle")) else 0.0, **(dict(rx=90, depth="small") if name.startswith(("can", "bottle")) else kw))


def kitchen(d, r, x, y, turn, fridge_side):
    """2.1 m of cupboards with range and microwave, and a fridge on one side."""
    k = d.put("kitchen_run", x, y, turn, solid=(2.1, 0.62, 0.92), loose=True)
    k.add("range_cooker", -0.1, 0.0, 0.0, depth="big")
    k.add("microwave", -0.1, 0.0, 0.0, depth="big")
    k.add(r.choice(("toaster", "coffee_maker", "rice_cooker")), 0.55, 0.06, 0.918, turn=r.uniform(-12, 12))
    k.add(r.choice(("soap_sink", "paper_towel", "sauces", "cereal_1")), -0.8, 0.08, 0.918, turn=r.uniform(-12, 12))
    k.add(r.choice(("plates_stack", "pot_enamel_01", "dish_rack")), 0.88, 0.1, 0.918, turn=r.uniform(-15, 15))
    x2, y2 = k.at(fridge_side * 1.5, 0)
    f = d.put("fridge_shut", x2, y2, turn, solid=(0.82, 0.66, 1.75), loose=True)
    f.add("fridge_papers", 0.0, 0.692, 0.0)
    return k


def sofa(d, r, who, x, y, turn):
    name, w = r.choice((("sofa_end", 1.5), ("sofa_long", 2.5), ("sofa_02", 1.81), ("sofa_end", 1.5)))
    if name == "sofa_02":
        s = d.put(name, *offset(x, y, turn, 0.42), turn, solid=(1.8, 0.82, 0.6), loose=True, back=-0.41)
    else:
        s = d.put(name, x, y, turn, solid=(w, 0.92, 0.6), loose=True, tint=who["sofa"])
        s.add("scatter_cushion", -w / 2 + 0.42, 0.35, 0.44, turn=-15, rx=-24, tint=r.choice(("#b8862f", "#2f6a70", "#8a3a34", "#c9c2b0")))
        if r.random() < 0.5:
            s.add("blanket_sofa", 0.25, 0.0, 0.0, turn=r.uniform(-6, 6), tint=r.choice(("#a8452f", "#4a6a70", "#8f8a5a")))
    return s


def offset(x, y, turn, v):
    return x - math.sin(turn) * v, y + math.cos(turn) * v


def table(d, r, x, y, turn):
    return d.put("modern_coffee_table_01", x, y, turn, solid=(0.6, 1.2, 0.39), loose=True, back=-0.6)


def frame_window(d, x, y, turn, tint, r):
    d.wall("blind", x, y, turn, 0.90, depth="big") if r.random() < 0.7 else None
    if tint:
        d.wall("curtain_rod", x, y, turn, depth="big")
        shut = r.random() < 0.35
        s = math.cos(turn)
        c = math.sin(turn)
        for u, name in ((-0.42, "curtain_drawn" if shut else "curtain_side"), (0.46, "curtain_drawn" if shut and r.random() < 0.6 else "curtain_side")):
            d.wall(name, x + u * s, y + u * c, turn, tint=tint, depth="big")
