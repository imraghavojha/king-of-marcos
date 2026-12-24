"""A plan of the ground round a hero: the aerial, surveyed outlines, contours and the hero's own axes.
python3 tools/city/heroes/west-kit/plan.py west-encino out.png [reach] [--bare]"""
import json, math, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[4]
slug, out = sys.argv[1:3]; reach = float(sys.argv[3]) if len(sys.argv) > 3 else 60; bare = "--bare" in sys.argv; S = 1100 / (2 * reach)
info = json.loads((ROOT / f"tools/city/heroes/{slug}/hero.json").read_text()); (ox, _, oz), yaw = info["origin"], info["yaw"]; c, s = math.cos(yaw), math.sin(yaw)
geo = ROOT / "data/geo"; ortho = json.loads((geo / "ortho/index.json").read_text()); px, T = ortho["pixelSize"], ortho["tileSize"]; X0, Z0 = ortho.get("x", -2250), ortho.get("z", -1440)
n = 1100; g = (np.arange(n) + 0.5) / S - reach; u, v = np.meshgrid(g, -g); wx, wz = ox + u * c - v * s, oz - u * s - v * c
image = np.zeros((n, n, 3), np.uint8); i, j = ((wx - X0) / px).astype(int), ((wz - Z0) / px).astype(int)
for a, b in {(a, b) for a, b in zip((i // T).ravel()[::97], (j // T).ravel()[::97])}:
    tile = np.asarray(Image.open(geo / f"ortho/{a}_{b}.jpg").convert("RGB")); m = (i // T == a) & (j // T == b); image[m] = tile[np.minimum(j[m] % T, tile.shape[0] - 1), np.minimum(i[m] % T, tile.shape[1] - 1)]
im = Image.fromarray(image); d = ImageDraw.Draw(im); at = lambda x, z: (((x - ox) * c - (z - oz) * s + reach) * S, (reach + (x - ox) * s + (z - oz) * c) * S)
if not bare:
    for b in json.loads((geo / "buildings.json").read_text()):
        for ring in b["footprint"]:
            q = [at(*p) for p in ring]
            if any(-50 < x < n + 50 and -50 < y < n + 50 for x, y in q): d.line(q + q[:1], fill=(255, 80, 40), width=2); d.text(q[0], b["id"], fill=(255, 255, 0))
    for r in json.loads((geo / "roads.json").read_text())["roads"]:
        q = [at(p[0], p[2]) for p in r["points"]]
        if any(0 < x < n and 0 < y < n for x, y in q): d.line(q, fill=(80, 220, 255) if r["class"] in ("footway", "path") else (255, 0, 255) if r["class"] == "steps" else (255, 255, 255), width=2)
    t = json.loads((geo / "terrain.json").read_text()); land = np.fromfile(geo / "terrain.bin", "<i2").reshape(t["height"], t["width"]) * t["scale"]
    for a in range(-int(reach), int(reach) + 1, 10):
        for e in range(-int(reach), int(reach) + 1, 10):
            x, z = ox + a * c - e * s, oz - a * s - e * c; p = ((a + reach) * S, (reach - e) * S); y = land[int(round((z - t["z"]) / t["step"])), int(round((x - t["x"]) / t["step"]))]
            d.ellipse((p[0] - 1, p[1] - 1, p[0] + 1, p[1] + 1), fill=(255, 255, 255)); d.text(p, f"{y - info['origin'][1]:.1f}", fill=(255, 255, 255))
    for a in range(-int(reach), int(reach) + 1, 10): d.text(((a + reach) * S, 2), str(a), fill=(0, 255, 0)); d.text((2, (reach - a) * S), str(a), fill=(0, 255, 0))
im.save(out)
