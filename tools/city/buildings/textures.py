"""Builds the building texture arrays from CC0 scans and our own patterns.

tools/geo/.venv/bin/python -I tools/city/buildings/textures.py [--sheet out.jpg]

Array A holds colour (sRGB, mean brought to MEAN so a tint sets the colour) and height. Array B holds normal xy,
roughness and occlusion. Both are BC7 with full mip chains, at 1024 for medium and high and 512 for low, plus an
uncompressed 512 set without mips for machines that lack BC7.
"""

import argparse
import io
import json
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I leaves the script's own folder out
SCANS = ROOT / "refs/materials/ambientcg"
OUT = ROOT / "assets/built/city/buildings/textures"
SIZE = 1024
MEAN = 0.35
LEVELS = 11


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def noise(seed, low, high, stretch=(1.0, 1.0), power=1.0):
    """Tiling noise with zero mean and unit spread, holding features between `low` and `high` cycles per tile."""
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((SIZE, SIZE)))
    fy = np.fft.fftfreq(SIZE)[:, None] * SIZE * stretch[1]
    fx = np.fft.fftfreq(SIZE)[None, :] * SIZE * stretch[0]
    r = np.hypot(fx, fy)
    band = np.where((r >= low) & (r <= high), 1 / np.maximum(r, 1) ** power, 0)
    n = np.real(np.fft.ifft2(f * band))
    return n / (n.std() + 1e-9)


def normals(height, metres, depth):
    """Normal xy from a height map whose full range is `depth` metres. Green points up the texture."""
    texel = metres / SIZE
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * depth / (2 * texel)
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * depth / (2 * texel)
    n = np.stack([-dx, dy, np.ones_like(dx)], -1)
    return n[..., :2] / np.linalg.norm(n, axis=-1, keepdims=True)


def blur(a, radius):
    f = np.fft.fftfreq(SIZE)
    g = np.exp(-2 * (np.pi * radius * f) ** 2)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g[:, None] * g[None, :]))


def occlusion(height, strength):
    return np.clip(1 - np.maximum(blur(height, 9) - height, 0) * strength, 0.25, 1)


Y, X = np.mgrid[0:SIZE, 0:SIZE] / SIZE


def finish(colour, height, rough, metres, depth, ao=2.0):
    colour = np.broadcast_to(np.atleast_3d(colour), (SIZE, SIZE, 3))
    return colour, np.clip(height, 0, 1), normals(height, metres, depth), np.clip(rough, 0.05, 1), occlusion(height, ao)


def made_paint(m):
    h = 0.5 + 0.05 * noise(1, 60, 400, (6, 1)) + 0.03 * noise(2, 100, 500)
    return finish(1 + 0.025 * noise(3, 1, 12) + 0.012 * noise(4, 40, 300), h, 0.5 + 0.03 * noise(5, 2, 40), m, 0.0015)


def made_lap(m):
    rows = 8
    v = (Y * rows) % 1
    row = np.floor(Y * rows).astype(int)
    grain = noise(11, 8, 420, (0.12, 1.6))
    h = 0.15 + 0.75 * v + 0.02 * grain
    joint = np.random.default_rng(12).random(rows)[row]
    gap = np.abs((X - joint + 0.5) % 1 - 0.5) * m < 0.0015
    h = np.where(gap, h - 0.2, h)
    # The board above shades the top of the next one.
    shade = 1 - 0.5 * np.exp(-v * 22)
    each = np.random.default_rng(13).normal(0, 0.018, rows)[row]
    c = (1 + each + 0.02 * grain + 0.02 * noise(14, 1, 10)) * (0.55 + 0.45 * shade) * np.where(gap, 0.6, 1)
    colour, height, normal, rough, _ = finish(c, h, 0.6 + 0.04 * noise(15, 4, 80), m, 0.014)
    return colour, height, normal, rough, np.clip(shade, 0.3, 1)


def made_batten(m):
    boards = 4
    u = np.abs((X * boards) % 1 - 0.5) * m / boards
    batten = u < 0.026
    grain = noise(21, 8, 420, (1.6, 0.12))
    h = np.where(batten, 0.9, 0.3) + 0.02 * grain
    h = blur(h, 0.8)
    each = np.random.default_rng(22).normal(0, 0.02, boards)[np.floor(X * boards).astype(int)]
    return finish(1 + each + 0.02 * grain, h, 0.6 + 0.04 * noise(23, 4, 80), m, 0.018, 1.2)


def made_shingle(m):
    rows, rng = 14, np.random.default_rng(31)
    row = np.floor(Y * rows).astype(int)
    v = (Y * rows) % 1
    tone, lift, cut = np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE), bool)
    for r in range(rows):
        edges = np.sort((np.arange(12) + rng.uniform(-0.3, 0.3, 12)) / 12 + rng.random()) % 1
        edges.sort()
        lines = row == r
        which = np.searchsorted(edges, X[lines]) % 12
        tone[lines] = rng.normal(0, 0.16, 12)[which]
        lift[lines] = rng.choice([0, 0.35], 12)[which]
        near = np.min(np.abs((X[lines][:, None] - edges[None] + 0.5) % 1 - 0.5), axis=1) * m
        cut[lines] = near < 0.004
    grit = noise(32, 150, 512, power=0)
    h = 0.15 + 0.4 * v + lift * (v > 0.12) + 0.05 * grit - 0.25 * cut
    c = (1 + tone + 0.13 * grit + 0.06 * noise(33, 1, 8)) * (1 - 0.55 * np.exp(-v * 16)) * np.where(cut, 0.55, 1)
    return finish(np.maximum(c, 0.08), h, 0.95 + 0.02 * grit, m, 0.009)


def made_seam(m):
    ribs = 4
    u = np.abs((X * ribs) % 1 - 0.5) * m / ribs
    h = 0.1 + 0.8 * np.clip((0.013 - u) / 0.004, 0, 1) + 0.03 * noise(41, 1, 6)
    streak = noise(42, 4, 200, (1, 0.05))
    return finish(1 + 0.02 * streak + 0.02 * noise(43, 1, 9), blur(h, 0.7), 0.42 + 0.05 * streak, m, 0.03, 0.8)


def made_membrane(m):
    seam = np.minimum(np.abs((X * 2) % 1 - 0.5) * m / 2, 9)
    lap = np.clip((0.06 - seam) / 0.004, 0, 1)
    pond = np.clip(noise(51, 1, 7) - 0.5, 0, 2)
    ring = np.exp(-((pond - 0.35) / 0.12) ** 2)
    dirt = 0.05 * noise(52, 8, 200, (1, 0.5))
    c = 1 - 0.16 * np.clip(pond, 0, 1) - 0.12 * ring + dirt - 0.05 * lap
    return finish(np.stack([c, c * 0.985, c * 0.955], -1), 0.4 + 0.3 * lap + 0.03 * noise(53, 2, 60), 0.8 + 0.04 * noise(54, 2, 60) - 0.12 * np.clip(pond, 0, 1), m, 0.006)


def made_ceiling(m):
    u, v = (X * 2) % 1, (Y * 2) % 1
    edge = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) * m / 2
    bar = edge < 0.012
    pits = (noise(61, 40, 260, power=0.4) > 1.7) & (edge > 0.03)
    h = np.where(bar, 0.9, 0.6) - 0.35 * pits + 0.02 * noise(62, 50, 400)
    return finish(np.where(bar, 1.06, 1.0) - 0.4 * pits + 0.01 * noise(63, 1, 9), blur(h, 0.6), np.where(bar, 0.5, 0.95), m, 0.006)


def made_insulation(m):
    puff = noise(71, 3, 40, power=1.4)
    fibre = noise(72, 60, 500, (1, 0.35), 0.5)
    c = 1 + 0.12 * puff + 0.12 * fibre
    return finish(np.stack([c * 1.0, c * (0.98 - 0.02 * puff), c], -1), 0.5 + 0.16 * puff + 0.04 * fibre, np.ones((SIZE, SIZE)), m, 0.05)


def made_canvas(m):
    n = 150
    weave = np.where((np.floor(X * n) + np.floor(Y * n)) % 2 == 0, np.abs(np.sin(np.pi * X * n)), np.abs(np.sin(np.pi * Y * n)))
    slub = noise(81, 4, 300, (0.1, 1)) + noise(82, 4, 300, (1, 0.1))
    return finish(0.86 + 0.18 * weave + 0.035 * slub + 0.05 * noise(83, 1, 8), 0.3 + 0.4 * weave + 0.05 * slub, 0.95 + 0 * weave, m, 0.0012, 0.8)


def made_drywall(m):
    """Painted gypsum board as in most Texan homes: flat drops of plaster, knocked down with a wide knife, under two coats of roller paint."""
    drops = noise(101, 40, 150, power=0.6) + 0.5 * noise(102, 90, 260, power=0.4)
    flat = np.clip((drops - 0.55) / 0.35, 0, 1)
    flat = flat * flat * (3 - 2 * flat)
    nap = noise(103, 150, 500, (1, 0.7), 0.3)
    h = blur(0.35 + 0.4 * flat, 1.1) + 0.03 * nap
    # The colour hardly changes. What one sees is light catching the edges, a little wear and the lanes of the roller.
    lane = noise(104, 1, 9, (1, 0.12))
    c = 1 + 0.006 * lane + 0.008 * noise(105, 1, 6) + 0.006 * (flat - flat.mean())
    return finish(np.stack([c, c, c * (1 - 0.004 * lane)], -1), h, 0.86 + 0.02 * noise(106, 2, 40) - 0.04 * flat, m, 0.0011, 0.35)


def made_steel(m):
    scratch = noise(91, 20, 500, (0.1, 1.5), 0.4)
    return finish(1 + 0.025 * scratch + 0.03 * noise(92, 1, 14), 0.5 + 0.04 * scratch, 0.38 + 0.07 * noise(93, 1, 20) + 0.03 * scratch, m, 0.0008, 0.5)


def made_prints(m):
    """The sheet of prints (prints.py): real colours, not brought to one mean. A model lays it on with the tint #a0a0a0, which is MEAN."""
    from prints import sheet_of
    im, gloss, places, _ = sheet_of()
    if places != json.loads(Path(__file__).with_name("prints.json").read_text()):
        raise ValueError("Print positions changed. Run prints.py, then rebuild the models.")
    colour, shine = linear(np.asarray(im, np.float32) / 255), np.asarray(gloss, np.float32) / 255
    return finish(colour, np.full((SIZE, SIZE), 0.5), np.clip(shine, 0.06, 1), m, 0.0001, 0)


MADE = {
    "paint": made_paint, "lapSiding": made_lap, "boardBatten": made_batten, "shingle": made_shingle, "seamMetal": made_seam,
    "membrane": made_membrane, "ceilingTile": made_ceiling, "insulation": made_insulation, "canvas": made_canvas, "steel": made_steel,
    "drywall": made_drywall, "prints": made_prints,
}


def scan(asset, rough):
    with zipfile.ZipFile(SCANS / f"{asset}.zip") as z:
        def read(kind, mode):
            name = f"{asset}_1K-JPG_{kind}.jpg"
            if name not in z.namelist():
                return None
            im = Image.open(io.BytesIO(z.read(name)))
            a = np.asarray(im.convert(mode) if im.mode != "I;16" else im, np.float32) / 255
            if a.shape[0] * 2 == a.shape[1]:  # Wide scans repeat vertically to fill a square tile.
                a = np.concatenate([a, a], 0)
            if a.shape[:2] != (SIZE, SIZE):
                raise SystemExit(f"{asset} {kind} is {a.shape}")
            return a

        colour = linear(read("Color", "RGB"))
        height, normal = read("Displacement", "L"), read("NormalGL", "RGB")
        r, ao = read("Roughness", "L"), read("AmbientOcclusion", "L")
    low, high = np.percentile(height, [1, 99])
    height = np.clip((height - low) / max(high - low, 1e-3), 0, 1)
    r = np.full((SIZE, SIZE), rough) if r is None else np.clip(r + rough - r.mean(), 0.05, 1)
    return colour, height, normal[..., :2] * 2 - 1, r, occlusion(height, 1.5) if ao is None else ao


def bc7(image):
    """BC7 mode 6: one line of 16 steps per block. `image` is H x W x 4 in 0..255."""
    h, w = image.shape[:2]
    if h < 4 or w < 4:
        image = np.pad(image, ((0, max(0, 4 - h)), (0, max(0, 4 - w)), (0, 0)), "edge")
        h, w = image.shape[:2]
    px = image.reshape(h // 4, 4, w // 4, 4, 4).transpose(0, 2, 1, 3, 4).reshape(-1, 16, 4).astype(np.float32)
    mean = px.mean(1, keepdims=True)
    d = px - mean
    axis = np.ones((len(px), 4), np.float32) * [1, 1, 1, 0.5] + d[:, 0] * 0.01
    cov = np.einsum("bij,bik->bjk", d, d)
    for _ in range(8):
        axis = np.einsum("bij,bj->bi", cov, axis)
        axis /= np.linalg.norm(axis, axis=1, keepdims=True) + 1e-12
    t = np.einsum("bij,bj->bi", d, axis)
    ends = np.stack([mean[:, 0] + axis * t.min(1, keepdims=True), mean[:, 0] + axis * t.max(1, keepdims=True)], 1)
    ends = np.clip(ends, 0, 255)
    # Seven bits per channel plus one low bit shared by an endpoint: keep whichever low bit fits better.
    best_q = best_p = best_e = None
    for p in (0, 1):
        q = np.clip(np.round((ends - p) / 2), 0, 127)
        e = ((q * 2 + p - ends) ** 2).sum(2)
        if best_q is None:
            best_q, best_p, best_e = q, np.zeros(e.shape), e
        else:
            better = e < best_e
            best_q, best_p = np.where(better[..., None], q, best_q), np.where(better, p, best_p)
    q, pbit = best_q.astype(np.uint64), best_p.astype(np.uint64)
    ends = best_q * 2 + best_p[..., None]
    line = ends[:, 1] - ends[:, 0]
    t = np.einsum("bij,bj->bi", px - ends[:, None, 0], line) / np.maximum((line**2).sum(1, keepdims=True), 1e-6)
    weights = np.array([0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64]) / 64
    index = np.abs(np.clip(t, 0, 1)[..., None] - weights).argmin(2).astype(np.uint64)
    # The first index has an implied zero top bit, so swap ends where it would be set.
    swap = index[:, 0] >= 8
    index = np.where(swap[:, None], 15 - index, index).astype(np.uint64)
    q = np.where(swap[:, None, None], q[:, ::-1], q)
    pbit = np.where(swap[:, None], pbit[:, ::-1], pbit)
    lo, hi, at = np.full(len(px), 1 << 6, np.uint64), np.zeros(len(px), np.uint64), 7

    def put(value, bits):
        nonlocal lo, hi, at
        if at < 64:
            lo |= value << np.uint64(at)
            if at + bits > 64:
                hi |= value >> np.uint64(64 - at)
        else:
            hi |= value << np.uint64(at - 64)
        at += bits

    for channel in range(4):
        put(q[:, 0, channel], 7)
        put(q[:, 1, channel], 7)
    put(pbit[:, 0], 1)
    put(pbit[:, 1], 1)
    put(index[:, 0], 3)
    for i in range(1, 16):
        put(index[:, i], 4)
    assert at == 128
    return np.stack([lo, hi], 1).astype("<u8").tobytes()


def halve(a):
    return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4


def build(layer):
    """One layer: its BC7 blocks per array and level, its raw 512 level, and small previews."""
    made = layer["source"] == "made"
    colour, height, normal, rough, ao = MADE[layer["name"]](layer["metres"]) if made else scan(layer["source"], layer["rough"])
    if layer["name"] != "prints":
        colour = colour / colour.reshape(-1, 3).mean(0) * MEAN
    a = np.concatenate([np.clip(colour, 0, 1), height[..., None]], -1)
    b = np.concatenate([normal, rough[..., None], ao[..., None]], -1)
    blocks, raw, small = {"a": [], "b": []}, {}, {}
    for level in range(LEVELS):
        shown = {
            "a": np.concatenate([srgb(a[..., :3]), a[..., 3:]], -1) * 255,
            "b": np.concatenate([b[..., :2] * 0.5 + 0.5, b[..., 2:]], -1) * 255,
        }
        for key, image in shown.items():
            blocks[key].append(bc7(image))
            if level == 1:
                raw[key] = np.clip(np.round(image), 0, 255).astype(np.uint8).tobytes()
            if level == 2:
                small[key] = image
        if len(a) > 1:
            a, b = halve(a), halve(b)
    return blocks, raw, small


def append(layers, source, out):
    """Adds the last layer to files that were built without it. Reads them from `source`, writes to `out`."""
    if source.resolve() == out.resolve():
        raise ValueError("Use a separate output folder for --append")
    blocks, raw, _ = build(layers[-1])
    for key in ("a", "b"):
        for size, first in ((1024, 0), (512, 1)):
            name, start, parts = Path("low" if size == 512 else "medium/high") / f"{key}.bc7", 0, []
            data = (source / name).read_bytes()
            for level in range(first, LEVELS):
                piece = blocks[key][level]
                end = start + (len(layers) - 1) * len(piece)
                parts += [data[start:end], piece]
                start = end
            if start != len(data):
                raise SystemExit(f"{source / name} does not hold {len(layers) - 1} layers")
            (out / name).parent.mkdir(parents=True, exist_ok=True)
            (out / name).write_bytes(b"".join(parts))
        (out / "raw").mkdir(parents=True, exist_ok=True)
        original = (source / "raw" / f"{key}.rgba").read_bytes()
        if len(original) != (len(layers) - 1) * len(raw[key]):
            raise ValueError("Unexpected raw texture array depth")
        (out / "raw" / f"{key}.rgba").write_bytes(original + raw[key])


def replace(layers, name, sheet):
    at = next(i for i, layer in enumerate(layers) if layer["name"] == name)
    blocks, raw, small = build(layers[at])
    done = []
    for key in ("a", "b"):
        for size, first in ((1024, 0), (512, 1)):
            path, start = OUT / ("low" if size == 512 else "medium/high") / f"{key}.bc7", 0
            data = bytearray(path.read_bytes())
            for level in range(first, LEVELS):
                piece = blocks[key][level]
                data[start + at * len(piece) : start + (at + 1) * len(piece)] = piece
                start += len(layers) * len(piece)
            if start != len(data):
                raise SystemExit(f"{path} was built for other layers, build them all")
            done.append((path, data))
        path = OUT / "raw" / f"{key}.rgba"
        data = bytearray(path.read_bytes())
        data[at * len(raw[key]) : (at + 1) * len(raw[key])] = raw[key]
        done.append((path, data))
    for path, data in done:
        part = path.with_suffix(path.suffix + ".part")
        part.write_bytes(data)
        part.replace(path)
    if sheet:
        z = np.sqrt(np.clip(1 - ((small["b"][..., :2] / 127.5 - 1) ** 2).sum(-1), 0, 1)) * 127.5 + 127.5
        pair = np.concatenate([small["a"][..., :3], np.dstack([small["b"][..., :2], z])], 1)
        Image.fromarray(pair.clip(0, 255).astype(np.uint8)).save(sheet, quality=90)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet")
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--only", help="replace this one layer in the finished files")
    parser.add_argument("--append", type=Path, metavar="OUT", help="add only the last layer to the finished files and write the longer ones to this folder")
    args = parser.parse_args()
    layers = json.loads((ROOT / "src/client/world/buildings/palette.json").read_text())["layers"]
    if args.append:
        return append(layers, OUT, args.append)
    OUT.mkdir(parents=True, exist_ok=True)
    if args.only:
        return replace(layers, args.only, args.sheet)
    with ProcessPoolExecutor(args.jobs) as pool:
        built = list(pool.map(build, layers))
    tiles = [(layer["name"], small["a"], small["b"]) for layer, (_, _, small) in zip(layers, built)]
    # Level by level, every layer in turn: the order a compressed array texture is uploaded in.
    for key in ("a", "b"):
        for size, first in ((1024, 0), (512, 1)):
            data = b"".join(blocks[key][level] for level in range(first, LEVELS) for blocks, _, _ in built)
            path = OUT / ("low" if size == 512 else "medium/high") / f"{key}.bc7"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            print(f"{key}{size}.bc7 {len(data) / 1e6:.1f} MB")
        (OUT / "raw").mkdir(exist_ok=True)
        (OUT / "raw" / f"{key}.rgba").write_bytes(b"".join(raw[key] for _, raw, _ in built))

    if args.sheet:
        columns, cell = 8, 256
        rows = -(-len(tiles) // columns)
        sheet = Image.new("RGB", (columns * cell, rows * cell * 2))
        for i, (_, a, b) in enumerate(tiles):
            x, y = i % columns * cell, i // columns * cell * 2
            sheet.paste(Image.fromarray(np.clip(a[..., :3], 0, 255).astype(np.uint8)), (x, y))
            z = np.sqrt(np.clip(1 - ((b[..., :2] / 127.5 - 1) ** 2).sum(-1), 0, 1)) * 127.5 + 127.5
            sheet.paste(Image.fromarray(np.dstack([b[..., :2], z]).clip(0, 255).astype(np.uint8)), (x, y + cell))
        sheet.save(args.sheet, quality=88)


if __name__ == "__main__":
    main()
