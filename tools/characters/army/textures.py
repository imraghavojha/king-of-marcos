"""Detail, skin, hair and heraldry textures for the army.

python3 textures.py <ambientCG folder> <MakeHuman system assets folder> <output folder> [preview.png] [horse folder] [dog diffuse.png]
ARMY_CACHE must point at the scratch folder: the skin is painted by position on the average face.
"""
import glob
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

SCANS, ASSETS, OUT = map(Path, sys.argv[1:4])
OUT.mkdir(parents=True, exist_ok=True)
N = 512
MATS = ["skin", "mail", "steel", "iron", "linen", "wool", "quilt", "leather", "wood", "hair", "rope", "paint", "sign", "brass", "fur", "straw", "eye", "teeth", "glass", "bone"]
g = np.random.default_rng(4)
yy, xx = np.mgrid[0:N, 0:N] / N


def noise(freq, octaves=4, seed=0, stretch=(1, 1)):
    """Tileable noise, zero mean, about unit range."""
    r = np.random.default_rng(seed); out = np.zeros((N, N)); amp = 1
    for o in range(octaves):
        f = freq * 2 ** o; a, b = max(1, int(f * stretch[0])), max(1, int(f * stretch[1])); k = r.normal(0, 1, (min(b, N), min(a, N)))
        out += amp * ndi.zoom(np.pad(k, 3, "wrap"), (N / k.shape[0], N / k.shape[1]), order=3, mode="grid-wrap")[int(3 * N / k.shape[0]):, int(3 * N / k.shape[1]):][:N, :N]; amp *= 0.5
    return out / out.std() / 2.5


def normal_from(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    l = np.sqrt(dx * dx + dy * dy + 1); return -dx / l, dy / l


def pack(nx, ny, rough, alb):
    return np.stack([np.clip(nx * 0.5 + 0.5, 0, 1), np.clip(ny * 0.5 + 0.5, 0, 1), np.clip(rough, 0, 1), np.clip(alb, 0, 1)], 2)


def scan(name, contrast=1.0, rough=None, strength=1.0):
    p = lambda k: Image.open(glob.glob(str(SCANS / name / f"*_{k}.jpg"))[0])
    c = np.asarray(p("Color").convert("L").resize((N, N), Image.LANCZOS), float) / 255; n = np.asarray(p("NormalGL").convert("RGB").resize((N, N), Image.LANCZOS), float) / 127.5 - 1
    ro = np.asarray(p("Roughness").convert("L").resize((N, N), Image.LANCZOS), float) / 255
    a = 0.5 + (c / c.mean() - 1) * 0.5 * contrast
    return pack(n[:, :, 0] * strength, n[:, :, 1] * strength, ro if rough is None else rough + (ro - ro.mean()), a)


def mail():
    """Riveted four-in-one: every ring passes through four neighbours. 8 mm rings, the tile is 64 mm."""
    S = 4; M = N * S // 2; P = M // 8; y, x = np.mgrid[0:M, 0:M].astype(float); h = np.full((M, M), -1.0)
    rows = 16
    for r in range(-1, rows + 1):
        for c in range(-1, 9):
            cx, cy = (c + (0.5 if r % 2 else 0)) * P, r * P / 2; dx, dy = (x - cx) / P, (y - cy) / P; d = np.sqrt((dx * 1.0) ** 2 + (dy * 1.12) ** 2); ring = np.abs(d - 0.44); wire = 0.105
            lean = (dx if r % 2 else -dx) * 0.42 + dy * 0.35; z = np.where(ring < wire, np.sqrt(np.clip(1 - (ring / wire) ** 2, 0, 1)) * 0.16 + lean, -1.0); rv = np.exp(-(((dx + 0.0) / 0.075) ** 2 + ((dy - 0.40) / 0.075) ** 2)) * 0.09 * (ring < wire * 1.4); h = np.maximum(h, z + rv)
    hole = h < -0.9; h2 = np.where(hole, -0.55, h); h2 = ndi.gaussian_filter(h2, 1.2, mode="wrap"); nx, ny = normal_from(h2, P * 0.32)
    cav = np.clip((h2 + 0.5) / 0.75, 0, 1); alb = np.where(hole, 0.03, 0.18 + 0.62 * cav ** 1.2); d = lambda q: ndi.zoom(ndi.uniform_filter(q, M // N, mode="wrap"), N / M, order=1)
    return pack(d(nx), d(ny), d(np.where(hole, 0.95, 0.42 - 0.1 * cav)), d(alb))


def scratches(count, seed, length=(0.05, 0.4)):
    r = np.random.default_rng(seed); im = Image.new("L", (N * 3, N * 3), 0); d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y, a, l = r.uniform(N, 2 * N), r.uniform(N, 2 * N), r.uniform(0, np.pi), r.uniform(*length) * N
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=int(r.uniform(60, 255)), width=1)
    return ndi.gaussian_filter(np.asarray(im, float)[N:2 * N, N:2 * N] / 255, 0.6)


def steel(rough, dent, scr, seed, pit=0.0):
    h = noise(5, 3, seed) * dent; s = scratches(scr, seed); p = (noise(60, 2, seed + 1) > 0.75) * pit; nx, ny = normal_from(ndi.gaussian_filter(h, 2, mode="wrap") * 3 - s * 0.35 - p * 0.5, 1.0)
    return pack(nx, ny, rough + noise(4, 4, seed + 2) * 0.09 + s * 0.12 + p * 0.3, 0.5 + noise(6, 4, seed + 3) * 0.05 - s * 0.05 - p * 0.18)


def quilt():
    # Vertical channels stitched every 40 mm; tile is 160 mm.
    f = scan("Fabric045", 0.8, 0.9, 0.5); u = xx * 4 % 1; bulge = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); puck = noise(10, 3, 9, (0.5, 3)) * 0.12 * (1 - bulge); h = bulge * 0.9 + puck; stitch = ((np.abs(u - 0.5) > 0.485) & ((yy * 32 % 1) < 0.6)); nx, ny = normal_from(ndi.gaussian_filter(h, 1.5, mode="wrap") * 14, 1.0)
    return pack(np.clip(nx * 0.8 + f[:, :, 0] * 2 - 1, -1, 1), np.clip(ny * 0.8 + f[:, :, 1] * 2 - 1, -1, 1), f[:, :, 2], f[:, :, 3] * (0.62 + 0.38 * bulge) - 0.2 * stitch)


def fibres(seed, stretch, strength, rough, contrast):
    h = noise(6, 5, seed, stretch); nx, ny = normal_from(h * strength, 1.0); return pack(nx, ny, rough + h * 0.06, 0.5 + h * contrast)


def weave_straw():
    k = 14; a, b = (xx + yy) * k, (xx - yy) * k; over = (np.floor(a) + np.floor(b)) % 2; u = np.where(over, a % 1, b % 1); h = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); nx, ny = normal_from(ndi.gaussian_filter(h, 1, mode="wrap") * 3, 1.0)
    return pack(nx, ny, 0.8 + 0 * h, 0.32 + 0.24 * h + noise(20, 2, 3) * 0.05)


def paint():
    """Paint on boards: soft stains, plank joints and small chips. The game also uses its alpha as a general stain map."""
    w = scan("Wood051", 0.5, 0.6, 0.5); s = scratches(90, 32, (0.02, 0.18)); chips = np.clip((noise(26, 4, 31) - 0.72) * 5, 0, 1); joint = np.exp(-(((yy * 4 + 0.012 * noise(3, 2, 8)) % 1 - 0.5) / 0.012) ** 2)
    nx, ny = normal_from(-(ndi.gaussian_filter(chips, 0.8, mode="wrap") * 0.7 + s * 0.4 + joint * 0.8) + noise(30, 2, 5) * 0.1, 1.2)
    return pack(np.clip(nx + (w[:, :, 0] * 2 - 1) * 0.3, -1, 1), np.clip(ny + (w[:, :, 1] * 2 - 1) * 0.3, -1, 1), 0.6 + noise(8, 3, 6) * 0.08 + chips * 0.15, 0.5 + noise(5, 5, 7) * 0.13 - chips * 0.12 - s * 0.04 - joint * 0.12)


def skin_detail():
    p = noise(70, 2, 41); h = -np.clip(p - 0.35, 0, 1) * 0.8 + noise(24, 3, 42) * 0.25; nx, ny = normal_from(h, 0.9); return pack(nx, ny, 0.5 + noise(12, 3, 43) * 0.06 - h * 0.05, 0.5 + h * 0.05)


def loop(freq, octaves=4, seed=0, stretch=(1, 1), warp=None):
    """Like noise(), but it closes exactly at the border, and it can be bent by two offset fields (in tiles)."""
    r = np.random.default_rng(seed); out = np.zeros((N, N)); amp = 1; u, v = (xx, yy) if warp is None else (xx + warp[0], yy + warp[1])
    for o in range(octaves):
        a, b = max(1, round(freq * 2 ** o * stretch[0])), max(1, round(freq * 2 ** o * stretch[1])); k = r.normal(0, 1, (b, a)); out += amp * ndi.map_coordinates(k, [v * b, u * a], order=3, mode="grid-wrap"); amp *= 0.5
    return (out - out.mean()) / out.std() / 2.5


even = lambda h: np.argsort(np.argsort(h.ravel())).reshape(N, N) / (N * N - 1)


def clods():
    """Thrown mud: normal, a sparse mask of drops with hard rims, and lumps that use the whole range. Lives in the eye's place, because eyes read no detail."""
    r = np.random.default_rng(77); lumps = loop(7, 6, 78); ridge = 1 - np.abs(loop(11, 4, 79)); h = even(lumps * 0.55 + (ridge - 0.7) * 0.5)
    drops = np.zeros((N, N)); wob = loop(30, 3, 80) * 0.62
    for _ in range(900):
        x, y, q, l, a = r.uniform(0, N), r.uniform(0, N), 0.9 + 10 * r.random() ** 9, 1 + 1.4 * r.random() ** 4, r.uniform(0, 3.1); dx = (xx * N - x + N / 2) % N - N / 2; dy = (yy * N - y + N / 2) % N - N / 2
        u, v = (dx * np.cos(a) + dy * np.sin(a)) / l, -dx * np.sin(a) + dy * np.cos(a); drops = np.maximum(drops, np.clip((1 - np.sqrt(u * u + v * v) / q + wob) * q * 0.7, 0, 1))
    nx, ny = normal_from(ndi.gaussian_filter(h, 1.2, mode="wrap") * 9 + ndi.gaussian_filter(drops, 1.0, mode="wrap") * 1.4, 1.0); return pack(nx, ny, drops, h)


def drape():
    """How heavy cloth hangs: long folds that split and die out, small creases across them. Normal, shade in the folds, height. In the place of the teeth."""
    bend = (loop(3, 3, 90) * 0.09, loop(2, 2, 91) * 0.05); long = np.sqrt(np.abs(loop(5, 2, 92, (1, 0.22), bend)) + 0.004); cross = np.sqrt(np.abs(loop(6, 3, 93, (0.6, 1), (bend[1] * 2, bend[0] * 2))) + 0.004); small = loop(17, 3, 94, (1, 0.7), bend)
    h = long + cross * 0.42 * even(loop(3, 2, 95)) + small * 0.07; h = ndi.gaussian_filter(h, 2.2, mode="wrap"); nx, ny = normal_from(h * 13, 1.0); shade = even(h - ndi.gaussian_filter(h, 26, mode="wrap"))
    return pack(nx, ny, shade, even(h))


flat = lambda r, seed: pack(0 * xx, 0 * xx, r + noise(8, 3, seed) * 0.03, 0.5 + noise(6, 3, seed + 1) * 0.02)
layers = dict(
    skin=skin_detail(), mail=mail(), steel=steel(0.4, 0.22, 110, 11), iron=steel(0.5, 0.4, 50, 12, 0.7), linen=scan("Fabric045", 1.1, 0.88, 0.8), wool=scan("Fabric030", 1.0, 0.95, 1.0), quilt=quilt(),
    leather=scan("Leather037", 1.0, 0.58, 1.3), wood=scan("Wood051", 1.0, 0.68, 1.0), hair=fibres(51, (14, 0.6), 0.6, 0.45, 0.14), rope=scan("Rope001", 1.0, 0.9, 1.0), paint=paint(), sign=steel(0.38, 0.1, 70, 61),
    brass=steel(0.4, 0.2, 60, 71), fur=fibres(81, (9, 0.9), 1.1, 0.8, 0.2), straw=weave_straw(), eye=clods(), teeth=drape(), glass=flat(0.05, 93), bone=fibres(94, (5, 0.7), 0.25, 0.42, 0.07),
)


def save(name, rgb, alpha=None, quality=90):
    q = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(q(rgb)).save(OUT / f"{name}.webp", quality=quality, method=5)
    if alpha is not None:
        Image.fromarray(q(alpha)).save(OUT / f"{name}_a.webp", quality=quality, method=5)


# leather's scan is dark red and even; recentre so slot colours decide the look
stack = np.concatenate([layers[m] for m in MATS]); save("detail", stack[:, :, :3], stack[:, :, 3])
if os.environ.get("ONLY") == "detail":
    sys.exit()

# ---------------------------------------------------------------- skin
SK = ["young_caucasian_male/young_lightskinned_male_diffuse", "young_caucasian_male2/young_lightskinned_male_diffuse2", "middleage_caucasian_male/middleage_lightskinned_male_diffuse", "old_caucasian_male/old_lightskinned_male_diffuse", "old_asian_male/old_lightskinned_male_diffuse2", "young_african_male/young_darkskinned_male_diffuse", "old_african_male/old_darkskinned_male_diffuse", "middleage_caucasian_female/middleage_lightskinned_female_diffuse"]


def face_map():
    """For every texel of the head: where it sits on the average face, in metres."""
    import os
    c = Path(os.environ["ARMY_CACHE"]); h, d = np.load(c / "human.npz"), np.load(c / "heads.npz"); v = np.mean([d[f"{n}/base"] for n in d["names"][:16]], 0); f, ft = h["faces"][h["fgroups"] == "body"], h["ftex"][h["fgroups"] == "body"]; uv = h["vt"] * 2048; uv = np.stack([uv[:, 0] - 1280, 2048 - uv[:, 1] - 360], 1); P = np.full((1408, 1024, 3), np.nan)
    keep = (h["ref"][f[:, 0], 1] > 1.42) & (np.abs(h["ref"][f[:, 0], 0]) < 0.2)
    for q, t in zip(f[keep], ft[keep]):
        for tri in ((0, 1, 2), (0, 2, 3)):
            if q[tri[2]] < 0:
                continue
            a, b, e = uv[t[list(tri)]]; A, B, E = v[q[list(tri)]]; x0, x1 = int(max(0, np.floor(min(a[0], b[0], e[0])))), int(min(767, np.ceil(max(a[0], b[0], e[0])))); y0, y1 = int(max(0, np.floor(min(a[1], b[1], e[1])))), int(min(1400, np.ceil(max(a[1], b[1], e[1]))))
            if x1 < x0 or y1 < y0:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); den = (b[1] - e[1]) * (a[0] - e[0]) + (e[0] - b[0]) * (a[1] - e[1])
            if abs(den) < 1e-6:
                continue
            u = ((b[1] - e[1]) * (X - e[0]) + (e[0] - b[0]) * (Y - e[1])) / den; w = ((e[1] - a[1]) * (X - e[0]) + (a[0] - e[0]) * (Y - e[1])) / den; m = (u > -0.02) & (w > -0.02) & (u + w < 1.02); P[Y[m], X[m]] = u[m][:, None] * A + w[m][:, None] * B + (1 - u - w)[m][:, None] * E
    return P


FACE = face_map(); known = np.isfinite(FACE[:, :, 0]); FX, FY, FZ = (np.where(known, FACE[:, :, k], 9) for k in range(3)); SH = (1408, 1024)


def at(x, y, z, rx, ry=None, rz=None):
    """A soft blob on both sides of the face."""
    ry, rz = ry or rx, rz or rx; return np.exp(-(((np.abs(FX) - x) / rx) ** 2 + ((FY - y) / ry) ** 2 + ((FZ - z) / rz) ** 2))


def grain(size, seed):
    k = ndi.gaussian_filter(np.random.default_rng(seed).normal(0, 1, SH), size); return k / k.std()


nose, wings, cheek = at(0, 1.606, -0.172, 0.014, 0.02), at(0.015, 1.6, -0.155, 0.009), at(0.047, 1.606, -0.128, 0.02, 0.018)
brow, under, lips = at(0, 1.695, -0.15, 0.06, 0.022, 0.05), at(0.031, 1.633, -0.142, 0.013, 0.007), at(0, 1.584, -0.158, 0.024, 0.008)
chin, ear, neck = at(0, 1.553, -0.158, 0.018, 0.014), at(0.082, 1.63, -0.035, 0.016, 0.03, 0.03), np.clip((1.545 - FY) / 0.02, 0, 1) * known
beard = np.clip((1.606 - FY) / 0.012, 0, 1) * np.clip((FY - 1.525) / 0.02, 0, 1) * np.clip((-0.05 - FZ) / 0.03, 0, 1) * known * (1 - np.clip(lips * 1.6, 0, 1))
eye = at(0.0305, 1.648, -0.14, 0.021, 0.013, 0.03); front = np.clip((-0.06 - FZ) / 0.05, 0, 1) * known
# Lines that fold with the face: forehead, crow's feet, between the brows.
fore = np.sin((FY + 0.0025 * np.sin(np.abs(FX) * 70)) * 2 * np.pi / 0.0098) ** 8 * at(0, 1.703, -0.145, 0.045, 0.02, 0.04); ang = np.arctan2(FY - 1.644, np.abs(FX) - 0.044)
crow = np.sin(ang * 11 + 0.5) ** 10 * at(0.056, 1.644, -0.112, 0.011, 0.016, 0.03); frown = np.exp(-((np.abs(FX) - 0.0075) / 0.0012) ** 2) * at(0, 1.672, -0.158, 0.014, 0.012, 0.03); throat = np.sin(FY * 2 * np.pi / 0.017 + np.sin(FX * 30)) ** 10 * neck * np.clip((-0.04 - FZ) / 0.03, 0, 1)
#            age, red in the skin, freckles, weathering
KIND = [(0.15, 1.0, 0.5, 0.5), (0.25, 1.0, 0.2, 0.7), (0.55, 1.1, 0.15, 1.0), (1.0, 1.2, 0.0, 1.0), (0.8, 0.8, 0.1, 0.9), (0.2, 0.35, 0.0, 0.6), (0.9, 0.35, 0.0, 0.9), (0.5, 0.9, 0.3, 0.6)]
col, hgt, means = [], [], []
for k, (f, (old, red, freckle, worn)) in enumerate(zip(SK, KIND)):
    a = np.asarray(Image.open(ASSETS / "skins" / f"{f}.png").convert("RGB"), float) / 255; t = np.zeros((1408, 1024, 3)); avg = a[700:900, 400:700].mean((0, 1)); t[:] = avg
    t[:1400, :768] = a[360:1760, 1280:2048]; patch = lambda y0, y1, x0, x1, w, h: np.asarray(Image.fromarray((a[y0:y1, x0:x1] * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), float) / 255
    t[1270:1408, 0:300] = avg; side = lambda y0, y1, x0, x1, h: np.asarray(Image.fromarray((a[y0:y1, x0:x1].transpose(1, 0, 2) * 255).astype(np.uint8)).resize((256, h), Image.LANCZOS), float) / 255
    # Hands and feet are pinker in the scans than the faces they belong to. Bring them to the same skin, a little more weathered.
    tone = a[900:1200, 1700:1850].mean((0, 1)); like = lambda q, k: np.clip(q * (tone * k / np.median(q.reshape(-1, 3), 0)) ** 0.8, 0, 1)
    t[0:478, 768:1024] = like(side(1628, 2048, 778, 1562, 478), 0.95); t[490:1123, 768:1024] = like(side(1756, 2040, 40, 742, 633), 0.92); t[1123:, 768:] = tone * 0.96
    # The scans carry eyeliner: shadow painted into the lids. Lift it back towards the skin around it.
    soft = ndi.gaussian_filter(t, (14, 14, 0)); lift = np.clip(eye * 1.5, 0, 1)[:, :, None]; t = t * (1 - lift) + np.maximum(t, soft * 0.86) * lift
    lum = t.mean(2); hp = lum - ndi.gaussian_filter(lum, 9)
    flush = 0.42 * nose + 0.4 * wings + 0.24 * cheek * (1 + 0.4 * grain(9, 7)) + 0.5 * ear + 0.18 * chin; blot = 0.02 * grain(22, 3) + 0.017 * grain(7, 4) + 0.013 * grain(2.2, 5); shift = np.zeros(t.shape)
    shift += (flush * red)[:, :, None] * [0.05, -0.115, -0.105]; shift += (blot * red)[:, :, None] * [0.35, -0.75, -0.7]; shift += brow[:, :, None] * [0.0, -0.012, -0.06]; shift += (under * (0.6 + old))[:, :, None] * [-0.12, -0.14, -0.08]; shift += (neck * worn)[:, :, None] * [-0.02, -0.07, -0.09]; shift += (lips * 0.8)[:, :, None] * [-0.07, 0.035, 0.03]
    if k not in (7,):
        shift += beard[:, :, None] * (np.array([-0.075, -0.045, -0.012]) if red > 0.5 else np.array([-0.06, -0.06, -0.05]))
    spots = np.clip(grain(1.7, 20 + k) - 2.1 + 0.5 * cheek + 0.5 * nose, 0, 1.2) * front * freckle * 1.3 + np.clip(grain(4.0, 40 + k) - 2.4, 0, 1) * known * max(0, old - 0.4) * 1.5; shift += np.clip(spots, 0, 1)[:, :, None] * [-0.1, -0.19, -0.22]
    veins = np.clip(1 - np.abs(grain(3.2, 60 + k)) * 9, 0, 1) * (nose + wings + 0.4 * cheek) * max(0, old - 0.25) * red; shift += np.clip(veins, 0, 1)[:, :, None] * [0.0, -0.12, -0.1]
    lines = (fore * 0.9 + crow + frown) * old + throat * (0.35 + 0.5 * old); t = np.clip(t * (1 + shift) * (1 - 0.13 * np.clip(lines, 0, 1))[:, :, None], 0, 1)
    # Alpha is height for the bumps, and its slow part is oil: high where a face shines.
    pores = grain(0.85, 1); size = 0.55 + 0.9 * nose + 0.8 * wings + 0.75 * cheek + 0.45 * brow + 0.5 * chin; tex = np.clip(-pores - 0.55, 0, 2.2) * -0.06 * size + 0.012 * grain(1.6, 2) + 0.016 * grain(5, 8) * (0.5 + old)
    oil = 0.075 * np.clip(nose + 0.8 * brow + 0.5 * wings + 0.45 * chin + 0.35 * at(0.05, 1.622, -0.135, 0.016, 0.008), 0, 1.1) + 0.05 * lips - 0.05 * beard - 0.03 * cheek - 0.035 * neck + 0.014 * grain(12, 9)
    h = 0.485 + hp / max(lum.mean(), 0.15) * 1.3 + tex + oil - 0.1 * np.clip(lines, 0, 1); h[:, 768:] = 0.49 + (h[:, 768:] - 0.485) * 0.6; face = t[540:840, 420:570].mean((0, 1)); col.append(t); hgt.append(h); means.append(face)
Image.fromarray((np.clip(np.concatenate(col), 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / "skin.webp", quality=90, method=5)
Image.fromarray((np.clip(np.concatenate(hgt), 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / "skin_a.webp", quality=96, method=5)
print("skin means (sRGB)", [[round(float(v), 3) for v in m] for m in means])

# ---------------------------------------------------------------- hair atlas: R shade, G coverage
A = np.zeros((2048, 2048, 2))


def place(path, x, y, size):
    im = Image.open(ASSETS / path).convert("RGBA"); im = im.resize((size, size), Image.LANCZOS); a = np.asarray(im, float) / 255; l = a[:, :, :3].mean(2); m = a[:, :, 3] > 0.5; l = np.clip(0.5 + (l / max(l[m].mean(), 0.02) - 1) * 0.42, 0, 1); l[~m] = 0.5; A[y:y + size, x:x + size, 0] = l; A[y:y + size, x:x + size, 1] = a[:, :, 3]


place("hair/short01/short01_diffuse.png", 0, 0, 1024); place("hair/short02/short02_diffuse.png", 1024, 0, 1024); place("hair/short04/short04_diffuse.png", 0, 1024, 1024)
for i, b in enumerate(("001", "006", "010")):
    place(f"eyebrows/eyebrow{b}/eyebrow{b}.png", 1024 + 256 * i, 1024, 256)
place("eyelashes/eyelashes01/eyelashes01.png", 1792, 1024, 256)
A[:, :, 1] *= 1 - (np.add.outer(np.arange(2048), np.arange(2048)) < 0)
for s in range(6):
    # Six locks: bundles of fine strands that thin out towards the tip.
    w, h = 165, 740; S = 4; im = Image.new("L", (w * S, h * 2), 0); sh = Image.new("L", (w * S, h * 2), 128); d, e = ImageDraw.Draw(im), ImageDraw.Draw(sh); r = np.random.default_rng(100 + s)
    for k in range(int(150 + 14 * s)):
        x = r.normal(0.5, 0.2); bend, tip, f = r.normal(0, 0.09), np.clip(0.5 + (x - 0.5) * r.uniform(0.35, 0.9), 0.05, 0.95), r.uniform(0.62, 1.0); t = np.linspace(0, f, 24); p = [((x + (tip - x) * q + bend * np.sin(q * 3 + s)) * w * S, q * h * 2) for q in t]
        c = int(r.uniform(70, 215)); wd = r.integers(3, 8)
        for a, b, q in zip(p, p[1:], t):
            ww = max(1, int(wd * (1 - (q / f) ** 3 * 0.8))); d.line([a, b], fill=255, width=ww); e.line([a, b], fill=c, width=ww)
    cov = np.asarray(im.resize((w, h), Image.BOX), float) / 255; shade = np.asarray(sh.resize((w, h), Image.BOX), float) / 255; x0 = 1040 + s * 165; A[1300:1300 + h, x0:x0 + w, 1] = cov; A[1300:1300 + h, x0:x0 + w, 0] = shade
A[1024:1280, 1792:2048, 1] = np.clip((A[1024:1280, 1792:2048, 1] - 0.3) * 1.1, 0, 1)  # only the thicker lashes
A[:, 2030:, 1] = 0
save("hair", np.dstack([A[:, :, 0], A[:, :, 1], A[:, :, 0] * 0]), None, 92)

# ---------------------------------------------------------------- heraldry: signed distance fields of sixteen invented devices
S = 1024


def curve(points, closed=True, n=14):
    p = np.asarray(points, float); m = len(p); out = []
    for i in range(m if closed else m - 1):
        a, b, c, d = (p[(i + k) % m] if closed else p[np.clip(i + k, 0, m - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


class Ink:
    """Drawing in a -1..1 square, y up."""

    def __init__(self):
        self.im = Image.new("L", (S, S), 0); self.d = ImageDraw.Draw(self.im)

    def _(self, p):
        return [((x * 0.5 + 0.5) * S, (0.5 - y * 0.5) * S) for x, y in p]

    def poly(self, p, on=1, smooth=False):
        self.d.polygon(self._(curve(p) if smooth else p), fill=255 * on); return self

    def both(self, p, on=1, smooth=False):
        self.poly(p, on, smooth); return self.poly([(-x, y) for x, y in p][::-1], on, smooth)

    def dot(self, x, y, r, on=1):
        q = self._([(x - r, y + r), (x + r, y - r)]); self.d.ellipse([*q[0], *q[1]], fill=255 * on); return self

    def line(self, p, w, on=1, smooth=False):
        q = curve(p, False) if smooth else np.asarray(p, float); self.d.line(self._(q), fill=255 * on, width=int(w * S / 2), joint="curve")
        for e in (q[0], q[-1]):
            self.dot(e[0], e[1], w / 2, on)
        return self

    def lines(self, p, w, on=1, smooth=False):
        self.line(p, w, on, smooth); return self.line([(-x, y) for x, y in p], w, on, smooth)


def sunOverWater():
    k = Ink()
    for i in range(12):
        a = i * np.pi / 6; c, s = np.cos(a), np.sin(a); r = 0.72 if i % 2 == 0 else 0.6; k.poly([(c * 0.3 - s * 0.085, 0.2 + s * 0.3 + c * 0.085), (c * r, 0.2 + s * r), (c * 0.3 + s * 0.085, 0.2 + s * 0.3 - c * 0.085)])
    k.dot(0, 0.2, 0.33).dot(0, 0.2, 0.25, 0).dot(0, 0.2, 0.19); k.poly([(-1, -0.28), (1, -0.28), (1, -1), (-1, -1)], 0)
    for j in range(3):
        k.line([(x, -0.42 - j * 0.2 + 0.055 * np.sin(x * 9 + j * 1.6)) for x in np.linspace(-0.72 + j * 0.1, 0.72 - j * 0.1, 40)], 0.1)
    return k


def heron():
    return Ink().poly([(-0.55, 0.0), (-0.2, 0.18), (0.12, 0.16), (0.2, 0.4), (0.06, 0.62), (0.12, 0.82), (0.3, 0.84), (0.38, 0.74), (0.3, 0.64), (0.27, 0.54), (0.38, 0.36), (0.36, 0.08), (0.2, -0.14), (-0.1, -0.22), (-0.4, -0.12), (-0.8, -0.2)], 1, True).poly([(0.34, 0.8), (0.86, 0.68), (0.34, 0.69)]).poly([(0.1, 0.8), (-0.24, 0.9), (0.12, 0.72)]).line([(0.08, -0.15), (0.1, -0.5), (0.06, -0.88)], 0.055).line([(-0.08, -0.15), (0.02, -0.4), (-0.24, -0.5)], 0.055).line([(-0.1, -0.9), (0.24, -0.9)], 0.055).line([(-0.4, -0.02), (-0.05, 0.02), (0.15, 0.02)], 0.035, 0, True).dot(0.24, 0.755, 0.025, 0)


def stagHead():
    k = Ink().both([(0, 0.12), (0.17, 0.16), (0.2, 0.0), (0.15, -0.3), (0.12, -0.68), (0.0, -0.8)], 1, False).both([(0.14, 0.12), (0.5, 0.2), (0.4, 0.02), (0.18, 0.0)], 1, True)
    k.lines([(0.09, 0.12), (0.2, 0.36), (0.44, 0.48), (0.56, 0.72), (0.5, 0.94)], 0.085, 1, True).lines([(0.25, 0.4), (0.18, 0.6), (0.22, 0.8)], 0.07, 1, True).lines([(0.44, 0.48), (0.68, 0.48), (0.84, 0.66)], 0.07, 1, True).lines([(0.52, 0.66), (0.36, 0.78), (0.34, 0.92)], 0.055, 1, True); return k.both([(0.06, -0.06), (0.14, -0.02), (0.13, -0.1)], 0).both([(0.03, -0.62), (0.075, -0.58), (0.06, -0.68)], 0)


def wingedKey():
    k = Ink().line([(0, 0.32), (0, -0.82)], 0.12).dot(0, 0.52, 0.25).dot(0, 0.52, 0.13, 0).poly([(0.0, -0.5), (0.3, -0.5), (0.3, -0.58), (0.2, -0.6), (0.2, -0.66), (0.3, -0.68), (0.3, -0.8), (0.0, -0.8)])
    for i in range(5):
        k.lines([(0.1, 0.16 - i * 0.07), (0.45, 0.32 - i * 0.12), (0.9 - i * 0.1, 0.36 - i * 0.18)], 0.1, 1, True)
    return k


def tower():
    k = Ink().poly([(-0.42, -0.85), (0.42, -0.85), (0.34, 0.3), (-0.34, 0.3)]).poly([(-0.5, 0.26), (0.5, 0.26), (0.5, 0.44), (-0.5, 0.44)])
    for x in (-0.5, -0.24, 0.02, 0.28):
        k.poly([(x, 0.42), (x + 0.21, 0.42), (x + 0.21, 0.68), (x, 0.68)])
    k.poly([(-0.14, -0.86), (0.14, -0.86), (0.14, -0.48), (0.08, -0.36), (0, -0.3), (-0.08, -0.36), (-0.14, -0.48)], 0).poly([(-0.045, -0.08), (0.045, -0.08), (0.045, 0.14), (-0.045, 0.14)], 0)
    for y in (-0.66, -0.2):
        k.line([(-0.36, y), (-0.2, y)], 0.03, 0).line([(0.2, y), (0.36, y)], 0.03, 0)
    return k


def oakLeaf():
    return Ink().both([(0, 0.92), (0.16, 0.84), (0.2, 0.64), (0.4, 0.62), (0.48, 0.42), (0.32, 0.28), (0.54, 0.18), (0.58, -0.04), (0.36, -0.12), (0.46, -0.28), (0.36, -0.46), (0.14, -0.44), (0.0, -0.56)], 1, True).line([(0, -0.4), (0.03, -0.7), (0.12, -0.92)], 0.085, 1, True).line([(0, 0.7), (0, -0.44)], 0.04, 0).lines([(0, 0.3), (0.26, 0.48)], 0.03, 0).lines([(0, -0.02), (0.34, 0.08)], 0.03, 0).lines([(0, -0.28), (0.22, -0.28)], 0.03, 0)


def thornRing():
    k = Ink(); a = np.linspace(0, 2 * np.pi, 80)
    for ph in (0, np.pi):
        k.line([((0.6 + 0.07 * np.sin(5 * t + ph)) * np.cos(t), (0.6 + 0.07 * np.sin(5 * t + ph)) * np.sin(t)) for t in a], 0.075)
    for i in range(10):
        t = i * np.pi / 5 + 0.2; c, s = np.cos(t), np.sin(t); q = 0.9 if i % 2 else 0.38; k.poly([(c * 0.6 - s * 0.07, s * 0.6 + c * 0.07), (np.cos(t + 0.16) * q, np.sin(t + 0.16) * q), (c * 0.6 + s * 0.07, s * 0.6 - c * 0.07)])
    return k


def wolfHead():
    return Ink().poly([(-0.62, -0.86), (-0.5, -0.3), (-0.52, 0.2), (-0.42, 0.5), (-0.4, 0.92), (-0.18, 0.6), (-0.06, 0.88), (0.06, 0.52), (0.3, 0.34), (0.78, 0.18), (0.84, 0.04), (0.74, -0.03), (0.44, -0.04), (0.7, -0.18), (0.6, -0.27), (0.3, -0.26), (0.14, -0.4), (0.2, -0.62), (0.06, -0.56), (0.02, -0.82), (-0.14, -0.6), (-0.26, -0.9), (-0.38, -0.64)]).poly([(0.06, 0.32), (0.24, 0.26), (0.1, 0.2)], 0).line([(0.42, 0.0), (0.2, -0.06)], 0.035, 0).line([(-0.36, 0.3), (-0.3, -0.1), (-0.34, -0.45)], 0.035, 0, True)


def twinFish():
    k = Ink()
    for s in (1, -1):
        f = lambda p: [(s * x, s * y) for x, y in p]; k.poly(f([(-0.72, 0.4), (-0.4, 0.62), (0.1, 0.62), (0.5, 0.42), (0.1, 0.22), (-0.4, 0.22)]), 1, True).poly(f([(0.42, 0.42), (0.82, 0.68), (0.72, 0.42), (0.82, 0.16)])).poly(f([(-0.12, 0.58), (0.12, 0.8), (0.18, 0.56)])).dot(s * -0.5, s * 0.46, 0.035, 0).line(f([(-0.34, 0.58), (-0.28, 0.42), (-0.34, 0.26)]), 0.03, 0, True)
        for x in (-0.12, 0.06, 0.24):
            k.line(f([(x, 0.52), (x + 0.05, 0.42), (x, 0.32)]), 0.025, 0, True)
    return k


def lantern():
    k = Ink().poly([(-0.3, -0.62), (0.3, -0.62), (0.3, 0.2), (-0.3, 0.2)]).poly([(-0.42, 0.18), (0.42, 0.18), (0.12, 0.52), (-0.12, 0.52)]).poly([(-0.4, -0.78), (0.4, -0.78), (0.4, -0.6), (-0.4, -0.6)]).poly([(-0.22, -0.52), (0.22, -0.52), (0.22, 0.1), (-0.22, 0.1)], 0).poly([(0, 0.04), (0.13, -0.24), (0.09, -0.42), (0, -0.48), (-0.09, -0.42), (-0.13, -0.24)], 1, True).line([(np.cos(a) * 0.15, 0.66 + np.sin(a) * 0.15) for a in np.linspace(0, 2 * np.pi, 30)], 0.06)
    for a in (-0.35, 0, 0.35):
        k.lines([(0.5 * np.cos(a), -0.22 + 0.5 * np.sin(a)), (0.8 * np.cos(a), -0.22 + 0.8 * np.sin(a))], 0.07)
    return k


def gauntlet():
    k = Ink().poly([(-0.42, -0.9), (0.42, -0.9), (0.28, -0.36), (-0.28, -0.36)]).poly([(-0.34, -0.34), (0.34, -0.34), (0.38, 0.12), (-0.36, 0.12)])
    for i, h in enumerate((0.66, 0.8, 0.76, 0.6)):
        x = -0.27 + i * 0.18; k.line([(x, 0.12), (x, h)], 0.15); [k.line([(x - 0.09, y), (x + 0.09, y)], 0.025, 0) for y in (0.16, 0.34, 0.52)]
    return k.line([(0.32, -0.14), (0.56, 0.06), (0.64, 0.3)], 0.17, 1, True).line([(-0.34, -0.66), (0.34, -0.66)], 0.035, 0)


def antlerCrown():
    k = Ink().poly([(-0.6, -0.6), (0.6, -0.6), (0.6, -0.3), (-0.6, -0.3)]).line([(-0.5, -0.45), (0.5, -0.45)], 0.04, 0); k.lines([(0.5, -0.32), (0.62, 0.1), (0.5, 0.5), (0.62, 0.84)], 0.1, 1, True).lines([(0.6, 0.06), (0.84, 0.26), (0.86, 0.5)], 0.075, 1, True).lines([(0.54, 0.4), (0.34, 0.56), (0.32, 0.76)], 0.07, 1, True).lines([(0.2, -0.32), (0.26, 0.02), (0.14, 0.36)], 0.09, 1, True).lines([(0.24, 0.0), (0.4, 0.2)], 0.06)
    return k.line([(0, -0.3), (0, 0.5)], 0.09).poly([(0, 0.8), (0.12, 0.56), (0, 0.36), (-0.12, 0.56)])


def threeDrops():
    k = Ink()
    for x, y in ((-0.42, 0.22), (0.42, 0.22), (0, -0.5)):
        k.poly([(x, y + 0.56), (x + 0.09, y + 0.24), (x + 0.24, y - 0.02), (x + 0.2, y - 0.24), (x, y - 0.33), (x - 0.2, y - 0.24), (x - 0.24, y - 0.02), (x - 0.09, y + 0.24)], 1, True).line([(x - 0.12, y - 0.02), (x - 0.08, y - 0.18)], 0.045, 0, True)
    return k


def boar():
    k = Ink().poly([(-0.78, 0.12), (-0.66, 0.36), (-0.3, 0.5), (0.1, 0.52), (0.4, 0.38), (0.62, 0.2), (0.86, -0.02), (0.88, -0.14), (0.72, -0.18), (0.5, -0.12), (0.36, -0.24), (0.1, -0.28), (-0.3, -0.24), (-0.6, -0.26), (-0.76, -0.1)], 1, True).poly([(0.3, 0.42), (0.4, 0.68), (0.5, 0.34)])
    for i in range(9):
        x = -0.56 + i * 0.1; k.poly([(x, 0.4), (x + 0.03, 0.66 + 0.03 * np.sin(i)), (x + 0.11, 0.42)])
    for a, b in (((-0.6, -0.15), (-0.72, -0.62)), ((-0.36, -0.2), (-0.28, -0.62)), ((0.08, -0.2), (0.0, -0.62)), ((0.3, -0.2), (0.44, -0.6))):
        k.line([a, b], 0.13).line([b, (b[0] + 0.09, b[1])], 0.09)
    return k.line([(0.64, -0.12), (0.7, 0.06), (0.64, 0.14)], 0.045, 0, True).line([(0.62, -0.14), (0.72, 0.02)], 0.05).dot(0.5, 0.16, 0.03, 0).line([(-0.76, 0.1), (-0.9, 0.26), (-0.8, 0.36)], 0.05, 1, True)


def moth():
    return Ink().both([(0.05, 0.3), (0.36, 0.66), (0.86, 0.62), (0.8, 0.26), (0.5, 0.0), (0.06, -0.02)], 1, True).both([(0.05, -0.04), (0.46, -0.06), (0.62, -0.38), (0.4, -0.64), (0.14, -0.44)], 1, True).line([(0, 0.34), (0, -0.52)], 0.14).lines([(0.02, 0.38), (0.12, 0.64), (0.28, 0.8)], 0.035, 1, True).both([(0.5, 0.5), (0.64, 0.4), (0.5, 0.3), (0.38, 0.4)], 0, True).both([(0.36, -0.22), (0.46, -0.34), (0.36, -0.46), (0.28, -0.34)], 0, True)


def ladder():
    k = Ink().lines([(0.3, -0.9), (0.24, 0.9)], 0.12)
    for y in np.linspace(-0.68, 0.72, 6):
        k.line([(-0.28, y), (0.28, y)], 0.09)
    return k


CHARGES = [sunOverWater, heron, stagHead, wingedKey, tower, oakLeaf, thornRing, wolfHead, twinFish, lantern, gauntlet, antlerCrown, threeDrops, boar, moth, ladder]
sd = []
for f in CHARGES:
    m = np.asarray(f().im) > 127; d = (ndi.distance_transform_edt(m) - ndi.distance_transform_edt(~m)) / S; sd.append(np.clip(0.5 + d[2::4, 2::4] * 6, 0, 1))
save("charges", np.concatenate(sd), None, 95)
if len(sys.argv) > 4:
    Image.fromarray((np.concatenate([np.concatenate(sd[i:i + 8], 1) for i in (0, 8)]) > 0.5).astype(np.uint8) * 255).resize((1600, 400)).save(sys.argv[4])

if len(sys.argv) > 6:
    # ---------------------------------------------------------------- hides: colour relative to the coat, so any coat can be tinted
    lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); T, A2 = np.full((2048, 2048, 3), 0.5325), np.ones((2048, 2048)); HF = Path(sys.argv[5])

    def tile(path, x, y, box=None):
        im = Image.open(path).convert("RGBA").resize((1024, 1024), Image.LANCZOS); a = np.asarray(im, float) / 255; c = lin(a[:, :, :3]); m = np.zeros((1024, 1024), bool); m[slice(*box[0]), slice(*box[1])] = True; ref = np.median(c[m & (a[:, :, 3] > 0.5)], 0); keep = 0.35; g_ = c / ref; grey = (c @ [0.3, 0.55, 0.15] / (ref @ [0.3, 0.55, 0.15]))[:, :, None]
        T[y: y + 1024, x: x + 1024] = np.clip((g_ * keep + grey * (1 - keep)) / 4, 0, 1) ** (1 / 2.2); A2[y: y + 1024, x: x + 1024] = a[:, :, 3]
    tile(HF / "HorseMain4k00.png", 0, 0, ((350, 700), (560, 860))); tile(HF / "Hair12Main2k.png", 1024, 0, ((100, 900), (100, 900))); tile(sys.argv[6], 0, 1024, ((100, 900), (100, 900))); A2[:1024, :1024] = 1; A2[1024:, :] = 1; save("hide", T, A2, 88)
