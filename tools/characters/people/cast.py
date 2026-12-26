"""Everybody who is not a player and not a soldier. Invented people: every face comes from sliders, none from a picture of anybody.

`people` maps an id to who they are (body, face, skin, hair) and what they wear. Order matters: src/client/stage/folk reads it from the packs.
sheet: skin of the young, the middle-aged or the old, see textures.py. tone multiplies it. size: height in metres, and head, shoulders, hands, feet against the players' body.
"""
from wear import *  # noqa: F401,F403

CAST = {}
# Some people are called like the garment they wear.
W_hoodie, W_wind, W_cardi = hoodie, windbreaker, cardigan


def cast(sex, age, **p):
    def keep(fn):
        CAST[fn.__name__] = (dict(sex=sex, age=age, **p), fn); return fn
    return keep


F = lambda **k: {n.replace("_", "-"): v for n, v in k.items()}


@cast("f", 63, weight=0.72, muscle=0.35, cup=0.55, firm=0.35, belly=0.12, race=(1, 0.05, 0), sheet="old_f", tone=(246, 236, 230), hair="bob02", part=-0.020, hem=1.548, volume=1.15, wave=0.25, color=(176, 170, 162), browc=(120, 108, 98), iris=(86, 104, 112), size=(1.62, 1.0, 0.92, 0.90, 0.90),
      face=F(head_oval=0.3, cheek_bones=0.3, cheek_volume=-0.25, nose_scale_vert=0.25, nose_point=-0.15, mouth_scale_horiz=-0.1, mouth_upperlip_volume=-0.35, chin_width=0.15, eye_height2=-0.15))
def robe(k, p):
    """Came down in her dressing gown and slippers."""
    person(k, p, chest=1.33, wide=0.16, legs=0.62); n = len(k.items); dress(k, (206, 204, 196), hem=0.44); m = len(k.items); gown(k, (112, 60, 78)); tuck(k, n, m, added(k, m)); slippers(k, (112, 86, 96))


@cast("m", 44, weight=0.66, muscle=0.5, belly=0.16, race=(1, 0.1, 0.05), sheet="mid_m", tone=(236, 222, 212), beard=0.95, hair="crop", color=(62, 47, 36), iris=(70, 84, 70), size=(1.79, 1.0, 1.0, 1.0, 1.0),
      face=F(head_square=0.35, chin_width=0.3, chin_prominent=0.15, nose_width2=0.25, nose_hump=0.2, eyebrows_angle=-0.15, eye_height2=-0.1, mouth_scale_horiz=0.1, forehead_scale_vert=0.15))
def nightcoat(k, p):
    """Pyjama trousers, the T-shirt he slept in, a winter coat over it, and only one shoe."""
    person(k, p, chest=1.36, wide=0.17, feet=True); pyjamas(k, (92, 108, 134)); n = len(k.items); shoes(k, (70, 58, 50), trim=(52, 42, 36)); one_side(k, n, -1); n = len(k.items); s = sleep_shirt(k, (150, 146, 138), hem=0.90); inner = body_of(k, "jersey"); m = len(k.items); c = long_coat(k, (58, 58, 62)); tuck(k, n, m, added(k, m)); covered(inner, c, 0.08, lambda q: (np.abs(q[:, 0]) < 0.11) & (q[:, 2] < 0) | (q[:, 1] > 1.40))


def body_of(k, mat):
    """The largest piece of a cloth added so far."""
    return max((c for g, c in k.items if c.mat == mat), key=lambda c: len(c.v))


def inner_of(k, c, mat, width=0.11, margin=0.08):
    """Drops what a coat hides of the garment under it."""
    covered(body_of(k, mat), c, margin, lambda q: (np.abs(q[:, 0]) < width) & (q[:, 2] < 0) | (q[:, 1] > 1.40))


ALL = Surface  # the blanket is laid over a merged surface of everything worn


def worn(k):
    parts = [c for g, c in k.items if g in ("body", "shoes") and c.mat not in ("skin", "eye", "hair", "glass", "stitch") and len(c.v) > 400]; v, f, w = merge([type("C", (), dict(v=c.v, f=c.f, w=(c.w if c.w.shape[1] == len(B.NAMES) else cloth_widen(c.w))))() for c in parts]); return Surface(v, f, w)


def cloth_widen(w):
    out = np.zeros((len(w), len(B.NAMES))); out[:, : w.shape[1]] = w; return out


# ---------------------------------------------------------------- woken by the noise

@cast("f", 21, weight=0.42, muscle=0.5, cup=0.45, firm=0.7, race=(0.5, 1, 0.1), sheet="dark_young_f", tone=(255, 246, 236), hair="crop", color=(30, 24, 21), iris=(48, 30, 20), size=(1.68, 1.0, 0.90, 0.88, 0.88),
      face=F(head_oval=0.35, cheek_bones=0.35, mouth_lowerlip_volume=0.3, mouth_upperlip_volume=0.25, nose_width2=0.25, eye_scale=0.2, chin_height=-0.1))
def barefoot(k, p):
    """Ran out in a T-shirt far too big for her, no shoes."""
    person(k, p, arms="short", chest=1.36, wide=0.17, legs=1.0); leggings(k, (46, 46, 52), low=0.52); sleep_shirt(k, (170, 176, 166), hem=0.865, sleeve=0.80)


@cast("m", 74, weight=0.40, muscle=0.3, race=(1, 0.05, 0.15), sheet="old_m", tone=(250, 238, 228), beard=0.6, hair="wreath", color=(196, 192, 186), browc=(150, 146, 140), iris=(92, 108, 120), whiskers=("moustache", (188, 184, 178), 0.012), size=(1.71, 1.0, 0.95, 1.0, 0.98),
      face=F(head_rectangular=0.3, cheek_volume=-0.4, cheek_bones=0.35, nose_scale_vert=0.35, nose_hump=0.35, nose_point=-0.2, mouth_upperlip_volume=-0.5, mouth_lowerlip_volume=-0.3, chin_prominent=0.2, eye_height2=-0.25))
def shawl(k, p):
    """Striped pyjamas, slippers, and a blanket somebody put round him."""
    person(k, p, chest=1.36, wide=0.17); pyjamas(k, (86, 100, 122)); slippers(k, (78, 62, 50)); shirt(k, (98, 112, 134), "pyjama"); m = len(k.items); blanket(k, worn(k), (112, 46, 40)); tuck(k, 0, m, added(k, m))


@cast("m", 31, weight=0.46, muscle=0.62, race=(1, 0.25, 0.25), sheet="young_m", tone=(214, 190, 172), beard=1.0, hair="wave", color=(38, 28, 22), iris=(60, 40, 24), size=(1.80, 0.99, 1.0, 1.0, 1.0), whiskers=("beard", (36, 27, 22), 0.007),
      face=F(head_oval=0.3, nose_scale_vert=0.2, nose_hump=0.2, eyebrows_angle=0.1, cheek_bones=0.25, chin_width=0.15))
def oneshoe(k, p):
    """Jeans pulled on in the dark, one trainer, the other lost on the stairs."""
    person(k, p, arms="short", chest=1.36, wide=0.17, feet=True); jeans(k, (54, 66, 92)); n = len(k.items); shoes(k, (196, 192, 184), trim=(60, 72, 96)); one_side(k, n, 1); sleep_shirt(k, (84, 92, 84), hem=0.93)


@cast("f", 34, weight=0.45, muscle=0.45, cup=0.4, firm=0.6, race=(0.1, 0, 1), sheet="young_f", tone=(246, 228, 204), hair="bob02", part=0.004, hem=1.556, volume=0.8, color=(24, 20, 20), iris=(44, 28, 20), size=(1.60, 1.01, 0.89, 0.88, 0.87),
      face=F(head_round=0.3, cheek_volume=0.15, nose_scale_vert=-0.15, nose_width2=0.1, eye_scale=0.05, mouth_scale_horiz=-0.1, chin_height=-0.1))
def parka(k, p):
    """A parka with a fur edge over flowered pyjamas, trainers without socks."""
    person(k, p); pyjamas(k, (190, 186, 178), "floral"); shoes(k, (176, 178, 182), trim=(120, 126, 136)); m = len(k.items); c = long_coat(k, (70, 82, 62), "canvas", hem=0.68, collar=0.05, half=0.012); tuck(k, 0, m, added(k, m)); fur_collar(k, c)


@cast("f", 54, weight=0.98, muscle=0.4, cup=0.7, firm=0.35, belly=0.2, race=(0.7, 0.5, 0.1), sheet="mid_f", tone=(206, 178, 156), hair="ponytail01", color=(66, 50, 42), iris=(56, 38, 26), size=(1.61, 1.0, 0.95, 0.92, 0.92),
      face=F(head_fat=0.35, cheek_volume=0.35, head_round=0.3, nose_width2=0.3, mouth_lowerlip_volume=0.15, chin_width=0.2))
def nightdress(k, p):
    """A flowered nightdress, a cardigan thrown over it, bare legs in slippers."""
    person(k, p, chest=1.33, wide=0.16, legs=0.66); n = len(k.items); dress(k, (122, 134, 158), "floral", hem=0.46); m = len(k.items); W_cardi(k, (150, 128, 104)); tuck(k, n, m, added(k, m)); slippers(k, (86, 98, 118))


@cast("m", 38, weight=1.45, muscle=0.5, belly=0.55, race=(1, 0.3, 0.1), sheet="mid_m", tone=(232, 212, 198), beard=1.0, hair="crop", color=(52, 38, 30), iris=(74, 60, 40), whiskers=("beard", (58, 42, 32), 0.012), size=(1.84, 1.0, 1.05, 1.04, 1.02),
      face=F(head_fat=0.7, head_round=0.45, cheek_volume=0.5, chin_width=0.35, nose_volume=0.2, eye_height2=-0.1))
def heavy(k, p):
    """A big man in joggers and an old T-shirt, barefoot."""
    person(k, p, arms="short", chest=1.36, wide=0.17, feet=True); joggers(k, (70, 70, 76)); sleep_shirt(k, (58, 70, 96), hem=0.90, sleeve=0.75)


@cast("f", 19, weight=0.40, muscle=0.45, cup=0.4, firm=0.75, race=(1, 0, 0.1), sheet="young_f", tone=(255, 242, 236), hair="ponytail01", color=(120, 78, 48), browc=(92, 62, 42), iris=(82, 104, 88), size=(1.66, 1.0, 0.89, 0.88, 0.88),
      face=F(head_oval=0.3, nose_scale_vert=-0.1, nose_point=0.2, cheek_volume=0.2, eye_scale=0.2, mouth_scale_horiz=0.05))
def bun(k, p):
    """A boyfriend's hooded jumper over leggings, socks and no shoes."""
    person(k, p, feet=True); leggings(k, (40, 42, 48), low=0.07); s, _ = W_hoodie(k, (128, 126, 128), 0.86); hood_down(k, s, (120, 118, 120))


@cast("f", 6, weight=0.45, muscle=0.4, cup=0.0, race=(1, 0.3, 0.2), sheet="young_f", tone=(250, 232, 220), hair="bob02", part=0.0, hem=1.542, volume=0.9, color=(92, 64, 44), iris=(60, 44, 30), size=(1.16, 1.30, 0.94, 1.0, 1.0),
      face=F(eye_scale=0.15, cheek_volume=0.2))
def child(k, p):
    """Six years old, in pyjamas with flowers and a jumper. Carried, or at somebody's hand."""
    person(k, p, feet=True); pyjamas(k, (206, 188, 192), "floral"); s, _ = W_hoodie(k, (178, 96, 74), 0.90); hood_down(k, s, (170, 90, 70))


# ---------------------------------------------------------------- already dressed

@cast("m", 20, weight=0.42, muscle=0.5, race=(0.4, 0, 1), sheet="young_m", tone=(238, 214, 188), beard=0.3, hair="swept", color=(22, 19, 19), iris=(42, 28, 20), size=(1.75, 1.0, 0.97, 0.98, 0.98),
      face=F(head_oval=0.2, cheek_bones=0.2, nose_width2=0.1, eye_scale=0.05, chin_height=0.05))
def hoodie(k, p):
    """A student in a maroon hooded jumper. The only one in one."""
    person(k, p); joggers(k, (56, 58, 64)); shoes(k, (44, 46, 52), (196, 192, 184), trim=(90, 34, 40)); s, _ = W_hoodie(k, (92, 34, 40)); hood_down(k, s, (86, 32, 38))


@cast("f", 28, weight=0.34, muscle=0.7, cup=0.35, firm=0.85, race=(0.2, 1, 0), sheet="dark_young_f", tone=(236, 222, 212), hair="ponytail01", color=(26, 21, 19), iris=(44, 28, 20), size=(1.73, 0.98, 0.91, 0.90, 0.90),
      face=F(head_oval=0.45, cheek_bones=0.4, nose_width2=0.2, mouth_lowerlip_volume=0.3, chin_height=0.1))
def runner(k, p):
    """Was out running before it was light."""
    person(k, p); leggings(k, (34, 38, 46)); shoes(k, (214, 92, 54), (226, 222, 212), trim=(40, 44, 54)); W_wind(k, (52, 96, 108), (206, 212, 208))


@cast("f", 41, weight=0.60, muscle=0.45, cup=0.55, firm=0.5, race=(0.1, 1, 0.05), sheet="dark_young_f", tone=(214, 198, 188), hair="ponytail01", color=(28, 22, 20), iris=(40, 26, 18), size=(1.65, 1.0, 0.92, 0.91, 0.91),
      face=F(head_round=0.3, cheek_volume=0.3, nose_width2=0.35, mouth_lowerlip_volume=0.35, mouth_scale_horiz=0.1))
def nurse(k, p):
    """Came off the night shift, still in scrubs."""
    person(k, p, arms="short", chest=1.33, wide=0.16); pyjamas(k, (44, 104, 108), "canvas"); shoes(k, (222, 220, 214), trim=(196, 196, 190)); scrubs(k, (44, 104, 108))


@cast("m", 29, weight=0.52, muscle=0.6, race=(1, 0.6, 0.2), sheet="young_m", tone=(190, 158, 136), beard=0.8, hair="crop", color=(26, 21, 19), iris=(50, 32, 20), size=(1.74, 1.0, 1.0, 1.0, 1.0),
      face=F(head_square=0.2, nose_width2=0.2, mouth_lowerlip_volume=0.2, eyebrows_angle=-0.05))
def courier(k, p):
    """Was delivering parcels: a brown jacket with an orange band, a cap."""
    person(k, p, cover=lambda h: cap(h, (82, 56, 36), "canvas")); jeans(k, (62, 52, 44), (92, 78, 62), "canvas"); shoes(k, (50, 44, 40), (60, 56, 50), boot=True, lace=(40, 36, 32), gum=(40, 36, 32)); W_wind(k, (92, 62, 38), (214, 116, 40))


@cast("m", 67, weight=0.58, muscle=0.5, race=(1, 0.05, 0), sheet="old_m", tone=(238, 214, 198), beard=0.8, hair="crop", color=(168, 164, 156), browc=(140, 134, 126), iris=(88, 112, 128), whiskers=("moustache", (178, 172, 162), 0.013), size=(1.82, 1.0, 1.0, 1.04, 1.02),
      face=F(head_rectangular=0.35, chin_width=0.25, chin_prominent=0.2, nose_volume=0.3, cheek_volume=-0.25, mouth_upperlip_volume=-0.4, eye_height2=-0.25))
def rancher(k, p):
    """A ranch coat with a fleece collar, jeans, boots, a felt hat."""
    person(k, p, cover=brimmed); jeans(k, (58, 70, 94)); shoes(k, (104, 70, 44), (66, 54, 44), boot=True, trim=(84, 56, 36), lace=(70, 50, 36), gum=(46, 40, 34)); n = len(k.items); s, body = flannel(k, (74, 86, 108)); m = len(k.items); c = work_jacket(k, (134, 102, 66)); tuck(k, n, m, added(k, m)); covered(body, c, 0.07, lambda q: SEEN(q) | (q[:, 1] > 1.42)); fur_collar(k, c, (196, 178, 146))


@cast("m", 51, weight=0.72, muscle=0.45, belly=0.22, race=(1, 0.1, 0.1), sheet="mid_m", tone=(250, 232, 222), beard=0.5, hair="wreath", color=(84, 72, 62), iris=(80, 96, 104), size=(1.77, 1.0, 0.98, 0.99, 0.99),
      face=F(head_oval=0.25, head_fat=0.25, chin_width=0.1, nose_scale_vert=0.15, nose_volume=0.15, cheek_volume=0.15))
def office(k, p):
    """Shirt, tie and slacks. His jacket is still on a chair somewhere."""
    h = person(k, p); k.add("body", glasses(h, 0.0235, (60, 58, 56))); slacks(k, (62, 62, 68)); shoes(k, (44, 34, 30), (40, 34, 30), trim=(38, 30, 26), lace=(34, 28, 24), gum=(34, 28, 24)); shirt(k, (178, 190, 206), tie=(92, 34, 40))


@cast("m", 57, weight=0.70, muscle=0.6, belly=0.18, race=(1, 0.35, 0.35), sheet="mid_m", tone=(196, 164, 142), beard=0.9, hair="crop", color=(70, 64, 60), iris=(50, 34, 22), whiskers=("moustache", (62, 56, 52), 0.010), size=(1.70, 1.0, 1.02, 1.03, 1.0),
      face=F(head_square=0.3, head_fat=0.2, nose_volume=0.25, nose_width2=0.3, chin_width=0.2))
def maintenance(k, p):
    """Campus maintenance: dark work clothes, a reflective vest."""
    person(k, dict(p, glove=("leather", (150, 122, 84)))); jeans(k, (44, 50, 60), (66, 72, 82), "canvas"); shoes(k, (88, 66, 44), (56, 50, 44), boot=True, trim=(70, 52, 36), lace=(60, 46, 34), gum=(40, 36, 32)); shirt(k, (62, 72, 88), "canvas"); m = len(k.items); vest_hivis(k); tuck(k, 0, m, added(k, m))


@cast("f", 71, weight=0.62, muscle=0.35, cup=0.5, firm=0.3, race=(0.1, 0, 1), sheet="old_f", tone=(240, 220, 196), hair="bob02", part=0.022, hem=1.572, volume=1.2, wave=0.45, color=(120, 116, 114), browc=(90, 84, 80), iris=(44, 30, 24), size=(1.55, 1.02, 0.90, 0.88, 0.88),
      face=F(head_round=0.35, cheek_volume=0.1, nose_width2=0.15, mouth_upperlip_volume=-0.3, eye_height2=-0.2))
def cardigan(k, p):
    """A hand-knitted cardigan over a house dress, thick stockings."""
    h = person(k, p, chest=1.36, wide=0.17); k.add("body", glasses(h, 0.0225, (120, 60, 56))); leggings(k, (92, 78, 68), low=0.07); shoes(k, (70, 56, 50), (60, 52, 46), trim=(60, 48, 42), lace=(60, 48, 42)); n = len(k.items); dress(k, (104, 84, 108), "floral", hem=0.50); m = len(k.items); W_cardi(k, (136, 88, 60)); tuck(k, n, m, added(k, m))


@cast("f", 23, weight=0.44, muscle=0.4, cup=0.45, firm=0.6, race=(1, 0.15, 0.1), sheet="young_f", tone=(236, 212, 192), hair="none", color=(36, 28, 24), iris=(66, 44, 26), size=(1.64, 1.0, 0.90, 0.88, 0.88),
      face=F(head_oval=0.3, nose_scale_vert=0.1, nose_hump=0.1, eye_scale=0.2, mouth_lowerlip_volume=0.15))
def scarf(k, p):
    """A student in a long coat and a headscarf, on her way to the library."""
    person(k, p, cover=lambda h: headscarf(h, (104, 116, 138))); jeans(k, (44, 48, 60)); shoes(k, (196, 190, 180), trim=(150, 144, 136)); m = len(k.items); long_coat(k, (112, 98, 82), hem=0.50, half=0.014); tuck(k, 0, m, added(k, m))


@cast("m", 25, weight=0.36, muscle=0.5, race=(0.1, 1, 0), sheet="dark_young_m", tone=(226, 214, 206), beard=0.5, hair="crop", color=(28, 23, 21), iris=(42, 28, 18), size=(1.86, 0.98, 1.0, 1.02, 1.02),
      face=F(head_oval=0.35, cheek_bones=0.3, nose_width2=0.3, mouth_lowerlip_volume=0.35, chin_prominent=0.1))
def denim(k, p):
    """A washed denim jacket over a pale T-shirt."""
    person(k, p); jeans(k, (40, 42, 48), (70, 72, 78)); shoes(k, (206, 200, 188), trim=(178, 60, 46)); s = tee(k, (196, 190, 176)); neckband(k, s, (186, 180, 166)); inner = body_of(k, "jersey"); m = len(k.items); j = denim_jacket(k, (78, 100, 128)); tuck(k, 0, m, added(k, m)); covered(inner, j, 0.06, lambda q: (SEEN(q) & (q[:, 1] < 1.44)) | ((q[:, 1] > 1.40) & (np.abs(q[:, 0]) < 0.13)))


@cast("m", 72, weight=0.66, muscle=0.4, belly=0.3, race=(0.2, 1, 0.05), sheet="dark_old_m", tone=(226, 214, 208), beard=0.9, hair="wreath", color=(150, 146, 142), browc=(120, 114, 110), iris=(44, 30, 22), whiskers=("beard", (112, 108, 104), 0.008), size=(1.76, 1.0, 0.98, 1.02, 1.0),
      face=F(head_oval=0.2, nose_width2=0.4, nose_volume=0.25, mouth_lowerlip_volume=0.25, cheek_volume=-0.1, eye_height2=-0.15))
def vest(k, p):
    """A quilted vest over a checked shirt, corduroys, a wool cap."""
    person(k, p, cover=lambda h: beanie(h, (74, 58, 48))); jeans(k, (112, 88, 62), (128, 102, 74), "rib"); shoes(k, (76, 56, 42), (60, 54, 46), boot=True, trim=(62, 46, 36), lace=(52, 40, 32), gum=(40, 36, 32)); s, body = flannel(k, (108, 52, 40)); m = len(k.items); j = puffer(k, (52, 60, 76)); tuck(k, 0, m, added(k, m)); covered(body, j, 0.08, lambda q: SEEN(q) | (q[:, 1] > 1.44) | (q[:, 1] < 0.93))


@cast("m", 40, weight=0.60, muscle=0.75, race=(1, 0.5, 0.2), sheet="mid_m", tone=(208, 178, 156), beard=1.0, hair="crop", color=(30, 24, 21), iris=(52, 34, 22), whiskers=("beard", (34, 27, 23), 0.006), size=(1.78, 0.99, 1.03, 1.05, 1.02),
      face=F(head_square=0.35, nose_hump=0.25, nose_width2=0.2, chin_width=0.3, eyebrows_angle=-0.15))
def overall(k, p):
    """A mechanic: dark blue work suit, oil up to the elbows."""
    person(k, p); jeans(k, (44, 58, 84), (62, 78, 106), "canvas"); shoes(k, (46, 40, 36), (44, 40, 36), boot=True, trim=(38, 34, 30), lace=(34, 30, 28), gum=(32, 30, 28)); shirt(k, (46, 60, 86), "canvas")


@cast("m", 46, weight=0.95, muscle=0.5, belly=0.4, race=(1, 0.4, 0.3), sheet="mid_m", tone=(214, 184, 162), beard=0.8, hair="crop", color=(40, 32, 28), iris=(56, 38, 24), whiskers=("moustache", (40, 32, 28), 0.010), size=(1.72, 1.0, 1.02, 1.02, 1.0),
      face=F(head_round=0.4, head_fat=0.4, cheek_volume=0.35, nose_volume=0.3, nose_width2=0.3))
def cook(k, p):
    """White cotton, an apron that has seen a day's work."""
    person(k, p); pyjamas(k, (60, 62, 66), "canvas"); shoes(k, (42, 40, 40), (44, 42, 40), trim=(36, 34, 34), lace=(34, 32, 32), gum=(34, 32, 30)); s, _ = shirt(k, (214, 210, 200), "canvas"); apron(k, worn(k))


@cast("m", 60, weight=0.74, muscle=0.6, belly=0.2, race=(0.9, 0.3, 0), sheet="old_m", tone=(226, 196, 176), beard=0.6, hair="crop", color=(142, 136, 128), browc=(116, 108, 100), iris=(84, 98, 90), size=(1.83, 1.0, 1.04, 1.04, 1.03),
      face=F(head_square=0.4, chin_width=0.35, chin_prominent=0.2, nose_volume=0.2, forehead_scale_vert=0.1))
def coach(k, p):
    """The coach: a team windbreaker, joggers, a whistle's cord."""
    person(k, p, cover=lambda h: cap(h, (92, 32, 40), "canvas")); joggers(k, (60, 62, 68)); shoes(k, (206, 204, 198), trim=(92, 32, 40)); W_wind(k, (92, 32, 40), (212, 204, 186))


@cast("f", 47, weight=0.55, muscle=0.45, cup=0.5, firm=0.5, race=(1, 0, 0.05), sheet="mid_f", tone=(248, 232, 222), hair="bob02", part=-0.014, hem=1.538, volume=1.05, wave=0.12, color=(142, 100, 66), browc=(104, 78, 56), iris=(76, 92, 80), size=(1.70, 0.99, 0.92, 0.90, 0.90),
      face=F(head_oval=0.35, cheek_bones=0.3, nose_scale_vert=0.1, mouth_upperlip_volume=-0.15, chin_height=0.1))
def blazer(k, p):
    """A lecturer: a dark coat, a pale blouse, trousers."""
    person(k, p); slacks(k, (46, 46, 54)); shoes(k, (40, 32, 32), (36, 30, 30), trim=(34, 28, 28), lace=(34, 28, 28), gum=(30, 26, 26)); s = tee(k, (212, 204, 194)); neckband(k, s, (204, 196, 186)); m = len(k.items); c = long_coat(k, (52, 58, 78), hem=0.74, half=0.040); tuck(k, 0, m, added(k, m)); inner_of(k, c, "jersey")


@cast("m", 33, weight=0.38, muscle=0.55, race=(1, 0.2, 0.2), sheet="young_m", tone=(218, 194, 176), beard=1.0, hair="wave", color=(54, 40, 30), iris=(64, 78, 60), whiskers=("beard", (52, 38, 29), 0.011), size=(1.77, 1.0, 0.99, 1.0, 1.0),
      face=F(head_rectangular=0.25, cheek_volume=-0.35, cheek_bones=0.35, nose_scale_vert=0.2, eye_height2=-0.1))
def shirtless(k, p):
    """Weeks in a cell: a grey undershirt, torn work trousers, bare feet."""
    person(k, p, arms="short", chest=1.36, wide=0.17, feet=True); jeans(k, (92, 84, 72), (110, 100, 86), "canvas"); sleep_shirt(k, (158, 150, 134), hem=0.94, sleeve=0.55)
