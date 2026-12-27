"""Textures from CC0 sources. python3 textures.py <id>|shared ...

shared: the skin sheet (skin.py) and the detail stack. <id>: that person's hair atlas.
"""
import os
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import base as B

OUT = B.WORK / "built"
OUT.mkdir(parents=True, exist_ok=True)
HAIR = {"raghav": ("short02", "eyebrow001", "eyelashes01"), "aadin": ("short04", "eyebrow001", "eyelashes01"), "dhruv": ("short02", "eyebrow001", "eyelashes01"), "mohit": ("short04", "eyebrow008", "eyelashes01")}


def strands():
    """Eight cards side by side, root at the top. Seen at arm's length a single hair is a fifth of a pixel wide, and a card full of them turns into one flat grey tile.
    What the eye finds on a head of short hair are locks: a millimetre or two of hairs that lie close, run together to a point and have their own brightness, with dark
    between them. So each card is three or four such locks, drawn hair by hair. The seventh is single thin locks, for edges, the last single hairs, for brows and beards."""
    from PIL import ImageDraw
    r = np.random.default_rng(4); k = 3; im = Image.new("RGBA", (1024 * k, 1024 * k)); d = ImageDraw.Draw(im)

    def lock(c, root, tip, wide, end, bright, hairs, thick, late=0.22):
        """hairs from `root` to `tip` (texels across the card), `wide` at the root; the middle ones are brighter and lie on top. They begin at different heights
        (`late`), or one sees where each card starts and the head is a roof of shingles."""
        bow, lay = r.normal(0, 7), np.sort(np.abs(r.uniform(-1, 1, hairs)))[::-1] * r.choice([-1, 1], hairs)
        for o in lay:
            e = end * (1 - 0.22 * abs(o) - r.uniform(0, 0.10)); t = np.linspace(r.uniform(0, late), e, 30); u = t / end; x = root + (tip - root) * u ** 1.4 + o * wide / 2 * (1 - 0.86 * u ** 1.7) + bow * np.sin(np.pi * u) + r.normal(0, 1.2) * np.sin(u * 5 + r.uniform(0, 6)); x = c * 128 + np.clip(x, 3, 125); y = t * 1016; g = bright * (1 - 0.34 * o * o) * r.uniform(0.86, 1.16)
            for a in range(29):
                q = int(np.clip(128 * g * (0.80 + 0.22 * min(1, u[a] * 1.5)), 8, 250)); d.line([(x[a] * k, y[a] * k), (x[a + 1] * k, y[a + 1] * k)], fill=(q, q, q, 255), width=max(1, int(thick * (1 - (t[a] / e) ** 4 * 0.7) * k + 0.5)))
    for c in range(8):
        if c < 6:
            # First what lies below: dark, full at the root.
            for x in (22, 48, 74, 100):
                lock(c, x + r.normal(0, 4), x + r.normal(0, 8), 40, r.uniform(0.50, 0.70), 0.72, 16, 3.2, 0.12)
            n = 3 + c % 2; order = r.permutation(n)
            for i in order:
                x = 18 + 92 * (i + 0.5) / n; lock(c, x + r.normal(0, 3), x + r.normal(0, 9) + (64 - x) * 0.18, 150 / n * r.uniform(0.75, 1.05), r.uniform(0.70, 1.0), r.uniform(0.84, 1.18), 20, 2.6)
            for _ in range(3):
                x = r.uniform(16, 112); lock(c, x, x + r.normal(0, 18), 3, r.uniform(0.6, 0.95), r.uniform(0.9, 1.5), 1, 2.2)
        elif c == 7:
            # Brows and beards: single hairs, each to be seen as one.
            for x in (26, 45, 64, 83, 102):
                lock(c, x + r.normal(0, 4), x + r.normal(0, 12), 3, r.uniform(0.6, 1.0), r.uniform(0.8, 1.2), 1, 4.5, 0.12)
        else:
            for x in (34, 64, 94):
                lock(c, x + r.normal(0, 5), x + r.normal(0, 13), 11, r.uniform(0.62, 1.0), r.uniform(0.8, 1.25), 5, 2.4)
            for _ in range(3):
                x = r.uniform(20, 108); lock(c, x, x + r.normal(0, 16), 3, r.uniform(0.5, 0.9), r.uniform(0.8, 1.2), 1, 2.2)
    im = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).copy(); a = im[:, :, 3:4] / 255.0; im[:, :, :3] = np.where(a > 0.02, np.clip(im[:, :, :3] / np.maximum(a, 0.02), 0, 255), 90); return Image.fromarray(im, "RGBA")


def hair(who):
    """R brightness, A coverage: hair on top, brow and lashes in the strip below."""
    h, b, l = HAIR[who]; out = Image.new("RGBA", (1024, 1280)); strands_ = strands()
    for (folder, name), box in (((("hair"), h), (0, 0, 1024, 1024)), (("eyebrows", b), (0, 1024, 512, 256)), (("eyelashes", l), (512, 1024, 512, 256))):
        im = Image.open(next((B.ASSETS / folder / name).glob("*diffuse.png"), None) or next(p for p in (B.ASSETS / folder / name).glob("*.png") if "normal" not in p.name)).convert("RGBA"); a = np.asarray(im).astype(float)
        g = a[:, :, :3].mean(2); solid = a[:, :, 3] > 128; g = np.clip(128 * g / max(g[solid].mean(), 1), 0, 255); q = Image.fromarray(np.dstack([g, g, g, a[:, :, 3]]).astype("u1"), "RGBA").resize(box[2:], Image.LANCZOS); out.paste(q, box[:2])
    # Top: strands for the cards near by. Then brows and lashes. Bottom: the one-piece shell of hair for far away.
    sheet = Image.new("RGBA", (1024, 2048)); sheet.paste(strands_, (0, 0)); sheet.paste(out.crop((0, 1024, 1024, 1280)), (0, 1024)); sheet.paste(out.crop((0, 0, 1024, 1024)).resize((1024, 768), Image.LANCZOS), (0, 1280)); sheet.save(OUT / f"hair_{who}.png")


N = 512
LAYERS = 19
g = np.random.default_rng(11)


def noise(n, size, stretch=(1, 1)):
    """Tiling band of noise with features about `size` pixels across."""
    f = np.hypot(np.fft.fftfreq(n)[:, None] * stretch[1], np.fft.fftfreq(n)[None] * stretch[0]); k = np.exp(-((f * size - 1) ** 2) * 2.2); x = np.real(np.fft.ifft2(np.fft.fft2(g.standard_normal((n, n))) * k)); return x / x.std()


def relief(h, depth):
    """Normal map xy from a height map, green up."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * depth; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * depth; k = 1 / np.sqrt(dx * dx + dy * dy + 1); return -dx * k, -dy * k


def tile(h, depth, luma):
    x, y = relief(h, depth); return np.dstack([x * 0.5 + 0.5, y * 0.5 + 0.5, np.clip(luma, 0, 1)])


def weave(nx, ny, over, slub=0.25, fuzz=0.1):
    """Threads crossing. over(i, j) says whether the warp lies on top. Returns height and which thread shows."""
    u = np.arange(N) / N; X, Y = np.meshgrid(u * nx, u * ny); X = X + noise(N, 60) * 0.05; Y = Y + noise(N, 60) * 0.05; i, j = np.floor(X).astype(int) % nx, np.floor(Y).astype(int) % ny; fx, fy = X % 1 - 0.5, Y % 1 - 0.5; top = over(i, j)
    wr, wf = 1 + slub * g.standard_normal(nx)[i], 1 + slub * g.standard_normal(ny)[j]; warp = np.sqrt(np.clip(1 - (fx * 2 / 0.98) ** 2, 0, 1)) * (0.72 + 0.28 * np.cos(np.pi * fy)); weft = np.sqrt(np.clip(1 - (fy * 2 / 0.98) ** 2, 0, 1)) * (0.72 + 0.28 * np.cos(np.pi * fx))
    return np.where(top, warp * wr, weft * wf * 0.85) + fuzz * noise(N, 3), top


# Real names and what they are called in the game, from the one list everyone uses.
NAMES = dict(re.findall(r"""^\s*['"]?([^'":]+?)['"]?:\s*['"](.+?)['"],""", (B.ROOT / "content/names.ts").read_text(), re.M))
SCANS = Path(os.environ.get("CLOTH_SCANS", "/tmp/players/dl/ph"))


def scan(name, contrast, relief_):
    """One scanned cloth as slope and brightness, with its own colour divided out."""
    d = np.asarray(Image.open(next(SCANS.glob(f"{name}_Diffuse.*"))).convert("RGB").resize((N, N), Image.LANCZOS)).astype(float).mean(2); n = np.asarray(Image.open(next(SCANS.glob(f"{name}_nor_gl.*"))).convert("RGB").resize((N, N), Image.LANCZOS)).astype(float) / 255; luma = np.clip(0.5 * (d / d.mean() - 1) * contrast + 0.5, 0, 1); return np.dstack([(n[:, :, 0] - 0.5) * relief_ + 0.5, (n[:, :, 1] - 0.5) * relief_ + 0.5, luma])


def detail():
    L = [np.dstack([np.full((N, N), 0.5)] * 3) for _ in range(LAYERS)]
    h, t = weave(64, 48, lambda i, j: (i + j) % 3 != 0, 0.12); L[0] = tile(h, 1.1, np.where(t, 0.42, 0.72) * (0.8 + 0.25 * h) + 0.03 * noise(N, 30, (1, 6)))
    h, t = weave(36, 36, lambda i, j: (i + j) % 2 == 0, 0.14); L[1] = tile(h, 1.2, 0.36 + 0.2 * h + 0.02 * noise(N, 40))
    u = np.arange(N) / N; X, Y = np.meshgrid(u * 40, u * 56); v = np.abs(((X % 1) - 0.5) * 2); h = np.sqrt(np.clip(1 - (((Y + v * 0.9) % 1) * 2 - 1) ** 2, 0, 1)) * np.clip(1.15 - v, 0, 1); L[2] = tile(h + 0.08 * noise(N, 3), 1.0, 0.38 + 0.2 * h)
    h, t = weave(80, 80, lambda i, j: (i + j) % 2 == 0, 0.04, 0.03); rip = np.maximum(((np.arange(N) % 64) < 5)[None], ((np.arange(N) % 64) < 5)[:, None]) * 0.9; L[3] = tile(h * 0.5 + rip, 0.8, 0.46 + 0.06 * h + 0.05 * rip)
    h, t = weave(44, 44, lambda i, j: (i + j) % 4 < 2, 0.2, 0.3); L[4] = tile(h + 0.25 * noise(N, 5), 0.8, 0.42 + 0.12 * h + 0.05 * noise(N, 6))
    c = np.abs(noise(N, 26)) * 0.6 + np.abs(noise(N, 13)) * 0.5; L[5] = tile(np.clip(c, 0, 1.2), 2.2, 0.36 + 0.2 * np.clip(c, 0, 1.2))
    L[6] = tile(noise(N, 5) * 0.2 + noise(N, 40) * 0.2, 0.7, 0.5 + 0.04 * noise(N, 30))
    h, t = weave(24, 60, lambda i, j: ((i // 2) + j) % 2 == 0, 0.05); L[7] = tile(h, 1.2, 0.36 + 0.24 * h)
    s = noise(N, 6, (14, 1)) * 0.25 + noise(N, 60) * 0.1; L[8] = tile(s, 0.5, 0.5 + 0.05 * s); L[9] = tile(noise(N, 7) * 0.2, 0.6, 0.5 + 0.02 * noise(N, 50))
    X = np.arange(N) / N * 24; r = np.abs(np.sin(np.pi * X))[None] ** 0.7 * np.ones((N, 1)); k = np.abs(np.sin(np.pi * (np.arange(N) / N * 64)[:, None] + np.sin(2 * np.pi * X)[None])); L[10] = tile(r * 2.2 + 0.5 * k * r, 1.0, 0.24 + 0.34 * r + 0.06 * k)
    y = (np.arange(N) / N * 5)[:, None] % 1; d = np.sqrt(np.clip(1 - ((y - 0.5) / 0.36) ** 2, 0, 1)) * np.ones((1, N)); L[11] = tile(d * 2, 3.0, 0.16 + 0.46 * d)
    h = noise(N, 12) * 0.5 + noise(N, 5) * 0.35; L[12] = tile(h, 1.2, 0.46 + 0.10 * h)
    # Skin: a net of fine lines between pores.
    p = g.random((900, 2)) * N; yy, xx = np.mgrid[0:N, 0:N]; from_ = np.full((N, N), 1e9); second = from_.copy()
    for a, b in p:
        q = np.minimum(np.abs(xx - a), N - np.abs(xx - a)) ** 2 + np.minimum(np.abs(yy - b), N - np.abs(yy - b)) ** 2; second = np.where(q < from_, from_, np.minimum(second, q)); from_ = np.minimum(from_, q)
    cell = np.clip((np.sqrt(second) - np.sqrt(from_)) / 6, 0, 1); L[13] = tile(cell + 0.15 * noise(N, 4), 0.9, 0.5 + 0.16 * noise(N, 5) * (0.5 + 0.5 * cell))
    # Scanned cloth replaces the drawn weaves wherever there is a good scan. Poly Haven, CC0.
    for i, name, contrast, relief_ in ((0, "denmin_fabric_02", 1.7, 1.2), (18, "denim_fabric_03", 2.4, 1.4), (1, "terlenka", 2.0, 1.6), (2, "jogging_melange", 0.55, 1.0), (4, "stretch_poplin", 1.6, 1.0), (5, "brown_leather", 0.8, 1.2), (10, "ribbed_corduroy", 1.6, 1.8), (12, "polar_fleece", 1.5, 1.4), (3, "bi_stretch", 1.0, 0.9)):
        L[i] = scan(name, contrast, relief_)
    Image.fromarray((np.clip(np.concatenate(L), 0, 1) * 255).round().astype("u1")).save(SHIP / "detail.webp", quality=92, method=6)


def folds():
    """Folds from crumple.py's simulated sheet, mirrored so it tiles over 90 cm: relief, height in blue, slow mottling in alpha."""
    n = 1024; sheet = np.load(OUT / "crumple.npy")[4:-4, 4:-4, 1]; m = sheet.shape[0]; big = np.asarray(Image.fromarray(sheet.astype("f4")).resize((n // 2, n // 2), Image.BICUBIC)); h = np.block([[big, big[:, ::-1]], [big[::-1], big[::-1, ::-1]]]); del m
    h = (h - h.mean()) / h.std(); x, y = relief(h + 0.02 * noise(n, 9), 2.6); wash = np.clip(0.5 + 0.17 * noise(n, 300) + 0.08 * noise(n, 110) + 0.04 * noise(n, 34), 0, 1)
    Image.fromarray((np.dstack([x * 0.5 + 0.5, y * 0.5 + 0.5, np.clip(h * 0.19 + 0.5, 0, 1), wash]) * 255).clip(0, 255).astype("u1"), "RGBA").save(SHIP / "folds.webp", quality=90, method=6, exact=True)


def prints():
    """Lettering for the team jacket and the vest's label. White on nothing."""
    from PIL import ImageDraw, ImageFont
    im = Image.new("L", (1024, 512), 0); d = ImageDraw.Draw(im); font = lambda size: ImageFont.truetype("/System/Library/Fonts/Supplemental/Rockwell.ttc", size, index=2)
    def words(text, box, size):
        f = font(size); w = d.textbbox((0, 0), text, font=f); d.text((box[0] + (box[2] - box[0] - w[2] + w[0]) / 2 - w[0], box[1] + (box[3] - box[1] - w[3] + w[1]) / 2 - w[1]), text, font=f, fill=255)
    words(NAMES["TEXAS STATE"], (0, 0, 1024, 118), 128); d.rectangle((60, 128, 964, 134), fill=255); words(NAMES["BOBCATS"], (0, 140, 1024, 204), 66); words("SLATE", (0, 215, 512, 330), 120); words("EST. 1899", (0, 322, 512, 378), 40); d.rounded_rectangle((8, 392, 248, 438), 10, outline=255, width=4); words("HILL COUNTRY", (8, 392, 248, 438), 26)
    Image.merge("RGB", [im] * 3).save(SHIP / "print.webp", quality=95, method=6)


SHIP = Path(os.environ.get("PLAYERS_OUT", B.OUT))
SHIP.mkdir(parents=True, exist_ok=True)
for w in sys.argv[1:]:
    if w == "shared":
        prints(); folds(); detail(); import skin; skin.make(SHIP)
    else:
        hair(w); Image.open(OUT / f"hair_{w}.png").save(SHIP / f"hair_{w}.webp", quality=90, method=6, exact=True)
