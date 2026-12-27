"""contact.py out.jpg picture ...   several pictures of view.py on one sheet, two in a row."""
import sys
from PIL import Image
ims = [Image.open(p) for p in sys.argv[2:]]
s = Image.new('RGB', (2200, 640 * ((len(ims) + 1) // 2)))
for i, m in enumerate(ims):
    s.paste(m, (i % 2 * 1100, i // 2 * 640))
s.resize((s.width * 4 // 5, s.height * 4 // 5)).save(sys.argv[1], quality=88)
