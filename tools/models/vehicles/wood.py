"""Packs the plank scan into one texture: red brightness, green and blue the surface tilt. wood.py <folder> <out.jpg>"""
import sys
import numpy as np
from PIL import Image
folder, out = sys.argv[1:]
load = lambda n: np.asarray(Image.open(f'{folder}/rough_wood_{n}.jpg').convert('RGB'), float)
c, n = load('diff').mean(2), load('nor_gl')
lo, hi = np.percentile(c, (1, 99))
Image.fromarray(np.dstack([np.clip((c - lo) / (hi - lo), 0, 1) * 255, n[..., 0], n[..., 1]]).astype('uint8')).save(out, quality=90, subsampling=0)
