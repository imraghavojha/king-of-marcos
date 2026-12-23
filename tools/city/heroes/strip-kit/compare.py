"""Compare the same views over four revisions. The results stay in private refs."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from sys import argv

root = Path("refs/shots")
places = {
    "restaurant": (
        "strip",
        "i35-aquarena",
        [
            ("sv-innout", "entrance", "Restaurant and lot"),
            ("first:court", "windows", "Road visibility"),
            ("first:court", "court", "Quartermaster’s table"),
            ("first:prep", "cook", "Cooking line"),
            ("first:window", "poultry", "Drive-up hatch"),
            ("first:prep", "wash", "Drying armour"),
        ],
    ),
    "neighbours": (
        "strip",
        "i35-aquarena",
        [
            ("sv-chickfila", "burger", "Burger and car wash"),
            ("sv-under-w", "lane", "Order lane"),
            ("sv-innout", "chicken", "Chicken"),
            ("sv-innout", "coffee", "Coffee and doughnuts"),
            ("sv-overpass-w", "fuel", "Fuel stop"),
            ("sv-under-w", "drive", "Drive-in bays"),
        ],
    ),
    "motels": (
        "strip",
        "i35-aquarena",
        [
            ("sv-motels", "inn", "Street elevation"),
            ("first:inn", "gallery", "Gallery and doors"),
            ("sv-frontage-n", "quarters", "Soldier’s quarters"),
        ],
    ),
    "hotel": (
        "lake",
        "spring-lake",
        [
            ("tpw-10", "hotel", "Former hotel"),
            ("tpw-10", "dock", "Boats and terrace"),
            ("tpw-10", "arcade", "Arcade and glazing"),
            ("ref-11", "gallery", "Spring exhibit"),
        ],
    ),
    "well": (
        "lake",
        "spring-lake",
        [
            ("tpw-16", "well", "Glass well"),
            ("ref-1", "plants", "Grass, sand and bubbles"),
            ("ref-2", "fish", "Fish and turtles"),
            ("ref-5", "bike", "Discarded bicycle"),
            ("first:glass", "glass", "Inverted skyline"),
        ],
    ),
    "river": (
        "sewell",
        "sewell-park",
        [
            ("ref-3", "arch", "Arch from water"),
            ("tour-pano-y300", "plate", "Warning plate"),
            ("tour-pano-y000", "walk", "Bridge approach"),
            ("sv-lawn", "risers", "River steps"),
            ("ref-1", "cribs", "Army crossing"),
        ],
    ),
}


def font(size):
    try:
        return ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


for key, (district, dossier, views) in places.items():
    if argv[1:] and district not in argv[1:]:
        continue
    base = root / district
    rounds = [1, 2, 3, 4, 5] if district in ("lake","sewell") else [1, 2, 3, 4]
    w, h = 548, 382
    page = Image.new("RGB", ((1 + len(rounds)) * w + 36, len(views) * h + 110), "#141a20")
    draw = ImageDraw.Draw(page)
    draw.text((20, 13), key.upper() + "   /   " + dossier.replace("-", " ").upper(), font=font(27), fill="#ebe1be")
    draw.text((20, 59), "Dossier study or earlier build", font=font(19), fill="#aebac1")
    for j, r in enumerate(rounds, 1):
        draw.text((20 + j * w, 59), "Detail pass " + str(r), font=font(19), fill="#aebac1")
    for i, (ref, view, label) in enumerate(views):
        left = (
            base / "v4" / (ref[6:] + ".png")
            if ref.startswith("first:")
            else Path("refs/places") / dossier / "photos" / (ref + ".jpg")
        )
        if not left.exists():
            left = base / "v4" / "approach.png"
        y = 95 + i * h
        draw.text((20, y), label + "   /   " + left.name, font=font(17), fill="#dfab6b")
        for j, f in enumerate([left] + [base / f"detail{r}" / (view + ".png") for r in rounds]):
            im = Image.open(f)
            im.thumbnail((w - 10, h - 48))
            page.paste(im, (18 + j * w + (w - im.width) // 2, y + 31 + (h - 48 - im.height) // 2))
    path = base / "second-pass"
    path.mkdir(exist_ok=True)
    page.save(path / (key + ".jpg"), quality=94)
