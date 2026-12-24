"""Finds every tree crown in the lidar canopy: how high, how wide, and which way it leans from its trunk.
canopy.py GEO_DIR RAW_DIR SURVEY_DIR   Writes SURVEY_DIR/crowns.npy: trunk x, z, height, radius, crown offset x, z, evergreen, share of the crown over paving."""
import json, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from skimage.feature import peak_local_max
from skimage.segmentation import watershed

GEO, RAW, OUT = map(Path, sys.argv[1:4]); X0, Z0 = -2250, -1440
ground, top = np.load(RAW / 'ground.npy'), np.load(RAW / 'canopy.npy'); H, W = top.shape
high = top - nd.zoom(ground, (H / ground.shape[0], W / ground.shape[1]), order=1)[:H, :W]
high[(top <= 0) | (high < 1.2) | (high > 32)] = 0
# Fill pinholes between laser returns, but not real gaps.
full = nd.median_filter(nd.maximum_filter(high, 2), 3); smooth = nd.gaussian_filter(full, 1.1); mask = nd.binary_opening(full > 2.2, iterations=1)
np.save(OUT / 'canopy.npy', np.round(full * 8).clip(0, 255).astype(np.uint8))

survey = json.loads((GEO / 'trees.json').read_text()); t = np.array([(q['x'], q['z'], q['evergreen']) for q in survey], np.float64)
ti, tj = np.clip((t[:, 1] - Z0).astype(int), 0, H - 1), np.clip((t[:, 0] - X0).astype(int), 0, W - 1)
marks = np.zeros((H, W), np.int32); marks[ti, tj] = np.arange(1, len(t) + 1)
# Broad crowns the survey counted as one, and trees it missed: more tops, but only well away from the known ones.
far = nd.distance_transform_edt(marks == 0); peaks = peak_local_max(np.where(mask & (far > 7.5), smooth, 0), min_distance=6, threshold_abs=2.6, exclude_border=False)
extra = np.arange(len(peaks)) + len(t) + 1; marks[peaks[:, 0], peaks[:, 1]] = extra
label = watershed(-smooth, marks, mask=mask); n = len(t) + len(peaks); ids = np.arange(1, n + 1)
area = np.bincount(label.ravel(), minlength=n + 1)[1:].astype(float); jj, ii = np.meshgrid(np.arange(W), np.arange(H)); flat = label.ravel()
cx = np.bincount(flat, jj.ravel(), n + 1)[1:] / np.maximum(area, 1) + X0 + 0.5; cz = np.bincount(flat, ii.ravel(), n + 1)[1:] / np.maximum(area, 1) + Z0 + 0.5; height = nd.maximum(full, label, ids)
ever = np.concatenate([t[:, 2], np.full(len(peaks), np.nan)]); near = nd.distance_transform_edt(np.isin(marks, np.arange(len(t) + 1)[1:]) == 0, return_indices=True)[1]
k = len(t); ever[k:] = t[marks[near[0][peaks[:, 0], peaks[:, 1]], near[1][peaks[:, 0], peaks[:, 1]]] - 1, 2]  # like its nearest surveyed neighbour
radius = np.sqrt(area / np.pi) * 1.10  # crowns meet and overlap a little
poles = ((radius < 1.7) & (height > 9)); keep = (area >= 5) & ~poles

surface = np.fromfile(OUT / 'surface.bin', np.uint8).reshape(3060, 6240); surface = np.pad(surface, ((0, H - 3060), (0, W - 6240)), 'edge')
soft = np.isin(surface, (0, 1, 2, 3, 4, 5, 6)); paved = np.isin(surface, (8, 9, 10, 11, 16)); house = np.zeros_like(soft)
from PIL import Image, ImageDraw
im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
# Torn down since the survey: the city's own list of corrections.
GONE = set(json.loads((Path(__file__).parents[2] / 'city/buildings/overrides.json').read_text())['remove'])
for b in json.loads((GEO / 'buildings.json').read_text()):
    if not b['underground'] and b['id'] not in GONE and len(b['footprint'][0]) > 2: d.polygon([(x - X0, z - Z0) for x, z in b['footprint'][0]], fill=1, outline=1)
house = np.asarray(im) > 0; room = nd.binary_erosion(soft & ~house, iterations=1) | (soft & ~house & ~nd.binary_dilation(house | (surface == 8)))
dist, idx = nd.distance_transform_edt(~room, return_indices=True)
rng = np.random.default_rng(7); u = np.clip((cz - Z0).astype(int), 0, H - 1), np.clip((cx - X0).astype(int), 0, W - 1)
x, z = cx + rng.uniform(-0.4, 0.4, n), cz + rng.uniform(-0.4, 0.4, n); hit = dist[u] > 0
x[hit], z[hit] = idx[1][u][hit] + X0 + rng.uniform(0.3, 0.7, hit.sum()), idx[0][u][hit] + Z0 + rng.uniform(0.3, 0.7, hit.sum())
# A trunk may stand at the edge of its crown, no further. Otherwise it is a tree in a hole in the paving, or no tree.
far = np.hypot(cx - x, cz - z); alone = far > radius * 0.95 + 1.0; brick = np.isin(surface[u], (9, 10)) & ~house[u]
x[alone], z[alone] = cx[alone], cz[alone]; keep &= ~alone | brick
offset = np.stack([cx - x, cz - z], 1); offset[alone] = 0
over = np.bincount(flat, paved.ravel(), n + 1)[1:] / np.maximum(area, 1)
out = np.stack([x, z, height, radius, offset[:, 0], offset[:, 1], ever, over], 1)[keep]; out = out[np.argsort(-out[:, 2])]
# Two trunks on one spot: keep the taller.
from scipy.spatial import cKDTree
gone = np.zeros(len(out), bool)
for p, q in sorted(cKDTree(out[:, :2]).query_pairs(1.3)): gone[max(p, q)] = True
out = out[~gone]; np.save(OUT / 'crowns.npy', out.astype(np.float32))
print(json.dumps({'surveyed': k, 'added tops': len(peaks), 'crowns': len(out), 'poles': int(poles.sum()), 'canopy share': round(float(mask.mean()), 3), 'radius 10/50/90': np.percentile(out[:, 3], [10, 50, 90]).round(1).tolist(), 'offset 50/90': np.percentile(np.hypot(out[:, 4], out[:, 5]), [50, 90]).round(1).tolist(), 'height 50/90': np.percentile(out[:, 2], [50, 90]).round(1).tolist()}))
