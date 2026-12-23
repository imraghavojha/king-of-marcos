"""Local contact sheets. Dossier photos remain under private refs only."""

from PIL import Image, ImageDraw
from pathlib import Path
import sys

for place in sys.argv[2:]:
    path = Path("refs/shots") / place / sys.argv[1]
    d, rows = {
        "strip": (
            "i35-aquarena",
            [
                ("sv-innout", "entrance", "windows"),
                ("sv-frontage-n", "court", "menu"),
                ("v4:prep", "cook", "wash"),
                ("v4:window", "soda", "poultry"),
                ("sv-chickfila", "burger", "lane"),
                ("sv-overpass-w", "chicken", "fuel"),
                ("sv-innout", "coffee", "drive"),
                ("sv-motels", "inn", "gallery"),
                ("sv-frontage-n", "quarters", "ice"),
            ],
        ),
        "lake": (
            "spring-lake",
            [
                ("tpw-10", "hotel", "dock"),
                ("ref-11", "gallery", "arcade"),
                ("tpw-16", "well", "glass"),
                ("ref-1", "bed", "plants"),
                ("ref-2", "fish", "bike"),
                ("sv-hotel", "shore", "walk"),
            ],
        ),
        "sewell": (
            "sewell-park",
            [("ref-3", "arch", "risers"), ("tour-pano-y300", "plate", "walk"), ("ref-1", "cribs", "breach")],
        ),
    }[place]
    if place == "strip" and (path / "carwash.png").exists():
        rows.insert(5, ("sv-under-w", "carwash", "lane"))
    if place == "strip" and (path / "supper.png").exists():
        rows.insert(3, ("v4:court", "supper", "bins"))
    page = Image.new("RGB", (1620, len(rows) * 364), "#131417")
    draw = ImageDraw.Draw(page)
    for i, row in enumerate(rows):
        for j, k in enumerate(row):
            file = Path("refs/places") / d / "photos" / (k + ".jpg") if not j else path / (k + ".png")
            if k.startswith("v4:"):
                file = path.parent / "v4" / (k[3:] + ".png")
            if not file.exists():
                continue
            im = Image.open(file)
            im.thumbnail((536, 334))
            x = j * 540
            y = i * 364
            page.paste(im, (x + 270 - im.width // 2, y + 167 - im.height // 2))
            draw.text(
                (x + 7, y + 337),
                (
                    ("Earlier game build  /  " if k.startswith("v4:") else "Dossier study  /  ")
                    if not j
                    else path.name + "   /   "
                )
                + k,
                fill="#ffffff",
            )
    page.save(path / "comparison.jpg", quality=93)
    page.thumbnail((1070, 2200))
    page.save(path / "review.jpg", quality=91)
