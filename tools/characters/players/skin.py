"""The skin sheet all four share, and where every point of the body lies on it.

python3 skin.py : writes skin.webp (colour; alpha: ears that light shines through, and the skin round tired eyes) and pores.webp (relief, gloss, roots of a beard).

The MakeHuman layout gives the front of a face 400 of 2048 pixels. Ours keeps its islands but stretches them: three times the size
between the eyes and the chin, one hand, one arm and one foot for both sides. Every pixel then knows its place on the resting body,
so pores, creases, redness and oil are put where they belong on a face instead of being tiled over it.
"""
import sys

import numpy as np

import base as B

SIZE = 2048
# Source pixels (of 2048) to ours, piecewise linear. On the sheet a face lies on its side: x runs from the crown to the neck, y across.
HEAD_X = ((1275, 1560, 1640, 1990, 2050), (4, 130, 262, 1330, 1404))
HEAD_Y = ((360, 680, 880, 1232, 1432, 1752), (4, 130, 352, 1436, 1658, 1784))
MIDDLE = {"hand": 1151.0, "body": 778.5, "foot": 399.5}
PLAIN, MOUTH = (1720, 1720), (1720, 1900)


def place(uv):
    """Our 0..1 coordinates, y down, for MakeHuman texture coordinates."""
    px = np.atleast_2d(np.asarray(uv, float)) * 2048; x, y = px[:, 0], 2048 - px[:, 1]; out = np.zeros((len(x), 2)) + PLAIN
    # Inside of the mouth and the sockets behind the eyes: one dark red spot.
    red = ((x > 1535) & (y > 1756)) | ((x < 322) & (y > 738) & (y < 940)); out[red] = MOUTH
    head = (x > 1270) & (y > 355) & (y < 1756) & ~red; out[head] = np.stack([np.interp(x[head], *HEAD_X), np.interp(y[head], *HEAD_Y)], 1)
    hand = (x > 728) & (x < 1572) & (y > 1628) & ~red; h = MIDDLE["hand"] - np.abs(x - MIDDLE["hand"]); out[hand] = np.stack([1420 + (h[hand] - 733) * 1.45, 6 + (y[hand] - 1634) * 1.45], 1)
    foot = (x < 742) & (y > 1690) & ~hand; f = MIDDLE["foot"] - np.abs(x - MIDDLE["foot"]); out[foot] = np.stack([1420 + (f[foot] - 48) * 1.42, 1010 + (y[foot] - 1690) * 1.42], 1)
    body = (x < 1560) & (y < 560) & ~red & ~head; b = MIDDLE["body"] - np.abs(x - MIDDLE["body"]); out[body] = np.stack([1420 + (b[body] - 8) * 0.80, 620 + (y[body] - 48) * 0.80], 1)
    return out / SIZE


def source(uv):
    px = np.asarray(uv, float) * 2048; return np.stack([px[:, 0], 2048 - px[:, 1]], 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def sheet_map():
    """For every pixel: its place on the resting body, the way it faces and where it was on the source sheet."""
    m = B.FGROUPS == "body"; F, T = B.FACES[m], B.FTEX[m]; at = place(B.VT) * SIZE; src = source(B.VT); R = B.REF
    tri = np.concatenate([np.stack([F[:, 0], F[:, 1], F[:, 2]], 1), np.stack([F[:, 0], F[:, 2], F[:, 3]], 1)[F[:, 3] >= 0]]); tex = np.concatenate([np.stack([T[:, 0], T[:, 1], T[:, 2]], 1), np.stack([T[:, 0], T[:, 2], T[:, 3]], 1)[F[:, 3] >= 0]])
    n = np.zeros_like(R); fn = np.cross(R[tri[:, 1]] - R[tri[:, 0]], R[tri[:, 2]] - R[tri[:, 0]]); [np.add.at(n, tri[:, k], fn) for k in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    P, N, S = (np.zeros((SIZE, SIZE, k), np.float32) for k in (3, 3, 2)); done = np.zeros((SIZE, SIZE), bool)
    for f, t in zip(tri, tex):
        a = at[t]; lo = np.maximum(np.floor(a.min(0) - 1.5).astype(int), 0); hi = np.minimum(np.ceil(a.max(0) + 1.5).astype(int), SIZE - 1); d = (a[1] - a[0])[0] * (a[2] - a[0])[1] - (a[2] - a[0])[0] * (a[1] - a[0])[1]
        if abs(d) < 1e-6 or (hi - lo).max() > 500:
            continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5); u = ((x - a[0, 0]) * (a[2] - a[0])[1] - (y - a[0, 1]) * (a[2] - a[0])[0]) / d; v = ((y - a[0, 1]) * (a[1] - a[0])[0] - (x - a[0, 0]) * (a[1] - a[0])[1]) / d; w = 1 - u - v
        # A pixel of overlap, so that no seam shows at a distance.
        e = 1.2 / np.sqrt(abs(d)); ok = (u > -e) & (v > -e) & (w > -e); sure = (u >= 0) & (v >= 0) & (w >= 0); r, c = y[ok].astype(int), x[ok].astype(int); put = sure[ok] | ~done[r, c]; r, c = r[put], c[put]; k = np.stack([w[ok][put], u[ok][put], v[ok][put]], 1)
        P[r, c] = k @ R[f]; N[r, c] = k @ n[f]; S[r, c] = k @ src[t]; done[r, c] |= sure[ok][put]
    return P, N, S, P.any(2)


G = np.random.default_rng(23)
LATTICE = G.standard_normal((64, 64, 64)).astype(np.float32)


def noise(p, size):
    """Smooth noise in space with features about `size` metres across, spread 1."""
    q = p / size; i = np.floor(q).astype(int); f = (q - i).astype(np.float32); f = f * f * (3 - 2 * f); i &= 63; j = (i + 1) & 63; out = np.zeros(p.shape[:-1], np.float32)
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                k = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2]); out += k * LATTICE[(j if a else i)[..., 0], (j if b else i)[..., 1], (j if c else i)[..., 2]]
    return out * 1.9


TURN = np.linalg.qr(np.random.default_rng(5).standard_normal((3, 3)))[0].astype(np.float32)


def cloud(p, size):
    """Noise at three scales laid at different angles, so that no lattice shows. Spread about 1."""
    return (noise(p, size) + 0.6 * noise(p @ TURN + 0.31, size * 0.47) + 0.36 * noise(p @ TURN @ TURN + 0.77, size * 0.21)) / 1.2


def cells(p, size):
    """Distance to the nearest and the second nearest of scattered points, in units of `size`."""
    q = p / size; i = np.floor(q).astype(int); near = np.full(len(p), 9.0, np.float32); second = near.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                k = i + [a, b, c]; h = (k[:, 0] * 73856093) ^ (k[:, 1] * 19349663) ^ (k[:, 2] * 83492791); r = np.stack([((h >> s) & 1023) / 1023 for s in (0, 7, 13)], 1); d = np.linalg.norm(k + r - q, axis=1).astype(np.float32); second = np.where(d < near, near, np.minimum(second, d)); near = np.minimum(near, d)
    return near, second


def pieces(f):
    from concurrent.futures import ThreadPoolExecutor
    def run(p, size):
        if p.ndim != 2 or len(p) < 200_000:
            return f(p, size)
        with ThreadPoolExecutor(4) as pool:
            got = list(pool.map(lambda q: f(q, size), np.array_split(p, len(p) // 200_000 + 1)))
        return np.concatenate(got) if isinstance(got[0], np.ndarray) else tuple(np.concatenate(g) for g in zip(*got))
    return run


noise, cells = pieces(noise), pieces(cells)


def kept_map():
    import hashlib, inspect
    at = B.WORK / "work" / f"map_{SIZE}_{hashlib.sha1((inspect.getsource(sheet_map) + inspect.getsource(place)).encode()).hexdigest()[:10]}.npz"
    if at.exists():
        d = np.load(at); return d["P"], d["N"], d["S"], d["on"]
    P, N, S, on = sheet_map(); at.parent.mkdir(parents=True, exist_ok=True); np.savez(at, P=P, N=N, S=S, on=on); return P, N, S, on


def around(p, c, r):
    """1 at a point of the face, 0 further off. Both sides alike."""
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return np.exp(-(((q - np.asarray(c)) / np.asarray(r)) ** 2).sum(-1))


EYE, MOUTH_Y, NOSE = (0.0296, 1.6502, -0.131), 1.5835, (0, 1.608, -0.1765)


def make(out):
    from PIL import Image
    P, N, S, on = kept_map(); im = np.asarray(Image.open(B.ASSETS / "skins/young_caucasian_male/young_lightskinned_male_diffuse.png").convert("RGB")).astype(np.float32) / 255
    x, y = np.clip(S[..., 0] - 0.5, 0, 2046.0), np.clip(S[..., 1] - 0.5, 0, 2046.0); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy); take = lambda a: (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
    blur = lambda a, r: np.asarray(__import__("PIL.ImageFilter", fromlist=["x"]) and Image.fromarray((np.clip(a, 0, 1) * 255).astype("u1")).filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(r))).astype(np.float32) / 255
    soft = take(blur(im, 5)); fine = take(im - blur(im, 5)); lum = (take(im) - soft).mean(-1)
    p = P[on]; n = N[on]; y_, z_, ax = p[:, 1], p[:, 2], np.abs(p[:, 0]); head = smooth(1.50, 1.53, y_) * (ax < 0.14); front = head * smooth(0.02, -0.06, z_); hand = (ax > 0.42) & (y_ > 0.6); a = np.arctan2(p[:, 0], -(z_ + 0.05))
    c = soft[on] * 0.98; mean = c[(front > 0.9) & (y_ > 1.57) & (y_ < 1.72)].mean(0); level = c @ [0.3, 0.6, 0.1]
    # The photo's own broad shading is kept at half strength, and its scalp is brushed out: our hair brings its own.
    scalp = smooth(-0.012, 0.0, y_ - np.interp(np.degrees(np.abs(a)), [0, 30, 50, 66, 80, 100, 130, 180], [1.722, 1.72, 1.706, 1.69, 1.672, 1.655, 1.605, 1.575])) * head; c = mean * (1 + (c / mean - 1) * 0.35 * (1 - scalp)[:, None])
    neck = smooth(1.545, 1.52, y_); c = c + fine[on] * np.where(hand | (y_ < 0.15), 0.8, 0.38 * (1 - scalp) * (1 - neck) * smooth(1.42, 1.46, y_))[:, None]

    # ---- where things are on a face
    lips_w = 0.0265; up = np.interp(ax / lips_w, [0, 0.18, 0.45, 1], [0.0036, 0.0050, 0.0040, 0.0]); down = 0.0098 * np.sqrt(np.clip(1 - (ax / lips_w) ** 2, 0, 1)); ly = y_ - MOUTH_Y; red_lips = ((level / np.maximum(c.mean(1), 1e-3)) * 0 + smooth(0.0016, -0.0010, np.where(ly > 0, ly - up, -ly - down))) * (z_ < -0.115) * (ax < lips_w * 1.12) * head
    # The photo's own upper lip ends five millimetres above the mouth. Drawn twice as high, it left a brown stain with hard edges below the nose.
    src_red = np.clip((soft[on][:, 0] - soft[on][:, 1]) / 0.33 - 0.95, 0, 1) * (np.abs(ly) < 0.017) * (ax < 0.032) * (z_ < -0.11); lips = np.clip(np.maximum(red_lips * 0.35, smooth(0.12, 0.5, src_red)), 0, 1)
    nose = around(p, NOSE, (0.016, 0.018, 0.022)); wing = around(p, (0.0165, 1.605, -0.150), (0.009, 0.011, 0.014)); cheek = around(p, (0.044, 1.612, -0.125), (0.021, 0.019, 0.03)); ear = smooth(0.066, 0.074, ax) * smooth(1.59, 1.605, y_) * smooth(1.70, 1.68, y_) * smooth(-0.075, -0.05, z_) * head; chin = around(p, (0, 1.548, -0.135), (0.02, 0.015, 0.03))
    lid = around(p, (0.0305, 1.6600, -0.135), (0.019, 0.0075, 0.03)); below = around(p, (0.0275, 1.6345, -0.135), (0.0175, 0.0062, 0.03)); hollow = around(p, (0.0125, 1.643, -0.135), (0.006, 0.010, 0.025)); brow = around(p, (0.03, 1.675, -0.14), (0.026, 0.01, 0.03)); forehead = around(p, (0, 1.70, -0.14), (0.045, 0.02, 0.05)); round_mouth = around(p, (0, MOUTH_Y, -0.15), (0.038, 0.026, 0.04)) * (1 - lips); knuckle = np.zeros(len(p))
    # The rim of the lids: how far a point is from the opening of the eye, measured from the edge of the hole in the sheet.
    hole = ~(np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1)); near_eye = (np.abs(ax - EYE[0]) < 0.024) & (np.abs(y_ - EYE[1]) < 0.018) & (z_ < -0.09); edge_ = p[hole[on] & near_eye & (np.abs(y_ - EYE[1]) < 0.009)]; rim = np.zeros(len(p), np.float32); idx = np.flatnonzero(near_eye)
    edge_ = np.unique(np.round(edge_ / 0.00025).astype(int), axis=0).astype(np.float32) * 0.00025
    for part in np.array_split(idx, max(1, len(idx) // 4000)):
        if len(edge_):
            rim[part] = np.linalg.norm(p[part][:, None] - edge_[None], axis=2).min(1)
    margin = np.zeros(len(p), np.float32); margin[idx] = smooth(0.0052, 0.0008, rim[idx])
    slow, mid, quick = noise(p, 0.031), noise(p + 3, 0.0085), noise(p + 7, 0.0023); blotch = np.clip(0.5 + 0.26 * slow + 0.24 * mid, 0, 1); fleck, vein, grain = cloud(p + 1, 0.0056), cloud(p + 5, 0.013), noise(p @ TURN + 7, 0.0011)

    # ---- colour: blood near the surface, melanin in the hollows, never one even tone
    mul = lambda c, k, rgb: c * (1 + k[:, None] * (np.asarray(rgb) - 1)); flush = around(p, (0.047, 1.608, -0.115), (0.032, 0.031, 0.045)); blood = np.clip(0.95 * nose + 1.0 * wing + 0.26 * flush + 1.0 * ear + 0.35 * chin, 0, 1.1) * 0.78 * np.clip(0.72 + 0.17 * vein + 0.10 * fleck, 0.25, 1.15)
    c = mul(c, np.clip(blood, 0, 1), (1.04, 0.83, 0.80)); c = mul(c, np.clip(forehead * 0.7, 0, 1), (0.98, 0.985, 0.94)); c = mul(c, np.clip(0.8 * lid + 0.25 * brow, 0, 1), (0.86, 0.77, 0.76)); c = mul(c, np.clip(0.55 * below + 0.75 * hollow, 0, 1), (0.85, 0.78, 0.82)); c = mul(c, round_mouth * 0.6, (0.90, 0.86, 0.84)); c = mul(c, margin * 0.9, (0.93, 0.66, 0.64))
    c = c * (1 + 0.016 * slow + 0.008 * mid + 0.010 * quick)[:, None]; c = mul(c, np.clip(blotch - 0.45, 0, 1) * 0.8, (1.03, 0.93, 0.91))
    # What a face has from sun and shaving: flecks of two to four millimetres, some red, some brown, thicker on cheeks, nose and forehead.
    n1, _ = cells(p + 0.7, 0.0058); n2, _ = cells(p + 1.9, 0.0041); where = np.clip(0.30 + 0.9 * flush + 0.6 * nose + 0.45 * forehead + 0.35 * chin, 0, 1) * head * (1 - lips); c = mul(c, smooth(0.42, 0.06, n1) * np.clip(0.35 + 0.55 * vein, 0, 1) * where * 0.20, (0.95, 0.82, 0.78)); c = mul(c, smooth(0.30, 0.08, n2) * np.clip(0.15 + 0.6 * mid, 0, 1) * where * 0.24, (0.82, 0.73, 0.65)); c = c * (1 + 0.010 * fleck * head)[:, None]
    lip_colour = mean * np.array([0.80, 0.56, 0.56]) * (1 + 0.05 * mid + 0.04 * quick)[:, None] * np.where(ly > 0, 0.88, 1.03)[:, None]; c = c * (1 - lips[:, None] * 0.86) + lip_colour * lips[:, None] * 0.86
    # A few moles and old marks. Never two alike on both sides.
    for q, r, k in (((0.041, 1.598, -0.13), 0.0011, 0.55), ((-0.052, 1.632, -0.10), 0.0009, 0.5), ((-0.018, 1.553, -0.14), 0.0008, 0.45), ((0.024, 1.704, -0.15), 0.0009, 0.35), ((0.058, 1.565, -0.07), 0.0013, 0.5), ((-0.034, 1.615, -0.14), 0.0007, 0.4), ((-0.047, 1.50, -0.05), 0.0014, 0.5), ((0.40, 1.17, -0.08), 0.0013, 0.5), ((-0.42, 1.14, -0.13), 0.0010, 0.45)):
        c = mul(c, k * np.exp(-(np.linalg.norm(p - q, axis=1) / r) ** 2.0), (0.42, 0.33, 0.30))
    spots = np.zeros(len(p)); near, _ = cells(p, 0.0135); spots = smooth(0.12, 0.05, near) * np.clip(0.25 + 0.5 * mid, 0, 1) * head; c = mul(c, spots * 0.5, (0.78, 0.70, 0.66))
    if hand.any():
        c = mul(c, np.clip(-lum[on] * 9, 0, 0.8) * hand, (0.8, 0.66, 0.62))

    # ---- relief, in metres: pores, the net of fine lines between them, creases
    h = np.zeros(len(p), np.float32); face = head > 0.01
    q = p[face]; n1, n2 = cells(q, 0.00135); net = np.clip(n2 - n1, 0, 0.6) / 0.6; pore = smooth(0.36, 0.05, n1); m1, m2 = cells(q + 1, 0.00072); net2 = np.clip(m2 - m1, 0, 0.6) / 0.6; oily = np.clip(1.2 * nose + 1.1 * wing + 0.35 * cheek + 0.45 * chin + 0.35 * forehead, 0, 1)[face]
    h[face] = (net * 0.6 + net2 * 0.4) * 34e-6 * np.clip(1 + 0.35 * mid[face], 0.4, 1.7) - pore * (26e-6 + 95e-6 * oily) * np.clip(1 + 0.45 * fleck[face], 0.25, 1.9) + 5e-6 * grain[face] + 42e-6 * fleck[face] * (1 - lips[face])
    rest = ~face; n1, n2 = cells(p[rest], 0.0019); h[rest] = np.clip(n2 - n1, 0, 0.6) / 0.6 * 60e-6 + 9e-6 * grain[rest]
    line = lambda d, w: np.exp(-(d / w) ** 2)
    # Forehead, between the brows, corners of the eyes, under the eyes, beside the mouth.
    wob = 0.0016 * noise(p * [0.35, 1, 1], 0.012); h -= sum(k * line(y_ - yy - wob - 0.05 * ax * ax / 0.05, 0.00065) for yy, k in ((1.693, 80e-6), (1.7025, 105e-6), (1.7115, 70e-6))) * smooth(0.055, 0.03, ax) * front * (0.6 + 0.4 * np.clip(mid, -1, 1))
    h -= 40e-6 * line(ax - 0.0062 - 0.12 * np.maximum(1.668 - y_, 0), 0.00065) * smooth(1.652, 1.662, y_) * smooth(1.682, 1.674, y_) * front
    e = np.stack([ax - 0.0475, y_ - 1.6490], 1); er, ea = np.hypot(e[:, 0], e[:, 1]), np.degrees(np.arctan2(e[:, 1], e[:, 0])); crow = sum(line(ea - w - 6 * np.sin(er * 300 + w), 2.6 + 0.0 * ea) for w in (32, 14, -4, -22, -40)); h -= 85e-6 * crow * smooth(0.002, 0.005, er) * smooth(0.017, 0.007, er) * front
    for k, (yy, amp) in enumerate(((1.6392, 80e-6), (1.6355, 45e-6), (1.6310, 30e-6))):
        h -= amp * line(y_ - yy - 6.0 * (ax - 0.030) ** 2 + 0.0008 * k + wob * 0.4, 0.00055) * smooth(0.011, 0.018, ax) * smooth(0.047, 0.040, ax) * front
    h -= 110e-6 * line(y_ - 1.6605 + 9.0 * (ax - 0.030) ** 2, 0.0006) * smooth(0.014, 0.020, ax) * smooth(0.047, 0.042, ax) * front
    # At arm's length a pore is as wide as a pixel and its slope is lost. What is left of it there is that it is a little darker, and so are the lines.
    dark = np.zeros(len(p), np.float32); dark[face] = pore * (0.05 + 0.13 * oily) + (0.5 - net) * 0.035; lines = np.clip(sum(k * line(y_ - yy - wob - 0.05 * ax * ax / 0.05, 0.0008) for yy, k in ((1.693, 0.7), (1.7025, 1.0), (1.7115, 0.6))) * smooth(0.055, 0.03, ax) * front * (0.6 + 0.4 * np.clip(mid, -1, 1)) + 0.8 * crow * smooth(0.002, 0.005, er) * smooth(0.017, 0.007, er) * front, 0, 1)
    c = mul(c, np.clip(dark, -0.03, 0.2) * (1 - lips), (0.55, 0.38, 0.32)); c = mul(c, lines * 0.30, (0.72, 0.60, 0.56))
    h += lips * (30e-6 * np.sin(p[:, 0] / 0.00052 + 1.4 * noise(p, 0.004)) * (0.6 + 0.4 * mid) + 38e-6 * noise(p * [1, 0.3, 1], 0.0011)) - np.where(lips > 0.05, h * 0.75, 0)
    # On hands and feet the photo's fine dark lines are the creases.
    body_detail = np.clip(lum[on], -0.12, 0.12) * np.where(face, 0, 1); h += body_detail * np.where(hand | (y_ < 0.15), 2.6e-3, 6e-4)
    H = np.zeros((SIZE, SIZE), np.float32); H[on] = h
    dpx = lambda axis: np.linalg.norm(np.roll(P, -1, axis) - np.roll(P, 1, axis), axis=-1) / 2; du, dv = np.maximum(dpx(1), 2e-5), np.maximum(dpx(0), 2e-5); gx, gy = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 / du, (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 / dv; edge = on & np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1) & (du < 0.004) & (dv < 0.004); gx, gy = np.where(edge, gx, 0), np.where(edge, gy, 0); k = 1 / np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx * k, -gy * k

    # ---- gloss: oil on forehead, nose and lids, wet lips, dry cheeks where a beard grows
    rough = np.full(len(p), 0.64, np.float32); rough -= 0.17 * np.clip(nose + 0.75 * forehead + 0.5 * wing + 0.35 * chin, 0, 1) + 0.12 * lid; deep = np.zeros(len(p), np.float32); deep[face] = pore * (0.35 + 0.65 * oily); rough += 0.010 * vein + 0.010 * fleck + 0.008 * grain + 0.07 * deep + 0.05 * smooth(0.045, 0.062, ax) * (1 - ear); rough -= 0.05 * margin; rough = rough * (1 - lips) + (0.42 - 0.06 * smooth(0.0, -0.006, ly) + 0.02 * quick) * lips; rough = np.where(face, rough, 0.66 + 0.03 * mid)
    thin = np.where(ax > 0.060, np.clip(0.95 * ear, 0, 1), np.clip(1.0 * below + 0.8 * hollow + 0.55 * lid, 0, 1)) # ears let light through, the rest of the mask is where a bad night shows
    b1, _ = cells(p, 0.00115); beard = smooth(0.30, 0.13, b1) * np.clip(0.75 + 0.5 * quick, 0.2, 1) * head
    fill = lambda v, default: (lambda o: (o.__setitem__(on, v), o)[1])(np.zeros((SIZE, SIZE) + v.shape[1:], np.float32) + default)
    colour = fill(np.clip(c, 0, 1), mean); colour[1840:1960, 1660:1780] = (0.36, 0.13, 0.12); r_, t_, w_ = fill(rough, 0.58), fill(thin, 0), fill(beard, 0)
    u8 = lambda a: (np.clip(a, 0, 1) * 255).round().astype("u1"); Image.fromarray(u8(np.dstack([colour, 1 - t_])), "RGBA").save(out / "skin.webp", quality=93, method=5, exact=True); Image.fromarray(u8(np.dstack([nx * 0.8 + 0.5, ny * 0.8 + 0.5, r_, 1 - w_])), "RGBA").save(out / "pores.webp", lossless=True, quality=60, method=4, exact=True)
    print("skin", (out / "skin.webp").stat().st_size // 1000, "KB, pores", (out / "pores.webp").stat().st_size // 1000, "KB, face mean", mean.round(3), "slope", np.abs(gx[on]).mean().round(3), np.abs(gx[on]).max().round(2)); return colour, nx, ny


if __name__ == "__main__":
    from pathlib import Path
    make(Path(sys.argv[1]) if len(sys.argv) > 1 else B.WORK / "next")
