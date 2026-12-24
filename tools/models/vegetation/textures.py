"""Grades the leaf cards and bark scans, builds mips that keep their coverage, and writes block-compressed texture arrays.
textures.py RAW_DIR OUT_DIR"""
import gzip, hashlib, json, pickle, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

RAW, OUT = Path(sys.argv[1]), Path(sys.argv[2])
to_lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
to_srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, None) ** (1 / 2.4) - 0.055)

# Order is the layer index used by the tree generator and the shaders. (saturation, gain, tint)
FOLIAGE = {
    'liveoak_a': (0.62, 0.66, (1.03, 0.98, 0.86)), 'liveoak_b': (0.62, 0.66, (1.03, 0.98, 0.86)),
    'juniper_a': (0.80, 0.95, (1.0, 1.0, 0.95)), 'juniper_b': (0.80, 0.95, (1.0, 1.0, 0.95)),
    'redoak_a': (0.72, 0.85, (1.0, 0.95, 0.9)), 'pecan': (0.8, 0.66, (1, 1, 1)), 'elm': (0.8, 0.68, (1, 1, 1)), 'cypress': (0.8, 0.62, (1, 1, 1)),
    'mossball': (0.8, 0.95, (1, 1, 1)), 'crepe': (0.9, 0.95, (1.08, 1.0, 0.86)), 'sabal': (0.85, 0.9, (1, 1, 0.95)), 'shrub': (0.75, 1.1, (1, 1, 1)),
    'cane': (0.8, 0.6, (1, 1, 1)), 'grass_dry': (0.85, 0.62, (1, 1, 1)), 'grass_green': (0.8, 0.45, (1, 1, 1)), 'litter': (0.7, 1.0, (1.05, 0.95, 0.80)),
    'liveoak_far': (0.62, 0.68, (1.03, 0.98, 0.86)),
    'box': (0.58, 0.98, (1.20, 1.0, 0.72)), 'nandina': (0.82, 0.85, (1, 0.98, 0.95)), 'rosemary': (0.85, 0.80, (1, 1, 1)), 'plume': (0.9, 0.85, (1, 1, 1)), 'muhly': (0.9, 0.85, (1, 1, 1)), 'ivy': (0.75, 0.85, (1, 1, 0.95)), 'weed': (0.85, 0.9, (1, 1, 1)),
    'pansy_y': (0.9, 0.85, (1, 1, 1)), 'pansy_p': (0.9, 0.9, (1, 1, 1)), 'cattail_a': (0.85, 0.8, (1, 1, 1)), 'cattail_b': (0.85, 0.8, (1, 1, 1)), 'rice': (0.9, 0.9, (1, 1, 1)),
    'drift': (0.8, 0.95, (1.0, 0.95, 0.85)), 'mulch': (0.9, 0.75, (1, 1, 1)), 'soil': (1, 1, (1, 1, 1)),
    'yaupon': (0.70, 1.45, (1.08, 1.0, 0.80)), 'inside': (0.55, 0.42, (1.18, 1.0, 0.72)), 'strap': (0.80, 0.85, (1, 1, 0.92)),
}
# (scan, target mean colour in sRGB, how much of the scan's own large blotches to keep, contrast)
BARK = {
    'liveoak': ('bark_willow_02', (104, 96, 88), 0.30, 1.05), 'juniper': ('chinese_cedar_bark', (122, 104, 90), 0.35, 1.15),
    'cypress': ('metasequoia_bark', (128, 112, 99), 0.25, 0.9), 'pecan': ('tree_bark_03', (120, 113, 103), 0.15, 1.1),
    'elm': ('bark_brown_02', (108, 100, 92), 0.15, 1.1), 'crepe': ('japanese_zelkova_bark', (158, 138, 118), 0.55, 0.9),
    'palm': ('palm_bark', (122, 112, 100), 0.3, 1.2), 'succulent': (None, None, 0, 0),
}


SOFT = {'pecan': 0, 'elm': 0, 'cypress': 0, 'crepe': 0, 'liveoak_a': 0.2, 'liveoak_b': 0.2, 'liveoak_far': 0.35, 'juniper_a': 0.45, 'juniper_b': 0.45, 'redoak_a': 0.3, 'shrub': 0.45, 'box': 0.4, 'yaupon': 0.4, 'strap': 0.3, 'nandina': 0.4, 'rosemary': 0.4, 'plume': 0.3, 'muhly': 0.1, 'ivy': 0.6, 'cattail_a': 0.5, 'cattail_b': 0.5}  # share of the coverage gain: these are drawn with partial cover at a distance, not a hard edge

VERSION = 3  # raise when the code below changes what a layer looks like


def bc1(rgb):
    """rgb: (n,16,3) floats 0..255 -> (n,8) bytes. Principal axis fit with one least-squares pass."""
    n = len(rgb); mean = rgb.mean(1, keepdims=True); d = rgb - mean
    cov = np.einsum('nik,nil->nkl', d, d); v = np.ones((n, 3)) / 1.732
    for _ in range(6):
        v = np.einsum('nkl,nl->nk', cov, v); v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-9
    t = np.einsum('nik,nk->ni', d, v); a = mean[:, 0] + v * t.max(1, keepdims=True); b = mean[:, 0] + v * t.min(1, keepdims=True)
    for step in range(2):
        q = []
        for e in (a, b):
            e = np.clip(e, 0, 255); q.append((np.round(e[:, 0] * 31 / 255).astype(np.uint32) << 11) | (np.round(e[:, 1] * 63 / 255).astype(np.uint32) << 5) | np.round(e[:, 2] * 31 / 255).astype(np.uint32))
        c0, c1 = np.maximum(*q), np.minimum(*q)
        ex = lambda c: np.stack([(c >> 11) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31], 1)
        p0, p1 = ex(c0), ex(c1); pal = np.stack([p0, p1, (2 * p0 + p1) / 3, (p0 + 2 * p1) / 3], 1)
        idx = ((rgb[:, :, None] - pal[:, None]) ** 2).sum(-1).argmin(-1)
        if step == 0:
            w = np.array([1, 0, 2 / 3, 1 / 3])[idx]; aa, bb, ab = (w * w).sum(1), ((1 - w) ** 2).sum(1), (w * (1 - w)).sum(1)
            det = aa * bb - ab * ab; ok = np.abs(det) > 1e-3; det = np.where(ok, det, 1)
            x, y = np.einsum('ni,nik->nk', w, rgb), np.einsum('ni,nik->nk', 1 - w, rgb)
            a = np.where(ok[:, None], (x * bb[:, None] - y * ab[:, None]) / det[:, None], p0); b = np.where(ok[:, None], (y * aa[:, None] - x * ab[:, None]) / det[:, None], p1)
    idx = np.where((c0 == c1)[:, None], 0, idx).astype(np.uint32); bits = (idx << (2 * np.arange(16, dtype=np.uint32))).sum(1).astype(np.uint32)
    return np.concatenate([c0.astype('<u2')[:, None].view(np.uint8), c1.astype('<u2')[:, None].view(np.uint8), bits.astype('<u4')[:, None].view(np.uint8)], 1)


def bc4(x):
    """x: (n,16) floats 0..255 -> (n,8) bytes."""
    a, b = np.round(x.max(1)), np.round(x.min(1)); flat = a <= b; a = np.where(flat, np.minimum(b + 1, 255), a); b = np.where(flat & (a == b), a - 1, b)
    pal = np.stack([a, b] + [((7 - i) * a + i * b) / 7 for i in range(1, 7)], 1)
    idx = np.abs(x[:, :, None] - pal[:, None]).argmin(-1).astype(np.uint64); bits = (idx << (3 * np.arange(16, dtype=np.uint64))).sum(1).astype('<u8')
    return np.concatenate([a.astype(np.uint8)[:, None], b.astype(np.uint8)[:, None], bits[:, None].view(np.uint8)[:, :6]], 1)


def blocks(img):
    h, w = img.shape[:2]
    if h < 4 or w < 4: img = np.pad(img, ((0, 4 - h if h < 4 else 0), (0, 4 - w if w < 4 else 0), (0, 0)), 'wrap'); h, w = img.shape[:2]
    return img.reshape(h // 4, 4, w // 4, 4, -1).transpose(0, 2, 1, 3, 4).reshape(-1, 16, img.shape[2])


def shrink(x): return x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, -1).mean((1, 3))


def load(path, mode, size): return np.asarray(Image.open(path).convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255


def bare_soil(size):
    """Trodden earth with pebbles and a ragged edge, seen from above. Procedural, in the terrain's own soil colour."""
    rng = np.random.default_rng(4); y, x = np.mgrid[0:size, 0:size] / size - 0.5; blur = lambda s: ndimage.gaussian_filter(rng.standard_normal((size, size)), s * size / 256, mode='wrap') * s * size / 256 * 3.5
    big, mid, fine = blur(22), blur(6), blur(1.2); r = np.hypot(x, y) + 0.040 * big + 0.028 * mid + 0.012 * fine; alpha = np.clip((0.40 - r) / 0.05 + 0.25 * fine, 0, 1)
    stones = np.clip(blur(2.4) - 1.1, 0, 1); lin = np.array([0.175, 0.118, 0.066]) * (1 + 0.13 * big + 0.12 * mid + 0.14 * fine)[..., None]; lin = lin * (1 - stones[..., None]) + np.array([0.36, 0.31, 0.24]) * stones[..., None]
    h = mid * 0.5 + fine * 0.35 + stones * 1.2; gx, gy = np.gradient(h, axis=1) * size / 260, -np.gradient(h, axis=0) * size / 260; n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.dstack([to_srgb(np.clip(lin, 0.01, 1)), alpha]), np.dstack([n * 0.5 + 0.5, alpha])


def foliage(name, size):
    sat, gain, tint = FOLIAGE[name]
    if name == 'soil': c, n = bare_soil(size)
    else: c = load(RAW / f'cards/{name}_colour.png', 'RGBA', size); n = load(RAW / f'cards/{name}_normal.png', 'RGBA', size)
    a = c[..., 3]; idx = ndimage.distance_transform_edt(a < 0.6, return_distances=False, return_indices=True)
    rgb = to_lin(c[..., :3][idx[0], idx[1]]); nrm = n[..., :3][idx[0], idx[1]] * 2 - 1
    grey = rgb @ np.array([0.3, 0.6, 0.1]); rgb = (grey[..., None] + (rgb - grey[..., None]) * sat) * gain * np.array(tint)
    if name == 'litter': rgb[size * 3 // 4:] = (grey[size * 3 // 4:, :, None] * np.array([1.0, 0.72, 0.47])) * 0.85  # fallen live oak leaves are tan, not green
    if name == 'drift': dead = np.clip((rgb[..., 1:2] - rgb[..., :1] * 0.72) / (rgb[..., :1] * 0.2 + 1e-4), 0, 1); rgb = rgb * (1 - dead) + grey[..., None] * gain * np.array([1.22, 0.86, 0.50]) * dead  # dropped live oak leaves are tan, not green
    flip = nrm[..., 2:] < 0; nrm = np.where(flip, -nrm, nrm); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-6
    cut = 0.4; cover = (a > cut).mean(); out_c, out_n = [], []; pre = np.concatenate([rgb * a[..., None], a[..., None]], -1); fill = rgb
    while True:
        s = pre.shape[0]; al = pre[..., 3]; lo, hi = 0.2, 8.0
        for _ in range(14):  # find the alpha gain that keeps the same share of texels above the cut
            mid = (lo + hi) / 2; lo, hi = (mid, hi) if (al * mid > cut).mean() < cover else (lo, mid)
        if cover > 0.995: hi = 1.0  # a picture without holes must not get any in its mips
        al2 = np.clip(al * (1 + (hi - 1) * SOFT.get(name, 1) if s < size else 1), 0, 1); w = np.clip(al * 4, 0, 1)[..., None]
        col = to_srgb(np.clip(pre[..., :3] / np.maximum(al[..., None], 1e-3) * w + fill * (1 - w), 0, 1)) * 255
        out_c.append(np.concatenate([bc4(blocks(al2[..., None] * 255)[..., 0]), bc1(blocks(col))], 1).tobytes())
        nb = blocks((nrm[..., :2] * 0.5 + 0.5) * 255); out_n.append(np.concatenate([bc4(nb[..., 0]), bc4(nb[..., 1])], 1).tobytes())
        if s == 1: return out_c, out_n
        pre, fill, nrm = shrink(pre), shrink(fill), shrink(nrm)


def succulent(size):
    # Left half: prickly pear pad with areoles. Right half: agave and yucca fibres. Procedural.
    rng = np.random.default_rng(2); y, x = np.mgrid[0:size, 0:size] / size; noise = lambda s: ndimage.gaussian_filter(rng.standard_normal((size, size)), s, mode='wrap') * s * 3.5
    rgb = np.array([0.135, 0.185, 0.095]) * (1 + 0.16 * noise(size / 40) + 0.05 * noise(2))[..., None]; h = noise(size / 60) * 0.3
    for i in range(9):
        for j in range(6):
            cx, cy = (j + 0.5 + 0.5 * (i % 2)) / 12 % 0.5, (i + 0.5) / 9; d = np.hypot(np.minimum(abs(x - cx), 0.5 - abs(x - cx)), y - cy)
            m = np.exp(-(d / 0.006) ** 2); rgb = rgb * (1 - m[..., None]) + np.array([0.42, 0.34, 0.2]) * m[..., None]; h = h + 0.8 * np.exp(-(d / 0.014) ** 2)
    fib = ndimage.gaussian_filter(rng.standard_normal((size, size)), (size / 12, 1.0), mode='wrap') * 12; right = x > 0.5
    rgb[right] = (np.array([0.16, 0.205, 0.145]) * (1 + 0.12 * fib)[..., None])[right]; h[right] = (fib * 0.25)[right]
    gx, gy = np.gradient(h, axis=1) * size / 200, -np.gradient(h, axis=0) * size / 200
    n = np.stack([-gx, -gy, np.ones_like(h)], -1); return np.clip(rgb, 0.01, 1), n / np.linalg.norm(n, axis=-1, keepdims=True)


def bark(name, size):
    scan, target, keep, contrast = BARK[name]
    if scan is None: rgb, nrm = succulent(size)
    else:
        rgb = to_lin(load(RAW / f'{scan}_Diffuse.jpg', 'RGB', size)); h = load(RAW / f'{scan}_Displacement.jpg', 'L', size); ao = load(RAW / f'{scan}_AO.jpg', 'L', size)
        low = np.stack([ndimage.gaussian_filter(rgb[..., k], size / 14, mode='wrap') for k in range(3)], -1); goal = to_lin(np.array(target) / 255)
        detail = rgb / (low + 1e-3); lum = (detail @ np.array([0.3, 0.6, 0.1]))[..., None]; detail = lum + (detail - lum) * 0.45
        big = low / low.mean((0, 1)); big = (big @ np.array([0.3, 0.6, 0.1]))[..., None]
        rgb = goal * np.clip(detail, 0.05, 3) ** contrast * (1 + (big - 1) * keep) * (0.55 + 0.45 * ao[..., None]) * (0.86 + 0.28 * h[..., None])
        nrm = load(RAW / f'{scan}_nor_gl.jpg', 'RGB', size) * 2 - 1; nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    out_c, out_n = [], []
    while True:
        out_c.append(bc1(blocks(to_srgb(np.clip(rgb, 0, 1)) * 255)).tobytes())
        nb = blocks((nrm[..., :2] * 0.5 + 0.5) * 255); out_n.append(np.concatenate([bc4(nb[..., 0]), bc4(nb[..., 1])], 1).tobytes())
        if rgb.shape[0] == 1: return out_c, out_n
        rgb, nrm = shrink(rgb), shrink(nrm)


def write(path, fmt, size, layers):
    # u32 magic, format, size, layers, mips, then every layer of mip 0, every layer of mip 1, and so on.
    body = b''.join(layer[m] for m in range(len(layers[0])) for layer in layers)
    path.write_bytes(gzip.compress(struct.pack('<5I', 0x54474556, fmt, size, len(layers), len(layers[0])) + body, 6)); print(path.name, size, f'{len(body) / 1e6:.1f} MB in memory, {path.stat().st_size / 1e6:.1f} MB on disk')


def job(a):
    # A layer is only made again when its scan, its grading or this file's encoders change.
    kind, name, size = a; scan = f'cards/{name}_colour.png' if kind == 'foliage' else f'{BARK[name][0]}_Diffuse.jpg'; src = RAW / scan
    made = str((src.stat().st_mtime if src.exists() else 0, (FOLIAGE if kind == 'foliage' else BARK)[name], SOFT.get(name), a, VERSION))
    kept = RAW / 'layers' / f'{kind}_{name}_{size}_{hashlib.md5(made.encode()).hexdigest()[:10]}.pickle'
    if kept.exists(): return a, pickle.loads(kept.read_bytes())
    out = (foliage if kind == 'foliage' else bark)(name, size); kept.parent.mkdir(exist_ok=True)
    for old in kept.parent.glob(f'{kind}_{name}_{size}_*.pickle'): old.unlink()
    kept.write_bytes(pickle.dumps(out)); return a, out


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [('foliage', n, s) for s in (1024, 512, 256) for n in FOLIAGE] + [('bark', n, s) for s in (1024, 512) for n in BARK]
    with ProcessPoolExecutor(3) as pool: done = dict(pool.map(job, jobs))
    for kind, names, sizes, fc in (('foliage', FOLIAGE, (1024, 512, 256), 3), ('bark', BARK, (1024, 512), 1)):
        for s in sizes:
            write(OUT / f'{kind}_colour_{s}.bin', fc, s, [done[(kind, n, s)][0] for n in names]); write(OUT / f'{kind}_normal_{s}.bin', 5, s, [done[(kind, n, s)][1] for n in names])
    (OUT / 'textures.json').write_text(json.dumps({'foliage': list(FOLIAGE), 'bark': list(BARK)}))
