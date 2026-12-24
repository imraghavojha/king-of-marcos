"""Garments and hair the players do not have. Built from the players' own tools (players/cloth.py, head.py, people.py). Runs inside Blender."""
import shape  # noqa: F401  sets the paths and the work folder, so it comes first
import base as B
import cloth
import kit_wear as KW
from people import *  # noqa: F401,F403
from people import _w  # noqa: F401

# Cloths of our own. Each is one of the players' weaves with a pattern the shader draws. Same order as LAYERS in src/client/stage/folk/material.ts.
for _n in ("pyjama", "terry", "tartan", "floral", "wool", "hivis", "knit"):
    if _n not in cloth.LAYERS:
        cloth.LAYERS.append(_n)

# Where things lie on the hair sheet, x y w h, 0 to 1, y down. textures.py draws it.
ATLAS = 3584
CELL = lambda x, y, w, h: (x / 2048, y / ATLAS, w / 2048, h / ATLAS)
SHEET = {"strands": CELL(0, 0, 1024, 1024), "bob02": CELL(1024, 0, 1024, 1024), "long01": CELL(0, 1024, 1024, 1024), "braid01": CELL(1024, 1024, 1024, 1024), "ponytail01": CELL(0, 2048, 1024, 1024), "afro01": CELL(1024, 2048, 1024, 1024),
         "short02": CELL(0, 3072, 512, 512), "short04": CELL(512, 3072, 512, 512), "bob01": CELL(1024, 3072, 512, 512), "eyebrow001": CELL(1536, 3072, 256, 128), "eyebrow008": CELL(1792, 3072, 256, 128), "eyebrow006": CELL(1536, 3200, 256, 128), "eyebrow012": CELL(1792, 3200, 256, 128), "eyelashes01": CELL(1536, 3328, 256, 128), "eyelashes04": CELL(1792, 3328, 256, 128)}
dim = lambda c, f: tuple(int(min(255, x * f)) for x in c)


def stranded(c):
    """Moves a chunk made by locks() from the players' hair sheet to ours."""
    for q in c if isinstance(c, list) else [c]:
        x, y, w, h = SHEET["strands"]; q.uv = np.asarray(q.uv, float) * [w, 2 * h] + [x, y]
    return c


# ---------------------------------------------------------------- heads

def cap_of_hair(h, color, count, length, seed, style="crop", part=0.0, curl=0.4):
    return stranded(cropped_hair(h, style, color, count, seed))


def bald_field(v):
    """Hair that is left when the crown has gone: a wreath from temple to temple."""
    a = np.degrees(np.arctan2(np.abs(v[:, 0]), -(v[:, 2] - SKULL[2]))); return scalp_mask(v) * smooth(1.725, 1.700, v[:, 1]) * smooth(48, 66, a)


def wreath(h, color, count=900, seed=5):
    flow = lambda p, n: np.array([0, -0.9, 0.5 * (p[2] < 0)]) + (p - CROWN) * [0.4, 0, 0.4] * 5
    return stranded([locks(h, bald_field, int(count * 1.6), seed, flow, lambda p, k: 0.022, lambda p: 0.0065, lift=0.10, gravity=0.35, steps=3, color=color, columns=(0, 6), stray=0.2), locks(h, lambda v: bald_field(v) * 0.7, int(count * 0.7), seed + 1, flow, lambda p, k: 0.016, lambda p: 0.006, lift=0.2, gravity=0.3, steps=2, color=color, columns=(6, 8), stray=0.4)])


def clear_face(c):
    """Sweeps a fringe aside: what hangs before the eyes is moved out to the temple."""
    v = c.v; x, y, z = v[:, 0], v[:, 1], v[:, 2]; t = smooth(1.722, 1.690, y) * smooth(1.52, 1.56, y) * smooth(-0.075, -0.105, z); side = np.where(x >= 0, 1.0, -1.0); want = np.maximum(np.abs(x), 0.060 + 0.25 * np.abs(x)); c.v = np.stack([lerp(x, side * want, t), y, z + t * smooth(0.055, 0.0, np.abs(x)) * 0.030], 1)
    # A card that spanned the middle would now be torn across the whole face.
    c.f = [q for q in c.f if not (np.ptp(c.v[q][:, 0]) > 0.075 and c.v[q][:, 1].max() < 1.725 and c.v[q][:, 2].mean() < -0.08)]; return c


def long_hair(h, name, color, seed=4, wisps=420, tuck=None):
    """One of the CC0 heads of hair, with our own fine strands over the crown and along the hairline, where a shell gives itself away."""
    shell_ = clear_face(h.cards("hair", name, SHEET[name], color, tuck=tuck)); out = [shell_]; n = weld_normals(shell_); tree = KDTree(len(shell_.v)); [tree.insert(p, i) for i, p in enumerate(shell_.v)]; tree.balance()
    if wisps and tuck is None:
        back = name in ("ponytail01", "braid01"); flow = (lambda p, n: np.array([p[0] * 2, 0.25, 1.0])) if back else (lambda p, n: np.array([np.sign(p[0]) * 0.6, -1.0, 0.25]))
        edge = lambda v: np.exp(-((scalp_mask(v) - 0.40) / 0.25) ** 2); out.append(stranded(locks(h, edge, wisps, seed, flow, lambda p, k: 0.030 if back else 0.045, lambda p: 0.0050, lift=0.25, gravity=0.3, steps=3, color=color, columns=(6, 8), least=0.2, stray=0.35)))
        # Loose hairs standing off the outline.
        g = np.random.default_rng(seed); top = [i for i in range(len(shell_.v)) if shell_.v[i][1] > 1.66]; V, U, F, N, x0, y0 = [], [], [], [], SHEET["strands"][0], SHEET["strands"][1]
        for i in g.choice(top, min(len(top), wisps // 2), replace=len(top) < wisps // 2):
            p, m = shell_.v[i], n[i] * np.sign(n[i] @ (shell_.v[i] - SKULL) or 1); d = unit(np.asarray(flow(p, m), float) + g.normal(0, 0.5, 3)); d = unit(d - m * (d @ m) * 0.8 + m * g.uniform(0.05, 0.4)); s = unit(np.cross(d, m)) * 0.0028; col = g.integers(6, 8); L = g.uniform(0.02, 0.05); j = len(V)
            for t in (0, 0.5, 1):
                q = p + m * 0.001 + d * L * t - [0, 0.010 * t * t, 0]
                for e in (-1, 1):
                    V.append(q + s * e); N.append(m); U.append(((col + 0.5 + e * 0.47) / 8, (0.03 + 0.94 * t) * 0.5))
            F += [[j, j + 1, j + 3, j + 2], [j + 2, j + 3, j + 5, j + 4]]
        c = Chunk(V, F, U, mat="hair", slot=color, sharp=180); c.normals = np.array(N); head_rigid(c); out.append(stranded(c))
    if name in ("long01", "braid01", "bob01", "bob02"):
        # What hangs below the jaw lies on the shoulders and turns only half with the head.
        w = shell_.w; t = smooth(1.56, 1.44, shell_.v[:, 1])[:, None]; low = np.zeros_like(w); low[:, B.INDEX["neck"]] = 0.45; low[:, B.INDEX["chest"]] = 0.55; shell_.w = w * (1 - t) + low * t
    return out


TIE = A3(0, 1.690, 0.072)  # where a ponytail is bound


def combed(h, style, color, seed=4, part=0.016, hem=1.545, volume=1.0, wave=0.0):
    """Long hair, grown card by card from the scalp: a parting, an under layer on the skin, the hair itself, a soft edge of short fine hairs along the
    forehead and single ones that leave the outline. style: 'down' ends at `hem` metres, 'tail' is drawn back into a ponytail."""
    g = np.random.default_rng(seed); V, N, U, F, C, W = [], [], [], [], [], []; tail = style == "tail"; tie = TIE + [0, 0, 0]; hit = h.bvh.find_nearest(Vector(tie)); tie = np.array(hit[0]) + np.array(hit[1]) * 0.012
    line = lambda z: part * smooth(0.05, -0.06, z)  # the parting runs from the crown to the forehead, a little to one side

    def way(p, n, sway):
        if tail:
            d = tie - p; d = d + [0, 0.25 * smooth(0.10, 0.02, np.linalg.norm(d)) * 0, 0]
        else:
            s = 1.0 if p[0] > line(p[2]) else -1.0; low = smooth(1.735, 1.660, p[1]); d = np.array([s * (1.0 - 0.9 * low), -0.25 - 1.6 * low, 0.42 * smooth(0.02, -0.08, p[2]) * (1 - 0.6 * low) + (0.30 * smooth(0.0, 0.06, p[2]))])
        return unit(d - n * (d @ n)) + np.cross(n, d) * sway

    def grow(p, n, clear, reach, sway, step=0.013):
        path = [p - n * 0.001]; x = p + n * 0.001; run = 0.0; d = unit(way(p, n, sway) + n * 0.35)
        for i in range(40):
            q, m, _, dist = h.bvh.find_nearest(Vector(x)); q, m = np.array(q), np.array(m); out = (x - q) @ m; near = smooth(0.075, 0.035, out)
            aim = unit(way(x, m, sway) * near + np.array([-0.10 * np.sign(x[0]) * smooth(1.60, 1.55, x[1]), -1.0, 0.0]) * (1 - near) * (not tail) + 1e-6); d = unit(d * 0.55 + aim * 0.45 + wave * np.array([np.sin(run * 95 + seed), 0, np.cos(run * 80 + p[0] * 60)]) * 0.35); x = x + d * step; run += step
            q, m, _, dist = h.bvh.find_nearest(Vector(x)); q, m = np.array(q), np.array(m); out = (x - q) @ m; need = clear * smooth(0.0, 0.035, run) * volume + 0.0012
            if x[1] < 1.60 and not tail:  # beside the jaw and the neck it hangs straight from the widest place above
                need = max(need, 0.010)
            if out < need:
                x = x + m * (need - out)
            if not tail and x[2] < -0.070 and 1.55 < x[1] < 1.708 and abs(x[0]) < 0.064:  # nothing before the eyes
                x[0] = (0.064 if x[0] >= line(x[2]) else -0.064); x[2] += 0.004
            path.append(x.copy())
            if run > reach or (not tail and x[1] < hem + g.uniform(-0.010, 0.012)) or (tail and np.linalg.norm(x - tie) < 0.016):
                break
        return np.array(path)

    def card(path, n0, width, columns, shade, steps, wild, taper=0.55):
        if len(path) < 3:
            return
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); t = np.linspace(0, L[-1], steps + 1); P = np.stack([np.interp(t, L, path[:, k]) for k in range(3)], 1); T = unit(np.gradient(P, axis=0)); col = g.integers(*columns); a = [(col + 0.04) / 8, (col + 0.96) / 8]; a = a[::-1] if g.random() < 0.5 else a; tilt = g.normal(0, wild); j = len(V); from_ = 0.0 if L[-1] > 0.05 else g.uniform(0, 0.3)
        for s in range(steps + 1):
            q, m, _, dist = h.bvh.find_nearest(Vector(P[s])); m = np.array(m); r = unit(P[s] - SKULL); nn = unit(m * 0.5 + r * 0.5 if dist < 0.05 else r * [1, 0.2, 1]); side = unit(np.cross(T[s], nn)); side = unit(side * np.cos(tilt) + nn * np.sin(tilt)); u = s / steps; w_ = width * (0.55 + 0.45 * smooth(0, 0.25, u)) * (1 - (1 - taper) * smooth(0.55, 1, u)) / 2
            for e in (-1, 1):
                V.append(P[s] + side * w_ * e); N.append(unit(nn + side * e * 0.55 + g.normal(0, 0.05, 3))); U.append((a[0] if e < 0 else a[1], (0.02 + 0.95 * (from_ + (1 - from_) * u)) * 0.5)); C.append(np.clip(np.array(color, float) * shade * lerp(0.80, 1.06, smooth(0, 0.35, u)), 0, 255)); W.append(P[s][1])
        for s in range(steps):
            F.append([j + 2 * s, j + 2 * s + 1, j + 2 * s + 3, j + 2 * s + 2])

    far = 0.30 if not tail else 0.26
    scalp = lambda v: scalp_mask(v); middle = lambda v: scalp_mask(v) * np.exp(-((v[:, 0] - part) / 0.020) ** 2) * smooth(1.70, 1.73, v[:, 1]); front = lambda v: np.exp(-((scalp_mask(v) - 0.42) / 0.26) ** 2) * smooth(1.60, 1.63, v[:, 1])
    for field, count, seed_, clear, width, columns, shade, steps, wild in ((scalp, 150, 1, 0.0025, 0.017, (0, 6), 0.72, 6, 0.10), (scalp, 230, 2, 0.0075, 0.014, (0, 6), 0.95, 8, 0.20), (middle, 70, 3, 0.0110, 0.012, (0, 6), 1.04, 8, 0.22), (scalp, 90, 5, 0.0125, 0.010, (6, 8), 1.08, 7, 0.45)):
        P0, N0, _, _, _ = roots(h, field, count, seed + seed_, 0.30)
        for p, n in zip(P0, N0):
            card(grow(p, n, clear * g.uniform(0.7, 1.25), far, g.normal(0, 0.10)), n, width * g.uniform(0.8, 1.2), columns, shade * g.uniform(0.86, 1.14), steps, wild)
    # The edge at the forehead and the temples: hundreds of short fine hairs, thinner the further out they stand.
    P0, N0, _, _, _ = roots(h, front, 330, seed + 7, 0.25)
    for p, n in zip(P0, N0):
        card(grow(p, n, 0.0022, g.uniform(0.022, 0.050), g.normal(0, 0.28), 0.006), n, g.uniform(0.0035, 0.0060), (6, 8), g.uniform(0.85, 1.05), 3, 0.35)
    # Loose ones that nobody combed.
    P0, N0, _, _, _ = roots(h, scalp, 46, seed + 9, 0.5)
    for p, n in zip(P0, N0):
        card(grow(p, n, 0.016, g.uniform(0.05, 0.13), g.normal(0, 0.6)) + n * 0.002, n, 0.0045, (6, 8), 1.1, 5, 0.6)
    if tail:
        for i in range(74):
            a, r = g.uniform(0, 2 * np.pi), 0.010 * np.sqrt(g.random()); s0 = tie + [np.cos(a) * r, np.sin(a) * r, 0.0]; L = g.uniform(0.17, 0.25); w = np.array([np.cos(a), 0.2 * np.sin(a), 0]) * g.uniform(0.004, 0.020); t = np.linspace(0, 1, 12)[:, None]; path = s0 + [0, 0, 1] * (0.045 * np.sin(np.minimum(t * 2.2, 1.57)) - 0.012 * t) + np.array([0, -1, 0]) * L * t ** 1.35 + w * np.sin(t * 2.2) * 1.5; card(path, A3(0, 0, 1), 0.013, (0, 6) if i % 4 else (6, 8), g.uniform(0.82, 1.12), 7, 0.9, 0.4)
    c = Chunk(V, F, U, mat="hair", slot=color, sharp=180); c.normals = np.array(N); c.colors = np.array(C); w = np.zeros((len(V), len(B.NAMES))); low = smooth(1.56, 1.47, np.array(W)) * 0.75; w[:, B.INDEX["head"]] = 1 - low; w[:, B.INDEX["neck"]] = low * 0.55; w[:, B.INDEX["chest"]] = low * 0.45; c.w = w; out = [stranded(c)]
    if tail:
        b = tube([tie + [np.cos(q) * 0.013, np.sin(q) * 0.013, 0.010] for q in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0038, 7, closed=True, mat="jersey", slot=(40, 38, 44), sharp=180); head_rigid(b); out.append(b)
    return out


def tint_scalp(c, color, base):
    """The skin under fair hair is fair. The players' scalp is made for black hair."""
    k = (scalp_mask(base) * 0.80)[:, None]; c.colors = c.colors * (1 - k) + np.array(color, float) * 0.62 * k


def full_beard(h, color, count=3300, length=0.009, moustache=False, seed=9):
    """Many thin hairs with gaps between them. Broad locks would hang down in stripes."""
    flow = lambda p, n: np.array([p[0] * 0.6, -1.0, 0.1]); lip_ = lambda v: np.exp(-((v[:, 1] - 1.5965) / 0.006) ** 2) * (np.abs(v[:, 0]) < 0.030) * (v[:, 2] < -0.12)
    field = lip_ if moustache else (lambda v: np.maximum(beard_mask(v), lip_(v))); c = locks(h, field, count // (3 if moustache else 1), seed, flow, lambda p, k: length * (0.45 + 0.6 * k), lambda p: 0.0042, lift=0.40, gravity=0.25, steps=1, color=color, columns=(6, 8), least=0.12, clear=0.0005, stray=0.34); return stranded(h.settle(c, 0.0005))


def person(k, p, arms="hands", feet=False, legs=None, cover=None, chest=1.44, wide=0.125):
    """Head, hands and whatever else is bare. arms: 'hands', 'short' (from inside a short sleeve down) or 'bare'. legs: how high they are bare, in metres."""
    hair, color = p.get("hair", "crop"), tuple(p.get("color", (34, 27, 24))); cfg = dict(face=p.get("face", {}), tone=p.get("tone", (255, 255, 255)), beard=p.get("beard", 0.6 if p["sex"] == "m" else 0.0), iris=p.get("iris", (62, 42, 28)), hat=cover is not None, scalp={"bald": 0.12, "wreath": 0.25}.get(hair, 0.90 if hair in B_SHORT else 0.75)); tone = cfg["tone"]
    if sum(color) > 330:
        cfg["scalp"] = min(cfg["scalp"], 0.35)
    grown = hair in ("bob01", "bob02", "long01", "braid01", "ponytail01") and cover is None
    if grown:
        cfg["scalp"] = 0.0
    h = Head(cfg); eyes = h.eyes(); face_ = h.skin(chest, wide); h.crown = None
    if grown:
        tint_scalp(face_, color, face_.carry(B.to_world(B._ref.copy())))
    k.add("body", face_, eyes, h.teeth())
    if arms == "hands":
        k.add("body", hands(tone=tone, glove=p.get("glove")))
    else:
        k.add("body", bare_arms(tone, 0.35 if arms == "short" else 0.05))
    if legs is not None:
        v = B.REF; m = (v[:, 1] < legs) & (np.abs(v[:, 0]) < 0.34) & (B.WEIGHTS[:, [B.INDEX[b + S] for b in ("thigh", "calf", "foot", "toe") for S in "LR"]].sum(1) > 0.3); k.add("body", plain_seams(skin_mesh(v, m[BF].all(1), tone, fine=False)))
    elif feet:
        k.add("body", bare_feet(tone))
    if cover:
        k.add("hat", cover(h))
    brow = p.get("brow", "eyebrow006" if p["sex"] == "f" else "eyebrow001"); browc = tuple(p.get("browc", dim(color, 0.95) if sum(color) < 330 else dim(color, 0.7))); card = h.cards("eyebrows", brow, SHEET[brow], browc); h.settle(card, 0.0007); lash = "eyelashes04" if p["sex"] == "f" else "eyelashes01"
    k.add("face", card, h.cards("eyelashes", lash, SHEET[lash], (40, 30, 26)), stranded(brows(h, card, browc, count=200)))
    if p.get("whiskers"):
        kind, c, L = p["whiskers"]; k.add("face", full_beard(h, c, length=L, moustache=kind == "moustache"))
    if hair in B_SHORT:
        k.add("hair", stranded(cropped_hair(h, hair, color, p.get("count", 900), hat=cover is not None))); k.add("hairfar", h.cards("hair", p.get("far", "short04"), SHEET[p.get("far", "short04")], color, tuck=h.crown))
    elif hair == "wreath":
        k.add("hair", wreath(h, color)); k.add("hairfar", locks_far(h, color))
    elif hair != "bald" and hair != "none":
        k.add("hair", combed(h, "tail" if hair == "ponytail01" else "down", color, seed=p["age"], part=p.get("part", 0.016), hem=p.get("hem", 1.545), volume=p.get("volume", 1.0), wave=p.get("wave", 0.0)) if grown else long_hair(h, hair, color, tuck=h.crown)); k.add("hairfar", clear_face(h.cards("hair", hair, SHEET[hair], color, tuck=h.crown)))
    return h


def plain_seams(c):
    """Where the skin sheet jumps from one island to another, a face would show everything in between. Those get one plain spot of skin."""
    spot = np.array([1720, 1720]) / 2048; v, uv, w, wear, fold = [list(x) for x in (c.v, c.uv, c.w, c.wear, np.full(len(c.v), 0.0))]
    for q in c.f:
        if np.ptp(np.array([uv[i] for i in q]), 0).max() > 0.12:
            for n, i in enumerate(q):
                q[n] = len(v); v.append(v[i]); uv.append(spot); w.append(w[i]); wear.append(wear[i])
    d = Chunk(np.array(v), c.f, np.array(uv), mat="skin", slot=c.slot, w=np.array(w), sharp=180); d.wear = np.array(wear); del fold; return d


B_SHORT = ("crop", "wave", "swept")


def locks_far(h, color):
    return stranded(locks(h, bald_field, 170, 8, lambda p, n: np.array([0, -1.0, 0.3]), lambda p, k: 0.034, lambda p: 0.018, lift=0.06, gravity=0.3, steps=1, color=color, columns=(0, 6)))


# ---------------------------------------------------------------- clothes

def one_side(k, start, side):
    """Drops what was added since `start` on one foot. side -1 keeps the left one."""
    k.items[start:] = [(g, c) for g, c in k.items[start:] if np.sign(np.median(c.v[:, 0])) == side]


def slippers(k, color, lining=(196, 186, 168)):
    """Felt slippers, open at the heel."""
    n0 = len(k.items); shoes(k, color, sole=(70, 60, 52), layer="fleece", trim=lining, gum=(60, 52, 46)); keep = []
    for g, c in k.items[n0:]:
        if c.mat in ("webbing", "metal", "stitch") or (c.mat in ("jersey",) and c.v[:, 1].max() > 0.09):
            continue
        keep.append((g, c))
    k.items[n0:] = keep


def pyjamas(k, color, layer="pyjama"):
    v, f, w = trousers(0.004, 0.022, low=0.055, high=0.985, grow=0.10, flare=0.020, stiff=4, bend=0.12); s = Surface(v, f, w); k.add("body", lip(cloth_chunk(v, f, w, layer, color), 0.003)); h = hoop(s, 0.965); k.add("body", band_at(s, h, 0.034, layer, dim(color, 0.92), thickness=0.003)); return s


def slacks(k, color, belt_color=(38, 30, 26)):
    return jeans(k, color, dim(color, 1.12), "wool", belt_color)


def leggings(k, color, low=0.10):
    v, f, w = cut_tights(lambda q, w: (q[:, 1] < 1.05) & (q[:, 1] > low - 0.02) & (w[:, ARM_W].sum(1) < 0.05) & (w[:, [INDEX[b + S] for b in ("foot", "toe") for S in "LR"]].sum(1) < 0.75), 1); w = np.maximum(relax(w, f, 4, 0.5), 0); w /= w.sum(1, keepdims=True); v = relax(v, f, 2, 0.5) + unit(normals(v, f)) * 0.004; v, f, w = cut(v, f, w, lambda p: 1.02 - p[:, 1]); v, f, w = cut(v, f, w, lambda p: p[:, 1] - low); c = lip(cloth_chunk(v, f, w, "nylon", color), 0.002); c.fold = 0.25; k.add("body", c); return Surface(v, f, w)


def skirt_of(k, s, top, hem, lo, hi, layer, color, slit=True, folds=11, grow=0.05, stiff=5, pleats=7):
    """The lower part of a long coat or gown: hangs from the garment above it, open in front."""
    c = KW.skirt(top, hem, lo, hi, seg=132, rows=20, grow=grow, slits=(0,) if slit else (), frames=20, folds=folds, pleats=pleats, stiff=stiff, mat=layer, slot=color); c.sharp = 180; c.fold = 0.7
    # Its first rows are laid on the garment, so that no gap opens under the belt.
    c.w = cloth.widen(c.w); near = smooth(top - 0.05, top, c.v[:, 1])
    for i in np.where(near > 0)[0]:
        q, n = s.near(c.v[i]); c.v[i] = lerp(c.v[i], q + n * 0.004, near[i])
    c = lip(c, 0.004); c.sharp = 180; k.add("body", c); return c


def belt_of_cloth(k, s, y, color, layer, width=0.045, tied=True):
    h = hoop(s, y, 60); k.add("body", band_at(s, h, width, layer, color, thickness=0.007))
    if tied:
        p, n = s.near(s.drop(0.03, y)); g = np.random.default_rng(3); knot = tube([p + n * 0.012 + [-0.022, 0.004, 0], p + n * 0.024, p + n * 0.012 + [0.022, -0.006, 0]], [0.013, 0.019, 0.013], 10, mat=layer, slot=color, sharp=180); knot.w = np.repeat(s.weights([p]), len(knot.v), 0); k.add("body", knot)
        for e, L in ((-1, 0.27), (1, 0.33)):
            q = [p + n * 0.020 + [e * 0.010, -0.01, 0]] + [p + n * (0.022 + 0.004 * np.sin(i)) + [e * (0.012 + 0.006 * i), -0.05 * i * L / 0.3, -0.004 * i] for i in range(1, 7)]; r = np.array([[x + [-0.017, 0, 0], x + [0.017, 0, 0.003]] for x in q]); c = thick(outward(grid(r, mat=layer, slot=color, sharp=80), p - n), 0.005); c.w = np.zeros((len(c.v), len(B.NAMES))); t = smooth(y - 0.05, y - 0.3, c.v[:, 1]); c.w[:, B.INDEX["pelvis"]] = 1 - t * 0.7; c.w[:, B.INDEX["skirtF"]] = t * 0.7; k.add("body", c)


def tuck(k, start, stop, outer, gap=0.007, reach=0.075):
    """Puts everything added between `start` and `stop` under the pieces of `outer`. Garments are cut one by one and do not know of each other."""
    tree = tree_of(*outer)
    for g, c in k.items[start:stop]:
        if g != "body" or c.mat in ("skin", "eye", "hair", "glass"):
            continue
        n = weld_normals(c)
        for i, p in enumerate(c.v):
            # Seen from inside the body: the outermost layer in front of this point, or the one it has gone through.
            m = Vector(n[i]); h = tree.ray_cast(Vector(p - n[i] * reach), m, reach * 2)
            if h[0] is not None and np.array(h[1]) @ n[i] > 0.2:
                out = (p - np.array(h[0])) @ n[i]
                if out > -gap:
                    c.v[i] = p - n[i] * min(out + gap, reach)


def added(k, start):
    """The large pieces of cloth added since `start`."""
    return [c for g, c in k.items[start:] if g == "body" and len(c.v) > 1200]


TRUNKY = lambda w: w[:, ARM_W].sum(1) < 0.3


def gown(k, color=(122, 72, 84), layer="terry", hem=0.30, trim=None, opening=0.052):
    """A dressing gown: wide sleeves, a shawl collar, a belt of the same cloth with a loose knot."""
    lo = lambda p, w: np.where(TRUNKY(w), 0.014 + 0.008 * smooth(1.2, 1.0, p[:, 1]), 0.012); hi = lambda p, w: np.where(TRUNKY(w), 0.040 + 0.012 * smooth(1.25, 1.02, p[:, 1]), 0.040)
    v, f, w = shell(lo, hi, low=0.945, neck=1.535, to=0.90, grow=0.12, stiff=4, bend=0.4, mass=0.4, hold=False); hole = (0.084, 0.060, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, 0.955, 0.10, -0.004)
    v, f, w = cut(v, f, w, lambda p: np.where((p[:, 2] < -0.02) & (p[:, 1] > 1.10), np.abs(p[:, 0] - 0.0) - opening * smooth(1.10, 1.42, p[:, 1]), 1.0)); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, layer, color), 0.006); c.fold = 0.9; k.add("body", c); trim = trim or dim(color, 0.86)
    skirt_of(k, s, 1.015, hem, (0.020, 0.030), (0.045, 0.085), layer, color); belt_of_cloth(k, s, 1.005, trim, layer); k.add("body", turn_down_collar(s, hole, 0.020, 0.062, trim, layer, 0.030, clear=0.008)); cuffs(k, s, 0.865, trim, layer, width=0.07, thickness=0.006)
    for S in (-1, 1):
        edge = [s.drop(S * (0.004 + opening * smooth(1.10, 1.42, y)), y) for y in np.linspace(1.05, 1.43, 18)]; k.add("body", s.band(edge, 0.052, layer, trim, 0.002, 0.008))
    return s


def long_coat(k, color, layer="wool", hem=0.58, collar=0.058, lining=None, button=(48, 42, 38), half=0.05, pockets=True, to=0.965):
    """A winter coat worn open, thrown over whatever somebody slept in."""
    lo = lambda p, w: np.where(TRUNKY(w), 0.026 + 0.010 * smooth(1.2, 1.0, p[:, 1]), 0.019); hi = lambda p, w: np.where(TRUNKY(w), 0.050 + 0.014 * smooth(1.2, 1.0, p[:, 1]), 0.038); v, f, w = shell(lo, hi, low=0.93, neck=1.535, to=to, grow=0.08, stiff=10, bend=1.2, mass=0.5, hold=False); hole = (0.088, 0.048, 0.0); v, f, w = neck_hole(v, f, w, *hole); v, f, w = open_front(v, f, w, half, 0.03, 0.95); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, layer, color), 0.007); c.fold = 0.7; k.add("body", c); dark = dim(color, 0.92)
    b = skirt_of(k, s, 1.02, hem, (0.036, 0.055), (0.062, 0.115), layer, color, grow=0.03, stiff=9, folds=8); k.add("body", turn_down_collar(s, hole, 0.030, collar, dark, layer, 0.026, clear=0.007))
    # The skirt opens in front as wide as the coat above it.
    m = (np.abs(b.v[:, 0]) < 0.11) & (b.v[:, 2] < 0); a = np.sign(b.v[:, 0] + 1e-6); b.v[m, 0] = (a * (half * 1.1 + np.abs(b.v[:, 0]) * (0.11 - half * 1.1) / 0.11))[m]; b.f = [q for q in b.f if not (np.ptp(b.v[q][:, 0]) > half * 1.6 and np.abs(b.v[q][:, 0]).max() < 0.11 and b.v[q][:, 2].mean() < 0)]
    for S in (-1, 1):
        x = lambda y: half + 0.012 + 0.03 * (y - 0.95); edge = [s.drop(S * x(y), y) for y in np.linspace(0.96, 1.44, 16)]; k.add("body", s.band(edge, 0.030, layer, dark, 0.001, 0.004))
        if S == 1:
            [k.add("body", s.button(s.drop(S * x(y), y), button, 0.0105, "plastic", h=0.007)) for y in np.linspace(1.0, 1.36, 4)]
        if pockets:
            c0 = s.drop(S * 0.145, 1.02); k.add("body", s.patch(c0, (0.070, 0.020), layer, dark, thickness=0.006, n=(9, 5)))
        k.add("body", armhole(s, S, dark))
    cuffs(k, s, 0.945 if to > 0.96 else to - 0.02, dark, layer, width=0.03, thickness=0.004); return s


def scrubs(k, color=(44, 104, 108)):
    v, f, w = shell(lambda p, w: np.where(TRUNKY(w), 0.006 + 0.010 * smooth(1.15, 0.95, p[:, 1]), 0.006), lambda p, w: np.where(TRUNKY(w), 0.036, 0.024), low=0.865, neck=1.535, to=0.25, grow=0.07, stiff=6, bend=0.3, mass=0.25, free=True, hold=False); w = soft_armpit(v, f, w); v, f, w = neck_hole(v, f, w, 0.080, 0.050, 0.0, draw=False)
    v, f, w = cut(v, f, w, lambda p: np.where((p[:, 2] < -0.03) & (p[:, 1] > 1.32), np.abs(p[:, 0]) - 0.075 * smooth(1.345, 1.47, p[:, 1]), 1)); v, f, w = cut(v, f, w, lambda p: np.where(np.abs(p[:, 0]) > 0.2, 0.60 - upper_t(p), 1)); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, "flannel" if False else "canvas", color), 0.003); c.fold = 0.7; k.add("body", c); dark = dim(color, 0.9)
    for S in (-1, 1):
        k.add("body", s.band([s.drop(S * (0.004 + 0.075 * smooth(1.345, 1.47, y)), y) for y in np.linspace(1.335, 1.45, 10)], 0.016, "canvas", dark, 0.001, 0.0025)); k.add("body", s.patch(s.drop(S * 0.115, 0.985), (0.062, 0.070), "canvas", color, thickness=0.0025, n=(8, 8), puff=0.004), armhole(s, S, dark))
    c0 = s.drop(0.095, 1.27); k.add("body", s.patch(c0, (0.050, 0.055), "canvas", color, thickness=0.0025, n=(8, 8), puff=0.002)); tag = s.patch(s.drop(-0.095, 1.29), (0.022, 0.034), "plastic", (222, 222, 214), thickness=0.004, n=(4, 4)); k.add("body", tag); return s


def cardigan(k, color, button=(60, 52, 44), hem=0.885):
    v, f, w = shell(lambda p, w: np.where(TRUNKY(w), 0.014, 0.010), lambda p, w: np.where(TRUNKY(w), 0.034, 0.026), low=hem, neck=1.535, to=0.97, grow=0.08, stiff=5, bend=0.5, mass=0.3, hold=False); hole = (0.086, 0.070, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, hem, 0.05, 0.004, arms=0.95); v, f, w = open_front(v, f, w, 0.034, 0.10, 0.95); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, "knit", color), 0.004); c.fold = 0.7; k.add("body", c); dark = dim(color, 0.93); waistband(k, s, hem + 0.022, 0.034, dark, "rib", width=0.045); cuffs(k, s, 0.945, dark, "rib", width=0.045)
    for S in (-1, 1):
        k.add("body", s.band([s.drop(S * (0.040 + 0.10 * (y - 0.95)), y) for y in np.linspace(hem + 0.02, 1.43, 20)], 0.028, "rib", dark, 0.001, 0.004)); k.add("body", armhole(s, S, dark), s.patch(s.drop(S * 0.125, 0.985), (0.055, 0.052), "knit", color, thickness=0.004, n=(8, 8), puff=0.004))
        if S == 1:
            [k.add("body", s.button(s.drop(0.040 + 0.10 * (y - 0.95), y), button, 0.0085, "plastic", h=0.006)) for y in np.linspace(0.93, 1.32, 5)]
    return s


def shirt(k, color, layer="canvas", collar=None, tie=None, sleeves=0.965, hem=0.93):
    """A buttoned shirt. The flannel of the players in other cloths."""
    s, body = flannel(k, color); rename(k, "flannel", layer)
    if tie:
        top = s.drop(0, 1.445) + [0, 0.004, -0.012]; pts = [s.drop(0.0, y) for y in np.linspace(1.435, 1.03, 24)]; wide = np.interp(np.linspace(0, 1, 24), [0, 0.05, 0.85, 1], [0.030, 0.036, 0.074, 0.010]); q, n = s.path(pts, 0.007); n_ = len(q); wide = np.interp(np.linspace(0, 1, n_), np.linspace(0, 1, 24), wide); rows = np.array([[q[i] + [x * wide[i] / 2, 0, 0.002 * abs(x)] for x in (-1, -0.4, 0.4, 1)] for i in range(n_)]); c = thick(outward(grid(rows, mat="nylon", slot=tie, sharp=80), (0, 1.2, 0.3)), 0.003); c.w = s.weights(c.v); k.add("body", c); knot = tube([top + [0, 0.012, 0], top + [0, -0.018, -0.002]], [0.017, 0.011], 8, squash=0.6, up=(1, 0, 0), mat="nylon", slot=tie, sharp=180); knot.w = np.repeat(s.weights([top]), len(knot.v), 0); k.add("body", knot)
    return s, body


def rename(k, old, new, start=0):
    for _, c in k.items[start:]:
        if c.mat == old:
            c.mat = new


def vest_hivis(k, color=(214, 236, 60), band=(206, 208, 204)):
    v, f, w = shell(0.034, 0.050, low=0.90, neck=1.535, to=None, grow=0.03, ease=8, arms=0.8, hold=False); v, f, w = armholes(v, f, w, 0.38); v, f, w = neck_hole(v, f, w, 0.105, 0.075, 0.0, draw=False); v, f, w = open_front(v, f, w, 0.012, 0.10, 1.0); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, "hivis", color), 0.003); c.fold = 0.5; k.add("body", c)
    for y in (0.985, 1.09):
        k.add("body", band_at(s, hoop(s, y, 60, 0.02), 0.048, "metal" if False else "nylon", band, False, 0.002))
    for S in (-1, 1):
        k.add("body", s.band([s.drop(S * 0.115, y) for y in np.linspace(1.11, 1.44, 12)], 0.046, "nylon", band, 0.001, 0.002), s.band([s.drop(S * 0.115, y, False) for y in np.linspace(1.11, 1.45, 12)], 0.046, "nylon", band, 0.001, 0.002))
    return s


def dress(k, color, layer="floral", hem=0.42, sleeve=0.55, low_neck=0.055):
    """A nightdress or house dress."""
    v, f, w = shell(0.006, lambda p, w: np.where(TRUNKY(w), 0.026, 0.022), low=0.95, neck=1.535, to=0.25, grow=0.08, stiff=4, bend=0.15, mass=0.22, hold=False); w = soft_armpit(v, f, w); v, f, w = neck_hole(v, f, w, 0.086, low_neck, 0.0, draw=False); v, f, w = cut(v, f, w, lambda p: np.where(np.abs(p[:, 0]) > 0.2, sleeve - upper_t(p), 1)); v = gather(v, w, 0.95, 0.10, 0.0); s = Surface(v, f, w); s.hole = (0.086, low_neck, 0.0); c = lip(cloth_chunk(v, f, w, layer, color), 0.003); k.add("body", c); neckband(k, s, dim(color, 0.9), 0.004, "jersey"); skirt_of(k, s, 1.02, hem, (0.008, 0.020), (0.030, 0.080), layer, color, slit=False, folds=15, grow=0.08, stiff=3, pleats=11); return s


def blanket(k, inner, color=(96, 60, 52), layer="tartan", hem=0.60, open_=24):
    """A blanket round the shoulders, drawn together in front. It is shaped round arms that hang, not round the spread arms of the modelling pose."""
    seg, rows = 96, 44; a = np.radians(np.linspace(open_, 360 - open_, seg)); t = np.linspace(0, 1, rows); y = 1.515 - 0.075 * smooth(0, 0.14, t) - (1.44 - hem) * np.maximum(0, t - 0.08) / 0.92
    wide = np.interp(y, [hem, 1.0, 1.25, 1.36, 1.44, 1.52], [0.300, 0.305, 0.312, 0.285, 0.205, 0.098]); deep = np.interp(y, [hem, 1.0, 1.25, 1.36, 1.44, 1.52], [0.215, 0.205, 0.195, 0.180, 0.140, 0.092]); trunk = [i for i, p in enumerate(inner.v) if abs(p[0]) < 0.215]; ok = set(trunk); tree = BVHTree.FromPolygons([tuple(p) for p in inner.v], [f for f in inner.f if all(i in ok for i in f)]); P = []
    for i in range(rows):
        fold = 1 + (0.050 * np.sin(a * 7 + 0.8 + 0.5 * np.sin(a * 3)) + 0.028 * np.sin(a * 15 + 2 * t[i])) * smooth(1.40, 1.05, y[i]); P.append(np.stack([np.sin(a) * wide[i] * fold, np.full(seg, y[i]) - 0.030 * smooth(0.25, 1.0, np.cos(a)) * smooth(0, 0.2, t[i]), -0.02 - np.cos(a) * deep[i] * fold], 1))
    P = np.array(P)
    for _ in range(3):
        for i in range(rows):
            c = np.array([0, min(y[i], 1.36), -0.02])
            for j in range(seg):
                o = unit(P[i, j] - c); h_ = tree.ray_cast(Vector(P[i, j] + o * 0.2), Vector(-o), 0.3)
                if h_[0] is not None and (np.array(h_[0]) - P[i, j]) @ o + 0.012 > 0:
                    P[i, j] = np.array(h_[0]) + o * 0.012
        P[1:-1] = P[1:-1] * 0.6 + (P[:-2] + P[2:]) * 0.2; P[:, 1:-1] = P[:, 1:-1] * 0.7 + (P[:, :-2] + P[:, 2:]) * 0.15
    ch = outward(grid(P, mat=layer, slot=color, sharp=180), (0, 1.0, -0.02)); start = ch.v.copy(); top = np.repeat(t, seg); ch.v = cloth._simulate(ch.v, ch.f, pin=np.maximum(smooth(0.22, 0.08, top), 0.12), grow=0.05, frames=18, gap=0.008, stiff=5, bend=0.4, mass=0.35, body=False, gravity=0.6); far = np.linalg.norm(ch.v - start, axis=1)[:, None]; ch.v = start + (ch.v - start) * np.minimum(1, 0.05 / np.maximum(far, 1e-6)); ch.v = relax(ch.v, ch.f, 1, 0.4); yy = ch.v[:, 1]
    # The shoulders carry it. Below them it hangs from the back and swings a little.
    base = nearest_weights(ch.v, only=["chest", "clavL", "clavR", "spine2"]); hang = smooth(1.34, 0.95, yy)[:, None]; free = np.zeros_like(base); a_ = np.arctan2(ch.v[:, 0], -(ch.v[:, 2] + 0.02)); free[:, INDEX["pelvis"]] = 0.35; free[:, INDEX["spine1"]] = 0.30
    for b, s_ in (("skirtF", np.clip(np.cos(a_), 0, 1) ** 2), ("skirtB", np.clip(-np.cos(a_), 0, 1) ** 2), ("skirtR", np.clip(np.sin(a_), 0, 1) ** 2), ("skirtL", np.clip(-np.sin(a_), 0, 1) ** 2)):
        free[:, INDEX[b]] = 0.35 * s_
    ch.w = cloth.widen(base * (1 - hang) + free * hang); ch.fold = 0.6; ch = lip(ch, 0.007); ch.sharp = 180; k.add("body", ch); return ch


def fur_collar(k, s, color=(120, 96, 70), hole=(0.088, 0.048, 0.0)):
    """A thick turned-down collar of fleece or fur, laid on the coat's own neckline."""
    c = turn_down_collar(s, hole, 0.036, 0.082, color, "fleece", 0.030, clear=0.012); g = np.random.default_rng(2); c.v = c.v + weld_normals(c) * (0.004 + 0.0035 * np.sin(c.v[:, 0] * 210 + 2 * np.sin(c.v[:, 2] * 170)) * np.sin(c.v[:, 1] * 190))[:, None]; del g; k.add("body", c)


def headscarf(h, color, layer="nylon"):
    """A scarf wound round head and neck, only the face left free: over the skull, close under the chin, out on to the shoulders."""
    seg = 88; o = np.array([0, 1.675, -0.045]); P, a = h.hood_of(np.radians([0.5, 9, 18, 28, 38, 48, 58, 68, 78, 88, 98]), seg, lambda t, q: 0.013 + 0.010 * max(0, -np.cos(q)) * np.sin(t) + 0.0016 * np.sin(q * 7 + t * 5) * np.sin(t), o); rows = [r for r in P]
    ring_ = lambda y, x, f, b_, wob: np.stack([np.sin(a) * x, np.full(seg, y) + wob * np.sin(a * 5 + y * 90) * 0.004, -0.030 - np.where(np.cos(a) > 0, np.cos(a) * f, np.cos(a) * b_)], 1)
    for y, x, f, b_ in ((1.625, 0.090, 0.112, 0.106), (1.595, 0.086, 0.112, 0.098), (1.568, 0.081, 0.108, 0.088), (1.542, 0.078, 0.094, 0.080), (1.518, 0.080, 0.088, 0.078), (1.496, 0.092, 0.096, 0.086), (1.474, 0.120, 0.112, 0.102), (1.450, 0.155, 0.128, 0.120), (1.420, 0.180, 0.142, 0.134)):
        rows.append(ring_(y, x, f, b_, smooth(1.60, 1.52, y)))
    G_ = np.array(rows); k = len(P)
    for _ in range(3):
        G_[k - 3:-1] = (G_[k - 4:-2] + 2 * G_[k - 3:-1] + G_[k - 2:]) / 4
    c = outward(grid(G_, close=True, mat=layer, slot=color, sharp=180), (0, 1.6, -0.04)); body_ = tree_of(type("C", (), dict(v=B.REF, f=[[int(i) for i in q if i >= 0] for q in BF]))())
    for i, p in enumerate(c.v):  # nowhere inside the head, the neck or the shoulders
        for tree in (h.bvh, body_):
            q, n, _, d = tree.find_nearest(Vector(p)); q, n = np.array(q), np.array(n); gap = (c.v[i] - q) @ n
            if gap < 0.009 and d < 0.05:
                c.v[i] = c.v[i] + n * (0.009 - gap)
    y = c.v[:, 1]; az = np.arctan2(c.v[:, 0], -(c.v[:, 2] + 0.03)); n = weld_normals(c); low = smooth(1.60, 1.54, y); c.v = c.v + n * (low * (0.0050 * np.abs(np.sin(y * 150 + 1.6 * np.cos(az) + 0.5 * np.sin(az * 3))) + 0.003 * np.sin(az * 9 + y * 60)))[:, None]
    face = lambda p: np.where(p[:, 2] < -0.075, (p[:, 0] / 0.054) ** 2 + ((p[:, 1] - 1.640) / np.where(p[:, 1] > 1.640, 0.078, 0.092)) ** 2 - 1, 1.0); v, f, w = cut(c.v, c.f, KW.head_neck_weights(c.v), face); t = smooth(1.50, 1.45, v[:, 1])[:, None]; w = w * (1 - t) + nearest_weights(v, only=["neck", "chest", "clavL", "clavR"]) * t
    out = lip(cloth_chunk(v, f, w, layer, color), 0.004); out.fold = 0.5; out.sharp = 180; return [out]


def brimmed(h, color=(94, 74, 52), band=(44, 34, 28)):
    """A felt ranch hat."""
    o = np.array([0, 1.676, -0.045]); seg = 64; rows = np.radians([0.5, 14, 28, 42, 55, 66, 76, 84]); pinch = lambda t, q: 0.020 * smooth(1.25, 0.5, t) + 0.018 * np.sin(t) * smooth(1.35, 0.8, t) - 0.026 * np.exp(-(np.sin(q) / 0.35) ** 2) * smooth(0.9, 0.1, t); P, a = h.hood_of(rows, seg, lambda t, q: 0.012 + pinch(t, q), o); P[:, :, 1] += 0.006; top = outward(grid(P, close=True, mat="wool", slot=color, sharp=180), o); rim = P[-1]; L = []
    for u in (0, 0.06, 0.2, 0.4, 0.6, 0.8, 0.95, 1.0):
        d = unit((rim - o) * [1, 0, 1]); q = np.arctan2(d[:, 0], -d[:, 2]); up = 0.030 * np.abs(np.sin(q)) ** 2.2 * u ** 1.6 - 0.010 * np.cos(q) ** 2 * u; L.append(rim + d * (0.098 * u)[..., None] + np.stack([0 * q, up, 0 * q], 1) if np.ndim(u) else rim + d * 0.098 * u + np.stack([0 * q, up, 0 * q], 1))
    br = thick(outward(grid(np.array(L), close=True, mat="wool", slot=color, sharp=180), o - [0, 0.3, 0]), 0.004); bd = [P[-1] + unit((P[-1] - o) * [1, 0, 1]) * 0.002 + [0, y, 0] - unit((P[-1] - o) * [1, 0, 1]) * y * 0.10 for y in (0.002, 0.028)]; band_ = outward(grid(np.array(bd), close=True, mat="leather", slot=band, sharp=180), o); h.rim = rim; h.crown = lambda v: tuck_under(v, rim, o); return [head_rigid(c) for c in (top, br, band_)]


def apron(k, s, color=(206, 200, 186), layer="canvas"):
    """Bib and skirt in one, tied behind."""
    rows = []
    for y in np.linspace(1.33, 0.62, 30):
        half = lerp(0.085, 0.185, smooth(1.30, 1.06, y)); r = []
        for x in np.linspace(-1, 1, 25):
            q = s.drop(x * half, max(y, 0.93)); z = q[2] - 0.006 - 0.035 * smooth(0.95, 0.6, y) * (1 - 0.5 * x * x); r.append((x * half * (1 + 0.10 * smooth(1.0, 0.6, y)), y, z + 0.005 * np.sin(x * 9 + y * 4) * smooth(1.1, 0.7, y)))
        rows.append(r)
    c = thick(outward(grid(rows, mat=layer, slot=color, sharp=180), (0, 1.0, 0.2)), 0.002); w = s.weights(c.v); t = smooth(1.0, 0.8, c.v[:, 1])[:, None]; low = cloth.widen(KW.skirt_weights(c.v, 1.02, 0.6)); c.w = w * (1 - t) + low * t; c.fold = 0.9; k.add("body", c); k.add("body", band_at(s, hoop(s, 1.035), 0.018, "webbing", dim(color, 0.9), thickness=0.003))
    for S in (-1, 1):
        k.add("body", s.band([s.drop(S * 0.075, 1.325), s.drop(S * 0.085, 1.40), (S * 0.085, 1.47, -0.02), (S * 0.05, 1.45, 0.08)], 0.016, "webbing", dim(color, 0.9), 0.002, 0.002))
