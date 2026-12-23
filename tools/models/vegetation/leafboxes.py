"""Finds each leaf in the CC0 leaf scans so cards.py can map them. Writes leafboxes.json next to the scans."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

raw = Path(sys.argv[1])
STEM = {'022': 'bottom', '013': 'bottom', '001': 'bottom', '030': 'right', '008': 'left'}
out = {}
for name, stem in STEM.items():
    base = raw / f'ls{name}' / f'LeafSet{name}_1K-JPG'
    alpha = np.asarray(Image.open(f'{base}_Opacity.jpg').convert('L')) > 110
    h, w = alpha.shape
    labels, n = ndimage.label(ndimage.binary_opening(alpha, iterations=2))
    boxes = []
    for i, (sy, sx) in enumerate(ndimage.find_objects(labels)):
        bw, bh = sx.stop - sx.start, sy.stop - sy.start
        if min(bw, bh) < 25 or (labels[sy, sx] == i + 1).sum() < 1500: continue
        pad = 4
        boxes.append([max(sx.start - pad, 0) / w, 1 - min(sy.stop + pad, h) / h, min(sx.stop + pad, w) / w, 1 - max(sy.start - pad, 0) / h])
    out[name] = {'stem': stem, 'aspect': w / h, 'boxes': boxes}
    print(name, len(boxes))
(raw / 'leafboxes.json').write_text(json.dumps(out))
