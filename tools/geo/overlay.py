import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import *
from PIL import Image, ImageDraw

VIEWS = {
    "arba": (3538, -302, 432),
    "interchange": (2552, -414, 540),
    "stadium": (1290, -199, 396),
    "old-main": (-4, -5, 264),
    "alkek": (-403, 48, 300),
    "courthouse": (-180, 725, 294),
    "rail-overpass": (1245, -286, 636),
    "overview": (870, 90, 6240),
}


def render():
    img = np.load(R / "naip.npy", mmap_mode="r")
    buildings = read("buildings")
    roads = read("roads")["roads"]
    trees = read("trees")
    out = D / "checks"
    out.mkdir(exist_ok=True)
    for name, (x, z, w) in VIEWS.items():
        h = w if name != "overview" else DEPTH
        scale = (840 if name != "overview" else 2300) / w
        x -= w / 2
        z -= h / 2
        i, j = round((x - X) / 0.6), round((z - Z) / 0.6)
        image = Image.fromarray(
            img[:3, j : j + round(h / 0.6), i : i + round(w / 0.6)].transpose(1, 2, 0)
        ).resize((round(w * scale), round(h * scale)))
        draw = ImageDraw.Draw(image, "RGBA")
        for b in buildings:
            if b["underground"]:
                continue
            for ring in b["footprint"]:
                if not any(x - 10 < a < x + w + 10 and z - 10 < c < z + h + 10 for a, c in ring):
                    continue
                draw.line(
                    [((a - x) * scale, (c - z) * scale) for a, c in ring + [ring[0]]],
                    fill=(255, 205, 44, 215) if b["heightSource"] == "lidar2017" else (255, 95, 76, 225),
                    width=2 if w < 500 else 1,
                )
        for r in roads:
            path = [((a - x) * scale, (c - z) * scale) for a, b, c in r["points"]]
            thin = r["class"] in ("footway", "path", "cycleway", "steps")
            draw.line(
                path,
                fill=(239, 98, 247, 235)
                if r["bridge"]
                else (255, 244, 249, 185)
                if thin
                else (28, 227, 255, 220),
                width=1 if thin or w > 1000 else 2,
            )
        for t in trees:
            u, v = (t["x"] - x) * scale, (t["z"] - z) * scale
            if 0 <= u < image.width and 0 <= v < image.height:
                a = max(1, t["radius"] * scale)
                draw.ellipse((u - a, v - a, u + a, v + a), outline=(98, 255, 103, 165))
                draw.point((u, v), fill=(110, 255, 110))
        image.save(out / (name + ".jpg"), quality=90, subsampling=0)


if __name__ == "__main__":
    render()
