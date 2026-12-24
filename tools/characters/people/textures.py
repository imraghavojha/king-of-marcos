"""Sheets everybody shares. python3 textures.py hair|skin|print ...   Sources: MakeHuman system assets, CC0. No photo of anybody.

hair.webp : R brightness, A coverage. Layout in wear.py (SHEET).
skins.webp: SKINS stacked top to bottom, 1024 px each, on the players' layout (players/skin.py place()). relief.webp: young, middle, old; slope xy, gloss, beard roots.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shape  # noqa: F401,E402
import numpy as np  # noqa: E402
from PIL import Image, ImageFilter  # noqa: E402

import base as B  # noqa: E402

OUT = B.WORK / "next"; OUT.mkdir(parents=True, exist_ok=True)
SKINS = [("young_f", "young_caucasian_female/young_lightskinned_female_diffuse"), ("young_m", "young_caucasian_male/young_lightskinned_male_diffuse"), ("mid_f", "middleage_caucasian_female/middleage_lightskinned_female_diffuse"), ("mid_m", "middleage_caucasian_male/middleage_lightskinned_male_diffuse"),
         ("old_f", "old_caucasian_female/old_lightskinned_female_diffuse"), ("old_m", "old_caucasian_male/old_lightskinned_male_diffuse"), ("dark_young_f", "young_african_female/young_darkskinned_female_diffuse"), ("dark_young_m", "young_african_male/young_darkskinned_male_diffuse"),
         ("dark_old_f", "old_african_female/old_darkskinned_female_diffuse"), ("dark_old_m", "old_african_male/old_darkskinned_male_diffuse")]
W, H = 2048, 3584
CELLS = {"bob02": (1024, 0, 1024), "long01": (0, 1024, 1024), "braid01": (1024, 1024, 1024), "ponytail01": (0, 2048, 1024), "afro01": (1024, 2048, 1024), "short02": (0, 3072, 512), "short04": (512, 3072, 512), "bob01": (1024, 3072, 512)}
FINE = {"eyebrow001": (1536, 3072), "eyebrow008": (1792, 3072), "eyebrow006": (1536, 3200), "eyebrow012": (1792, 3200), "eyelashes01": (1536, 3328), "eyelashes04": (1792, 3328)}


def grey(path, size, black=False):
    """One picture as brightness around 128 and coverage. black: the picture has no coverage of its own, so darkness is it."""
    a = np.asarray(Image.open(path).convert("RGBA")).astype(float); g, cover = a[:, :, :3].mean(2), a[:, :, 3]
    if black and cover.min() > 250:
        cover = np.clip((g - 6) * 16, 0, 255)
    solid = cover > 128; g = np.clip(128 * g / max(g[solid].mean(), 1), 0, 255); flat = np.where(solid, g, 128); return Image.fromarray(np.dstack([flat, flat, flat, cover]).astype("u1"), "RGBA").resize(size, Image.LANCZOS)


def pick(folder, name):
    return next((B.ASSETS / folder / name).glob("*diffuse.png"), None) or next(p for p in (B.ASSETS / folder / name).glob("*.png") if "normal" not in p.name)


def hair():
    import importlib
    sys.argv, keep = [sys.argv[0]], sys.argv; T = importlib.import_module("players_textures") if False else _players_textures(); sys.argv = keep
    sheet = Image.new("RGBA", (W, H), (128, 128, 128, 0)); sheet.paste(T["strands"](), (0, 0))
    for n, (x, y, s) in CELLS.items():
        sheet.paste(grey(pick("hair", n), (s, s), True), (x, y))
    for n, at in FINE.items():
        sheet.paste(grey(pick("eyelashes" if n.startswith("eyel") else "eyebrows", n), (256, 128)), at)
    sheet.save(OUT / "hair.webp", quality=88, method=5, exact=True); print("hair", (OUT / "hair.webp").stat().st_size // 1000, "KB")


def _players_textures():
    """Only the strand painter from players/textures.py: that file runs its command line when imported."""
    import re
    src = (Path(B.__file__).parent / "textures.py").read_text(); body = re.search(r"def strands\(\):.*?\n\n\n", src, re.S).group(0); space = {"np": np, "Image": Image}; exec(body, space); return space


def surface_map(K):
    """Where every pixel lies on the body. Slow, so it is kept."""
    at = B.WORK / "sheet_map.npz"
    if not at.exists():
        P, _, S, on = K.sheet_map(); np.savez(at.with_suffix(".tmp.npz"), P=P, S=S, on=on); at.with_suffix(".tmp.npz").replace(at)
    d = np.load(at); return d["P"], d["S"], d["on"]


def soften(h, rounds=3):
    for _ in range(rounds):
        h = (np.roll(h, 1, 0) + 2 * h + np.roll(h, -1, 0)) / 4; h = (np.roll(h, 1, 1) + 2 * h + np.roll(h, -1, 1)) / 4
    return h


def sampler(S):
    x, y = np.clip(S[..., 0] - 0.5, 0, 2046.0), np.clip(S[..., 1] - 0.5, 0, 2046.0); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]
    return lambda a: (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy


def source(path):
    im = np.asarray(Image.open(B.ASSETS / "skins" / f"{path}.png").convert("RGB")); return im.astype(np.float32) / 255, np.asarray(Image.fromarray(im).filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 255


def relief():
    """The players' pores, and on top the lines of an older face, taken from the darkness of the painted ones."""
    import skin as K
    P, S, on = surface_map(K); take = sampler(S); head = K.smooth(1.50, 1.53, P[..., 1]) * (np.abs(P[..., 0]) < 0.14); pores = np.asarray(Image.open(B.ROOT / "refs/work/players/built/pores.webp").convert("RGBA")).astype(np.float32) / 255; out = Image.new("RGBA", (1024, 3072)); paths = dict(SKINS)
    for n, (name, amount) in enumerate((("young_m", 0.18), ("mid_m", 0.6), ("old_m", 1.0))):
        r = pores.copy()
        if amount:
            im, low = source(paths[name]); h = soften(np.where(on, np.clip((take(im) - take(low)).mean(-1), -0.10, 0.05) * amount * np.where(head > 0.1, 1, 0.5), 0)); r[..., 0] = np.clip(r[..., 0] - (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 11, 0, 1); r[..., 1] = np.clip(r[..., 1] - (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 11, 0, 1)
        out.paste(Image.fromarray((r * 255).round().astype("u1"), "RGBA").resize((1024, 1024), Image.LANCZOS), (0, 1024 * n))
    out.save(OUT / "relief.webp", quality=88, method=4, exact=True); print("relief", (OUT / "relief.webp").stat().st_size // 1000, "KB")


def skins():
    import skin as K
    P, S, on = surface_map(K); take = sampler(S);
    p = P[on]; ax, yy, zz = np.abs(p[:, 0]), p[:, 1], p[:, 2]; head = K.smooth(1.50, 1.53, yy) * (ax < 0.14); ang = np.degrees(np.arctan2(ax, -(zz + 0.05))); scalp = K.smooth(-0.012, 0.004, yy - np.interp(ang, [0, 30, 50, 66, 80, 100, 130, 180], [1.722, 1.72, 1.706, 1.69, 1.672, 1.655, 1.605, 1.575])) * head
    face = head * (1 - scalp) * (zz < -0.02); nose, wing, cheek = K.around(p, K.NOSE, (0.016, 0.018, 0.022)), K.around(p, (0.0165, 1.605, -0.150), (0.009, 0.011, 0.014)), K.around(p, (0.044, 1.612, -0.125), (0.021, 0.019, 0.03)); blotch = np.clip(0.5 + 0.28 * K.noise(p, 0.031) + 0.24 * K.noise(p + 3, 0.0085), 0, 1); near, _ = K.cells(p, 0.0105); mid = K.noise(p + 3, 0.0085)
    # The cold shows where the blood is close to the skin.
    ear = K.smooth(0.062, 0.071, ax) * K.smooth(1.59, 1.605, yy) * K.smooth(1.70, 1.68, yy) * K.smooth(-0.075, -0.05, zz) * head; knuckle = np.zeros(len(p))
    for n in [f"{f}{b}{S}" for S in "LR" for f in ("index", "mid", "ring", "pink") for b in "AB"] + ["thumb2L", "thumb2R"]:
        knuckle = np.maximum(knuckle, np.exp(-(np.linalg.norm(p - B.J[n], axis=1) / 0.0125) ** 2))
    tiles = []
    for name, path in SKINS:
        im, low = source(path); c = take(im)[on]; mean = c[(face > 0.9) & (yy > 1.57) & (yy < 1.72)].mean(0); old = 1.0 if "old" in name else 0.45 if "mid" in name else 0.0; dark = "dark" in name
        # The source paints a shaved scalp. Ours is skin, because hair brings its own shade.
        fine = (c - take(low)[on]); c = c * (1 - scalp[:, None]) + (mean * (0.98 + 0.04 * mid[:, None])) * scalp[:, None]
        # Broad painted light goes, lines and spots stay. Blood shows in nose and cheeks.
        soft = take(low)[on]; lum = soft.mean(1) / mean.mean(); c = c / (1 + (np.clip(lum, 0.6, 1.4) - 1) * 0.35 * face)[:, None]; red = np.clip(1.0 * nose + 0.9 * wing + 0.75 * cheek + 0.95 * ear + 0.9 * knuckle, 0, 1) * (0.5 + 0.8 * blotch) * (0.45 if dark else 1); c = c * (1 + red[:, None] * (np.array([1.03, 0.80, 0.78]) - 1))
        spots = K.smooth(0.17, 0.06, near) * np.clip(0.3 + 0.6 * mid, 0, 1) * np.clip(head + (yy < 1.3), 0, 1) * (0.25 + 0.75 * old); c = c * (1 + spots[:, None] * (np.array([0.80, 0.70, 0.62]) - 1)) * (1 + 0.02 * mid[:, None]); c = c + fine * 0.25 * face[:, None]
        # Every light sheet has the same mean, so that a tone in cast.py means the same on all of them.
        want = np.array([0.46, 0.29, 0.21]) if dark else np.array([0.775, 0.580, 0.480]); c = c * (want / mean); full = np.zeros(P.shape[:2] + (3,), np.float32) + want; full[on] = np.clip(c, 0, 1); full[1840:1960, 1660:1780] = (0.36, 0.13, 0.12); tiles.append(Image.fromarray((full * 255).round().astype("u1")).resize((1024, 1024), Image.LANCZOS))
    out = Image.new("RGB", (1024, 1024 * len(tiles))); [out.paste(t, (0, 1024 * n)) for n, t in enumerate(tiles)]; clean = B.WORK / "clean"; clean.mkdir(exist_ok=True); out.save(clean / "skins.webp", lossless=True)  # brows.mjs paints the brows and writes next/skins.webp
    print("skins", (clean / "skins.webp").stat().st_size // 1000, "KB")


if __name__ == "__main__":
    for job in sys.argv[1:] or ["hair", "skin", "relief"]:
        {"hair": hair, "skin": skins, "relief": relief}[job]()
