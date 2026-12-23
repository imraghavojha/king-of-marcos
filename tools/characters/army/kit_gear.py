"""Weapons, shields, packs and things carried. blender -b --python run.py -- gear [names...]

Hand-held things are modelled along +y with the grip at the origin, then turned into the fist. Shields face +z with +y up.
"""
from kitlib import *
from kitlib import _bf

PARTS = {}


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


STEEL, IRON = dict(mat="steel", slot="metal"), dict(mat="iron", slot="metal")
LEATHER, WOOD = dict(mat="leather", slot="leather"), dict(mat="wood", slot="wood")
BRASS, ROPE = dict(mat="brass", slot="gold"), dict(mat="rope", slot="rope")

FIST = unit(J["indexR"] - J["pinkyR"])
FORE = unit(J["handL"] - J["forearmL"])
_across = unit(J["pinkyL"] - J["indexL"])
OUT_L = np.cross(unit(J["fingAL"] - J["handL"]), _across)
OUT_L = OUT_L if OUT_L[1] > 0 else -OUT_L
OUT_L = unit(OUT_L - FORE * (OUT_L @ FORE))
UP_L = unit(-_across - OUT_L * (-_across @ OUT_L))


def fist(p, chunks, roll=0.0, slide=0.0):
    """Puts a weapon in the right hand. roll turns it about its own length."""
    R = frame(FIST, (0, 0, -1)) @ rot((0, 1, 0), roll)
    for c in chunks:
        p.add(c.move((0, -slide, 0)).move(rot=R).move(J["propR"]).bind("propR"))


def strapped(p, chunks, up=0.0, side=0.0, gap=0.082):
    R = np.stack([np.cross(UP_L, OUT_L), UP_L, OUT_L], 1)
    for c in chunks:
        p.add(c.move((side, up, gap)).move(rot=R).move(J["propL"]).bind("propL"))


def on(p, chunks, bone):
    for c in chunks:
        p.add(c.bind(bone))


def pole(length, below, r=0.014, tip=None, **k):
    y = np.linspace(-below, length - below, 7); wob = np.column_stack([np.sin(y * 3.1) * 0.0025, y, np.cos(y * 2.3) * 0.0025])
    return tube(wob, np.linspace(r * 1.05, r * 0.9, 7), 8, **{**WOOD, **k})


def grip(y0, y1, r, n=9, **k):
    return tube([(0, y, 0) for y in np.linspace(y0, y1, n)], [r * (1 + 0.06 * (i % 2)) for i in range(n)], 8, squash=0.8, up=(0, 0, 1), **{**LEATHER, **k})


def plate2d(outline, depth, bevel=0.004, **k):
    c = outward(slab(outline, depth, bevel, **{**STEEL, **k}))
    c.sharp = 28
    return c


def hilt(guard, half, pommel="wheel", metal=STEEL):
    out = [tube([(-guard, half + 0.012, 0), (-guard * 0.5, half + 0.005, 0), (0, half + 0.003, 0), (guard * 0.5, half + 0.005, 0), (guard, half + 0.012, 0)], [0.007, 0.0075, 0.009, 0.0075, 0.007], 8, **metal), grip(-half, half, 0.013)]
    if pommel == "wheel":
        out.append(revolve([(0.004, -0.013), (0.02, -0.0115), (0.0255, -0.006), (0.0255, 0.006), (0.02, 0.0115), (0.004, 0.013)], 16, **metal).move(rot=rot((1, 0, 0), 90)).move((0, -half - 0.02, 0)))
    else:
        out.append(revolve([(0.008, -0.03), (0.02, -0.02), (0.022, -0.008), (0.011, 0.006)], 12, **metal).move((0, -half, 0)))
    return out


def sword_parts(length, width, half, guard, pommel="wheel", metal=STEEL):
    return [blade(length, width, 0.0075, 0.1, 0.55, 0.5, **STEEL).move((0, half + 0.004, 0))] + hilt(guard, half, pommel, metal)


@part
def held_sword(p):
    fist(p, sword_parts(0.79, 0.052, 0.052, 0.095))


@part
def held_longsword(p):
    fist(p, sword_parts(0.92, 0.05, 0.095, 0.115, "pear"), slide=-0.045)


@part
def held_greatsword(p):
    fist(p, sword_parts(1.06, 0.056, 0.135, 0.145, "pear"), slide=-0.075)


@part
def held_dagger(p):
    fist(p, [blade(0.29, 0.03, 0.006, 0.2, 0, 0.3, **STEEL).move((0, 0.05, 0)), grip(-0.045, 0.047, 0.012)] + [revolve([(0.003, -0.005), (0.028, -0.004), (0.028, 0.004), (0.003, 0.005)], 14, **IRON).move((0, y, 0)) for y in (-0.05, 0.05)])


AXE = [(0.012, 0.028), (0.05, 0.034), (0.095, 0.075), (0.118, 0.1), (0.13, 0.055), (0.133, 0.0), (0.126, -0.06), (0.108, -0.105), (0.08, -0.07), (0.045, -0.032), (0.012, -0.028)]


def axe_head(y, scale=1.0, depth=0.02):
    h = plate2d(np.array(AXE) * scale, depth, 0.008); x = h.v[:, 0] / (0.133 * scale); h.v[:, 2] *= np.clip(1.1 - x, 0.06, 1); h.wear = np.maximum(h.wear, smooth(0.8, 0.97, x))
    return [h.move((0, y, 0)), revolve([(0.019, -0.03), (0.021, 0), (0.019, 0.03)], 10, sx=1.15, **STEEL).move((0, y, 0)), box((0.03, 0.045, 0.024), 0.004, **STEEL).move((-0.022, y, 0))]


@part
def held_axe(p):
    fist(p, [pole(0.72, 0.16, 0.0145)] + axe_head(0.5), roll=90)


@part
def held_mace(p):
    flanges = [plate2d([(0.012, -0.05), (0.03, -0.035), (0.047, 0.0), (0.03, 0.035), (0.012, 0.05)], 0.006, 0.002).move(rot=rot((0, 1, 0), i * 60)).move((0, 0.46, 0)) for i in range(6)]
    fist(p, [pole(0.6, 0.14, 0.012, **IRON), grip(-0.13, 0.05, 0.0155, 13), revolve([(0.016, 0.4), (0.02, 0.41), (0.016, 0.42), (0.016, 0.5), (0.02, 0.512), (0.008, 0.535), (0.001, 0.545)], 10, **STEEL)] + flanges)


def spear_head(y, length=0.26, width=0.056):
    b = blade(length, width, 0.012, 0.75, 0, 0.9, 12, **STEEL); b.v[:, 0] *= smooth(-0.02, 0.07, b.v[:, 1]) * 0.75 + 0.25
    return [b.move((0, y, 0)), revolve([(0.0165, -0.13), (0.015, -0.06), (0.011, 0.01), (0.006, 0.05)], 8, **STEEL).move((0, y, 0))] + [rivet((0, y - 0.1, 0.0165 * s), (0, 0, s), 0.004, **IRON) for s in (1, -1)]


@part
def held_spear(p):
    fist(p, [pole(2.25, 0.88, 0.0145)] + spear_head(1.45) + [revolve([(0.002, -0.93), (0.012, -0.88), (0.016, -0.81)], 8, **IRON)])


@part
def held_halberd(p):
    h = plate2d([(0.01, 0.13), (0.05, 0.1), (0.12, 0.16), (0.155, 0.08), (0.16, 0.0), (0.14, -0.09), (0.09, -0.13), (0.055, -0.05), (0.01, -0.09)], 0.014, 0.005); h.v[:, 2] *= np.clip(1.15 - h.v[:, 0] / 0.16, 0.08, 1)
    beak = tube([(-0.01, 0.02, 0), (-0.07, 0.03, 0), (-0.14, -0.02, 0)], [0.018, 0.013, 0.002], 6, squash=0.45, up=(0, 0, 1), **STEEL)
    spike = blade(0.34, 0.026, 0.02, 0.9, 0, 0.9, **STEEL).move((0, 0.1, 0))
    langets = [box((0.014, 0.4, 0.004), 0.001, **IRON).move((0, -0.25, 0.0165 * s)) for s in (1, -1)]
    fist(p, [pole(1.95, 0.88, 0.0155)] + [c.move((0, 1.02, 0)) for c in [h, beak, spike, *langets]], roll=90)


@part
def held_poleaxe(p):
    a = axe_head(0, 0.95); hammer = [box((0.05, 0.042, 0.04), 0.005, **STEEL).move((-0.05, 0, 0))] + [revolve([(0.008, 0), (0.0005, 0.014)], 4, **STEEL).move(rot=rot((0, 0, 1), 90)).move((-0.074, y, z)) for y in (-0.012, 0.012) for z in (-0.011, 0.011)]
    spike = blade(0.24, 0.022, 0.022, 0.9, 0, 0.9, **STEEL).move((0, 0.02, 0)); langets = [box((0.014, 0.36, 0.004), 0.001, **STEEL).move((0, -0.2, 0.0165 * s)) for s in (1, -1)]
    disc = revolve([(0.004, -0.004), (0.045, -0.003), (0.045, 0.003), (0.004, 0.004)], 16, **STEEL).move((0, 0.28, 0))
    fist(p, [pole(1.72, 0.88, 0.0155), disc] + [c.move((0, 0.79, 0)) for c in a + hammer + [spike] + langets], roll=90)


@part
def held_signAxe(p):
    # A stop sign cut in half, folded over a fence post and bolted.
    a = np.radians(np.arange(22.5, 360, 45)); o = np.column_stack([np.cos(a), np.sin(a)]) * 0.33
    o = np.array([q if q[0] > 0 else (0.0, q[1]) for q in o]); o = np.array([(0, 0.3), (0.13, 0.3), (0.3, 0.13), (0.312, 0.0), (0.3, -0.13), (0.13, -0.3), (0, -0.3)])[::-1]
    s = outward(slab(o, 0.004, 0.001, mat="sign", slot="signRed")); s.v[:, 2] += 0.012 * np.sin(s.v[:, 0] * 14 + s.v[:, 1] * 6); s.wear = np.maximum(s.wear, smooth(0.25, 0.31, s.v[:, 0]))
    edge = tube([(q[0] * 0.965, q[1] * 0.965, 0.0045 + 0.012 * np.sin(q[0] * 14 + q[1] * 6)) for q in o[1:-1]], 0.006, 4, squash=0.25, up=(0, 0, 1), mat="sign", slot="signWhite")
    post = box((0.034, 1.35, 0.034), 0.003, mat="iron", slot="metal").move((0, 0.32, 0)); bolts = [rivet((0.03, y, 0.012), (0, 0, 1), 0.011, **IRON) for y in (-0.2, 0.0, 0.2)]
    wrap = tube([(np.cos(t) * 0.024, -0.12 + t * 0.012, np.sin(t) * 0.024) for t in np.linspace(0, 44, 130)], 0.006, 5, **ROPE)
    fist(p, [post, wrap] + [c.move((0, 0.72, 0)) for c in [s, edge, *bolts]], roll=90)


@part
def held_cleaver(p):
    b = plate2d([(-0.035, 0), (0.03, 0), (0.05, 0.05), (0.052, 0.2), (0.03, 0.24), (-0.035, 0.235)], 0.006, 0.002); b.v[:, 2] *= np.clip(1.1 - (b.v[:, 0] + 0.035) / 0.087, 0.1, 1)
    fist(p, [b.move((0, 0.06, 0)), grip(-0.06, 0.06, 0.015, 7, **WOOD)], roll=90)


@part
def held_scythe(p):
    pts = [(0, 1.0, 0), (0.12, 1.02, 0.01), (0.3, 0.97, 0.03), (0.48, 0.84, 0.05), (0.6, 0.68, 0.05)]; b = tube(pts, [0.032, 0.036, 0.034, 0.026, 0.002], 6, squash=0.1, up=(0, 0, 1), **IRON)
    fist(p, [pole(1.65, 0.62, 0.0165), b, tube([(0, 0.95, 0), (0.02, 1.0, 0)], 0.02, 8, **IRON), pole(0.14, 0.0, 0.012).move(rot=rot((0, 0, 1), -80)).move((0.012, 0.42, 0))], roll=90, slide=0.26)


@part
def held_pitchfork(p):
    t = [tube([(0, 0.98, 0), (x * 0.6, 1.0, 0.0), (x, 1.06, 0.01), (x, 1.2, 0.02), (x * 0.95, 1.36, 0.0)], [0.009, 0.008, 0.007, 0.006, 0.001], 6, **IRON) for x in (-0.09, 0.0001, 0.09)]
    fist(p, [pole(1.75, 0.75, 0.015), revolve([(0.018, 0.88), (0.017, 0.95), (0.011, 0.99)], 8, **IRON)] + t, slide=0.13)


@part
def held_flail(p):
    links = [tube([(np.cos(a) * 0.01, 0.95 + i * 0.024 + np.sin(a) * 0.015, 0) if i % 2 else (0, 0.95 + i * 0.024 + np.sin(a) * 0.015, np.cos(a) * 0.01) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], 0.003, 5, closed=True, **IRON) for i in range(3)]
    beater = [tube([(0, 1.02, 0), (0.03, 1.12, 0.02), (0.12, 1.36, 0.05)], [0.02, 0.026, 0.022], 8, **WOOD)] + [revolve([(0.0275, -0.012), (0.029, 0), (0.0275, 0.012)], 10, **IRON).move(rot=frame((0.09, 0.24, 0.03))).move(q) for q in ((0.04, 1.145, 0.024), (0.09, 1.28, 0.041))]
    fist(p, [pole(1.55, 0.62, 0.016)] + links + beater, slide=0.26)


@part
def held_crossbow(p):
    # Modelled with the stock along +y and the bow across; held level by the trigger hand.
    stock = tube([(0, -0.28, 0.012), (0, -0.12, 0.006), (0, 0.1, 0), (0, 0.42, 0)], [0.028, 0.022, 0.021, 0.019], 8, squash=1.25, up=(0, 0, 1), **WOOD)
    bow = tube([(-0.36, 0.3, 0), (-0.25, 0.385, 0), (-0.1, 0.425, 0), (0, 0.43, 0), (0.1, 0.425, 0), (0.25, 0.385, 0), (0.36, 0.3, 0)], [0.007, 0.012, 0.016, 0.018, 0.016, 0.012, 0.007], 8, squash=1.4, up=(0, 0, 1), **STEEL)
    string = tube([(-0.355, 0.3, 0.004), (0, 0.13, 0.024), (0.355, 0.3, 0.004)], 0.0022, 5, **ROPE)
    stirrup = tube([(-0.03, 0.44, 0), (-0.045, 0.5, 0), (-0.03, 0.555, 0), (0.03, 0.555, 0), (0.045, 0.5, 0), (0.03, 0.44, 0)], 0.0055, 6, **IRON)
    nut = revolve([(0.013, -0.009), (0.015, 0), (0.013, 0.009)], 10, mat="bone", slot="white").move(rot=rot((0, 0, 1), 90)).move((0, 0.12, 0.018)); lever = tube([(0, 0.05, -0.02), (0, -0.06, -0.045), (0, -0.16, -0.05)], 0.0055, 6, **IRON)
    lash = [tube([(np.cos(t) * 0.028, 0.425 + (i - 1) * 0.012, np.sin(t) * 0.03) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.005, 5, closed=True, **ROPE) for i in range(3)]
    bolt = [tube([(0, 0.13, 0.028), (0, 0.45, 0.026)], 0.0045, 6, **WOOD), revolve([(0.008, 0.45), (0.0075, 0.47), (0.0005, 0.505)], 4, **IRON).move((0, 0, 0.026))]
    ch = [stock, bow, string, stirrup, nut, lever, *lash, *bolt]
    fwd = unit(J["fingBR"] - J["handR"]); up = unit(FIST - fwd * (FIST @ fwd)); R = np.stack([np.cross(fwd, up), fwd, up], 1)
    for c in ch:
        p.add(c.move((0, 0.02, 0.03)).move(rot=R).move(J["propR"]).bind("propR"))


@part
def held_longbow(p):
    # Carried in the left hand, so it hangs from the left fist.
    y = np.linspace(-0.92, 0.92, 21); z = 0.0 - 0.17 * (np.abs(y) / 0.92) ** 2.2
    bow = tube(np.column_stack([0 * y, y, z]), np.interp(np.abs(y), [0, 0.1, 0.92], [0.0165, 0.0155, 0.007]), 8, **WOOD); string = tube([(0, -0.905, -0.165), (0, 0, -0.166), (0, 0.905, -0.165)], 0.0016, 4, **ROPE)
    tips = [revolve([(0.008, -0.02), (0.008, 0.0), (0.002, 0.02)], 6, mat="bone", slot="white").move(rot=rot((1, 0, 0), 180 if s < 0 else 0)).move((0, s * 0.92, -0.17)) for s in (1, -1)]
    f = unit(J["indexL"] - J["pinkyL"]); at = J["handL"] * 0.35 + J["fingAL"] * 0.65; back = -unit(J["fingAL"] - J["handL"]); R = np.stack([np.cross(f, unit(back - f * (back @ f))), f, unit(back - f * (back @ f))], 1)
    R[:, 2] *= 1
    for c in [bow, string, grip(-0.06, 0.06, 0.0185, 7), *tips]:
        p.add(c.move(rot=np.stack([-R[:, 0], R[:, 1], -R[:, 2]], 1)).move(at).bind("handL"))


@part
def held_firePot(p):
    pot = revolve([(0.004, -0.075), (0.045, -0.07), (0.075, -0.03), (0.08, 0.01), (0.065, 0.05), (0.035, 0.07), (0.032, 0.085), (0.042, 0.092), (0.03, 0.095)], 18, mat="paint", slot="rope")
    rag = tube([(0, 0.085, 0), (0.01, 0.12, 0.004), (0.028, 0.145, 0.01), (0.03, 0.17, 0.0)], [0.026, 0.02, 0.013, 0.003], 7, mat="linen", slot="cloth"); net = [tube([(np.cos(t) * r, y, np.sin(t) * r) for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0.0035, 5, closed=True, **ROPE) for r, y in ((0.079, -0.02), (0.079, 0.02), (0.036, 0.075))]
    fist(p, [c.move((0, 0, 0)) for c in [pot, rag, *net]], slide=-0.03)


@part
def held_lance(p):
    y = [-0.6, -0.35, -0.12, -0.08, 0.09, 0.13, 0.4, 1.4, 2.35]; r = [0.02, 0.026, 0.028, 0.016, 0.016, 0.042, 0.034, 0.025, 0.015]
    shaft = tube([(0, a, 0) for a in y], r, 10, mat="paint", slot="field"); vamp = revolve([(0.02, 0.11), (0.075, 0.12), (0.1, 0.085), (0.103, 0.08), (0.074, 0.115), (0.02, 0.105)], 18, **STEEL)
    spiral = tube([(np.cos(t) * (0.033 - (t / 50) * 0.016), 0.2 + t * 0.042, np.sin(t) * (0.033 - (t / 50) * 0.016)) for t in np.linspace(0, 50, 150)], 0.006, 4, mat="paint", slot="white")
    fist(p, [shaft, vamp, spiral] + spear_head(2.4, 0.17, 0.04))


@part
def held_pick(p):
    head = tube([(-0.24, -0.075, 0), (-0.12, -0.012, 0), (0, 0.01, 0), (0.12, -0.012, 0), (0.24, -0.075, 0)], [0.003, 0.015, 0.02, 0.016, 0.004], 6, **IRON)
    fist(p, [pole(0.88, 0.2, 0.0165), head.move((0, 0.62, 0)), box((0.05, 0.05, 0.042), 0.005, **IRON).move((0, 0.63, 0))], roll=90)


@part
def held_mallet(p):
    h = revolve([(0.001, -0.1), (0.055, -0.1), (0.064, -0.09), (0.06, 0), (0.064, 0.09), (0.055, 0.1), (0.001, 0.1)], 14, **WOOD).move(rot=rot((0, 0, 1), 90)).move((0, 0.6, 0)); bands = [revolve([(0.065, -0.012), (0.067, 0.0), (0.065, 0.012)], 14, **IRON).move(rot=rot((0, 0, 1), 90)).move((x, 0.6, 0)) for x in (-0.075, 0.075)]
    fist(p, [pole(0.86, 0.2, 0.017), h, *bands], roll=90)


@part
def held_staff(p):
    # An invented device: a ringed sun over three wave bars.
    ring = tube([(np.cos(a) * 0.095, 1.17 + np.sin(a) * 0.095, 0) for a in np.linspace(0, 2 * np.pi, 26, endpoint=False)], 0.0085, 8, closed=True, **BRASS); core = revolve([(0.001, -0.012), (0.034, -0.007), (0.034, 0.007), (0.001, 0.012)], 18, **BRASS).move(rot=rot((1, 0, 0), 90)).move((0, 1.17, 0))
    rays = [tube([(np.cos(a) * 0.032, 1.17 + np.sin(a) * 0.032, 0), (np.cos(a) * 0.092, 1.17 + np.sin(a) * 0.092, 0)], [0.007, 0.003], 5, **BRASS) for a in np.linspace(0, 2 * np.pi, 11, endpoint=False)]; waves = [tube([(x, 1.045 - i * 0.024 + 0.006 * np.sin(x * 90), 0) for x in np.linspace(-0.06 + i * 0.013, 0.06 - i * 0.013, 11)], 0.0055, 6, **BRASS) for i in range(3)]
    fist(p, [pole(1.95, 0.9, 0.0155), ring, core, *rays, *waves, revolve([(0.018, 0.94), (0.025, 0.965), (0.016, 0.99)], 12, **BRASS)], roll=90)


@part
def held_drumsticks(p):
    fist(p, [tube([(0, -0.09, 0), (0, 0.2, 0), (0, 0.29, 0)], [0.009, 0.0075, 0.007], 7, **WOOD), revolve([(0.004, -0.02), (0.015, -0.01), (0.016, 0.006), (0.002, 0.019)], 9, **WOOD).move((0, 0.3, 0))])
    f = unit(J["indexL"] - J["pinkyL"]); at = J["handL"] * 0.35 + J["fingAL"] * 0.65
    for c in [tube([(0, -0.09, 0), (0, 0.2, 0), (0, 0.29, 0)], [0.009, 0.0075, 0.007], 7, **WOOD), revolve([(0.004, -0.02), (0.015, -0.01), (0.016, 0.006), (0.002, 0.019)], 9, **WOOD).move((0, 0.3, 0))]:
        p.add(c.move(rot=frame(f, (0, 0, -1))).move(at).bind("handL"))


@part
def held_banner(p):
    fist(p, [pole(3.1, 1.1, 0.0175)] + spear_head(2.04, 0.2, 0.05) + [tube([(0, 1.93, 0), (0.0, 1.93, 0.0001)], 0.02, 8, **BRASS), revolve([(0.02, 1.88), (0.028, 1.9), (0.02, 1.92)], 12, **BRASS)])


@part
def held_torch(p):
    fist(p, [pole(0.62, 0.16, 0.015), tube([(0, 0.34, 0), (0, 0.42, 0), (0, 0.5, 0), (0, 0.53, 0)], [0.018, 0.037, 0.036, 0.012], 9, mat="rope", slot="dark")] + [tube([(np.cos(t) * r, 0.37 + i * 0.045, np.sin(t) * r) for t in np.linspace(0, 2 * np.pi, 10, endpoint=False)], 0.004, 5, closed=True, **IRON) for i, r in enumerate((0.03, 0.039, 0.036))])


@part
def held_hook(p):
    # Long pole, a gaff that curls back to catch a collar or a door frame.
    a = np.linspace(-0.3, 3.9, 17); hook = tube([(0, 1.86, 0)] + [(0.15 - np.cos(t) * 0.15, 1.98 + np.sin(t) * 0.16, 0) for t in a], np.concatenate([[0.017], np.linspace(0.017, 0.003, 17)]), 7, **IRON)
    fist(p, [pole(2.75, 0.88, 0.0155), hook, revolve([(0.018, 1.74), (0.017, 1.82), (0.011, 1.88)], 8, **IRON), blade(0.16, 0.026, 0.014, 0.8, 0, 0.8, **IRON).move((0, 1.88, 0))], roll=90)


@part
def held_net(p):
    # A gathered weighted net trailing from both hands, thrown as an effect.
    chunks = []; r = np.random.default_rng(3)
    for i in range(16):
        a = i / 16 * 2 * np.pi; q = [(0, 0.03, 0), (np.cos(a) * 0.05, -0.05, np.sin(a) * 0.05), (np.cos(a + 0.4) * 0.11, -0.28, np.sin(a + 0.4) * 0.1), (np.cos(a + 0.2) * 0.14, -0.5 - r.uniform(0, 0.14), np.sin(a + 0.2) * 0.12)]
        chunks += [tube(q, 0.0035, 4, **ROPE), revolve([(0.004, -0.016), (0.015, -0.006), (0.015, 0.006), (0.004, 0.014)], 7, **IRON).move(q[-1])]
    for y, rr in ((-0.12, 0.075), (-0.22, 0.1), (-0.32, 0.115), (-0.43, 0.13)):
        chunks.append(tube([(np.cos(t) * rr * (1 + 0.15 * np.sin(t * 5)), y + 0.025 * np.sin(t * 8), np.sin(t) * rr) for t in np.linspace(0, 2 * np.pi, 32, endpoint=False)], 0.0032, 4, closed=True, **ROPE))
    for c in chunks:
        p.add(c.move(J["propR"] + [0, 0, 0.0]).bind("propR"))


@part
def held_siphon(p):
    # Bronze pump tube with a beast's mouth, a hose back to the tank and a match under the nozzle.
    fwd = unit(J["fingBR"] - J["handR"]); up = unit(FIST - fwd * (FIST @ fwd)); R = np.stack([np.cross(fwd, up), fwd, up], 1)
    ch = [revolve([(0.02, -0.25), (0.03, -0.23), (0.028, 0.0), (0.03, 0.3), (0.024, 0.34), (0.034, 0.4), (0.046, 0.47), (0.038, 0.48), (0.02, 0.44)], 16, **BRASS), grip(-0.07, 0.07, 0.032, 9), tube([(0, 0.3, 0.05), (0, 0.42, 0.052), (0, 0.48, 0.045)], [0.004, 0.004, 0.009], 6, mat="iron", slot="dark")]
    ch += [revolve([(0.034, -0.008), (0.037, 0), (0.034, 0.008)], 14, **BRASS).move((0, y, 0)) for y in (-0.2, 0.12, 0.3)] + [tube([(s * 0.026, 0.42, 0.024), (s * 0.05, 0.4, 0.055), (s * 0.052, 0.36, 0.075)], [0.012, 0.009, 0.002], 6, **BRASS) for s in (1, -1)]
    for c in ch:
        p.add(c.move(rot=R).move(J["propR"]).bind("propR"))


@part
def held_grapple(p):
    ch = [tube([(0, 0.04, 0), (0, 0.24, 0)], 0.009, 7, **IRON)]
    for i in range(4):
        a = i * np.pi / 2; d = np.array([np.cos(a), 0, np.sin(a)]); ch.append(tube([d * 0.004 + (0, 0.24, 0), d * 0.05 + (0, 0.275, 0), d * 0.095 + (0, 0.24, 0), d * 0.115 + (0, 0.17, 0)], [0.008, 0.008, 0.0065, 0.001], 6, **IRON))
    for k in range(3):
        ch.append(tube([(np.cos(t) * (0.1 + k * 0.008), -0.13 + np.sin(t) * 0.17, 0.02 * np.sin(t * 2 + k) + (k - 1) * 0.014) for t in np.linspace(0, 2 * np.pi, 22, endpoint=False)], 0.0065, 6, closed=True, **ROPE))
    fist(p, ch)


@part
def held_horn(p):
    t = np.linspace(0, 1, 13); a = t * 2.3; path = np.column_stack([np.sin(a) * 0.17, 0.02 + (1 - np.cos(a)) * 0.17, 0 * t]); ch = [tube(path, 0.008 + 0.036 * t ** 1.6, 12, caps=False, mat="bone", slot="rope")]
    for i, r in ((0, 0.011), (5, 0.02), (12, 0.0465)):
        d = unit(path[min(i + 1, 12)] - path[max(i - 1, 0)]); ch.append(revolve([(r, -0.009), (r * 1.08, 0), (r, 0.009)], 14, **BRASS).move(rot=frame(d)).move(path[i]))
    fist(p, ch, roll=90)


@part
def held_censer(p):
    ch = [tube([(np.cos(a) * 0.017, -0.02 + np.sin(a) * 0.017, 0) for a in np.linspace(0, 2 * np.pi, 10, endpoint=False)], 0.004, 5, closed=True, **BRASS)]
    for i in range(3):
        a = i * 2.094; q0, q1 = np.array([0, -0.035, 0]), np.array([np.cos(a) * 0.055, -0.62, np.sin(a) * 0.055]); n = 20
        for k in range(n):
            c = lerp(q0, q1, (k + 0.5) / n); s = np.array([1, 0, 0]) if k % 2 else np.array([0, 0, 1]); ch.append(tube([c + s * np.cos(t) * 0.007 + np.array([0, 1, 0]) * np.sin(t) * 0.018 for t in np.linspace(0, 2 * np.pi, 6, endpoint=False)], 0.0022, 4, closed=True, **BRASS))
    ch += [revolve([(0.004, -0.79), (0.035, -0.785), (0.028, -0.765), (0.06, -0.73), (0.075, -0.68), (0.07, -0.635), (0.078, -0.63), (0.066, -0.61), (0.05, -0.565), (0.022, -0.53), (0.014, -0.505), (0.004, -0.49)], 20, **BRASS)]
    ch += [revolve([(0.008, 0), (0.0002, 0.001)], 6, mat="iron", slot="dark").move(rot=frame((np.cos(a), 0.45, np.sin(a)))).move((np.cos(a) * 0.0595, -0.588, np.sin(a) * 0.0595)) for a in np.linspace(0, 2 * np.pi, 9, endpoint=False)]
    for c in ch:
        p.add(c.move(J["propR"]).bind("propR"))


@part
def held_mirrorLamp(p):
    ch = [revolve([(0.004, -0.17), (0.055, -0.165), (0.06, -0.15), (0.05, -0.14), (0.05, 0.0), (0.06, 0.01), (0.045, 0.03), (0.02, 0.055), (0.014, 0.075), (0.003, 0.08)], 14, **IRON), tube([(-0.05, 0.0, 0), (-0.045, 0.09, 0), (0, 0.13, 0), (0.045, 0.09, 0), (0.05, 0.0, 0)], 0.0045, 6, **IRON)]
    dish = outward(revolve([(0.004, 0.0), (0.03, 0.006), (0.055, 0.02), (0.07, 0.042), (0.073, 0.043), (0.058, 0.018), (0.03, 0.003), (0.004, -0.003)], 18, **STEEL)); lens = revolve([(0.05, 0.03), (0.03, 0.037), (0.0005, 0.04)], 14, mat="glass", slot="gold")
    ch += [c.move(rot=rot((1, 0, 0), -90)).move((0, -0.07, -0.04)) for c in (dish, lens)]
    for c in ch:
        p.add(c.move((0, -0.12, 0)).move(J["propR"]).bind("propR"))


@part
def held_surgeonSaw(p):
    o = [(0.0, 0.05), (0.018, 0.05), (0.018, 0.34), (0.0, 0.34)]; b = plate2d(o, 0.002, 0.0005); teeth = [plate2d([(0.018, y), (0.026, y + 0.008), (0.018, y + 0.014)], 0.002, 0.0003) for y in np.arange(0.06, 0.33, 0.015)]
    bow = tube([(0.0, 0.05, 0), (-0.06, 0.06, 0), (-0.07, 0.2, 0), (-0.055, 0.33, 0), (0.0, 0.34, 0)], 0.005, 6, **IRON); fist(p, [b, *teeth, bow, grip(-0.06, 0.05, 0.016, 7, **WOOD)], roll=90)


@part
def held_gun(p):
    # A looted pump shotgun, held like something he has only watched others use.
    fwd = unit(J["fingBR"] - J["handR"]); up = unit(FIST - fwd * (FIST @ fwd)); R = np.stack([np.cross(fwd, up), fwd, up], 1); D = dict(mat="iron", slot="dark")
    ch = [tube([(0, 0.1, 0.03), (0, 0.72, 0.03)], 0.0115, 10, **D), tube([(0, 0.1, 0.005), (0, 0.6, 0.005)], 0.0125, 10, **D), box((0.032, 0.2, 0.06), 0.006, **D).move((0, 0.03, 0.015)), tube([(0, 0.26, 0.004), (0, 0.3, 0.004), (0, 0.42, 0.004)], [0.018, 0.021, 0.019], 9, **WOOD), tube([(0, -0.06, 0.012), (0, -0.12, -0.004), (0, -0.24, -0.02), (0, -0.4, -0.03)], [0.02, 0.018, 0.026, 0.034], 8, squash=1.5, up=(0, 0, 1), **WOOD), tube([(0, 0.02, -0.015), (0, 0.0, -0.045), (0, -0.045, -0.04), (0, -0.055, -0.01)], 0.0035, 5, **D)]
    for c in ch:
        p.add(c.move((0, 0.03, 0.02)).move(rot=R).move(J["propR"]).bind("propR"))


@part
def held_falcon(p):
    # The bird sits on the left fist, which wears a heavy glove; wings are a separate part used in flight.
    at = J["handL"] * 0.4 + J["fingAL"] * 0.6 + [0, 0.05, 0]
    body = tube([(0, 0.03, 0.05), (0, 0.09, 0.03), (0, 0.17, 0.0), (0, 0.235, -0.02), (0, 0.275, -0.035), (0, 0.305, -0.05)], [0.018, 0.048, 0.062, 0.05, 0.037, 0.02], 12, mat="fur", slot="coat"); breast = tube([(0, 0.08, 0.005), (0, 0.15, -0.032), (0, 0.22, -0.045)], [0.03, 0.045, 0.03], 9, mat="fur", slot="white")
    tail = tube([(0, 0.08, 0.05), (0, 0.0, 0.085), (0, -0.1, 0.105)], [0.032, 0.036, 0.03], 7, squash=0.22, up=(0, 0.3, 1), mat="fur", slot="coat"); beak = tube([(0, 0.288, -0.068), (0, 0.283, -0.086), (0, 0.27, -0.09)], [0.011, 0.007, 0.001], 6, mat="bone", slot="dark")
    ch = [body, breast, tail, beak] + [tube([(s * 0.052, 0.225, -0.015), (s * 0.066, 0.15, 0.01), (s * 0.045, 0.04, 0.055), (s * 0.02, -0.05, 0.085)], [0.022, 0.04, 0.03, 0.004], 7, squash=0.3, up=(1, 0, 0), mat="fur", slot="coat") for s in (1, -1)]
    ch += [revolve([(0.0065, 0), (0.004, 0.004), (0.0002, 0.005)], 8, mat="glass", slot="dark").move(rot=frame((s, 0.1, -0.5))).move((s * 0.03, 0.287, -0.05)) for s in (1, -1)] + [tube([(s * 0.022, 0.06, -0.005), (s * 0.024, 0.0, -0.02), (s * 0.024, -0.015, -0.045)], [0.012, 0.006, 0.004], 6, mat="bone", slot="gold") for s in (1, -1)]
    for c in ch:
        p.add(c.move(at).bind("handL"))
    c = tube([J["forearmL"] * 0.55 + J["handL"] * 0.45, J["handL"] * 0.9 + J["forearmL"] * 0.1, J["handL"] * 0.5 + J["fingAL"] * 0.5, J["fingAL"]], [0.078, 0.052, 0.054, 0.048], 14, **LEATHER); c.w = nearest_weights(c.v, faces=_bf, only=["forearmL", "handL"]); p.add(c)


@part
def bird_flying(p):
    ch = [tube([(0, 0, 0.16), (0, 0.0, 0.06), (0, 0.0, -0.05), (0, 0.01, -0.13), (0, 0.005, -0.17)], [0.02, 0.05, 0.055, 0.032, 0.008], 10, mat="fur", slot="coat"), tube([(0, 0, 0.12), (0, 0, 0.3)], [0.03, 0.06], 7, squash=0.1, up=(0, 1, 0), mat="fur", slot="coat")]
    on(p, ch, "chest")
    for s, b in ((1, "R"), (-1, "L")):
        inner = np.array([[(s * x, 0.01, z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 5)] for x, z0, z1 in ((0.03, -0.07, 0.09), (0.14, -0.11, 0.1), (0.24, -0.1, 0.11))]); outer = np.array([[(s * x, 0.01, z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 5)] for x, z0, z1 in ((0.24, -0.1, 0.11), (0.36, -0.05, 0.12), (0.46, 0.02, 0.11), (0.53, 0.09, 0.1))])
        p.add(thick(outward(grid(inner, mat="fur", slot="coat"), (0, -1, 0)), 0.008).bind("upperarm" + b), thick(outward(grid(outer, mat="fur", slot="coat"), (0, -1, 0)), 0.006).bind("forearm" + b))


# ---------------------------------------------------------------- shields

def shield_body(p, outline_rows, curve, slot="field", arms="shield", rim=0.007, boss=False, up=0.0, straps=True, mat="paint", depth=0.011):
    """outline_rows is [(y, half width)] from top to bottom; curve is how far the sides wrap back, in metres."""
    P = []; m = max(w for _, w in outline_rows)
    for y, w in outline_rows:
        P.append([(x * w, y, -curve * (x * w / m) ** 2) for x in np.linspace(-1, 1, 15)])
    P = np.array(P); f = outward(grid(P, mat=mat, slot=slot, arms=arms, sharp=50), (0, P[:, :, 1].mean(), -1)); f.uv = f.v[:, :2].copy(); f = thick(f, depth)
    k = len(P) * 15; back = Chunk(f.v, f.f, f.uv, "wood", "wood", "none", None, 50, f.wear)
    front_faces = [q for q in f.f if max(q) < k]; rest = [q for q in f.f if max(q) >= k]
    front = Chunk(f.v, front_faces, f.uv, mat, slot, arms, None, 50, f.wear); back.f = rest
    loop = np.concatenate([P[0], P[1:, -1], P[-1][::-1][1:] if outline_rows[-1][1] > 0.02 else P[-1][7:8], P[1:-1, 0][::-1]]) - [0, 0, depth / 2]
    ch = [front, back] + ([tube(loop, rim, 6, closed=True, squash=0.8, up=(0, 0, 1), mat="leather" if boss is False else "iron", slot="leather" if boss is False else "metal")] if rim else [])
    if boss:
        ch.append(revolve([(0.092, 0.0), (0.09, 0.006), (0.066, 0.01), (0.058, 0.035), (0.036, 0.056), (0.0005, 0.063)], 18, **STEEL).move(rot=rot((1, 0, 0), 90))); ch += [rivet((np.cos(a) * 0.079, np.sin(a) * 0.079, 0.007), (0, 0, 1), 0.006, **STEEL) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
    if straps:
        ch += [tube([(x, -0.085, -depth - 0.004), (x, -0.06, -0.075), (x, 0.0, -0.092), (x, 0.06, -0.075), (x, 0.085, -depth - 0.004)], 0.014, 6, squash=0.2, up=(0, 0, 1), **LEATHER).move((0, -up, 0)) for x in (-0.08, 0.1)]
    strapped(p, ch, up=up)


@part
def shield_heater(p):
    r = [(0.27, 0.25), (0.262, 0.256), (0.15, 0.262), (0.02, 0.25), (-0.1, 0.212), (-0.2, 0.158), (-0.28, 0.095), (-0.335, 0.038), (-0.352, 0.008)]
    shield_body(p, r, 0.065, up=0.0)


@part
def shield_kite(p):
    r = [(0.36, 0.02), (0.352, 0.1), (0.325, 0.165), (0.27, 0.222), (0.18, 0.258), (0.07, 0.262), (-0.1, 0.226), (-0.3, 0.158), (-0.5, 0.083), (-0.64, 0.026), (-0.665, 0.006)]
    shield_body(p, r, 0.08, up=-0.13)


@part
def shield_round(p):
    a = np.linspace(0.06, np.pi - 0.06, 15); shield_body(p, [(np.cos(t) * 0.38, np.sin(t) * 0.38) for t in a], 0.018, boss=True, depth=0.013)


@part
def shield_buckler(p):
    f = unit(J["indexL"] - J["pinkyL"]); at = J["handL"] * 0.35 + J["fingAL"] * 0.65; n = unit(J["fingAL"] - J["handL"]); R = np.stack([np.cross(f, n), f, n], 1)
    ch = [thick(outward(revolve([(0.17, -0.012), (0.165, 0.0), (0.1, 0.01), (0.068, 0.012), (0.06, 0.035), (0.035, 0.055), (0.0005, 0.06)], 26, **STEEL), (0, -1, 0)), 0.003).move(rot=rot((1, 0, 0), 90)), tube([(0, -0.07, 0.0), (0, 0.07, 0.0)], 0.013, 8, **WOOD)] + [rivet((np.cos(a) * 0.145, np.sin(a) * 0.145, 0.004), (0, 0, 1), 0.007, **BRASS) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)]
    for c in ch:
        p.add(c.move((0, 0, 0.045)).move(rot=R).move(at).bind("handL"))


def sign(p, outline, slot, border, bolts, up=0.0, extra=()):
    o = np.asarray(outline, float); c = outward(slab(o, 0.0035, 0.0008, mat="sign", slot=slot)); bend = lambda q: 0.018 * np.sin(q[:, 0] * 5 + 0.6) * np.cos(q[:, 1] * 4.2) - 0.1 * q[:, 0] ** 2
    ring = o * 0.94; edge = tube(np.column_stack([ring, np.full(len(o), 0.003)]), 0.009, 4, squash=0.12, up=(0, 0, 1), closed=True, mat="sign", slot=border)
    ch = [c, edge, *extra] + [rivet((x, y, 0.002), (0, 0, 1), 0.011, **IRON) for x, y in bolts] + [tube([(x, y, -0.022) for x in np.linspace(-0.19, 0.19, 5)], 0.013, 6, squash=0.5, up=(0, 0, 1), **WOOD) for y in (-0.11, 0.11)] + [tube([(x, -0.08, -0.024), (x, -0.06, -0.075), (x, 0.0, -0.092), (x, 0.06, -0.075), (x, 0.08, -0.024)], 0.013, 6, squash=0.2, up=(0, 0, 1), **ROPE) for x in (-0.08, 0.1)]
    for q in ch:
        q.v = subdivide_fix(q).v; q.v[:, 2] += bend(q.v)
    strapped(p, ch, up=up)


def subdivide_fix(c):
    return c


def letters(word, height, slot, y=0.0, stroke=0.013):
    """Block capitals from strokes, for road signs."""
    G = dict(S=[[(1, .9), (.7, 1), (.3, 1), (0, .8), (.1, .58), (.9, .42), (1, .2), (.7, 0), (.3, 0), (0, .1)]], T=[[(0, 1), (1, 1)], [(.5, 1), (.5, 0)]], O=[[(.3, 0), (0, .25), (0, .75), (.3, 1), (.7, 1), (1, .75), (1, .25), (.7, 0), (.3, 0)]], P=[[(0, 0), (0, 1), (.75, 1), (1, .8), (1, .65), (.75, .47), (0, .47)]], E=[[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .5), (.8, .5)]], D=[[(0, 0), (0, 1), (.65, 1), (1, .7), (1, .3), (.65, 0), (0, 0)]], L=[[(0, 1), (0, 0), (1, 0)]], I=[[(.5, 0), (.5, 1)]], M=[[(0, 0), (0, 1), (.5, .35), (1, 1), (1, 0)]], **{"3": [[(0, 1), (1, 1), (.45, .58), (.8, .55), (1, .3), (.7, 0), (.3, 0), (0, .15)]], "0": [[(.3, 0), (0, .25), (0, .75), (.3, 1), (.7, 1), (1, .75), (1, .25), (.7, 0), (.3, 0)]]})
    out = []; w = height * 0.55; gap = height * 0.24; x = -(len(word) * w + (len(word) - 1) * gap) / 2
    for ch in word:
        out += [tube([(x + a * w, y + (b - 0.5) * height, 0.0035) for a, b in s], stroke, 4, squash=0.08, up=(0, 0, 1), mat="sign", slot=slot) for s in G[ch]]; x += w + gap
    return out


@part
def shield_signOctagon(p):
    a = np.radians(np.arange(22.5, 360, 45)); sign(p, np.column_stack([np.cos(a), np.sin(a)]) * 0.33, "signRed", "signWhite", [(0, 0.24), (0, -0.24)], extra=letters("STOP", 0.165, "signWhite", stroke=0.011))


@part
def shield_signDiamond(p):
    r = 0.42; sign(p, [(r, 0), (0, r), (-r, 0), (0, -r)], "signYellow", "dark", [(0, 0.3), (0, -0.3)], extra=[tube([(0, -0.17, 0.004), (0, 0.02, 0.004), (0.02, 0.1, 0.004), (0.1, 0.14, 0.004)], 0.02, 4, squash=0.08, up=(0, 0, 1), mat="sign", slot="dark")])


@part
def shield_signRect(p):
    sign(p, [(0.3, -0.38), (0.3, 0.38), (-0.3, 0.38), (-0.3, -0.38)], "signWhite", "dark", [(0, 0.33), (0, -0.33)], extra=letters("SPEED", 0.085, "dark", 0.24, 0.008) + letters("LIMIT", 0.085, "dark", 0.12, 0.008) + letters("30", 0.24, "dark", -0.12, 0.018))


def pavise_chunks():
    rows = [(y, 0.29) for y in np.linspace(0.62, -0.62, 12)]; P = np.array([[(x * w, y, 0.05 * np.exp(-(x / 0.22) ** 2) - 0.035 * x * x) for x in np.linspace(-1, 1, 19)] for y, w in rows])
    f = outward(grid(P, mat="paint", slot="field", arms="shield", sharp=50), (0, 0, -1)); f.uv = f.v[:, :2] * 0.8; f = thick(f, 0.016); loop = np.concatenate([P[0], P[1:, -1], P[-1][::-1][1:], P[1:-1, 0][::-1]]) - [0, 0, 0.008]
    prop = tube([(0, 0.25, -0.03), (0, -0.3, -0.24), (0, -0.62, -0.36)], 0.015, 7, **WOOD); spikes = [tube([(s * 0.18, -0.6, -0.01), (s * 0.18, -0.74, -0.01)], [0.013, 0.002], 6, **IRON) for s in (1, -1)]
    return [f, tube(loop, 0.009, 6, closed=True, squash=0.8, up=(0, 0, 1), **LEATHER)] + spikes, [prop]


@part
def shield_pavise(p):
    # Planted on the ground in front; bound to the left forearm while it is being carried.
    a, b = pavise_chunks(); strapped(p, a + b, up=-0.28, gap=0.115)


@part
def shield_carDoor(p):
    o = np.array([(-0.5, -0.36), (0.42, -0.36), (0.5, -0.2), (0.5, 0.12), (-0.5, 0.12)]); skin = outward(slab(o, 0.012, 0.004, mat="sign", slot="field")); inner = outward(slab(o * 0.95, 0.05, 0.01, mat="sign", slot="dark")).move((0, 0, -0.03)); q = lambda *a: np.array(a, float)
    frame_ = tube([q(-0.485, 0.12, -0.02), q(-0.46, 0.5, -0.06), q(0.1, 0.52, -0.06), q(0.36, 0.3, -0.045), q(0.485, 0.12, -0.02)], 0.018, 7, squash=1.4, up=(0, 0, 1), mat="iron", slot="dark"); mirror_ = box((0.17, 0.12, 0.06), 0.02, mat="sign", slot="dark").move((0.4, 0.2, 0.08)); handle = tube([(-0.36, 0.03, 0.006), (-0.34, 0.03, 0.03), (-0.24, 0.03, 0.03), (-0.22, 0.03, 0.006)], 0.01, 6, mat="steel", slot="metal")
    trim = box((0.96, 0.03, 0.014), 0.005, mat="iron", slot="dark").move((0, -0.14, 0.008)); arm = tube([(-0.2, -0.03, -0.06), (-0.18, -0.03, -0.1), (0.12, -0.03, -0.1), (0.14, -0.03, -0.06)], 0.016, 6, mat="leather", slot="dark"); strapped(p, [skin, inner, frame_, mirror_, handle, trim, arm], up=0.03, gap=0.15)


@part
def shield_manhole(p):
    ch = [revolve([(0.005, 0.0), (0.37, 0.0), (0.38, 0.008), (0.38, 0.03), (0.36, 0.038), (0.34, 0.03), (0.005, 0.03)], 36, **IRON).move(rot=rot((1, 0, 0), 90))]
    ch += [box((0.05, 0.05, 0.012), 0.003, **IRON).move((x * 0.085 + (0.0425 if y % 2 else 0), y * 0.075, 0.034)) for x in range(-4, 5) for y in range(-4, 5) if (x * 0.085 + (0.0425 if y % 2 else 0)) ** 2 + (y * 0.075) ** 2 < 0.31 ** 2]; strapped(p, ch, gap=0.09)


# ---------------------------------------------------------------- worn on the belt and back

BACK = lambda y, off=0.055, x=0.0: np.array([x, y, over_body(trunk, [y], [180], TORSO, off, 0)[0][0][2]])


def strap_across(p, s=1, off=0.056, width=0.017, y0=1.47, y1=1.06, **k):
    pts = []
    for t in np.linspace(0, 2 * np.pi, 40, endpoint=False):
        a = np.degrees(t); y = (y0 + y1) / 2 + (y0 - y1) / 2 * np.cos(t - np.radians(58) * s) * 1.0; y = np.clip(y, y1, y0); q = over_body(trunk, [min(y, 1.42)], [a], TORSO, off, 0)[0][0]; q[1] = y
        if y > 1.42:
            q[2] *= 1 - (y - 1.42) * 6; q[0] = q[0] * (1 - (y - 1.42) * 3)
        pts.append(q)
    c = tube(relax_loop(np.array(pts)), width, 6, squash=0.16, closed=True, **{**LEATHER, **k}); c.w = nearest_weights(c.v, only=["chest", "spine2", "spine1", "pelvis", "clavL", "clavR"]); p.add(c)


def relax_loop(q, n=4):
    for _ in range(n):
        q = (np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4
    return q


def hip(chunks, angle, y=1.0, off=0.06, tilt=0.0, lean=0.0):
    """Hangs things from the belt at an angle round the waist, swinging with the thigh."""
    q = over_body(trunk, [y], [angle], TORSO + ["thighL", "thighR"], off, 0)[0][0]; n = unit((q - trunk(y)[0]) * [1, 0, 1]); R = np.stack([np.cross([0, 1, 0], n), [0, 1, 0], n], 1) @ rot((0, 0, 1), tilt) @ rot((1, 0, 0), lean)
    for c in chunks:
        c.move(rot=R).move(q); w = skirt_weights(c.v, y - 0.02, y - 0.4, 0.45); c.w = np.repeat(w.mean(0)[None], len(c.v), 0)
    return chunks


@part
def belt_sword(p):
    sc = [tube([(0, 0.0, 0), (0, -0.4, 0.0), (0, -0.78, 0), (0, -0.82, 0)], [0.03, 0.026, 0.018, 0.006], 8, squash=0.32, up=(0, 0, 1), **LEATHER), revolve([(0.004, -0.835), (0.012, -0.82), (0.02, -0.76), (0.021, -0.75)], 8, sz=0.45, **BRASS)] + [revolve([(0.031, y - 0.014), (0.0325, y), (0.031, y + 0.014)], 12, sz=0.36, **BRASS) for y in (-0.02, -0.16)]
    p.add(hip(sc + [c.move((0, 0.065, 0)) for c in hilt(0.09, 0.05)], -72, 0.985, 0.075, tilt=-22, lean=4))


@part
def belt_knife(p):
    p.add(hip([tube([(0, 0.0, 0), (0, -0.12, 0), (0, -0.21, 0)], [0.018, 0.016, 0.004], 7, squash=0.4, up=(0, 0, 1), **LEATHER), grip(0.005, 0.1, 0.012, 6, **WOOD), revolve([(0.004, 0.0), (0.014, 0.004), (0.005, 0.014)], 8, **IRON).move((0, 0.1, 0))], 60, 1.0, 0.065, tilt=12))


@part
def belt_pouch(p):
    c = box((0.105, 0.105, 0.045), 0.016, **LEATHER); flap = thick(outward(grid([[(x, 0.055 - t * 0.075, 0.026 + 0.006 * np.sin(t * 3)) for x in np.linspace(-0.054, 0.054, 7)] for t in np.linspace(0, 1, 5)], **LEATHER), (0, 0, -1)), 0.003)
    p.add(hip([c, flap, rivet((0, -0.012, 0.034), (0, 0, 1), 0.007, **BRASS)], 38, 0.965, 0.075))


@part
def belt_pouches(p):
    for i, a in enumerate((108, 142, -118)):
        w = 0.085 + 0.02 * (i % 2); p.add(hip([box((w, 0.1, 0.05), 0.016, **LEATHER), rivet((0, 0.0, 0.027), (0, 0, 1), 0.007, **BRASS), thick(outward(grid([[(x, 0.052 - t * 0.06, 0.029) for x in np.linspace(-w / 2, w / 2, 5)] for t in np.linspace(0, 1, 4)], **LEATHER), (0, 0, -1)), 0.003)], a, 0.965, 0.075))


@part
def belt_lamp(p):
    ch = [revolve([(0.004, -0.12), (0.034, -0.118), (0.036, -0.105)], 10, **IRON), revolve([(0.03, -0.105), (0.031, -0.045)], 10, mat="glass", slot="gold"), revolve([(0.036, -0.045), (0.03, -0.03), (0.012, -0.012), (0.004, -0.005)], 10, **IRON), tube([(0, -0.01, 0), (0, 0.03, 0)], 0.004, 5, **IRON)] + [tube([(np.cos(a) * 0.034, -0.11, np.sin(a) * 0.034), (np.cos(a) * 0.034, -0.04, np.sin(a) * 0.034)], 0.0025, 4, **IRON) for a in np.linspace(0, 2 * np.pi, 5, endpoint=False)]
    p.add(hip(ch, -40, 0.99, 0.08))


@part
def pack_quiver(p):
    R = rot((0, 0, 1), -18); at = BACK(1.22, 0.095, 0.05); r = np.random.default_rng(5)
    ch = [revolve([(0.04, -0.24), (0.05, -0.23), (0.056, 0.14), (0.058, 0.16), (0.05, 0.16), (0.045, 0.0)], 14, sz=0.75, **LEATHER)] + [revolve([(0.058, y - 0.012), (0.06, y), (0.058, y + 0.012)], 14, sz=0.76, **LEATHER) for y in (-0.15, 0.1)]
    for i in range(11):
        x, z = r.uniform(-0.034, 0.034), r.uniform(-0.024, 0.024); h = r.uniform(0.24, 0.3); ch.append(tube([(x, 0, z), (x * 1.3, h, z * 1.3)], 0.004, 4, **WOOD))
        for k in range(3):
            a = k * 2.094 + i; ch.append(Chunk([(x * 1.3 + np.cos(a) * d, h - y, z * 1.3 + np.sin(a) * d) for d, y in ((0.003, 0.11), (0.014, 0.095), (0.014, 0.03), (0.003, 0.015))], [[0, 1, 2, 3], [3, 2, 1, 0]], [(0, 0), (0.01, 0), (0.01, 0.08), (0, 0.08)], "fur", "white" if i % 3 else "field"))
    on(p, [c.move(rot=R).move(at) for c in ch], "chest"); strap_across(p)


@part
def pack_pavise(p):
    a, b = pavise_chunks(); at = BACK(1.15, 0.12); on(p, [c.move(rot=rot((0, 1, 0), 0)).move(at) for c in a], "chest"); strap_across(p); strap_across(p, -1)


@part
def pack_tank(p):
    at = BACK(1.22, 0.17); ch = []
    for s in (1, -1):
        ch.append(revolve([(0.01, -0.27), (0.06, -0.26), (0.082, -0.22), (0.086, 0.0), (0.082, 0.18), (0.06, 0.23), (0.02, 0.25), (0.018, 0.28), (0.004, 0.285)], 18, **BRASS).move((s * 0.092, 0, 0))); ch += [revolve([(0.087, y - 0.012), (0.09, y), (0.087, y + 0.012)], 18, **IRON).move((s * 0.092, 0, 0)) for y in (-0.16, 0.12)]
        ch += [rivet((s * 0.092 + np.sin(a) * 0.088, y, np.cos(a) * 0.088), (np.sin(a), 0, np.cos(a)), 0.005, **BRASS) for a in np.linspace(-1.4, 1.4, 7) for y in (-0.02,)]
    ch += [tube([(-0.092, 0.27, 0), (-0.05, 0.33, 0.01), (0.05, 0.33, 0.01), (0.092, 0.27, 0)], 0.013, 8, **BRASS), box((0.3, 0.05, 0.03), 0.006, **WOOD).move((0, 0.1, -0.09)), box((0.3, 0.05, 0.03), 0.006, **WOOD).move((0, -0.15, -0.09))]
    on(p, [c.move(at) for c in ch], "chest"); strap_across(p); strap_across(p, -1)
    h = tube([at + [0.1, -0.2, 0.05], at + [0.24, -0.28, 0.0], [0.36, 0.95, -0.02], J["propR"] + [0.02, -0.09, 0.14], J["propR"] + [0.0, -0.02, 0.1]], 0.014, 8, **LEATHER); d = np.linalg.norm(h.v - J["propR"], axis=1); t = smooth(0.38, 0.1, d)[:, None]; h.w = rigid(len(h.v), "chest") * (1 - t) + rigid(len(h.v), "propR") * t; p.add(h)


def coil(r, n, thickness, at, R, seed=1):
    g = np.random.default_rng(seed); return [tube([(np.cos(t) * (r + g.normal(0, 0.004) + 0.004 * i), np.sin(t) * (r * 1.25 + 0.004 * i), (i - n / 2) * thickness * 1.5 + 0.006 * np.sin(t * 3 + i)) for t in np.linspace(0, 2 * np.pi, 22, endpoint=False)], thickness, 6, closed=True, **ROPE).move(rot=R).move(at) for i in range(n)]


@part
def pack_rope(p):
    # Worn over one shoulder and under the other arm.
    for i in range(5):
        strap_across(p, 1, 0.058 + 0.004 * (i % 2), 0.0095, 1.485 - i * 0.004, 1.0 + i * 0.016, **ROPE)
        p.chunks[-1].v += np.array([0.004 * i, -0.012 * i, 0.0])


@part
def pack_ladder(p):
    R = rot((0, 0, 1), 14); at = BACK(1.18, 0.1); ch = [tube([(s * 0.13, -0.85, 0), (s * 0.12, 0.95, 0)], 0.018, 7, **WOOD) for s in (1, -1)] + [tube([(-0.125, y, 0), (0.125, y, 0)], 0.012, 6, **WOOD) for y in np.arange(-0.7, 0.95, 0.26)] + [tube([(s * 0.12, 0.93, 0), (s * 0.12, 1.02, 0.0), (s * 0.12, 1.0, -0.1), (s * 0.12, 0.93, -0.12)], [0.009, 0.009, 0.007, 0.002], 6, **IRON) for s in (1, -1)]
    on(p, [c.move(rot=R).move(at) for c in ch], "chest"); strap_across(p); strap_across(p, -1)


@part
def pack_bedroll(p):
    at = BACK(1.33, 0.115); a = np.linspace(0, 5 * np.pi, 60); ch = [tube([(x, 0, 0) for x in np.linspace(-0.2, 0.2, 9)], [0.068, 0.074, 0.076, 0.07, 0.077, 0.07, 0.076, 0.074, 0.068], 12, mat="wool", slot="under")] + [tube([(x, np.cos(t) * 0.078, np.sin(t) * 0.078) for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0.008, 6, squash=0.4, closed=True, **LEATHER) for x in (-0.11, 0.11)]
    on(p, [c.move(rot=rot((0, 0, 1), 6)).move(at) for c in ch], "chest"); strap_across(p)


@part
def pack_drum(p):
    at = np.array([-0.06, 0.88, -0.36]); R = rot((1, 0, 0), 24) @ rot((0, 0, 1), 10); ch = [revolve([(0.2, -0.17), (0.202, 0.17)], 26, mat="paint", slot="field"), revolve([(0.2, 0.17), (0.12, 0.172), (0.0005, 0.173)], 26, mat="leather", slot="white"), outward(revolve([(0.0005, -0.173), (0.12, -0.172), (0.2, -0.17)], 26, mat="leather", slot="white"), (0, 0, 0))]
    ch += [revolve([(0.203, y - 0.016), (0.212, y - 0.014), (0.212, y + 0.014), (0.203, y + 0.016)], 26, **WOOD) for y in (-0.155, 0.155)]; n = 18
    ch.append(tube([(np.cos(i * np.pi / n * 2) * 0.212, 0.145 * (1 if i % 2 else -1), np.sin(i * np.pi / n * 2) * 0.212) for i in range(n)], 0.004, 5, closed=True, **ROPE))
    on(p, [c.move(rot=R).move(at) for c in ch], "pelvis"); strap_across(p, -1, 0.056, 0.02)


@part
def pack_potSack(p):
    at = np.array([0.2, 0.9, 0.09]); ch = [revolve([(0.01, -0.17), (0.09, -0.16), (0.12, -0.08), (0.112, 0.03), (0.085, 0.08), (0.095, 0.1), (0.07, 0.09)], 14, sz=0.8, mat="linen", slot="cloth")]
    for x, z, t in ((-0.035, 0.0, 10), (0.04, 0.02, -12), (0.0, -0.04, 3)):
        ch.append(revolve([(0.03, 0.02), (0.05, 0.06), (0.046, 0.1), (0.022, 0.125), (0.026, 0.14), (0.015, 0.142)], 10, mat="paint", slot="rope").move(rot=rot((0, 0, 1), t)).move((x, 0.0, z)))
    for c in ch:
        c.move(at); c.w = rigid(len(c.v), "pelvis") * 0.75 + rigid(len(c.v), "thighR") * 0.25; p.add(c)
    strap_across(p, -1, 0.056, 0.016, 1.47, 1.0)


@part
def pack_lootSack(p):
    # A bulging pillowcase of loot with a gun barrel and a candlestick sticking out.
    at = BACK(1.24, 0.17, 0.04); c = revolve([(0.02, -0.38), (0.17, -0.34), (0.235, -0.15), (0.215, 0.05), (0.125, 0.19), (0.05, 0.26), (0.085, 0.33), (0.08, 0.34)], 18, sz=0.8, mat="linen", slot="white", sharp=80); n = weld_normals(c); c.v += n * (0.014 * np.sin(c.v[:, 0] * 38 + 1) * np.sin(c.v[:, 1] * 27) * np.sin(c.v[:, 2] * 33 + 2))[:, None]
    ch = [c, tube([(np.cos(t) * 0.05, 0.225, np.sin(t) * 0.043) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.008, 6, closed=True, **ROPE), tube([(-0.03, 0.2, 0.0), (-0.1, 0.52, 0.03)], 0.011, 8, mat="iron", slot="dark"), revolve([(0.008, 0.2), (0.01, 0.36), (0.03, 0.37), (0.012, 0.385), (0.014, 0.41)], 10, **BRASS).move(rot=rot((0, 0, 1), -16))]
    on(p, [q.move(rot=rot((0, 0, 1), 10)).move(at) for q in ch], "chest"); strap_across(p, 1, **ROPE)


@part
def pack_surgeonBag(p):
    at = np.array([-0.235, 0.93, 0.02]); ch = [box((0.1, 0.2, 0.27), 0.03, **LEATHER), thick(outward(grid([[(-0.053 - 0.004 * np.sin(t * 3), 0.1 - t * 0.12, z) for z in np.linspace(-0.13, 0.13, 7)] for t in np.linspace(0, 1, 5)], **LEATHER), (1, 0, 0)), 0.004), tube([(0, 0.09, z) for z in np.linspace(-0.12, 0.12, 5)], 0.026, 8, mat="linen", slot="white")] + [tube([(0.01, 0.08, z), (0.0, 0.17, z + 0.01)], 0.007, 6, **IRON) for z in (-0.06, 0.03)]
    for c in ch:
        c.move(at); c.w = rigid(len(c.v), "pelvis") * 0.75 + rigid(len(c.v), "thighL") * 0.25; p.add(c)
    strap_across(p, 1, 0.056, 0.02, 1.47, 1.02)


@part
def pack_netBag(p):
    at = np.array([-0.2, 0.92, 0.08]); g = np.random.default_rng(9)
    for i in range(16):
        d = unit(g.normal(0, 1, 3)); u = unit(np.cross(d, [0.3, 1, 0.2])); w = np.cross(d, u); r = g.uniform(0.075, 0.115); c = tube([at + u * np.cos(t) * r * 0.8 + w * np.sin(t) * r + d * 0.02 for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0.0065, 5, closed=True, **ROPE); c.w = rigid(len(c.v), "pelvis") * 0.75 + rigid(len(c.v), "thighL") * 0.25; p.add(c)
    strap_across(p, 1, 0.056, 0.014, 1.47, 1.0, **ROPE)


@part
def pack_backBanner(p):
    at = BACK(1.2, 0.075, -0.05); ch = [pole(1.75, 0.35, 0.012).move(at), tube([at + [0, 1.38, 0], at + [0, 1.38, 0.34]], 0.007, 6, **WOOD), box((0.07, 0.3, 0.03), 0.008, **LEATHER).move(at + [0, -0.1, 0])]; on(p, ch, "chest"); strap_across(p)
    P = np.array([[(0.006 * np.sin(z * 22 + y * 5), at[1] + 1.37 - y, at[2] + 0.012 + z) for z in np.linspace(0, 0.32, 9)] for y in np.linspace(0, 0.72 , 15)]); P[-1, :, 1] -= 0.09 * np.abs(np.linspace(-1, 1, 9)); f = grid(P, mat="linen", slot="field", arms="banner", sharp=80); f.uv = np.column_stack([(f.v[:, 2] - at[2] - 0.17) * 1.9, (f.v[:, 1] - at[1] - 1.0) * 1.2]); f = thick(f, 0.002); on(p, [f], "chest")


@part
def pack_lanternPole(p):
    at = BACK(1.2, 0.075, 0.07); top = at + [0.0, 0.92, 0.0]; ch = [tube([at - [0, 0.3, 0], at + [0, 0.6, 0], top, top + [0.02, 0.07, -0.1], top + [0.02, 0.04, -0.22]], [0.013, 0.012, 0.011, 0.009, 0.006], 7, **WOOD)]; l = top + [0.02, -0.02, -0.22]
    ch += [c.move(l) for c in [tube([(0, 0.05, 0), (0, -0.02, 0)], 0.003, 4, **IRON), revolve([(0.055, -0.05), (0.03, -0.03), (0.005, -0.015)], 8, **IRON), revolve([(0.045, -0.17), (0.047, -0.05)], 8, mat="glass", slot="gold"), revolve([(0.004, -0.19), (0.052, -0.185), (0.054, -0.17)], 8, **IRON)]]; on(p, ch, "chest"); strap_across(p)


@part
def arrow(p):
    # One arrow, head at the origin pointing along -z, for shields, bodies and the air.
    ch = [tube([(0, 0, 0.0), (0, 0, 0.74)], 0.0042, 5, **WOOD), revolve([(0.0065, 0), (0.006, 0.02), (0.0003, 0.055)], 4, **IRON).move(rot=rot((1, 0, 0), -90))] + [Chunk([(np.cos(a) * d, np.sin(a) * d, z) for d, z in ((0.004, 0.57), (0.017, 0.6), (0.017, 0.7), (0.004, 0.72))], [[0, 1, 2, 3], [3, 2, 1, 0]], [(0, 0), (0.01, 0), (0.01, 0.1), (0, 0.1)], "fur", "white" if i else "field") for i, a in enumerate((0.5, 2.6, 4.7))]; on(p, ch, "loose")
