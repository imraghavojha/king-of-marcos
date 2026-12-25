"""What stands in the roommates' flat, third floor of building 2. Four people: a streamer, an engineer, one who lifts, one with plants and a deer tag.

Kept clear for others: x -13.0 to -11.55, y -17.6 to -19.0 beside bed 1 (staging), one metre round (-14.63, -12.71) in the kitchen (a roommate stands there).
The television picture is 1.21 x 0.68 m at TV below; staging may draw its own in front of it.
"""
import math

from dress import Dress

R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}
CLEAR = 2.85
W0, L0, L1, E = -18.31, -13.56, -13.44, -5.69  # faces of the outer wall, of the living room side and the bedroom side of the middle wall, of the wall to the neighbour
A0, A1, B0, B1 = -10.41, -10.29, -8.99, -8.87  # bedrooms and baths on either side of the two bath walls
S, H0, H1, N = -17.17, -17.05, -15.05, -14.93  # bedroom side and hall side of the hall walls
OUT, BAY, COR = -20.785, -21.455, -10.875
HOME = dict(flat="home", bounds=(-18.4, -21.6, -5.6, -10.8))
NEXT = dict(flat="next", bounds=(-5.6, -21.0, 3.4, -10.8))
FRONT = (-17.64, -10.645)  # hinge of the front door, on the corridor side
WALL, DOOR = "drywall#dcd8ce@0.02", "#5f2f2c"


def bath(b, d, y0, y1, west, up, tint, curtain):
    """1.3 m wide, so only the tub is solid: a basin with collision would leave nowhere to stand. The tub lies across the end away from the door; `west` doors are on the west wall."""
    x, k = (A1 + B0) / 2, 0.89
    ty = y0 if up else y1
    f = R["up"] if up else R["down"]
    sg = 1 if up else -1
    t = d.put("tub", x, ty, f, solid=(0.9, 0.5, 0.44) if west else (1.28, 0.60, 0.44), shift=0.19 if west else 0.0, scale=k)  # beside a west door it is not solid at the door end
    d.raw("shower_curtain", x, ty + sg * 0.70, d.z, f, t.panel, tint=curtain, scale=0.88, depth="big")
    d.wall("shower_fittings", A1 + 0.005 if not west else B0 - 0.005, ty + sg * 0.34, R["right"] if not west else R["left"])
    t.add("bath_bottles", 0.32, 0.0, 0.392, depth="small")
    wx, wf = (B0, "left") if west else (A1, "right")
    face = R[wf]
    a = ty + sg * 1.14
    v = d.put("vanity", wx, a, face, depth="big")
    d.wall("mirror_bath", wx, a, face)
    d.wall("bulbs_bath", wx, a, face)
    v.add("brush_cup", 0.2 * sg, 0.02, 0.852, depth="small")
    v.add("bath_bottles", -0.16 * sg, 0.02, 0.852, turn=8, scale=0.8, depth="small")
    q = ty + sg * 1.66
    d.put("toilet", wx, q, face)
    d.put("bath_mat", x + (0.12 if west else -0.12), ty + sg * 1.16, face, tint=tint, back=0)
    end = y1 if up else y0
    d.wall("towel_hung", x + (-0.2 if west else 0.2), end, R["down"] if up else R["up"], tint=tint)
    d.put("towel_dropped", x + (-0.3 if west else 0.3), ty + sg * 0.98, 0.7, tint=tint, depth="small")
    d.put("plunger", wx + (-0.12 if west else 0.12), q + sg * 0.27, 0.4, depth="small")


def window(d, x, tint, share="curtain_side", blind=True):
    if blind:
        d.wall("blind", x, OUT, R["up"], 0.90)
    d.wall("curtain_rod", x, OUT, R["up"])
    d.wall(share, x - 0.44, OUT, R["up"], tint=tint, depth="big")
    d.wall("curtain_side", x + 0.52, OUT, R["up"], tint=tint, depth="big")


def furnish(b, light):
    d = Dress(b, "home living", 2).room(near=0.7, **HOME)
    z = d.z
    floor = lambda x, y: b.floor_at(x, y, 2)

    # Living room ------------------------------------------------------------
    d.put("rug", -16.0, -19.05, 0.02)
    c = d.put("sofa_long", W0, -18.6, R["right"], solid=(2.5, 0.92, 0.6), label="couch", health=1500, tint="#5f6368")
    c.add("scatter_cushion", -0.86, 0.34, 0.43, turn=-14, rx=-22, tint="#b8862f")
    c.add("scatter_cushion", 0.72, 0.38, 0.44, turn=24, rx=-28, tint="#7c3530")
    c.add("gamepad", 0.1, 0.62, 0.435, turn=40, depth="small")
    # Not further right: the soldiers' grid passes between it and the television with 3 cm to spare. At -16.58 nobody could walk from here to the hall.
    e = d.put("sofa_end", -16.66, -17.0, R["down"], solid=(1.5, 0.92, 0.6), label="couch end", health=1500, tint="#5f6368")
    e.add("blanket_sofa", -0.2, 0.0, 0.0, turn=4, tint="#a8452f")
    e.add("scatter_cushion", 0.42, 0.33, 0.44, turn=-18, rx=-24, tint="#2f6a70")
    t = d.put("modern_coffee_table_01", -16.42, -18.95, 0.03, solid=(0.6, 1.2, 0.39), label="low table", back=-0.6)
    top = 0.392
    t.add("pizza_box", 0.02, 0.16, top, turn=172)
    t.add("can_0", -0.2, -0.05, top, turn=70, depth="small")
    t.add("can_1", -0.13, -0.17, top, turn=200, depth="small")
    t.add("can_1", 0.215, -0.42, top + 0.033, turn=30, rx=90, depth="small")
    t.add("ramen_cup", 0.12, -0.14, top, turn=20, depth="small")
    t.add("bowl_popcorn", -0.05, -0.36, top, depth="small")
    t.add("remote", 0.19, -0.27, top, turn=33, depth="small")
    t.add("gamepad", -0.2, 0.42, top, turn=-60, depth="small")
    t.add("bottle_beer", 0.22, 0.02, top, turn=10, depth="small")
    d.put("can_2", -15.98, -18.2, 0.4, z=0.033, rx=90, depth="small")
    d.put("book_open", -16.0, -19.9, 0.9, depth="small")
    d.put("beanbag", -14.35, -20.1, R["left"] + 0.55, tint="#7c5a38", depth="big")
    d.put("sneakers_a", -15.35, -19.75, 0.6)
    d.put("clothes_b", -17.6, -20.35, 1.1)
    n = d.put("tv_bench", L0, -18.1, R["left"], solid=(1.9, 0.42, 0.42))
    n.add("tv", 0.05, 0.10, 0.41, depth="big")
    n.add("gaming_console", -0.02, 0.22, 0.127, scale=0.9, depth="small")
    n.add("router", 0.72, 0.10, 0.41, turn=-8, depth="small")
    n.add("books_b", 0.62, 0.05, 0.127)
    n.add("gamepad", -0.62, 0.24, 0.41, turn=205, depth="small")
    n.add("standing_picture_frame_01", -0.82, 0.16, 0.41, turn=20, depth="small")
    n.add("power_strip", -0.1, 0.02, 0.0, turn=0, depth="small")
    # Christmas, still up
    d.put("tree_small", -17.7, -20.92, 0.3, depth="big")
    d.put("parcel_small", -17.25, -20.7, 0.5, depth="small", tint=None)
    d.put("pachira_aquatica_01", -14.0, -21.0, 0.4, scale=0.92, depth="big")
    d.put("floor_lamp", -17.95, -16.92, 0.0, depth="big")
    for x, y, f in ((W0, -20.45, "right"), (W0, -18.45, "right"), (W0, -16.45, "right"), (-16.9, BAY, "up"), (-14.9, BAY, "up")):
        d.wall("bulb_string", x, y, R[f], 2.66)
    d.wall("bulb_string", L0, -19.6, R["left"], 2.6)
    # The door to the balcony
    d.wall("curtain_rod", -15.92, BAY, R["up"], scale=1.0, z=0.02)
    d.wall("curtain_rod", -16.75, BAY, R["up"], z=0.02)
    d.wall("curtain_side", -17.3, BAY, R["up"], tint="#8b8573", depth="big", scale=1.0)
    d.wall("curtain_side", -14.62, BAY, R["up"], tint="#8b8573", depth="big")
    d.wall("poster_concert", W0, -19.35, R["right"], 1.42)
    d.wall("poster_river", W0, -18.45, R["right"], 1.55)
    d.wall("poster_film", W0, -17.6, R["right"], 1.40)
    d.wall("wall_clock", L0, -17.45, R["left"], 1.98)
    d.wall("outlet", W0, -20.2, R["right"])
    d.wall("outlet", L0, -19.35, R["left"])
    d.wall("vent", L0, -20.3, R["left"], 2.55)
    d.wall("photos_wall", L0, -20.25, R["left"], 1.75)
    d.ceiling("smoke_alarm", -15.9, -16.4)

    # Where they eat ----------------------------------------------------------
    t = d.put("dining_table", W0 + 0.03, -15.25, R["right"], solid=(1.2, 0.8, 0.75), label="table solid")
    t.add("laptop", -0.18, 0.40, 0.75, turn=192)
    t.add("exam", 0.28, 0.62, 0.752, rx=90, turn=12)
    t.add("book_open", 0.24, 0.12, 0.75, turn=-8)
    t.add("books_pile", -0.44, 0.10, 0.75, turn=12)
    t.add("mug", 0.02, 0.18, 0.75, tint="#c7b070", depth="small")
    t.add("ramen_cup", 0.46, 0.44, 0.75, turn=80, depth="small")
    t.add("can_1", 0.10, 0.62, 0.75, depth="small")
    t.add("stationery_supplies", -0.08, 0.68, 0.75, turn=20, depth="small")
    t.add("cereal_2", 0.50, 0.10, 0.75, turn=-24)
    d.put("dining_chair_02", -17.05, -15.05, R["left"] + 0.2)
    d.put("dining_chair_02", -17.75, -14.28, R["down"] - 0.35)
    d.put("dining_chair_02", -17.8, -16.2, 0.1)
    d.wall("whiteboard", W0, -15.25, R["right"])
    # The way in ----------------------------------------------------------------
    d.put("shoe_rack", W0, -12.75, R["right"], depth="big")
    for name, x, y, h, tn in (("sneakers_b", 0.02, -0.22, 0.49, 6), ("boots", 0.02, 0.02, 0.49, -4), ("sneakers_c", 0.02, 0.26, 0.49, 3), ("sneakers_a", 0.02, -0.18, 0.31, 0), ("sneakers_c", 0.02, 0.2, 0.11, 0)):
        d.put(name, W0 + x, -12.75 + y, R["right"] + math.radians(tn), z=h, depth="small" if h < 0.4 else "home")
    d.wall("hook_board", W0, -12.75, R["right"])
    for name, y, tint in (("coat_hung", -13.2, "#4a4c42"), ("hoodie_hung", -12.86, "#7a2f35"), ("shirt_hung", -12.55, "#8f9aa0"), ("coat_hung", -12.24, "#2d3a50")):
        d.wall(name, W0, y, R["right"], tint=tint, depth="big")
    d.put("backpack_slump", W0 + 0.02, -11.95, R["right"], tint="#39506b")
    d.put("baseball_bat", W0 + 0.12, -13.62, R["right"], rx=-82, z=0.03)
    d.put("doormat", -17.1, COR + 0.02, R["down"])
    d.put("sneakers_b", -16.2, -11.25, 2.7)
    d.put("bag_paper", -15.75, COR, R["down"])
    d.wall("switch", -16.32, COR, R["down"])
    d.wall("thermostat", L0, -14.72, R["left"])
    d.wall("calendar", -15.95, COR, R["down"], 1.45)
    # The front door is front_door(): inwards it stood 0.6 m from the coats, and the lens went into that pocket.

    # Kitchen -------------------------------------------------------------------
    k = d.put("kitchen_run", L0, -13.08, R["left"], solid=(2.1, 0.62, 0.92), label="counter")
    k.add("range_cooker", -0.1, 0.0, 0.0, depth="big")
    k.add("microwave", -0.1, 0.0, 0.0, depth="big")
    top = 0.918
    k.add("rice_cooker", 0.55, 0.06, top, turn=-6)
    k.add("cereal_0", 0.84, 0.06, top, turn=14)
    k.add("cereal_1", 0.95, 0.13, top, turn=-9)
    k.add("sauces", 0.80, 0.24, top, turn=4, depth="small")
    k.add("toaster", -0.80, 0.05, top, turn=5)
    k.add("paper_towel", -0.99, 0.32, top, depth="small")
    k.add("pot_enamel_01", 0.10, 0.20, top, turn=30)
    k.add("brass_pan_01", -0.29, 0.46, top, turn=200, tint="#5a5a5c")
    k.add("wooden_spoon", 0.02, 0.44, top, turn=70, depth="small")
    k.add("jug_01", 0.40, 0.44, top, turn=120, depth="small")
    k.add("cereal_3", 0.60, 0.06, 2.226, turn=6)
    k.add("cardboard_box_01", -0.75, 0.18, 2.226, turn=80, scale=0.62)
    k.add("wine_bottles_01", 0.92, 0.18, 2.226)
    p = d.put("peninsula", -14.66, -14.72, R["up"], solid=(1.95, 0.64, 0.92), label="peninsula")
    p.add("dish_rack", 0.63, 0.10, top, turn=2)
    p.add("plates_stack", -0.60, 0.18, top, turn=20)
    p.add("soap_sink", 0.10, 0.02, top, depth="small")
    p.add("coffee_maker", -0.84, 0.30, top, turn=-55)
    p.add("mug", -0.62, -0.08, top, tint="#b0463c", turn=70, depth="small")
    p.add("glass", -0.30, -0.04, top, depth="small")
    p.add("bananas", -0.06, -0.12, top, turn=40)
    p.add("food_apple_01", 0.10, -0.10, top, depth="small")
    p.add("mail_pile", 0.42, -0.10, top, turn=10, depth="small")
    p.add("can_3", 0.72, -0.12, top, depth="small")
    p.add("plates_stack", -0.24, 0.24, 0.735, scale=0.9, turn=130)
    for x, a in ((-15.2, 8), (-14.42, -25)):
        d.put("bar_chair_round_01", x, -15.22, math.radians(a), depth="big")
    q = d.put("fridge_open", L0, -11.61, R["left"], solid=(0.82, 0.66, 1.75), label="fridge")
    # What is in it: 0.52 and 0.78 are the shelves, the door hangs 104 degrees open.
    for name, u, v, h, tn, kw in (("jug_milk", -0.24, 0.22, 0.788, 5, {}), ("carton_eggs", 0.05, 0.30, 0.788, -6, {}), ("tub_leftovers", 0.24, 0.26, 0.788, 10, {}), ("can_1", -0.08, 0.16, 0.788, 0, {}), ("can_0", 0.0, 0.17, 0.788, 0, {}),
                                  ("pizza_box", 0.0, 0.10, 0.528, 0, dict(scale=0.0)), ("tub_leftovers", -0.2, 0.24, 0.528, -8, {}), ("bottle_beer", 0.08, 0.40, 0.528, 0, {}), ("bottle_beer", 0.15, 0.37, 0.528, 40, {}), ("bottle_beer", 0.22, 0.41, 0.528, 80, {}),
                                  ("food_avocado_01", -0.24, 0.40, 0.17, 0, {}), ("yellow_onion", -0.14, 0.36, 0.17, 0, {}), ("lemon", 0.12, 0.38, 0.17, 0, {}), ("food_lime_01", 0.22, 0.34, 0.17, 0, {})):
        if kw.get("scale") != 0.0:
            q.add(name, u, v, h, turn=tn, depth="home" if name in ("jug_milk", "carton_eggs", "tub_leftovers") else "small", **kw)
    hinge, a = (0.41, 0.625), math.radians(-104)
    on_door = lambda u, v: (hinge[0] + u * math.cos(a) - v * math.sin(a), hinge[1] + u * math.sin(a) + v * math.cos(a))
    for name, u, h, tn in (("sauces", -0.38, 0.512, 104), ("bottle_water", -0.62, 0.192, 30), ("bottle_water", -0.52, 0.192, 0), ("can_2", -0.2, 0.832, 0), ("can_2", -0.28, 0.832, 50), ("can_3", -0.36, 0.832, 90)):
        q.add(name, *on_door(u, -0.063), h, turn=-104 + (180 if name == "sauces" else tn), depth="small", **({"scale": 0.8} if name == "sauces" else {}))
    q.add("fridge_papers_low", *on_door(-0.41, 0.0665), 0.0, turn=-104)
    q.add("fridge_papers_top", 0.0, 0.692, 0.0)
    q.add("cereal_1", 0.2, 0.3, 1.742, turn=20)
    q.add("paper_towel", -0.18, 0.22, 1.742, depth="small")
    d.put("bin_kitchen", -15.2, COR, R["down"])
    d.put("trashbag", -15.35, -11.42, 0.5, scale=0.8)
    d.put("can_1", -14.98, -11.28, 0.2, depth="small")
    d.put("bottle_water", -14.9, -11.42, 1.2, z=0.033, rx=90, depth="small")
    d.put("plastic_broom", -14.62, COR - 0.18, R["down"], rx=6, tint=None)
    d.wall("outlet", L0, -14.0, R["left"], 0.82)

    # Hall ------------------------------------------------------------------------
    h = Dress(b, "home hall", 2).room(False, **HOME)
    h.put("side_table_01", -10.0, H0 + 0.23, R["up"], tint=None)
    h.put("mail_pile", -10.02, H0 + 0.24, 0.4, z=0.45, depth="small")
    h.wall("framed_river", -9.95, H0, R["up"], 0.0)
    h.wall("photos_wall", -9.5, H1, R["down"], 1.78)
    h.put("basket_full", -5.98, -16.72, R["left"], depth="home")
    h.put("clothes_a", -6.5, -16.35, 0.8)
    h.put("vintage_suitcase", -6.0, -15.35, R["left"] - 0.2)
    h.wall("switch", -13.3, H1, R["down"])
    h.wall("vent", -8.4, H1, R["down"], 2.5)
    h.wall("outlet", -10.7, H0, R["up"])
    h.put("football", -8.35, H1 - 0.16, 0.3, depth="small")
    h.wall("framed_plants", E, -16.05, R["left"], 0.0)
    h.ceiling("smoke_alarm", -9.7, -16.05)
    # Leaves folded back against the hall wall
    h.put("door_room", -11.63, H0 + 0.035, 0.0, depth="big")

    # Bedroom 1: the streamer -------------------------------------------------------
    o = Dress(b, "home bed 1", 2).room(near=0.5, behind=True, **HOME)
    bed1 = o.put("bedframe", -10.96, -17.19, R["down"], solid=(1.05, 2.0, 0.6), label="bed 1")
    bed1.add("mattress", tint="#d9d7d2", depth="big")
    bed1.add("pillow_head", 0.0, 0.33, 0.555, turn=3, tint="#c9d0d6", depth="big")
    # Only its half by the bed is solid: the doorway beside it has to stay wide enough for soldiers.
    n = o.put("bedside_crate", -11.70, -17.215, R["down"], solid=(0.2, 0.35, 0.5), shift=-0.1)
    n.add("alarm_clock_01", 0.10, 0.08, 0.5, turn=-14, scale=0.72)
    n.add("glass", 0.02, 0.20, 0.5, depth="small")
    n.add("round_spectacles", 0.12, 0.26, 0.5, turn=30, scale=0.85, depth="small")
    n.add("books_pile", 0.04, 0.05, 0.252, turn=6, scale=0.92)
    n.add("can_1", -0.12, 0.16, 0.015, depth="small")
    o.wall("phone_charger", -11.47, S, R["down"], depth="home")
    o.wall("outlet", -11.47, S, R["down"], 0.0)
    k = o.put("desk_black", L1, -19.75, R["right"], solid=(1.75, 0.64, 0.75), label="desk 1")
    top = 0.745
    k.add("monitor_game", 0.0, 0.06, top, depth="big")
    k.add("monitor_code", 0.60, 0.12, top, turn=24, depth="big")
    k.add("monitor_chat", -0.60, 0.12, top, turn=-24, depth="big")
    k.add("keyboard", -0.05, 0.40, top, turn=2)
    k.add("mouse_mat", 0.33, 0.37, top, turn=-4)
    k.add("mic_arm", -0.82, 0.02, top, turn=-20)
    k.add("headset", 0.74, 0.44, top, turn=120, rx=-88)
    k.add("mug", -0.52, 0.46, top, tint="#2d2f36", depth="small")
    k.add("can_1", -0.66, 0.42, top, turn=60, depth="small")
    k.add("can_1", -0.72, 0.52, top, turn=160, depth="small")
    k.add("ramen_cup", -0.40, 0.55, top, turn=-30, depth="small")
    k.add("rubber_duck_toy", 0.30, 0.10, top, turn=20, scale=0.28, depth="small")
    k.add("tower", 0.62, 0.06, 0.0, turn=0, depth="big")
    k.add("power_strip", -0.1, 0.03, 0.0)
    k.add("cassette_player", -0.30, 0.10, top, turn=15, scale=0.7, depth="small")
    o.put("chair_gaming", -12.42, -19.62, R["left"] + 0.55, depth="big")
    for i, (x, y, tn) in enumerate(((-12.95, -20.62, 0.2), (-12.83, -20.55, 1.0), (-12.88, -20.42, 2.0))):
        o.put(f"can_{(1, 1, 3)[i]}", x, y, tn, depth="small")
    o.put("can_1", -12.62, -20.5, 0.9, z=0.033, rx=90, depth="small")
    o.put("clothes_a", -11.75, -20.25, 2.0)
    o.put("backpack_slump", -13.0, S - 0.02, R["down"] + 0.2, tint="#6b3a35")
    o.put("sneakers_a", -10.75, -19.55, 0.3)
    window(o, -11.04, "#2f3a50")
    o.wall("poster_space", L1, -18.45, R["right"], 1.25)
    o.wall("poster_film", A0, -18.1, R["left"], 1.22)
    o.wall("photos_wall", -11.2, S, R["down"], 1.72)
    o.wall("switch", -11.42, S, R["down"])
    o.wall("vent", -9.0 - 2.0, S, R["down"], 2.55)
    o.ceiling("smoke_alarm", -12.6, -17.9)

    # Bedroom 2: the engineer ---------------------------------------------------------
    o = Dress(b, "home bed 2", 2).room(near=0.5, behind=True, **HOME)
    q = o.put("bedframe", -6.32, OUT + 0.03, R["up"], solid=(1.05, 2.0, 0.6), label="bed 2")
    q.add("mattress", depth="big")
    q.add("duvet_made", tint="#b08a3e", depth="big")
    q.add("pillow_full", 0, 0.32, 0.56, turn=-4, depth="big")
    q.add("laptop", 0.1, 1.45, 0.61, turn=170)
    k = o.put("desk_oak", B1, -19.75, R["right"], solid=(1.25, 0.64, 0.75), label="desk 2")
    k.add("monitor_cad", -0.30, 0.08, 0.745, turn=-10, depth="big")
    k.add("monitor_code", 0.31, 0.08, 0.745, turn=10, depth="big")
    k.add("keyboard", -0.02, 0.38, 0.745)
    k.add("mouse_mat", 0.34, 0.36, 0.745)
    k.add("measuring_tape_01", -0.42, 0.44, 0.745, turn=50, depth="small")
    k.add("adjustable_wrench", -0.36, 0.55, 0.745, turn=80, rx=-90, depth="small")
    k.add("mug", 0.54, 0.34, 0.745, tint="#365f73", depth="small")
    k.add("office_notepads", -0.50, 0.28, 0.745, turn=12, depth="small")
    k.add("power_strip", 0.0, 0.03, 0.0)
    k.add("tower", -0.42, 0.08, 0.0, depth="big")
    o.put("chair_task", -7.85, -19.62, R["left"] - 0.4, tint="#4a5a70", depth="big")
    s = o.put("shelf_books", -6.12, S, R["down"], solid=(0.8, 0.29, 1.8), label="books 2")
    for name, u, h in (("books_a", 0, 0.07), ("books_b", -0.1, 0.44), ("books_c", 0.2, 0.80), ("books_a", 0.0, 1.16), ("books_c", -0.2, 1.50)):
        s.add(name, u, 0.04, h)
    s.add("binder_notebook", 0.22, 0.12, 0.44, scale=0.7, depth="small")
    s.add("gaming_console", -0.16, 0.12, 0.80, scale=0.8, depth="small")
    s.add("vintage_radio_transceiver", 0.14, 0.13, 1.50, scale=0.5)
    s.add("boombox", 0.0, 0.14, 1.80, scale=0.8)
    o.put("metal_toolbox", -8.5, -18.75, 1.2)
    o.put("cardboard_box_01", -7.35, -17.5, 0.5, scale=0.9)
    o.put("clothes_b", -7.3, -18.45, 0.4)
    o.wall("whiteboard", E, -18.35, R["left"], 0.12)
    o.wall("poster_circuit", B1, -19.75, R["right"], 1.55)
    o.wall("outlet", E, -20.3, R["left"])
    window(o, -7.1, "#6d7378")
    o.put("door_room", -7.0, S - 0.02, R["right"] - 0.05, depth="big")

    # Bedroom 3: the one who lifts ------------------------------------------------------
    o = Dress(b, "home bed 3", 2).room(False, behind=True, **HOME)
    q = o.put("bedframe", -12.85, COR - 0.03, R["down"], solid=(1.05, 2.0, 0.6), label="bed 3")
    q.add("mattress", tint="#b9b6ae", depth="big")
    q.add("duvet_thrown", tint="#6d2a30", depth="big")
    q.add("pillow_head", 0.03, 0.33, 0.555, turn=9, tint="#8a8f96", depth="big")
    k = o.put("desk_oak", A0, -11.75, R["left"], solid=(1.25, 0.64, 0.75), label="desk 3")
    k.add("monitor_chat", 0.0, 0.08, 0.745, depth="big")
    k.add("keyboard", 0.0, 0.36, 0.745, turn=-5)
    k.add("tub_powder", 0.46, 0.16, 0.745)
    k.add("tub_powder", 0.44, 0.36, 0.745, scale=0.8, turn=80)
    k.add("modified_thermos", -0.46, 0.22, 0.745, scale=0.8, depth="small")
    k.add("bananas", -0.44, 0.44, 0.745, turn=120, scale=0.9, depth="small")
    k.add("power_strip", 0.1, 0.03, 0.0, depth="small")
    o.put("chair_task", -11.45, -12.0, R["right"] - 0.6, tint="#6a6660", depth="big")
    o.put("dumbbells", -13.05, -14.0, R["right"])
    o.put("basket_full", -13.22, N + 0.02, R["up"])
    o.put("football", -11.95, -13.35, 0.8)
    o.put("boombox", -13.2, -13.35, R["right"], scale=0.8)
    o.put("clothes_b", -12.0, -12.95, 2.2)
    o.put("sneakers_c", -12.05, -11.2, 0.5)
    o.put("towel_dropped", -11.75, -11.2, 0.5, tint="#8d949a")
    o.put("bottle_water", -12.15, -11.9, 0, depth="small")
    o.wall("poster_lift", L1, -13.5, R["right"], 1.25)
    o.wall("dartboard", -11.5, COR, R["down"], 1.5)
    o.wall("outlet", L1, -12.3, R["right"])
    o.put("door_room", -12.0, N + 0.02, R["up"] + math.pi / 2 - 0.06, depth="big")

    # Bedroom 4: plants, noodles, and a rifle at the back of the closet --------------------
    o = Dress(b, "home bed 4", 2).room(False, behind=True, **HOME)
    q = o.put("bedframe", -6.32, COR - 0.03, R["down"], solid=(1.05, 2.0, 0.6), label="bed 4")
    q.add("mattress", depth="big")
    q.add("duvet_made", tint="#74866a", depth="big")
    q.add("pillow_full", 0.0, 0.32, 0.56, turn=5, tint="#d8cfb8", depth="big")
    q.add("scatter_cushion", -0.2, 0.52, 0.62, rx=-48, turn=12, tint="#a8763c")
    q.add("Ukulele_01", 0.12, 1.35, 0.66, turn=60, rx=-88)
    k = o.put("desk_oak", E, -14.2, R["left"], solid=(1.25, 0.64, 0.75), label="desk 4")
    k.add("laptop", 0.02, 0.34, 0.745, turn=186)
    k.add("desk_lamp_arm_01", -0.46, 0.18, 0.745, turn=30, scale=0.6)
    k.add("potted_plant_04", 0.46, 0.14, 0.745)
    k.add("calathea_orbifolia_01", 0.44, 0.44, 0.745, scale=0.45)
    k.add("tea_set_01", -0.28, 0.30, 0.745, scale=0.8, depth="small")
    k.add("ramen_cup", 0.28, 0.5, 0.745, depth="small")
    o.put("wooden_stool_01", -6.75, -14.2, 0.3)
    o.put("potted_plant_02", -7.35, COR - 0.42, 0.3, depth="big")
    o.put("potted_plant_01", -8.35, -12.72, 1.1, scale=0.8, depth="big")
    o.put("watering_can_metal_01", -7.95, -11.2, 2.0, depth="small")
    o.put("wicker_basket_02", -7.3, -11.9, 0.4)
    o.wall("poster_plants", E, -12.6, R["left"], 1.35)
    o.wall("poster_river", -8.2, COR, R["down"], 1.5)
    o.wall("photos_wall", E, -14.2, R["left"], 1.75)
    c = o.put("closet_sides", B1, -14.24, R["right"], depth="big")
    c.add("rail_coats", 0.28, 0.0, 0.18, depth="big", scale=0.95)
    c.add("rifle_case", 0.46, 0.02, 0.0, turn=-6, depth="big")
    c.add("fishermans_hat", 0.42, 0.2, 2.0, scale=0.95)
    c.add("boots", 0.14, 0.12, 0.0)
    c.add("rubber_boots", 0.3, 0.36, 0.0, turn=20, depth="small")
    c.add("folded_stack", 0.18, 0.05, 1.98)

    b.mark("Mission", "Closet with the rifle case", -7.75, -13.75, z, "bedroom 4; the case stands at the left end, at the back")
    b.mark("Mission", "Television: middle of the picture", L0 - 0.183, -18.05, z + 0.825, "1.21 x 0.68 m, faces the sofa; the balcony door is 100 degrees to its left")
    b.mark("Mission", "Bedside crate, top", -11.70, -17.39, z + 0.5, "clear patch 0.15 x 0.2 m towards the bed")

    # Baths ------------------------------------------------------------------------------
    m = Dress(b, "home bath south", 2).room(False, behind=True, **HOME)
    bath(b, m, OUT, -18.72, True, True, "#5f8a90", "#3d7f86")
    half_bath(b, m, -18.6, S)
    m = Dress(b, "home bath north", 2).room(False, behind=True, **HOME)
    half_bath(b, m, N, -13.16, west=True)
    bath(b, m, -13.04, COR, False, True, "#7c6a86", "#c8c0d0")

    # Balcony ------------------------------------------------------------------------------
    o = Dress(b, "home balcony", 2).room()
    deck = "w29.2.11d"
    put = lambda name, x, y, tn=0.0, h=0.0, **kw: o.put(name, x, y, tn, z=h, on=deck, **kw)
    put("plastic_monobloc_chair_01", -16.9, -22.35, R["right"] - 0.35, depth="big")
    put("plastic_monobloc_chair_01", -15.0, -22.55, R["left"] + 0.5, depth="big", tint="#c9d2cc")
    put("folding_wooden_stool", -16.15, -22.78, 0.2, scale=0.8)
    put("ashtray", -16.2, -22.8, 0, 0.352, depth="small")
    put("bottle_beer", -16.02, -22.72, 1, 0.352, depth="small")
    put("bottle_beer", -14.72, -22.92, 1, depth="small")
    put("pot_dead", -14.78, -21.95, 0.4)
    put("pot_dead", -17.12, -22.9, 2.0, scale=1.15)
    put("small_lpg_tank", -14.72, -22.25, 0.2, scale=0.75)
    put("leaves", -17.32, -23.0, 0.0, depth="small")
    for x in (-16.9, -14.95):
        o.raw("bulb_string", x, -23.02, z + 1.06, 0.0, "w29.2.11r")


def half_bath(b, d, y0, y1, west=False):
    """The two small ones, 1.3 x 1.43 to 1.75: shower tub left out, basin and toilet side by side."""
    x = (A1 + B0) / 2
    if west:
        d.put("tub", x, y1, R["down"], solid=(0.9, 0.5, 0.44), shift=-0.19, scale=0.89)  # not solid at the door end, which it half covers
        d.raw("shower_curtain", x, y1 - 0.70, d.z, R["down"], b.floor_at(x, y1 - 0.4, 2), tint="#a8553f", scale=0.88, depth="big")
        wx, f = B0, R["left"]
        v = d.put("vanity", wx, y0 + 0.42, f, depth="big")
        d.wall("mirror_bath", wx, y0 + 0.42, f)
        d.wall("bulbs_bath", wx, y0 + 0.42, f)
        v.add("brush_cup", -0.2, 0.02, 0.852, depth="small")
        return
    wx, f = A1, R["right"]
    v = d.put("vanity", wx, y0 + 0.36, f, depth="big")
    d.wall("mirror_bath", wx, y0 + 0.36, f)
    d.wall("bulbs_bath", wx, y0 + 0.36, f)
    v.add("brush_cup", 0.2, 0.02, 0.852, depth="small")
    d.put("toilet", wx, y0 + 0.98, f)
    d.wall("towel_hung", -9.35, y0, R["up"], tint="#a8894e")


def lamps(b, light):
    """One source to a room before the power is on: screens in the bedrooms, a bulb over one basin, the fridge, the television, the lamp by the sofa."""
    s, z0 = 2, 2 * 3.25
    f = lambda x, y: b.floor_at(x, y, s)
    small = lambda x, y, h, cd, colour, radius, **kw: b.lamp(x, y, z0 + h, cd, colour, radius, f(x, y), False, **kw)
    small(-14.0, -18.1, 0.85, 34, 0x9fb4ff, 5.5)
    small(-17.95, -16.92, 1.45, 55, 0xffcf94, 4.6)
    # Under each group of string lamps a warm pool that runs down its wall. Together they give as much light as the three bare points before (340 lumens).
    for x, y, d in ((W0 + 0.34, -19.45, (-0.3, 0, -1)), (W0 + 0.34, -16.75, (-0.3, 0, -1)), (-15.7, -21.0, (0, -0.3, -1)), (L0 - 0.34, -19.6, (0.3, 0, -1))):
        L = math.hypot(*d)
        small(x, y, 2.52, 17, 0xffa850, 3.4, direction=tuple(v / L for v in d), angle=1.45, softness=1.0)
    small(L0 - 0.72, -11.62, 0.95, 20, 0xe8f4ff, 3.4)
    small(L0 - 0.35, -13.18, 1.38, 9, 0xffc98a, 3.6, direction=(0, 0, -1), angle=1.35, softness=0.6)
    small((A1 + B0) / 2, -19.65, 2.0, 26, 0xffe0b0, 2.6)
    small(L1 + 0.42, -19.75, 1.12, 26, 0x86a8ff, 4.2)
    small(L1 + 0.55, -20.4, 0.32, 6, 0xc04cff, 2.4)
    small(B1 + 0.42, -19.75, 1.08, 14, 0x9fc4ff, 3.8)
    small(A0 - 0.42, -11.75, 1.08, 11, 0xcfe0ff, 3.6)
    small(E - 0.42, -14.2, 1.2, 11, 0xffd9a8, 3.4)


def neighbour(b, X):
    """Next door, x -5.51 to 3.31, partition at X. She leaves for home tomorrow: half packed, very tidy, a camera tripod kind of person."""
    d = Dress(b, "next living", 2).room(near=0.5, **NEXT)
    W, E2, N2 = -5.51, X - 0.062, -10.88
    s = d.put("sofa_end", W, -18.5, R["right"], solid=(1.5, 0.92, 0.6), label="next couch", tint="#8a7a66")
    s.add("scatter_cushion", -0.42, 0.34, 0.44, turn=-14, rx=-24, tint="#7c3550")
    s.add("scatter_cushion", 0.40, 0.34, 0.44, turn=12, rx=-26, tint="#c9b98a")
    s.add("folded_stack", 0.05, 0.50, 0.44, turn=8)
    t = d.put("modern_coffee_table_01", W + 1.55, -18.5, 0.0, solid=(0.6, 1.2, 0.39), label="next low table", back=-0.6)
    t.add("tea_set_01", -0.05, 0.25, 0.392, turn=-30)
    t.add("mug", 0.12, 0.05, 0.392, tint="#c9b48c", depth="small")
    t.add("book_open", -0.05, -0.25, 0.392, turn=80)
    t.add("remote", 0.18, -0.42, 0.392, turn=12, depth="small")
    d.put("rug", W + 1.9, -18.5, 0.0)
    n = d.put("tv_bench", E2, -19.3, R["left"], solid=(1.9, 0.42, 0.42), label="next tv")
    n.add("books_a", 0.62, 0.05, 0.127, scale=0.85)
    n.add("potted_plant_04", 0.8, 0.2, 0.41)
    n.add("standing_picture_frame_01", -0.75, 0.18, 0.41, turn=15)
    n.add("router", 0.4, 0.1, 0.41, depth="small")
    k = d.put("kitchen_run", W + 1.75, N2, R["down"], solid=(2.1, 0.62, 0.92), label="next kitchen")
    k.add("range_cooker", -0.1, 0.0, 0.0, depth="big")
    k.add("microwave", -0.1, 0.0, 0.0, depth="big")
    k.add("coffee_maker", 0.45, 0.06, 0.918)
    k.add("potted_plant_04", 0.92, 0.12, 0.918)
    k.add("soap_sink", -0.62, 0.05, 0.918, depth="small")
    k.add("dish_rack", -0.80, 0.18, 0.918, scale=0.85)
    f = d.put("fridge_shut", W, -12.45, R["right"], solid=(0.82, 0.66, 1.75), label="next fridge")
    f.add("fridge_papers", 0.0, 0.692, 0.0)
    t = d.put("dining_table", W + 0.02, -14.7, R["right"], solid=(1.2, 0.8, 0.75), label="next table solid")
    t.add("laptop", 0.0, 0.42, 0.75, turn=0)
    t.add("parcel_small", -0.38, 0.2, 0.75, turn=12)
    t.add("mug", 0.35, 0.5, 0.75, tint="#7f9ea6", depth="small")
    t.add("binder_notebook", 0.36, 0.2, 0.75, turn=15, depth="small")
    d.put("dining_chair_02", W + 1.25, -14.65, R["left"] - 0.15)
    d.put("dining_chair_02", W + 0.5, -15.75, 0.1)
    d.put("vintage_suitcase", -2.0, -12.0, 0.4)
    d.put("vintage_suitcase", -1.55, -11.35, -0.5, tint="#7a5a4a")
    d.put("parcel_big", E2 - 0.45, -15.6, 1.4)
    d.put("cardboard_box_01", E2 - 0.4, -14.95 - 0.95, 0.2, scale=0.9)
    d.put("tree_small", W + 0.45, -19.95, 0.4, scale=0.85, depth="big")
    d.put("potted_plant_01", E2 - 0.4, -20.35, 0.5, scale=0.9, depth="big")
    d.put("sneakers_b", -2.4, -11.2, 3.0)
    d.wall("framed_river", W, -18.6, R["right"], 0.1)
    d.wall("framed_plants", W, -16.6, R["right"], 0.1)
    d.wall("calendar", W, -13.5, R["right"], 1.4)
    d.wall("photos_wall", E2, -18.0, R["left"], 1.8)
    # Her balcony door stands open: she is out there with a camera
    d.wall("curtain_rod", -4.1, OUT, R["up"], 0.02)
    d.wall("curtain_side", -5.12, OUT, R["up"], tint="#c9b9a0", depth="big")
    d.wall("curtain_side", -2.86, OUT, R["up"], tint="#c9b9a0", depth="big")
    o = Dress(b, "next balcony", 2).room()
    deck = "w27.2.126d"
    o.put("plastic_monobloc_chair_01", -5.15, -21.75, R["right"] - 0.3, on=deck, depth="big", tint="#c9d2cc")
    o.put("pot_dead", -2.95, -22.05, 0.4, on=deck)
    o.put("potted_plant_02", -3.0, -21.6, 1.2, on=deck, scale=0.75, depth="big")
    o.put("mug", -5.35, -22.25, 0.5, on=deck, tint="#7f9ea6", depth="small")
    for x in (-5.05, -3.12):
        o.raw("bulb_string", x, -22.33, o.z + 1.06, 0.0, "w27.2.126r")
    c = b.panels[deck]["centre"]
    b.mark("Mission", "Neighbour's balcony, middle", c.x, c.y, o.z, "she stands here; free floor 0.7 m around, 12 m from the home balcony")
    e = Dress(b, "next bedrooms", 2).room(False, behind=True, **NEXT)
    w = X + 0.062
    for i, (x, y, f_, cover) in enumerate(((2.55, OUT + 0.03, R["up"], "#b8a0a8"), (2.55, N2, R["down"], "#4d7f86"))):
        q = e.put("bedframe", x, y, f_, solid=(1.05, 2.0, 0.6), label=f"next bed {i + 1}")
        q.add("mattress", depth="big")
        q.add("duvet_made" if i == 0 else "duvet_thrown", tint=cover, depth="big")
        q.add("pillow_full", 0, 0.32, 0.56, turn=4, depth="big")
        if i == 0:
            q.add("vintage_suitcase", 0.0, 1.5, 0.66, turn=95, rx=-90)
            q.add("folded_stack", -0.25, 0.95, 0.66, turn=10)
    k = e.put("desk_oak", 3.30, -14.9, R["left"], solid=(1.25, 0.64, 0.75), label="next desk")
    k.add("monitor_off", 0, 0.08, 0.745, depth="big")
    k.add("keyboard", 0, 0.38, 0.745)
    k.add("books_pile", 0.44, 0.12, 0.745)
    e.put("chair_task", 2.3, -14.85, R["right"] + 0.3, tint="#6a6660", depth="big")
    e.put("shelf_books", w + 0.55, -16.27, R["down"], solid=(0.8, 0.29, 1.8), label="next drawers").add("books_a", 0, 0.04, 0.44)
    e.put("clothes_b", 0.6, -19.2, 0.4)
    e.wall("framed_space", 1.5, -16.27, R["down"], 0.1)
    e.wall("poster_concert", 3.30, -13.2, R["left"], 1.3)
    window(e, 1.9, "#8d6f78")


def front_door(b):
    """Opened outwards and folded flat against the corridor wall, so nothing stands between the player leaving and the lens behind them. Runs after the corridors."""
    x, y = FRONT
    z = 2 * 3.25
    # Nothing leans where the leaf lies
    keep = []
    for p in b.props:
        u, v = b.local(p[1], p[3])
        h = p[2] - b.info["origin"][1] - z
        if not (p[10] == "corridor 2 n" and not p[0].startswith(("skin-", "plate_")) and x - 1.45 < u < x + 0.1 and v < y + 0.55 and -0.1 < h < 2.2):
            keep.append(p)
    print(f"front door: {len(b.props) - len(keep)} things moved out of its way")
    b.props = keep
    wall = min((n for n in b.panels if n.startswith("h2.-1.")), key=lambda n: abs(b.panels[n]["centre"].x - x))
    Dress(b, "corridor 2 n", 2).raw("door_flat", x, y, z + 0.003, math.pi - 0.06, wall, depth="big")

