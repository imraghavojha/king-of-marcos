"""What only a commander wears. Added on top of the kit that lookOf() gives him. blender -b --python run.py -- boss [names...]"""
from kitlib import *
from kit_gear import BACK, BRASS, FIST, IRON, LEATHER, ROPE, STEEL, WOOD, hip, pole, relax_loop, strap_across
from kit_wear import SKULL, collar, limb, neck_cape, plate_weights, rim_loop, torso_piece

PARTS = {}
FUR = dict(mat="fur", slot="under")


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def on(p, bone, *chunks):
    for c in chunks:
        p.add(c.bind(bone))


def ring(c, r, axis, thick_=0.003, n=12, **k):
    R = frame(axis); return tube([np.asarray(c) + R @ np.array([np.cos(a) * r, 0, np.sin(a) * r]) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)], thick_, 6, closed=True, **k)


def chain(path, link=0.012, wire=0.0022, **k):
    """Links along a curve, every other one turned a quarter."""
    p = np.asarray(path, float); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); out = []
    for i, s in enumerate(np.arange(link * 0.7, l[-1], link * 1.35)):
        c = np.array([np.interp(s, l, p[:, a]) for a in range(3)]); d = unit(np.array([np.interp(min(s + 0.01, l[-1]), l, p[:, a]) for a in range(3)]) - c + 1e-6); x = unit(np.cross(d, [0.2, 0.1, 1])); x = np.cross(d, x) if i % 2 else x
        out.append(tube([c + d * np.cos(t) * link + x * np.sin(t) * link * 0.55 for t in np.linspace(0, 2 * np.pi, 7, endpoint=False)], wire, 4, closed=True, **k))
    return out


def chest_curve(y0, dip, half, off=0.06, n=17):
    """A curve hanging across the chest, for collars of office and chains."""
    out = []
    for t in np.linspace(-1, 1, n):
        y = y0 - dip * (1 - t * t); q = over_body(trunk, [min(y, 1.42)], [t * half], TORSO, off, 1)[0][0]; q[1] = y; out.append(q)
    return np.array(out)


def soft(c, amount, f=60):
    n = weld_normals(c); c.v = c.v + n * (amount * np.sin(c.v[:, 0] * f) * np.sin(c.v[:, 1] * f * 0.8 + 1) * np.sin(c.v[:, 2] * f * 1.1))[:, None]; return c


def body(p, *chunks, only=None):
    for c in chunks:
        c.w = nearest_weights(c.v, only=only or ["chest", "spine2", "spine1", "pelvis", "clavL", "clavR"]); p.add(c)


def fur_stole(p, width, y=1.46, slot="under", spots=False, front=0.95):
    """A fur collar that runs round the neck and down both sides of the chest."""
    for s in (1, -1):
        pts = [(0, y + 0.045, 0.075), (s * 0.09, y + 0.05, 0.05), (s * 0.135, y + 0.028, -0.02)] + [q + [0, 0, -0.012] for q in (over_body(trunk, [yy], [s * a], TORSO, 0.062, 1)[0][0] for yy, a in ((1.40, 40), (1.30, 32), (1.18, 28), (1.05, 26)))] + [np.array([s * 0.1, front, -0.235])]
        c = soft(tube(np.array(pts), [width, width * 1.1, width * 1.1, width, width * 0.95, width * 0.95, width, width * 0.8], 10, squash=0.45, up=(0, 0, 1), mat="fur", slot=slot, sharp=80), 0.006); body(p, c)
        if spots:
            for q in np.array(pts)[1:-1]:
                for k in (-0.4, 0.45):
                    t = tube([q + [k * width, 0.02, -width * 0.5], q + [k * width, -0.02, -width * 0.56]], [0.007, 0.002], 5, mat="fur", slot="dark"); body(p, t)


@part
def pack_quartermaster(p):
    fur_stole(p, 0.05, front=0.86)
    c = chest_curve(1.40, 0.16, 46, 0.085); body(p, *chain(c, 0.02, 0.0042, **BRASS)); m = c[8]; body(p, revolve([(0.001, 0.008), (0.03, 0.007), (0.036, 0.0), (0.03, -0.003)], 18, **BRASS).move(rot=frame((0, 0, -1))).move(m + [0, -0.035, -0.012]))
    # Ledger on a chain, with a roll of till receipts trailing out of it.
    bk = [box((0.19, 0.25, 0.05), 0.008, **LEATHER), box((0.175, 0.235, 0.044), 0.002, mat="bone", slot="white").move((0.008, 0, 0))] + [box((0.025, 0.025, 0.054), 0.004, **BRASS).move((x, y, 0)) for x in (-0.085, 0.085) for y in (-0.112, 0.112)] + [box((0.02, 0.26, 0.012), 0.002, **BRASS).move((-0.02, 0, 0.026))]
    paper = grid([[(x * 0.04 + 0.02 * np.sin(t * 5), -0.1 - t * 0.55, 0.012 + 0.03 * np.sin(t * 7)) for x in (-1, 0, 1)] for t in np.linspace(0, 1, 18)], mat="linen", slot="white", sharp=80); bk.append(thick(paper, 0.001)); p.add(hip(bk, -64, 0.86, 0.1, tilt=8))
    p.add(hip([ring((0, -0.045, 0), 0.045, (0, 0, 1), 0.004, 18, **IRON)] + [q for i in range(9) for a in [np.radians(200 + i * 17)] for e in [np.array([np.cos(a) * 0.045, -0.045 + np.sin(a) * 0.045, 0.004 * (i % 3)])] for q in (tube([e, e + [np.cos(a) * 0.02, -0.075 - 0.01 * (i % 2), 0]], 0.0035, 5, **IRON), box((0.018, 0.016, 0.003), 0.0005, **IRON).move(e + [np.cos(a) * 0.02 + 0.008, -0.075 - 0.01 * (i % 2), 0]))], 52, 1.0, 0.085))
    # A merchant's balance on the back of the belt and a badge on the cap.
    p.add(hip([tube([(-0.1, 0, 0), (0.1, 0, 0)], 0.005, 6, **BRASS)] + [q for s in (-1, 1) for q in (revolve([(0.001, -0.16), (0.03, -0.155), (0.04, -0.14)], 14, **BRASS).move((s * 0.1, 0, 0)), tube([(s * 0.1, 0, 0), (s * 0.1 - 0.035, -0.14, 0)], 0.0012, 4, **BRASS), tube([(s * 0.1, 0, 0), (s * 0.1 + 0.035, -0.14, 0)], 0.0012, 4, **BRASS))], 118, 0.98, 0.09))
    q = rim_loop(1.715, 0.106, 0.136, 0.13, 2, 28, 29)[0]; on(p, "head", revolve([(0.001, 0.006), (0.018, 0.005), (0.023, 0.0)], 14, **BRASS).move(rot=frame(q - SKULL)).move(q), tube([q, q + [0.03, 0.09, 0.03], q + [0.05, 0.16, 0.1]], [0.003, 0.014, 0.002], 6, squash=0.2, up=(1, 0, 0), mat="fur", slot="field"))


def antler(s, base, scale=1.0, slot="white"):
    A = lambda *v: base + np.array([s * v[0], v[1], v[2]]) * scale; out = [tube([A(0, 0, 0), A(0.07, 0.07, 0.03), A(0.16, 0.17, 0.05), A(0.22, 0.3, 0.02), A(0.21, 0.43, -0.03)], np.array([0.019, 0.017, 0.015, 0.012, 0.002]) * scale, 9, mat="bone", slot=slot)]
    for a, b, c in ((A(0.05, 0.05, 0.02), A(0.07, 0.1, -0.07), A(0.075, 0.17, -0.11)), (A(0.15, 0.16, 0.05), A(0.18, 0.2, -0.05), A(0.19, 0.29, -0.09)), (A(0.2, 0.24, 0.035), A(0.28, 0.3, 0.02), A(0.33, 0.39, 0.0)), (A(0.22, 0.32, 0.01), A(0.17, 0.4, 0.05), A(0.15, 0.47, 0.05))):
        out.append(tube([a, b, c], np.array([0.012, 0.01, 0.0015]) * scale, 7, mat="bone", slot=slot))
    return out


def besagews(p):
    for s in (1, -1):
        # Besagews shaped as small shields over the armpits.
        on(p, "chest", revolve([(0.001, 0.02), (0.012, 0.016), (0.05, 0.01), (0.062, 0.0)], 20, **STEEL).move(rot=frame((s * 0.25, 0, -1))).move((s * 0.155, 1.375, -0.175)), ring((s * 0.155, 1.375, -0.178), 0.058, (s * 0.25, 0, -1), 0.004, 20, **BRASS))
    on(p, "chest", box((0.03, 0.022, 0.1), 0.004, **STEEL).move((0.105, 1.31, -0.235)), tube([(0.105, 1.31, -0.285), (0.13, 1.325, -0.29)], 0.007, 6, **STEEL))


@part
def pack_champion(p):
    for s in (1, -1):
        on(p, "head", *antler(s, np.array([s * 0.062, 1.795, -0.045]), 1.05), revolve([(0.032, 0), (0.03, 0.014), (0.022, 0.018)], 14, **BRASS).move(rot=frame((s * 0.7, 0.8, 0))).move((s * 0.06, 1.792, -0.045)))
    # Torn mantling behind the helm.
    rows = []; g = np.random.default_rng(2)
    for t in np.linspace(0, 1, 16):
        w = 0.085 + 0.12 * t; rows.append([(x * w * (1 + 0.1 * np.sin(t * 9 + x * 5)), 1.80 - 0.42 * t - 0.06 * t * (abs(np.sin(x * 7 + 1))), 0.065 + 0.1 * np.sin(t * 2.2) + 0.025 * np.sin(x * 9 + t * 3)) for x in np.linspace(-1, 1, 21)])
    c = thick(outward(grid(rows, mat="linen", slot="field", sharp=80), (0, 1.6, -0.1)), 0.003); t = smooth(1.62, 1.45, c.v[:, 1])[:, None]; c.w = rigid(len(c.v), "head") * (1 - t) + rigid(len(c.v), "loose") * t; p.add(c)
    besagews(p)


@part
def pack_championFoot(p):
    # The same man unhorsed: helm gone, the torn mantling knotted round his neck, one antler still in his belt.
    besagews(p); rows = []
    for t in np.linspace(0, 1, 12):
        rows.append([(np.sin(a) * (0.115 + 0.05 * t + 0.012 * np.sin(a * 7 + t * 4)), 1.515 - 0.05 * t - 0.028 * np.sin(t * 9 + a * 2) * t, -0.035 - np.cos(a) * (0.105 + 0.055 * t)) for a in np.linspace(0, 2 * np.pi, 32, endpoint=False)])
    c = outward(grid(rows, close=True, mat="linen", slot="field", sharp=80), (0, 1.48, -0.03)); body(p, thick(c, 0.004)); tail = thick(outward(grid([[(0.05 + x * (0.05 + 0.05 * t), 1.47 - 0.42 * t, -0.2 - 0.02 * np.sin(t * 6 + x * 2)) for x in np.linspace(-1, 1, 7)] for t in np.linspace(0, 1, 12)], mat="linen", slot="field", sharp=80), (0, 1.3, 0)), 0.003); body(p, tail)
    q = [c.move(rot=rot((0, 0, 1), -128)).move((-0.17, 1.03, -0.08)) for c in antler(1, np.zeros(3), 0.8)]; on(p, "pelvis", *q)


@part
def pack_herald(p):
    # Tabard sleeves painted with the king's arms, stiff as playing cards.
    for S, s in (("R", 1), ("L", -1)):
        a, b = J["upperarm" + S], J["forearm" + S]; d = unit(b - a); out = np.array([s * 0.75, 0.62, 0.0]); out = unit(out - d * (out @ d)); f = np.cross(d, out); rows = [[a - d * 0.05 + d * (0.36 * t) + out * (0.095 + 0.02 * t - 0.055 * x * x) + f * x * (0.13 + 0.04 * t) for x in np.linspace(-1, 1, 11)] for t in np.linspace(0, 1, 11)]
        c = grid(rows, mat="linen", slot="field", arms="banner", sharp=80); c.uv = np.stack([np.tile(np.linspace(-0.2, 0.2, 11), 11), np.repeat(np.linspace(0.2, -0.2, 11), 11)], 1); c = thick(outward(c, a + d * 0.1), 0.004); t = smooth(-0.02, 0.12, (c.v - a) @ d)[:, None]; c.w = rigid(len(c.v), "clav" + S) * (0.5 * (1 - t)) + rigid(len(c.v), "upperarm" + S) * (0.5 + 0.5 * t); p.add(c)
        w0 = J["hand" + S]; body(p, soft(tube([lerp(b, w0, 0.86), lerp(b, w0, 0.94), lerp(b, w0, 1.03)], [0.045, 0.06, 0.072], 16, caps=False, mat="linen", slot="white", sharp=80), 0.005, 130), only=["forearm" + S, "hand" + S])
    c = chest_curve(1.42, 0.13, 50, 0.078, 23); body(p, *[revolve([(0.001, 0.005), (0.011, 0.004), (0.014, 0)], 8, mat="steel", slot="metal").move(rot=frame((0, 0.2, -1))).move(q) for q in c[1:-1]], *chain(c, 0.011, 0.002, **STEEL), ring(c[11] + [0, -0.03, -0.006], 0.024, (0, 0, -1), 0.004, 16, **BRASS))
    q0 = np.array([0.1, 1.715, -0.02])
    for i, (h, lean, k) in enumerate(((0.36, 0.22, "white"), (0.3, 0.3, "field"), (0.24, 0.36, "white"))):
        on(p, "head", tube([q0, q0 + [0.02, h * 0.45, lean * 0.2], q0 + [0.015, h * 0.85, lean * 0.6], q0 + [-0.03, h * 0.88, lean * 1.05]], [0.003, 0.02, 0.026, 0.004], 7, squash=0.16, up=(1, 0, 0), mat="fur", slot=k))
    on(p, "chest", tube([BACK(1.32, 0.07, -0.12), BACK(1.05, 0.08, 0.12)], 0.03, 12, **LEATHER), *[revolve([(0.031, -0.008), (0.034, 0), (0.031, 0.008)], 14, **BRASS).move(rot=frame(BACK(1.05, 0.08, 0.12) - BACK(1.32, 0.07, -0.12))).move(lerp(BACK(1.32, 0.07, -0.12), BACK(1.05, 0.08, 0.12), t)) for t in (0.06, 0.94)])


@part
def pack_archivist(p):
    # A pedlar's frame of chained books, two candles burning on top of it.
    at = BACK(1.18, 0.11); g = np.random.default_rng(8); fr = [tube([at + [s * 0.17, -0.34, 0], at + [s * 0.17, 0.46, 0.0]], 0.012, 6, **WOOD) for s in (1, -1)] + [box((0.36, 0.014, 0.17), 0.003, **WOOD).move(at + [0, y, 0.08]) for y in (-0.33, -0.05, 0.22)]; on(p, "chest", *fr)
    for y0 in (-0.32, -0.04):
        x = -0.155
        while x < 0.13:
            w, h = g.uniform(0.026, 0.055), g.uniform(0.17, 0.235); tilt = g.uniform(-4, 5); on(p, "chest", box((w, h, 0.135), 0.006, mat="leather", slot=["leather", "under", "dark", "blood"][g.integers(0, 4)]).move(rot=rot((0, 0, 1), tilt)).move(at + [x + w / 2, y0 + h / 2 + 0.004, 0.085]), box((w * 0.8, h * 0.93, 0.13), 0.002, mat="bone", slot="white").move(rot=rot((0, 0, 1), tilt)).move(at + [x + w / 2, y0 + h / 2 + 0.004, 0.079])); x += w + 0.006
    for i, (x, h) in enumerate(((-0.11, 0.13), (-0.05, 0.075), (0.1, 0.1))):
        on(p, "chest", revolve([(0.001, 0), (0.035, 0.002), (0.032, 0.012), (0.02, 0.016), (0.018, h), (0.008, h - 0.006), (0.001, h - 0.004)], 12, mat="bone", slot="white").move(at + [x, 0.228, 0.08]), revolve([(0.002, h), (0.006, h + 0.012), (0.0005, h + 0.032)], 7, mat="glass", slot="gold").move(at + [x, 0.228, 0.08]))
    for k in range(4):
        q = tube([at + [-0.13 + k * 0.03, 0.24, 0.03 + 0.03 * (k % 2)], at + [0.12 + k * 0.02, 0.3 + 0.012 * k, 0.05]], 0.017, 8, mat="linen", slot="white"); on(p, "chest", q)
    strap_across(p); strap_across(p, -1)
    # Spectacles riveted at the bridge, and a book chained to the left forearm.
    for s in (1, -1):
        on(p, "head", ring((s * 0.031, 1.645, -0.182), 0.021, (s * 0.12, 0.05, -1), 0.0022, 18, **IRON), revolve([(0.0005, 0.0015), (0.012, 0.001), (0.02, 0)], 14, mat="glass", slot="white").move(rot=frame((s * 0.12, 0.05, -1))).move((s * 0.031, 1.645, -0.181)))
    on(p, "head", tube([(-0.012, 1.655, -0.188), (0, 1.662, -0.193), (0.012, 1.655, -0.188)], 0.0025, 5, **IRON))
    a, b = J["forearmL"], J["handL"]; m = lerp(a, b, 0.55) + np.array([-0.04, 0.055, 0]); on(p, "forearmL", box((0.12, 0.03, 0.16), 0.005, **LEATHER).move(rot=frame((-0.55, 0.8, 0.2))).move(m), *chain([m + [0, -0.03, 0.05], lerp(a, b, 0.8) + [0, -0.08, 0], b + [0, -0.03, 0]], 0.009, 0.0018, **IRON))


@part
def pack_king(p):
    # Ermine on the shoulders, gilt on the plate.
    c = neck_cape("fur", "white", 0.21, 0.045, stiff=8, grow=0.03, heavy=0.5); keep = c.v[:, 1] < 1.515; f = [q for q in c.f if keep[q].all()]; use = np.unique(np.array(f)); at = np.full(len(c.v), -1); at[use] = np.arange(len(use)); c = Chunk(c.v[use], [[int(at[i]) for i in q] for q in f], c.uv[use], "fur", "white", "none", c.w[use], 80); c = thick(soft(c, 0.004), 0.012); p.add(c)
    n = weld_normals(c); g = np.random.default_rng(4); pick_ = g.choice(len(use), 46, replace=False)
    for i in pick_:
        q = c.v[i] + n[i] * 0.003; s = tube([q + [0, 0.014, 0], q, q - [0, 0.018, 0]], [0.002, 0.006, 0.001], 5, mat="fur", slot="dark"); s.w = np.repeat(c.w[i][None], len(s.v), 0); p.add(s)
    ch = chest_curve(1.415, 0.12, 52, 0.092, 19); body(p, *[q_ for i, q in enumerate(ch[1:-1]) for q_ in ([revolve([(0.0005, 0.009), (0.009, 0.006), (0.014, 0)], 8, mat="glass", slot="blood" if i % 4 else "field").move(rot=frame((0, 0.25, -1))).move(q)] if i % 2 else [ring(q, 0.012, (0, 0.2, -1), 0.0045, 10, **BRASS)])])
    for S, s in (("R", 1), ("L", -1)):
        sh, el = J["upperarm" + S], J["forearm" + S]; d = unit(el - sh); x = unit(np.cross(d, [0, 0, -1.0])); x = x if x[0] * s > 0 else -x; y = np.cross(d, x)
        for k in (0.03, 0.078, 0.126):
            r = 0.0865 - k * 0.12; pts = [sh + d * k + (np.cos(a) * x + np.sin(a) * y) * r for a in np.radians(np.linspace(-112, 112, 21))]; c = tube(pts, 0.0032, 5, **BRASS); w = np.clip(0.4 - k * 3, 0, 1); c.w = rigid(len(c.v), "clav" + S) * w + rigid(len(c.v), "upperarm" + S) * (1 - w); p.add(c)
    b = over_body(trunk, [0.99], np.linspace(0, 360, 28, endpoint=False), TORSO + ["thighL", "thighR"], 0.082, 1)[0]; on(p, "pelvis", *[box((0.036, 0.034, 0.012), 0.003, **BRASS).move(rot=np.stack([np.cross([0, 1, 0], unit(q * [1, 0, 1] - [0, 0, -0.02])), [0, 1, 0], unit(q * [1, 0, 1] - [0, 0, -0.02])], 1)).move(q) for q in b])


@part
def pack_pilgrimCaptain(p):
    # She carries the shoes of everyone who died on the way.
    c = neck_cape("wool", "cloth", 0.27, 0.05, stiff=4, grow=0.09); c.v = np.where((c.v[:, 1] > 1.5)[:, None], c.v * [1, 1, 1] + (c.v - [0, 1.5, -0.05]) * [0.14, 0, 0.14], c.v); p.add(c)
    g = np.random.default_rng(12); y = BACK(1.42, 0.12); bar = tube([y + [-0.36, 0.02, 0.02], y + [0, 0.05, 0], y + [0.36, 0.02, 0.02]], 0.016, 8, **WOOD); on(p, "chest", bar)
    for i in range(11):
        x = -0.34 + i * 0.068; l = g.uniform(0.12, 0.42); o = y + np.array([x, 0.03, 0.02 + 0.03 * (i % 2)]); small = g.uniform(0.62, 1.0)
        for s in (-1, 1):
            e = o + [s * 0.018, -l - 0.03 * (s > 0), 0.02]; shoe = tube(np.array([(0, 0.0, 0.0), (0, -0.05, 0.005), (0, -0.11, 0.0), (0, -0.19, -0.02), (0, -0.215, -0.026)]) * small + e, np.array([0.026, 0.036, 0.034, 0.036, 0.014]) * small, 9, squash=0.8, up=(0, 0, 1), mat="leather", slot=["leather", "dark", "under", "leather"][i % 4]); st = tube([o, e], 0.0022, 4, **ROPE)
            for c in (shoe, st):
                t = smooth(o[1], o[1] - 0.4, c.v[:, 1])[:, None]; c.w = rigid(len(c.v), "chest") * (1 - t) + rigid(len(c.v), "loose") * t; p.add(c)
    for i, q in enumerate(chest_curve(1.40, 0.2, 44, 0.075, 15)):
        body(p, soft(revolve([(0.001, -0.014), (0.013, -0.006), (0.014, 0.005), (0.001, 0.013)], 8, mat="bone", slot=["white", "rope", "dark"][i % 3]), 0.002, 200).move(q))
    p.add(hip([revolve([(0.02, -0.1), (0.034, -0.095), (0.03, -0.06), (0.018, -0.02), (0.005, -0.005)], 12, **BRASS), ring((0, 0.005, 0), 0.01, (1, 0, 0), 0.003, 10, **BRASS)], 48, 1.0, 0.07))


@part
def pack_boarCaptain(p):
    # The boar he killed: its head rides on his right shoulder and its hide hangs down his back.
    hide = []
    for t in np.linspace(0, 1, 18):
        w = lerp(0.2, 0.16, t) * (1 + 0.16 * np.sin(t * 15)); y = 1.5 - 0.72 * t; z = np.interp(y, [0.78, 1.1, 1.3, 1.42, 1.5], [0.235, 0.2, 0.195, 0.165, 0.08]); hide.append([(0.05 + x * w, y - 0.02 * abs(x), z + 0.02 - 0.05 * x * x) for x in np.linspace(-1, 1, 15)])
    c = thick(soft(outward(grid(hide, sharp=80, **FUR), (0, 1.2, -0.1)), 0.009, 45), 0.014); t = smooth(1.25, 0.95, c.v[:, 1])[:, None]; c.w = nearest_weights(c.v, only=["chest", "spine2", "clavL", "clavR"]) * (1 - t) + rigid(len(c.v), "loose") * t; p.add(c)
    o = np.array([0.2, 1.535, -0.03]); head = [soft(tube([o + [0.0, 0.02, 0.13], o + [0.0, 0.035, 0.05], o + [0.005, 0.02, -0.05], o + [0.01, -0.015, -0.14], o + [0.012, -0.035, -0.2], o + [0.012, -0.04, -0.225]], [0.07, 0.088, 0.08, 0.052, 0.038, 0.035], 14, sharp=80, **FUR), 0.005, 50), revolve([(0.0005, 0.012), (0.024, 0.01), (0.034, 0.0)], 12, mat="leather", slot="dark").move(rot=frame((0, -0.12, -1))).move(o + [0.012, -0.041, -0.224])]
    for s in (1, -1):
        head += [tube([o + [s * 0.035, -0.045, -0.165], o + [s * 0.062, -0.04, -0.2], o + [s * 0.064, 0.005, -0.215], o + [s * 0.052, 0.04, -0.2]], [0.01, 0.009, 0.006, 0.001], 7, mat="bone", slot="white"), tube([o + [s * 0.05, 0.09, 0.03], o + [s * 0.075, 0.14, 0.04], o + [s * 0.07, 0.175, 0.03]], [0.028, 0.022, 0.003], 7, squash=0.35, up=(0, 0, 1), **FUR), revolve([(0.0005, 0.007), (0.008, 0.005), (0.011, 0)], 8, mat="glass", slot="dark").move(rot=frame((s, 0.3, -0.4))).move(o + [s * 0.062, 0.05, -0.065])]
    for q in head:
        q.w = rigid(len(q.v), "clavR") * 0.65 + rigid(len(q.v), "chest") * 0.35; p.add(q)
    p.add(tube([o + [0, 0.115 + 0.012 * (i % 2), 0.13 - i * 0.02] for i in range(12)], 0.012, 5, mat="hair", slot="dark").bind("clavR"))
    # A hubcap strapped over the heart, a bandolier of bolts, a spiked left shoulder.
    h = over_body(trunk, [1.27], [-20], TORSO, 0.075, 1)[0][0]; on(p, "chest", revolve([(0.0005, 0.026), (0.03, 0.024), (0.042, 0.012), (0.1, 0.012), (0.118, 0.004), (0.12, -0.004)], 30, **STEEL).move(rot=frame((-0.3, 0.05, -1))).move(h), *[box((0.008, 0.045, 0.007), 0.001, mat="iron", slot="dark").move(rot=rot((0, 0, 1), a)).move(rot=np.stack([np.cross([0, 1, 0], unit(np.array([-0.3, 0.05, -1]))), [0, 1, 0], unit(np.array([-0.3, 0.05, -1]))], 1)).move(h + np.array([-0.3, 0.05, -1]) * 0.012 + rot((0, 0, 1), -a) @ np.array([0, 0.072, 0])) for a in range(0, 360, 36)])
    strap_across(p, -1, 0.07, 0.024)
    for t in np.linspace(0.14, 0.86, 9):
        q = lerp(over_body(trunk, [1.40], [48], TORSO, 0.09, 1)[0][0], over_body(trunk, [1.1], [-40], TORSO, 0.09, 1)[0][0], t); q[2] -= 0.02 * np.sin(np.pi * t); body(p, tube([q + [-0.02, -0.03, 0], q + [0.02, 0.05, 0]], 0.006, 6, **WOOD), tube([q + [0.02, 0.05, 0], q + [0.034, 0.078, 0]], [0.009, 0.0008], 4, **IRON))
    s0 = J["upperarmL"]; cap = outward(revolve([(0.105, 0.0), (0.1, 0.03), (0.075, 0.06), (0.035, 0.078), (0.001, 0.083)], 18, **STEEL), (0, -0.1, 0)); d = unit(np.array([-0.75, 0.66, 0])); q = [thick(cap, 0.003).move(rot=frame(d)).move(s0 + d * 0.02)] + [tube([s0 + d * 0.1 + unit(np.array([-0.4 + 0.5 * np.sin(a), 0.75, 0.6 * np.cos(a)])) * 0.0, s0 + d * 0.1 + unit(np.array([-0.65 + 0.35 * np.sin(a), 0.6, 0.55 * np.cos(a)])) * 0.085], [0.013, 0.0008], 7, **IRON) for a in np.linspace(0, 2 * np.pi, 5, endpoint=False)]
    for c in q:
        c.w = rigid(len(c.v), "clavL") * 0.5 + rigid(len(c.v), "upperarmL") * 0.5; p.add(c)


@part
def pack_orsolaCaptain(p):
    # Heron wings on the helmet, a blue sash, gilt spurs.
    for s in (1, -1):
        for i in range(7):
            a = np.radians(8 + i * 11); l = 0.33 - i * 0.026; o = np.array([s * (0.098 + 0.002 * i), 1.715 + 0.006 * i, -0.055 + i * 0.012]); d = np.array([s * (0.16 + 0.03 * i), np.cos(a), np.sin(a)]); on(p, "head", tube([o, o + d * l * 0.4 + [s * 0.012, 0, 0], o + d * l * 0.8, o + d * l + [0, 0, 0.03]], [0.008, 0.022, 0.02, 0.003], 7, squash=0.18, up=(1, 0, 0), mat="fur", slot="white" if i % 3 else "field"))
        on(p, "head", revolve([(0.0005, 0.012), (0.02, 0.01), (0.03, 0.0)], 16, **BRASS).move(rot=frame((s, 0, 0))).move((s * 0.102, 1.712, -0.05)))
        f = J["footR" if s > 0 else "footL"]; b = "footR" if s > 0 else "footL"; on(p, b, tube([f + [s * 0.04, 0.0, -0.01], f + [s * 0.03, 0.0, 0.055], f + [0, 0.0, 0.075], f + [-s * 0.03, 0.0, 0.055], f + [-s * 0.04, 0.0, -0.01]], 0.006, 6, **BRASS), tube([f + [0, 0.0, 0.075], f + [0, 0.012, 0.115]], 0.005, 6, **BRASS), *[tube([f + [0, 0.012, 0.115], f + [0, 0.012 + 0.018 * np.sin(q), 0.115 + 0.018 * np.cos(q)]], [0.004, 0.0006], 4, **BRASS) for q in np.linspace(0, 2 * np.pi, 7, endpoint=False)])
    strap_across(p, 1, 0.068, 0.045, 1.47, 1.02, mat="linen", slot="field")
    k = over_body(trunk, [1.02], [-58], TORSO, 0.085, 1)[0][0]
    for i, l in enumerate((0.34, 0.27)):
        c = thick(grid([[k + [x * 0.04 + 0.02 * i, -t * l, 0.012 * np.sin(t * 9 + x + i) - 0.01 * i] for x in np.linspace(-1, 1, 5)] for t in np.linspace(0, 1, 10)], mat="linen", slot="field", sharp=80), 0.002); c.w = skirt_weights(c.v, 1.03, 0.6); p.add(c)


@part
def pack_guildCaptain(p):
    # An articulated iron brace of his own making on the right arm, and a site foreman's hard hat over the leather.
    a, e, w = J["upperarmR"], J["forearmR"], J["handR"]; ax = unit(np.cross(unit(e - a), unit(w - e)))
    for s in (1, -1):
        for q0, q1, b in ((a, e, "upperarmR"), (e, w, "forearmR")):
            d = unit(q1 - q0); o = ax * s * 0.07; on(p, b, tube([q0 + d * 0.05 + o, q1 + o * 0.92], 0.011, 6, squash=0.45, up=ax, **IRON))
        c = revolve([(0.001, 0.014), (0.02, 0.012), (0.027, 0)], 14, **BRASS).move(rot=frame(ax * s)).move(e + ax * s * 0.072); c.w = rigid(len(c.v), "upperarmR") * 0.5 + rigid(len(c.v), "forearmR") * 0.5; p.add(c)
    for q0, q1, b, ts in ((a, e, "upperarmR", (0.35, 0.72)), (e, w, "forearmR", (0.3, 0.72))):
        for t in ts:
            on(p, b, ring(lerp(q0, q1, t), 0.068 - 0.012 * (b[0] == "f"), q1 - q0, 0.008, 18, **IRON))
    back = unit(unit(e - a) - unit(w - e)); on(p, "upperarmR", tube([lerp(a, e, 0.3) + back * 0.075, lerp(a, e, 0.85) + back * 0.095], [0.02, 0.02], 10, **BRASS)); on(p, "forearmR", tube([lerp(e, w, 0.02) + back * 0.09, lerp(e, w, 0.45) + back * 0.055], 0.009, 7, **STEEL))
    hat = [(1.712, 0.112, 0.145, 0.137), (1.735, 0.112, 0.143, 0.137), (1.77, 0.103, 0.13, 0.127), (1.8, 0.08, 0.1, 0.1), (1.819, 0.045, 0.055, 0.055), (1.824, 0.002, 0.002, 0.002)]; from kit_wear import head_shell; c = thick(head_shell(hat, mat="sign", slot="signYellow"), 0.003); brim = rim_loop(1.709, 0.128, 0.165, 0.15, 44); brim[:, 2] -= 0.022 * (brim[:, 2] < -0.05) * np.abs(np.cos(np.linspace(0, 2 * np.pi, 44, endpoint=False))); b = thick(outward(grid([rim_loop(1.714, 0.111, 0.144, 0.136, 44), brim], close=True, mat="sign", slot="signYellow"), (0, 1.4, SKULL[2])), 0.004); on(p, "head", c, b, tube([(0, 1.71 + 0.116 * np.sin(t), SKULL[2] - np.cos(t) * (0.148 if np.cos(t) > 0 else 0.14)) for t in np.linspace(0.05, np.pi - 0.05, 16)], 0.011, 6, squash=0.7, mat="sign", slot="signYellow"))
    # Tool harness: dividers, chisels, a coil of chain.
    body(p, *chain(relax_loop(np.concatenate([chest_curve(1.40, 0.02, 40, 0.09, 9)]), 0), 0.024, 0.0055, **IRON)); strap_across(p, 1, 0.075, 0.022); strap_across(p, -1, 0.078, 0.022)
    for i, (x, l) in enumerate(((-0.09, 0.15), (-0.055, 0.12), (0.075, 0.16), (0.11, 0.13))):
        q = over_body(trunk, [1.2], [np.degrees(np.arcsin(x / 0.19))], TORSO, 0.095, 1)[0][0]; body(p, tube([q + [0, 0.02, 0], q + [0, 0.02 + l * 0.45, -0.004]], 0.011, 7, **WOOD), tube([q + [0, 0.02, 0], q + [0, -l * 0.6, 0.004]], [0.007, 0.004], 5, squash=0.6, up=(0, 0, 1), **STEEL), box((0.034, 0.05, 0.02), 0.004, **LEATHER).move(q))
    for z in (-0.17, -0.185):
        on(p, "head", revolve([(0.017, -0.006), (0.02, 0), (0.017, 0.006)], 12, **BRASS).move((0.0, 1.50 if z == -0.17 else 1.46, z)))


@part
def pack_lanternCaptain(p):
    # An iron halo of seven lamps on a frame behind his head. At night it is all you see of him.
    c0 = np.array([0, 1.74, 0.13]); R = 0.29; on(p, "chest", tube([BACK(1.2, 0.07, 0.05), BACK(1.4, 0.08, 0.03), c0 + [0.02, -0.29, 0]], 0.011, 6, **IRON), tube([BACK(1.2, 0.07, -0.05), BACK(1.4, 0.08, -0.03), c0 + [-0.02, -0.29, 0]], 0.011, 6, **IRON), ring(c0, R, (0, 0, 1), 0.0085, 40, **IRON), ring(c0, R * 0.86, (0, 0, 1), 0.0035, 40, **BRASS))
    for i in range(7):
        a = np.radians(-28 + i * 236 / 6); q = c0 + np.array([np.cos(a), np.sin(a), 0]) * R; k = 1.0; on(p, "chest", *[c.move(q + [0, -0.02, 0]) for c in (revolve([(0.004, -0.075), (0.026, -0.073), (0.027, -0.065)], 8, **IRON), revolve([(0.021, -0.065), (0.022, -0.02)], 8, mat="glass", slot="gold"), revolve([(0.028, -0.02), (0.02, -0.006), (0.004, 0.012)], 8, **IRON))]); on(p, "chest", *[tube([c0 + np.array([np.cos(a), np.sin(a), 0]) * R * 0.86, q], 0.003, 4, **IRON)])
    # A mask of dark iron hangs at his throat; gold wire on the hood's edge.
    m = []
    for t in np.linspace(0, 1, 9):
        w = np.interp(t, [0, 0.3, 0.7, 1], [0.06, 0.07, 0.055, 0.02]); m.append([(x * w, 1.40 - t * 0.17, -0.262 + 0.05 * x * x - 0.02 * np.exp(-(x / 0.2) ** 2) * np.sin(np.pi * min(1, t * 1.3))) for x in np.linspace(-1, 1, 13)])
    on(p, "chest", thick(outward(grid(m, mat="iron", slot="dark"), (0, 1.3, 0)), 0.003), *[box((0.032, 0.007, 0.004), 0.001, mat="glass", slot="gold").move((s * 0.03, 1.352, -0.262)) for s in (1, -1)]); body(p, *chain(chest_curve(1.46, 0.06, 42, 0.07, 13), 0.011, 0.002, **IRON))
