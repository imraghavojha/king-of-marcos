"""Packs the pieces that are used into one mesh file and two texture arrays. build.sh pack, after the models have written their props.json.

library.json   layers, and per model its two levels of detail as [first vertex, vertices, first index, indices, first index of see-through parts]
library.bin    vertices of 32 bytes (position f32 x3, normal i8 x4, uv f32 x2, tint u8 x4, info u8 x4), then 16 bit indices
colour.bin     512 x 512 per layer with all mips: sRGB colour, opacity
surface.bin    normal x y, roughness, occlusion
Tint is the square root of the linear colour / 4, and in its last byte the square root of nits / 1200. Info is layer, metal, occlusion, and flags:
1 lit with the small lamps, 2 with the big ones, 4 see-through, 8 takes the tint of its place, 16 a soft mark on the ground.
"""
import hashlib
import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path[:0] = [str(HERE), str(ROOT / "tools/city/buildings")]
CACHE, CLOTH = Path("/tmp/arba/props"), ROOT / "refs/materials/polyhaven/textures"
SIZE, PAD, MEAN = 512, 6, 0.35

# name: (scan or how it is made, metres one repeat covers, mean roughness)
TILES = {
    "flat": ("smooth", 0.5, 0.52), "enamel": ("smooth", 0.5, 0.30), "wallpaint": ("orangepeel", 0.6, 0.82), "brushed": ("brushed", 0.35, 0.44), "paper": ("paper", 0.4, 0.85), "cardboard": ("cardboard", 0.4, 0.88), "granite": ("granite", 0.45, 0.32),
    "cotton": ("cotton_jersey", 0.22, 0.92), "poplin": ("stretch_poplin", 0.24, 0.9), "fleece": ("knitted_fleece", 0.32, 0.97), "polar": ("polar_fleece", 0.3, 0.97), "denim": ("denim_fabric", 0.24, 0.9),
    "terry": ("terry_cloth", 0.24, 0.98), "linen": ("rough_linen", 0.28, 0.93), "corduroy": ("ribbed_corduroy", 0.26, 0.95), "gingham": ("gingham_check", 0.24, 0.9), "jogging": ("jogging_melange", 0.24, 0.93),
    "herringbone": ("poly_wool_herringbone", 0.24, 0.95), "waffle": ("waffle_pique_cotton", 0.24, 0.94), "leather": ("fabric_leather_02", 0.3, 0.55), "teddy": ("curly_teddy_natural", 0.35, 0.98), "canvas": ("hessian", 0.2, 0.88),
    "tiles": ("tiles", 0.6, 0.38), "brick": ("brick", 0.6, 0.86), "boards": ("boards", 0.6, 0.45), "carpet": ("loop", 0.5, 0.97), "rubber": ("rubber", 0.5, 0.8), "acoustic": ("acoustic", 0.6, 0.9),
    "oak": ("oak_veneer_01", 0.9, 0.55), "walnut": ("black_walnut_veneer_02", 0.9, 0.45), "maple": ("white_maple_veneer", 0.9, 0.5), "plywood": ("plywood", 0.9, 0.75),
}


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def load(path, size, mode="RGB"):
    im = Image.open(path)
    if im.mode == "I;16" or im.mode == "I":
        im = Image.fromarray((np.asarray(im, np.float32) / 257).astype(np.uint8))
    return np.asarray(im.convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255


def noise(seed, low, high, stretch=(1, 1), power=1.0):
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((SIZE, SIZE)))
    r = np.hypot(np.fft.fftfreq(SIZE)[None, :] * SIZE * stretch[0], np.fft.fftfreq(SIZE)[:, None] * SIZE * stretch[1])
    n = np.real(np.fft.ifft2(f * np.where((r >= low) & (r <= high), 1 / np.maximum(r, 1) ** power, 0)))
    return n / n.std()


def bumps(h, k):
    n = np.stack([(np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k, np.ones_like(h)], -1)
    return n[..., :2] / np.linalg.norm(n, axis=-1, keepdims=True)


def tile(name):
    how, _, rough = TILES[name]
    folder = CLOTH / how
    if (folder / "diff.jpg").exists():
        c = linear(load(folder / "diff.jpg", SIZE))
        c = c / c.reshape(-1, 3).mean(0)
        if name in ("oak", "walnut", "maple", "plywood", "gingham"):
            pass
        else:
            c = c.mean(-1, keepdims=True) * [1, 1, 1]
        n = load(folder / "nor.jpg", SIZE)[..., :2] * 2 - 1
        r = load(folder / "rough.jpg", SIZE, "L") if (folder / "rough.jpg").exists() else np.full((SIZE, SIZE), rough)
        r = np.clip(r + rough - r.mean(), 0.05, 1)
        ao = np.clip(0.55 + 0.45 * c.mean(-1), 0.5, 1)
    else:
        c, h, k, r = np.ones((SIZE, SIZE)), np.zeros((SIZE, SIZE)), 0.0, np.full((SIZE, SIZE), rough)
        if how == "smooth":
            r = r + 0.012 * noise(1, 2, 60)
            c = c + 0.008 * noise(2, 1, 30)
        elif how == "orangepeel":
            # What a sprayed and rolled wall looks like: soft bumps two to four millimetres across.
            h, k = noise(21, 60, 150, power=0.6), 0.05
            c, r = c + 0.006 * noise(22, 1, 8), r + 0.02 * noise(23, 2, 30)
        elif how == "brushed":
            s = noise(3, 20, 250, (0.05, 1), 0.3)
            c, r, h, k = c + 0.02 * s, r + 0.015 * s, s, 0.012
        elif how == "paper":
            c, h, k = c + 0.012 * noise(4, 10, 200, power=0.3), noise(5, 20, 220, power=0.4), 0.03
        elif how == "cardboard":
            c = c + 0.035 * noise(6, 6, 200, (0.12, 1), 0.4) + 0.03 * noise(7, 1, 8)
            h, k = np.sin(np.arange(SIZE) / SIZE * math.tau * 90)[:, None] * np.ones((SIZE, SIZE)) * 0.5 + 0.3 * noise(8, 20, 200, power=0.4), 0.035
        elif how == "granite":
            g = noise(9, 30, 250, power=0.2)
            c = c + 0.30 * np.clip(g - 0.8, 0, 2) - 0.25 * np.clip(-g - 0.9, 0, 2) + 0.12 * noise(10, 8, 60)
        elif how in ("tiles", "brick"):
            # Four floor tiles, or eight courses of three bricks
            yy, xx = np.mgrid[0:SIZE, 0:SIZE] / SIZE
            nx, ny = (2, 2) if how == "tiles" else (3, 8)
            row = np.floor(yy * ny)
            u = xx * nx + (0.5 * (row % 2) if how == "brick" else 0)
            each = np.random.default_rng(13).random((ny, nx))[row.astype(int) % ny, np.floor(u).astype(int) % nx]
            edge = np.minimum(np.minimum(u % 1, 1 - u % 1) / nx, np.minimum(yy * ny % 1, 1 - yy * ny % 1) / ny) * TILES[name][1]
            wide = 0.0022 if how == "tiles" else 0.0055
            face = np.clip((edge - wide) / (0.0015 if how == "tiles" else 0.003), 0, 1)
            if how == "brick":
                face = np.clip(face + 0.10 * noise(31, 8, 120, power=0.5) * (face > 0) * (face < 1), 0, 1)
            c = (0.42 if how == "tiles" else 0.72) + (1 - (0.42 if how == "tiles" else 0.72)) * face
            c = c * (1 + (0.10 if how == "tiles" else 0.34) * (each - 0.5) * face) * (1 + (0.035 if how == "tiles" else 0.09) * noise(32, 3, 90, power=0.7))
            r = r + (1 - face) * (0.9 - rough) + 0.03 * noise(33, 2, 40)
            h, k = face * 3 + (0.1 if how == "tiles" else 0.5) * noise(34, 12, 160, power=0.6), 0.09 if how == "tiles" else 0.16
        elif how == "boards":
            # Grooved wall boards, ten centimetres each
            t = np.arange(SIZE) / SIZE * 6 % 1
            g = np.clip(np.minimum(t, 1 - t) / 0.045, 0, 1)
            h = np.repeat(g[None, :], SIZE, 0) * 3
            c, k, r = c * (0.62 + 0.38 * h / 3) + 0.01 * noise(35, 1, 20), 0.12, r + 0.02 * noise(36, 2, 40)
        elif how == "loop":
            t = np.arange(SIZE) / SIZE * math.tau
            h = np.sin(t * 60)[None, :] * np.cos(t * 60)[:, None] + 0.7 * noise(37, 40, 200, power=0.3)
            c, k = c + 0.10 * h + 0.10 * noise(38, 2, 24), 0.22
        elif how == "acoustic":
            # A ceiling tile with fissures, in its metal grid
            yy, xx = np.mgrid[0:SIZE, 0:SIZE] / SIZE
            edge = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)) * 0.6
            rail, gap = edge < 0.012, (edge >= 0.012) & (edge < 0.017)
            pits = np.clip(noise(42, 24, 180, (0.5, 1.4), 0.5) - 1.5, 0, 1.2) * ~rail * ~gap
            c = c * (1 - 0.42 * pits) * np.where(gap, 0.45, 1) + 0.02 * noise(43, 1, 9)
            h, k, r = np.where(rail, 1.2, 0) - pits, 0.10, np.where(rail, 0.5, r)
        elif how == "rubber":
            g = noise(39, 60, 220, power=0.2)
            c, h, k = c + 0.9 * np.clip(g - 1.5, 0, 1.4) + 0.04 * noise(40, 1, 10), noise(41, 40, 220, power=0.3), 0.05
        elif how == "hessian":
            t = np.arange(SIZE) / SIZE * math.tau * 70
            h, k = np.maximum(np.sin(t)[None, :] * np.sign(np.sin(t / 2))[:, None], np.sin(t)[:, None] * -np.sign(np.sin(t / 2))[None, :]), 0.12
            c = 0.93 + 0.1 * h + 0.03 * noise(11, 2, 40)
        c = np.repeat(np.clip(c, 0.1, 3)[..., None], 3, -1)
        n, ao = bumps(h, k), np.ones((SIZE, SIZE))
    a = np.concatenate([srgb(c * MEAN), np.ones((SIZE, SIZE, 1))], -1)
    b = np.dstack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, r, ao])
    return a, b


def mips(job):
    """All levels of one layer, compressed. Kept by content."""
    from textures import bc7
    image, kind = job
    key = CACHE / f"bc7-{kind}-{hashlib.sha1(image.tobytes()).hexdigest()[:20]}.npz"
    if key.exists():
        z = np.load(key)
        return [z[f"l{i}"] for i in range(10)]
    im, out = image.astype(np.float32) / 255, []
    for level in range(10):
        q = im
        if kind == "a":
            q = np.concatenate([srgb(im[..., :3]) if level else im[..., :3], im[..., 3:]], -1)
        out.append(np.frombuffer(bc7(np.round(np.clip(q, 0, 1) * 255)), np.uint8))
        if level == 0 and kind == "a":
            im = np.concatenate([linear(im[..., :3]), im[..., 3:]], -1)
        if im.shape[0] > 1:
            im = im.reshape(im.shape[0] // 2, 2, im.shape[1] // 2, 2, 4).mean((1, 3))
    np.savez(key, **{f"l{i}": v for i, v in enumerate(out)})
    return out


def main():
    used = set()
    lists = sorted([*HERE.parent.glob("arba*/props.json"), *HERE.parent.glob("arba*/props.live.json")])
    if os.environ.get("NEW_ONLY"):
        # When the cache was lost, the surfaces of the published version cannot be made again. Then only the new lists count, and OUT keeps the result apart
        # until it goes live together with the buildings: the published lists still name the old surfaces.
        lists = [f for f in lists if f.name == "props.json" or not (f.parent / "props.json").exists()]
    out = Path(os.environ.get("OUT") or HERE)
    for f in lists:
        used |= {p[0] for p in json.loads(f.read_text())["props"]}
    extra = HERE / "extra.txt"  # models other modules place themselves
    used |= set(extra.read_text().split()) if extra.exists() else set()
    from cards import draw
    pictures, metres = draw(), json.loads((HERE / "scans.json").read_text())
    models, tiles, pages = {}, [], []
    want = {}  # region key -> (w, h, loader)
    for name in sorted(used):
        made, scan = CACHE / f"made-{name}.npz", CACHE / f"scan-{name}.npz"
        if name.startswith("skin-"):
            made = CACHE / f"{name}.npz"
        if not made.exists() and not scan.exists():
            sys.exit(f"no piece called {name}: build it first")
        z = dict(np.load(made if made.exists() else scan))
        parts = []
        if made.exists():
            for spec in json.loads(str(z["specs"])):
                head = spec.split("!")[0].split("&")[0]
                if head.startswith("card:"):
                    key = head[5:]
                    im = pictures[key]
                    want[key] = im.width, im.height
                    parts.append(("card", key, spec))
                else:
                    layer = head.split("#")[0]
                    if layer not in TILES:
                        sys.exit(f"{name}: no surface called {layer}")
                    if layer not in tiles:
                        tiles.append(layer)
                    parts.append(("tile", layer, spec))
        else:
            size = float(np.linalg.norm(z["size"]))
            slots = json.loads(str(z["slots"]))
            px = metres.get(name, {}).get("px") or (512 if size > 1.0 and len(slots) == 1 else 256 if size > 0.22 else 192)
            for i, s in enumerate(slots):
                if s["color"]:
                    key = f"{name}.{i}"
                    want[key] = px, px
                    parts.append(("scan", key, s))
                else:
                    if "flat" not in tiles:
                        tiles.append("flat")
                    parts.append(("plain", "flat", s))
        models[name] = z, parts
    # Shelves of regions, tallest first
    where, x, y, row = {}, 0, 0, SIZE
    layer = len(tiles) - 1
    for key, (w, h) in sorted(want.items(), key=lambda t: (-t[1][1], -t[1][0], t[0])):
        w, h = min(w, SIZE), min(h, SIZE)
        if x + w > SIZE:
            x, y = 0, y + row
            row = h
        if y + h > SIZE or layer < len(tiles):
            layer, x, y, row = layer + 1, 0, 0, h
        where[key] = layer, x, y, w, h
        x += w
    count = layer + 1
    A = np.zeros((count, SIZE, SIZE, 4), np.uint8)
    B = np.zeros((count, SIZE, SIZE, 4), np.uint8)
    B[..., 0:2], B[..., 2], B[..., 3] = 128, 160, 255
    # Images are stored upside down, so that v runs upwards.
    q8 = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8)
    for i, t in enumerate(tiles):
        a, b = tile(t)
        A[i], B[i] = q8(a)[::-1], q8(b)[::-1]
    slot_of = {k: s for z, parts in models.values() for kind, k, s in parts if kind == "scan"}
    seen = {}
    for key, (layer, x, y, w, h) in where.items():
        iw, ih = w - 2 * PAD, h - 2 * PAD
        if key in pictures:
            im = pictures[key].resize((iw, ih), Image.LANCZOS)
            a = np.asarray(im, np.uint8).copy()
            b = np.dstack([np.full((ih, iw), 128, np.uint8)] * 2 + [np.full((ih, iw), 60 if key.startswith(("screen", "win_")) or key in ("mirror", "tv_news") else 90 if key[:3] in ("can", "tin") else 170, np.uint8), np.full((ih, iw), 255, np.uint8)])
            if a[..., 3].min() < 200 and not key.startswith("mark_"):
                solid = a[..., 3:] > 60
                edge_ = a[..., :3][solid[..., 0]].mean(0)
                a[..., :3] = np.where(solid, a[..., :3], edge_)
        else:
            s = slot_of[key]
            rgba = Image.open(s["color"]).convert("RGBA" if s["alpha"] == s["color"] else "RGB").resize((iw, ih), Image.LANCZOS)
            a = np.dstack([np.asarray(rgba.convert("RGB")), np.asarray(rgba.convert("RGBA"))[..., 3]])
            if s["alpha"] and s["alpha"] != s["color"]:
                a[..., 3] = np.asarray(Image.open(s["alpha"]).convert("L").resize((iw, ih), Image.LANCZOS))
            seen[key] = bool((a[..., 3] < 100).mean() > 0.02)
            n = np.asarray(Image.open(s["normal"]).convert("RGB").resize((iw, ih), Image.LANCZOS)) if s["normal"] else np.full((ih, iw, 3), 128, np.uint8)
            arm = np.asarray(Image.open(s["arm"]).convert("RGB").resize((iw, ih), Image.LANCZOS)) if s["arm"] else np.full((ih, iw, 3), 180, np.uint8)
            b = np.dstack([n[..., 0], n[..., 1], np.maximum(arm[..., 1], 46), np.maximum(arm[..., 0], 90) if s["arm"] else arm[..., 0]])
        edge = lambda v: np.pad(v, ((PAD, PAD), (PAD, PAD), (0, 0)), "edge")
        top = SIZE - y - h
        A[layer, top:top + h, x:x + w], B[layer, top:top + h, x:x + w] = edge(a)[::-1], edge(b)[::-1]
        where[key] = layer, (x + PAD) / SIZE, (top + PAD) / SIZE, iw / SIZE, ih / SIZE

    names, verts, index, total = {}, [], [], [0, 0]
    colour = lambda h: linear(np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255)
    for name, (z, parts) in models.items():
        lods = []
        for lod in (0, 1):
            P, N, U, Mi = z[f"p{lod}"], z[f"n{lod}"], z[f"u{lod}"].astype(np.float64).copy(), z[f"m{lod}"]
            n = len(P)
            tint, info, cut = np.zeros((n, 4)), np.zeros((n, 4)), np.zeros(len(Mi), bool)
            ao = z.get(f"a{lod}")
            for i, (kind, key, spec) in enumerate(parts):
                tri = Mi == i
                if not tri.any():
                    continue
                c = np.repeat(tri, 3)
                flags, glow, metal = 0, 0.0, 0.0
                if kind in ("card", "tile"):
                    for bit in spec.split("&")[1:]:
                        if bit == "small":
                            flags |= 1
                        elif bit == "lamps":
                            flags |= 2
                        elif bit == "always":  # runs on a battery
                            flags |= 32
                        else:
                            metal = float(bit)
                    if "!" in spec:
                        glow = float(spec.split("!")[1].split("&")[0])
                        if not flags:
                            flags = 1
                if kind == "tile":
                    look = spec.split("#")[1]
                    if "*" in look:
                        flags |= 8
                    tint[c, :3] = colour(look[:6]) / MEAN
                    U[c] /= TILES[key][1]
                    U[c] -= np.floor(U[c].min(0))
                    layer = tiles.index(key)
                elif kind == "plain":
                    tint[c, :3], layer = np.array(spec["flat"]) / MEAN, tiles.index("flat")
                else:
                    layer, x, y, w, h = where[key]
                    t = U[c].reshape(-1, 3, 2)
                    if kind == "scan":
                        t = t - np.floor(t.min(1, keepdims=True) + 1e-4)
                        flags |= 8
                        if seen[key]:
                            flags |= 4
                            cut |= tri
                        if spec["arm"]:
                            arm = np.asarray(Image.open(spec["arm"]).convert("RGB").resize((256, 256)))
                            uv = np.clip(t.reshape(-1, 2), 0, 1)
                            metal = arm[(255 - uv[:, 1] * 255).astype(int), (uv[:, 0] * 255).astype(int), 2] / 255 * 0.35
                    elif key.startswith("mark_"):
                        flags |= 16
                        # Stains only take light away. They come second in the index, the paint first.
                        if key.startswith(("mark_oil", "mark_arc", "mark_tread", "mark_dirt", "mark_edge", "mark_wet", "mark_foot", "mark_soot", "mark_crack", "mark_scuff", "mark_shoe", "mark_hands", "mark_dent")):
                            cut |= tri
                    elif key == "fir" or key == "boxleaf" or key.startswith(("hoof", "cut_")):
                        flags |= 4
                        cut |= tri
                    U[c] = np.clip(t.reshape(-1, 2), 0, 1) * [w, h] + [x, y]
                    tint[c, :3] = 1
                tint[c, 3] = glow / 12
                info[c, 0], info[c, 1], info[c, 3] = layer, np.round(np.clip(metal, 0, 1) * 255), flags
            info[:, 2] = 255 if ao is None else np.round(np.clip(ao, 0, 1) * 255)
            order = np.argsort(cut, kind="stable")
            corner = (order[:, None] * 3 + [0, 1, 2]).reshape(-1)
            row = np.zeros(n, dtype=[("p", "<f4", 3), ("n", "i1", 4), ("u", "<f4", 2), ("t", "u1", 4), ("i", "u1", 4)])
            # Blender's (x, y, z) is the game's (x, z, -y).
            row["p"] = np.round(np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) / 0.0002) * 0.0002
            row["n"][:, :3] = np.round(np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1) * 127)
            row["u"], row["i"] = np.round(U * 8192) / 8192, info
            t4 = np.sqrt(np.clip(np.concatenate([tint[:, :3] / 4, tint[:, 3:]], 1), 0, 1))
            row["t"] = np.round(t4 * 255)
            flat, back = np.unique(row, return_inverse=True)
            idx = back.reshape(-1)[corner].astype(np.uint32).reshape(-1, 3)
            idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])].reshape(-1)
            solid = int((~cut).sum()) * 3 if cut.any() else len(idx)
            if len(flat) > 65535:
                sys.exit(f"{name} is too large")
            lods.append([total[0], len(flat), total[1], len(idx), min(solid, len(idx))])
            verts.append(flat.tobytes())
            index.append(idx.astype("<u2").tobytes())
            total[0] += len(flat)
            total[1] += len(idx)
        P = z["p0"]
        names[name] = dict(lods=lods, **({"mark": 1} if any(k == "card" and key.startswith("mark_") for k, key, _ in parts) else {}), low=[round(float(v), 3) for v in P.min(0)], high=[round(float(v), 3) for v in P.max(0)])
    blob = b"".join(verts)
    (out / "library.bin").write_bytes(blob + b"".join(index))
    jobs = [(A[i], "a") for i in range(count)] + [(B[i], "b") for i in range(count)]
    with ProcessPoolExecutor(3) as pool:
        done = list(pool.map(mips, jobs, chunksize=1))
    for file, part in (("colour.bin", done[:count]), ("surface.bin", done[count:])):
        (out / file).write_bytes(b"".join(b"".join(layer[level].tobytes() for layer in part) for level in range(10)))
    (out / "library.json").write_text(json.dumps(dict(size=SIZE, layers=count, painted=tiles.index("wallpaint"), clouds=[where["mark_dirt_wall"][0], *(round(v * SIZE) for v in where["mark_dirt_wall"][1:])] if "mark_dirt_wall" in where else None, vertices=total[0], models=names), separators=(",", ":")) + "\n")
    print(f"{len(names)} pieces, {total[0]} vertices, {total[1] // 3} triangles, {count} layers ({len(tiles)} surfaces), {len(blob) / 1e6:.1f} MB mesh, {(out / 'colour.bin').stat().st_size * 2 / 1e6:.1f} MB textures")


if __name__ == "__main__":
    main()
