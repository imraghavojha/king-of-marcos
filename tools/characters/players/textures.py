"""Textures from CC0 sources. python3 textures.py <id>|shared ...

shared: skin.png (MakeHuman CC0 skin, cut to the head and hands we use) and the detail stack. <id>: that person's hair atlas.
"""
import sys

import numpy as np
from PIL import Image

import base as B

OUT = B.WORK / "built"
OUT.mkdir(parents=True, exist_ok=True)
HAIR = {"raghav": ("short02", "eyebrow001", "eyelashes01"), "aadin": ("short04", "eyebrow003", "eyelashes01"), "dhruv": ("short02", "eyebrow001", "eyelashes01"), "mohit": ("short04", "eyebrow008", "eyelashes01")}


def skin():
    im = np.asarray(Image.open(B.ASSETS / "skins/young_caucasian_male/young_lightskinned_male_diffuse.png").convert("RGB")).astype(float); out = np.zeros((1408, 1024, 3)) + im[600:700, 200:300].mean((0, 1))
    out[0:1400, 0:768] = im[360:1760, 1280:2048]; hand = Image.fromarray(im[1628:2048, 778:1562].astype("u1")).resize((256, 137), Image.LANCZOS); out[0:137, 768:1024] = np.asarray(hand)
    # The neck runs out at the right edge of the head's part of the atlas. It fades to the plain skin that the shoulders use.
    plain = im[95:115, 640:900].reshape(-1, 3).mean(0); out[1400:] = plain; t = np.clip((np.arange(768) - 610) / 110, 0, 1)[None, :, None]; t = t * t * (3 - 2 * t); out[0:1400, 0:768] = out[0:1400, 0:768] * (1 - t) + plain * t
    Image.fromarray(out.astype("u1")).save(OUT / "skin.png")


def hair(who):
    """R brightness, A coverage: hair on top, brow and lashes in the strip below."""
    h, b, l = HAIR[who]; out = Image.new("RGBA", (1024, 1280))
    for (folder, name), box in (((("hair"), h), (0, 0, 1024, 1024)), (("eyebrows", b), (0, 1024, 512, 256)), (("eyelashes", l), (512, 1024, 512, 256))):
        im = Image.open(next((B.ASSETS / folder / name).glob("*diffuse.png"), None) or next(p for p in (B.ASSETS / folder / name).glob("*.png") if "normal" not in p.name)).convert("RGBA"); a = np.asarray(im).astype(float)
        g = a[:, :, :3].mean(2); solid = a[:, :, 3] > 128; g = np.clip(128 * g / max(g[solid].mean(), 1), 0, 255); q = Image.fromarray(np.dstack([g, g, g, a[:, :, 3]]).astype("u1"), "RGBA").resize(box[2:], Image.LANCZOS); out.paste(q, box[:2])
    out.save(OUT / f"hair_{who}.png")


N = 512
LAYERS = 18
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
    words("TEXAS SLATE", (0, 0, 1024, 118), 128); d.rectangle((60, 128, 964, 134), fill=255); words("INTRAMURALS", (0, 140, 1024, 204), 62); words("SLATE", (0, 215, 512, 330), 120); words("EST. 1899", (0, 322, 512, 378), 40); d.rounded_rectangle((8, 392, 248, 438), 10, outline=255, width=4); words("HILL COUNTRY", (8, 392, 248, 438), 26)
    Image.merge("RGB", [im] * 3).save(SHIP / "print.webp", quality=95, method=6)


SHIP = B.OUT
SHIP.mkdir(parents=True, exist_ok=True)
for w in sys.argv[1:]:
    if w == "shared":
        skin(); prints(); folds(); detail(); Image.open(OUT / "skin.png").save(SHIP / "skin.webp", quality=93, method=6)
    else:
        hair(w); Image.open(OUT / f"hair_{w}.png").save(SHIP / f"hair_{w}.webp", quality=90, method=6, exact=True)
