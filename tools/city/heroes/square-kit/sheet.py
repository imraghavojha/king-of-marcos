"""Puts pictures side by side: sheet.py out.jpg columns width a.png b.png ..."""
import sys
from PIL import Image
out, cols, width = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); im = [Image.open(p).convert("RGB") for p in sys.argv[4:]]
im = [i.resize((width, round(i.height * width / i.width)), Image.LANCZOS) for i in im]; rows = [im[k:k + cols] for k in range(0, len(im), cols)]
sheet = Image.new("RGB", (cols * width, sum(max(i.height for i in r) for r in rows))); y = 0
for r in rows:
    for k, i in enumerate(r): sheet.paste(i, (k * width, y))
    y += max(i.height for i in r)
sheet.save(out, quality=88)
