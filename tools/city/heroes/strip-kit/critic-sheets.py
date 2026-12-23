"""Local comparison sheets only. Do not publish private source photography."""

from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys, json

output = Path("refs/shots/strip/critic")
review = Path("refs/review/art")
shots = output / (sys.argv[1] if len(sys.argv) > 1 else "daylight")
cams = {
    **json.loads((review / "CAMERAS.json").read_text()),
    **json.loads((Path(__file__).parent / "water-views.json").read_text()),
}


def font(size):
    try:
        return ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def board(file, title, ids):
    ids = [id for id in ids if (shots / (id + ("-new" if id.startswith("B") else "") + ".png")).exists()]
    if ids and ids[0].startswith("B") and not all((shots / (id + "-old.png")).exists() for id in ids):
        print("Previous lake meshes unavailable. See the current B01–03 PNGs in", shots)
        return
    if not ids:
        return
    page = Image.new("RGB", (2072, 134 + 653 * len(ids)), "#111918")
    d = ImageDraw.Draw(page)
    d.text((24, 13), title, font=font(37), fill="#f0dfac")
    d.text((24, 76), "Previous pass" if ids[0].startswith("B") else "Critic capture", font=font(27), fill="#b5c3bb")
    d.text((1043, 76), "Third pass", font=font(27), fill="#b5c3bb")
    for i, id in enumerate(ids):
        c = cams[id]
        before, after = (
            (shots / (id + "-old.png"), shots / (id + "-new.png"))
            if id.startswith("B")
            else (review / "raw" / (id + ".png"), shots / (id + ".png"))
        )
        y = 132 + i * 653
        for j, p in enumerate((before, after)):
            im = Image.open(p)
            im.thumbnail((1008, 567))
            page.paste(im, (24 + j * 1016, y))
        d.text(
            (24, y + 585),
            f"{id}     {c['title']}       /       {'  '.join(map(str, c['from']))}      →      {'  '.join(map(str, c['to']))}",
            font=font(23),
            fill="#f6f2df",
        )
    page.save(output / (file + ".jpg"), quality=94)
    page.thumbnail((1150, 2100))
    page.save(output / (file + "-review.jpg"), quality=90)


def paths():
    pages = []
    tiles = {}
    for key in ["tapo", "exxen", "stripes", "coffee", "burger", "drive", "chicken"]:
        info = json.loads((output / (key + ".json")).read_text())
        lines = info["roads"]
        pts = sum(lines, [])
        bounds = info["cells"]
        a = min(p[0] for p in pts + bounds) - 6
        b = min(p[1] for p in pts + bounds) - 6
        w = max(p[0] for p in pts + bounds) - a + 6
        h = max(p[1] for p in pts + bounds) - b + 6
        canvas = Image.new("RGB", (round(w / 0.6), round(h / 0.6)))
        for i in [6, 7, 8]:
            for j in [1, 2]:
                if (i, j) not in tiles:
                    tiles[i, j] = Image.open(f"data/geo/ortho/{i}_{j}.jpg")
                canvas.paste(tiles[i, j], (round(i * 1024 - (a + 2250) / 0.6), round(j * 1024 - (b + 1440) / 0.6)))
        scale = min(555 / w, 477 / h)
        canvas = canvas.resize((int(w * scale), int(h * scale)))
        draw = ImageDraw.Draw(canvas, "RGBA")

        def xy(x, z):
            return ((x - a) * scale, (z - b) * scale)

        for x, z, *_ in bounds:
            draw.rectangle([xy(x, z), xy(x + 1, z + 1)], fill=(8, 64, 90, 104))
        for i, line in enumerate(lines):
            route = [xy(*v) for v in line]
            draw.line(route, fill=(250, 246, 220, 85), width=int(scale * 3.2), joint="curve")
            draw.line(route, fill=["#e86428", "#00766c"][i], width=4, joint="curve")
            for k in [0, -1]:
                x, z = route[k]
                draw.ellipse((x - 5, z - 5, x + 5, z + 5), fill="white", outline="black")
        pages.append((json.loads((Path(__file__).parent.parent / f"strip-{key}/hero.json").read_text())["name"], canvas))
    page = Image.new("RGB", (1800, 1750), "#101e21")
    draw = ImageDraw.Draw(page)
    draw.text((20, 13), "Street access     /     San Marcos  •  2024 NAIP", font=font(32), fill="#f0dfac")
    draw.text(
        (20, 64),
        "Orange and teal mark the two 3.2 m approach lanes. Blue shows infill outside existing pavement.",
        font=font(23),
        fill="white",
    )
    for i, (name, im) in enumerate(pages):
        x = i % 3 * 600
        y = i // 3 * 548 + 110
        page.paste(im, (x + 20, y + 41))
        draw.text((x + 20, y), name, font=font(22), fill="#eddcbd")
    page.save(output / "approaches.jpg", quality=95)
    page.thumbnail((1100, 1080))
    page.save(output / "approaches-review.jpg", quality=91)


paths()
board("shops", "I-35   /   Ordering windows and interiors", ["S02", "S03", "S04", "S05", "I05"])
board("access", "Street access and fuel islands", ["R09", "R15", "S06"])
board("context", "Route checks   /   Arba, stadium and Spring Lake bank", ["S01", "S07", "S08"])
board("springs", "Spring Lake   /   Three fixed underwater views", ["B01", "B02", "B03"])
