"""Decides which plant stands where. Reads data/geo, writes plants, trunk collision and the ground cover map.
place.py GEO_DIR OUT_DIR [CHECK_IMAGE]"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree

GEO, OUT = Path(sys.argv[1]), Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
read = lambda n: json.loads((GEO / n).read_text())
rng = np.random.default_rng(1836)
frame = read('frame.json'); X0, Z0, X1, Z1 = frame['bounds']; W, H = int(X1 - X0), int(Z1 - Z0)
plants = json.loads((OUT / 'plants.json').read_text())['variants']; BY = {}
for i, v in enumerate(plants): BY.setdefault(v['name'], []).append(i)

SS = 2
def canvas(): im = Image.new('L', (W * SS, H * SS)); return im, ImageDraw.Draw(im)
def pts(r): return [((x - X0) * SS, (z - Z0) * SS) for x, z in r]
def fill(d, poly, v=255):
    if len(poly[0]) > 2: d.polygon(pts(poly[0]), fill=v)
    for hole in poly[1:]:
        if len(hole) > 2: d.polygon(pts(hole), fill=0)
def cover(im): return np.asarray(im.resize((W, H), Image.BOX), np.uint8)

def terrain():
    t = read('terrain.json'); return np.fromfile(GEO / t['file'], '<i2').reshape(t['height'], t['width']) * t['scale'], t
Y, T = terrain()
def ground(x, z):
    u, v = np.clip((np.asarray(x) - T['x']) / T['step'], 0, T['width'] - 1.001), np.clip((np.asarray(z) - T['z']) / T['step'], 0, T['height'] - 1.001)
    i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    return (Y[j, i] * (1 - a) + Y[j, i + 1] * a) * (1 - b) + (Y[j + 1, i] * (1 - a) + Y[j + 1, i + 1] * a) * b

roads, land, water, buildings = read('roads.json'), read('landuse.json'), read('water.json'), read('buildings.json')
# Paved surfaces, buildings and water. Trees and grass both stay off these.
im, d = canvas(); im_b, db = canvas(); im_w, dw = canvas(); im_deck, dd = canvas()
for r in roads['roads']:
    if r['tunnel']: continue
    walk = {'both': 3.4, 'left': 1.8, 'right': 1.8}.get(r['sidewalk'], 0.0); w = r['width'] + 0.5 + walk
    line = pts([(p[0], p[2]) for p in r['points']])
    if len(line) < 2: continue
    for q in ([d, dd] if r['bridge'] else [d]):
        q.line(line, fill=255, width=max(1, round(w * SS)), joint='curve')
        for x, y in line: k = w * SS / 2; q.ellipse([x - k, y - k, x + k, y + k], fill=255)
im_p, dp = canvas()
for l in land:
    if l['kind'] in ('parking', 'parking_space', 'swimming_pool', 'plaza', 'bleachers', 'fountain', 'bicycle_parking', 'construction') or l['surface'] in ('paved', 'asphalt', 'concrete', 'artificial_turf', 'sand'): fill(dp, l['polygon'])
for b in buildings:
    if not b['underground']: fill(db, b['footprint'])
for p in water['polygons']: fill(dw, p['polygon'])
for l in water['lines']:
    if l['kind'] in ('stream', 'river', 'canal'): dw.line(pts([(p[0], p[2]) for p in l['points']]), fill=255, width=max(2, round(min(l['width'], 14) * SS)))
im_g, dg = canvas(); im_wood, dwd = canvas(); im_turf, dt = canvas(); im_park, dpk = canvas()
for l in land:
    if l['kind'] in ('grass', 'garden', 'park', 'recreation_ground', 'golf_course', 'cemetery', 'playground'): fill(dg, l['polygon'])
    if l['kind'] == 'pitch' and l['surface'] in (None, 'grass'): fill(dt, l['polygon'])
    if l['kind'] in ('wood', 'nature_reserve'): fill(dwd, l['polygon'])
road, deck, paved, house, wet = cover(im), cover(im_deck), cover(im_p), cover(im_b), cover(im_w)
lawn, turf, wood = cover(im_g) > 127, cover(im_turf) > 127, cover(im_wood) > 127
river = np.zeros_like(wet)
near_water = ndimage.distance_transform_edt(wet < 128).astype(np.float32)
near_house = ndimage.distance_transform_edt(house < 128).astype(np.float32)
near_road = ndimage.distance_transform_edt(road < 100).astype(np.float32)

# Aerial photo at 1 m, to tell driveways and yards apart.
o = read('ortho/index.json'); photo = np.zeros((o['height'], o['width'], 3), np.uint8)
for c in range(o['columns']):
    for r in range(o['rows']):
        t = np.asarray(Image.open(GEO / 'ortho' / o['pattern'].format(column=c, row=r)).convert('RGB')); photo[r * o['tileSize']:r * o['tileSize'] + t.shape[0], c * o['tileSize']:c * o['tileSize'] + t.shape[1]] = t
photo = np.asarray(Image.fromarray(photo).resize((W, H), Image.BOX), np.float32) / 255
R, G, B = photo[..., 0], photo[..., 1], photo[..., 2]; hi, lo = photo.max(-1), photo.min(-1); sat = (hi - lo) / (hi + 0.02)
greyness = np.clip((0.13 - sat) / 0.05, 0, 1) * np.clip((hi - 0.42) / 0.1, 0, 1)  # bright and colourless: concrete, roofs, gravel
greyness = ndimage.gaussian_filter(np.maximum(greyness, np.clip((hi - 0.8) / 0.08, 0, 1)), 0.7)

at = lambda grid, x, z: grid[np.clip((np.asarray(z) - Z0).astype(int), 0, H - 1), np.clip((np.asarray(x) - X0).astype(int), 0, W - 1)]
solid = np.maximum.reduce([road, house]) > 60
tr = read('trees.json'); a = np.array([(t['x'], t['z'], t['height'], t['radius'], t['evergreen']) for t in tr], np.float64); count_in = len(a)
pole = (a[:, 3] < 1.6) & (a[:, 2] > 9); a = a[~pole]  # thin tall lidar peaks are poles, masts and signs

# Lidar gives the highest leaf, not the trunk. Where that lands on a road or roof, find the nearest open ground inside the crown.
blocked = ndimage.binary_dilation(solid, iterations=1) | (wet > 127)
dist, idx = ndimage.distance_transform_edt(blocked, return_indices=True)
i, j = np.clip((a[:, 1] - Z0).astype(int), 0, H - 1), np.clip((a[:, 0] - X0).astype(int), 0, W - 1); move = dist[i, j]; hit = move > 0
allowed = np.minimum(a[:, 3] * 0.85 + 0.8, 6.5); drop = move > allowed
a[hit, 0], a[hit, 1] = idx[1][i, j][hit] + X0 + 0.5, idx[0][i, j][hit] + Z0 + 0.5
a[~hit, 0] += rng.uniform(0, 1, (~hit).sum()); a[~hit, 1] += rng.uniform(0, 1, (~hit).sum())
moved, dropped = int((hit & ~drop).sum()), int(drop.sum()); a = a[~drop]
order = np.argsort(-a[:, 2]); a = a[order]; tree = cKDTree(a[:, :2]); gone = np.zeros(len(a), bool)  # two trunks pushed to one spot: keep the taller
for p, q in sorted(tree.query_pairs(1.5)): gone[max(p, q)] = True
a = a[~gone]; x, z, h, cr, ev = a.T; ev = ev > 0.5; n = len(a); y = ground(x, z)

# Species. A guess from place and size: the survey only says how tall, how wide and whether leaves were on in winter.
dens = np.zeros((H, W), np.float32); np.add.at(dens, ((z - Z0).astype(int).clip(0, H - 1), (x - X0).astype(int).clip(0, W - 1)), np.pi * cr ** 2); dens = ndimage.gaussian_filter(dens, 14)
closed = np.clip(dens / 0.9, 0, 1)  # share of ground under crowns
nw, nh, nr, cl = at(near_water, x, z), at(near_house, x, z), at(near_road, x, z), at(closed, x, z)
gz, gx = np.gradient(ndimage.gaussian_filter(Y, 3), 2); slope = np.hypot(gx, gz); sl = slope[np.clip(((z - Z0) / 2).astype(int), 0, Y.shape[0] - 1), np.clip(((x - X0) / 2).astype(int), 0, Y.shape[1] - 1)]
wild = (cl > 0.55) & (nh > 14) | at(wood, x, z); upland = y > ground(np.full(n, 540.0), np.full(n, -330.0)) + 14
patch = ndimage.gaussian_filter(rng.standard_normal((H // 8 + 1, W // 8 + 1)), 4); patch /= patch.std(); pa = patch[((z - Z0) / 8).astype(int).clip(0, H // 8), ((x - X0) / 8).astype(int).clip(0, W // 8)]
u = rng.random(n); species = np.empty(n, object); species[:] = 'liveoak'
species[ev & wild & (u < np.clip(0.42 + 0.22 * pa + 0.2 * (sl > 0.12), 0.08, 0.85)) & (h < 11.5)] = 'juniper'
species[ev & ~wild & (u < 0.10) & (h < 9)] = 'juniper'
# Half of the tall "evergreens" on low ground are deciduous trees full of vines and ball moss.
species[ev & (h > 14.5)] = 'pecan'; species[ev & wild & (species == 'liveoak') & (u > 0.72)] = 'elm'
dec = ~ev; species[dec] = 'elm'; species[dec & (h > 12.5)] = 'pecan'; species[dec & upland & (h > 5.5) & (u < 0.38)] = 'redoak'; species[dec & ~wild & (nh < 45) & (h > 5.5) & (h < 13) & (u < 0.30)] = 'redoak'
species[dec & (h < 5.6) & ~wild & ((nh < 25) | (nr < 8)) & (u < 0.55)] = 'crepe'
species[(nw < 13) & (nw > 0) & (h > 9.5) & (u < 0.80)] = 'cypress'; species[(nw < 26) & (nw >= 13) & (h > 15) & (u < 0.35)] = 'cypress'
species[~wild & (nh < 30) & (h > 3.5) & (h < 9.5) & (u > 0.988)] = 'sabal'

variant = np.zeros(n, np.uint8); size = np.array([(v['height'], v['radius']) for v in plants])
for s in np.unique(species.astype(str)):
    m = np.where(species == s)[0]; opts = np.array(BY[s]); ratio = np.log(h[m] / cr[m]); vr = np.log(size[opts, 0] / size[opts, 1])
    cost = np.abs(np.log(h[m])[:, None] - np.log(size[opts, 0])) * 1.2 + np.abs(ratio[:, None] - vr) * 0.6 + rng.random((len(m), len(opts))) * 0.55; variant[m] = opts[cost.argmin(1)]
sy = np.clip(h / size[variant, 0], 0.45, 1.6); sx = np.clip(cr / size[variant, 1], sy * 0.68, sy * 1.35)
bare = np.isin(species.astype(str), ['pecan', 'elm', 'redoak', 'cypress', 'crepe']); sx = np.where(bare, np.clip(sx, sy * 0.8, sy * 1.3), sx)
rot = rng.random(n) * 6.28318
rows = [np.stack([x, y, z, rot, sx, sy, rng.random(n), variant], 1)]

# Undergrowth and garden plants.
def scatter(prob, names, scale, water_ok=False, step=1.0):
    p = np.where((blocked | (paved > 60) | (greyness > 0.5)) & (True if not water_ok else (solid | (paved > 60))), 0, prob); m = rng.random(p.shape) < p; j, i = np.nonzero(m); k = len(i)
    px, pz = i + X0 + rng.random(k), j + Z0 + rng.random(k); v = np.array(sum([BY[q] for q in names], []))[rng.integers(0, sum(len(BY[q]) for q in names), k)]
    s = rng.uniform(*scale, k); rows.append(np.stack([px, ground(px, pz), pz, rng.random(k) * 6.28318, s, s * rng.uniform(0.85, 1.15, k), rng.random(k), v], 1)); return k
up2 = lambda g: np.repeat(np.repeat(g, 8, 0), 8, 1)[:H, :W]; clump = up2(patch)
wildmap = ((closed > 0.5) & (near_house > 12) & ~turf & (~lawn | wood)) | wood; edge = np.exp(-((closed - 0.45) / 0.15) ** 2) * (near_house > 8) * ~lawn * ~turf
yfull = np.asarray(Image.fromarray(Y.astype(np.float32)).resize((W, H), Image.BILINEAR)); high = yfull > float(ground(540.0, -330.0)) + 14
bank = (near_water > 0) & (near_water < 5); bed = (near_house > 0.8) & (near_house < 3.2) & (near_road > 1)
und = {
    'shrub': scatter(0.022 * wildmap * np.clip(0.6 + 0.6 * clump, 0.1, 2) + 0.012 * edge + 0.035 * bed * np.clip(clump, 0, 1.5), ['shrub'], (0.7, 1.35)),
    'thicket': scatter(0.026 * wildmap * np.clip(0.7 - 0.5 * clump, 0.1, 2) + 0.012 * edge, ['thicket'], (0.7, 1.4)),
    'pear': scatter(0.0030 * edge * high + 0.0012 * wildmap * high + 0.0004 * bed, ['pear'], (0.7, 1.4)),
    'agave': scatter(0.0022 * bed, ['agave'], (0.7, 1.15)), 'yucca': scatter(0.0045 * bed + 0.0009 * edge * high, ['yucca'], (0.8, 1.25)),
    'bunch': scatter(0.018 * bed * np.clip(clump, 0, 1) + 0.030 * edge * (closed < 0.45) + 0.05 * bank, ['bunchgrass'], (0.7, 1.4)),
    'cane': scatter(0.10 * bank * (clump > 0.55) + 0.02 * ((near_water < 9) & (clump > 1.0)) * (near_water > 0), ['cane'], (0.75, 1.25)),
}
c = np.where((species == 'cypress') & (nw < 8))[0]; kx, kz = x[c] + rng.normal(0, 1.4, len(c)), z[c] + rng.normal(0, 1.4, len(c)); ok = ~at(solid, kx, kz); c, kx, kz = c[ok], kx[ok], kz[ok]; und['knees'] = len(c)
rows.append(np.stack([kx, ground(kx, kz), kz, rng.random(len(c)) * 6.28, np.full(len(c), 1.0), rng.uniform(0.6, 1.3, len(c)), rng.random(len(c)), np.full(len(c), BY['knees'][0])], 1))

everything = np.concatenate(rows).astype('<f4'); trees = n
# Sort by 32 m cell inside each group so nearby plants sit together in memory.
key = lambda r: ((r[:, 2] - Z0) // 32).astype(int) * 1000 + ((r[:, 0] - X0) // 32).astype(int)
everything = np.concatenate([everything[:trees][np.argsort(key(everything[:trees]), kind='stable')], everything[trees:][np.argsort(key(everything[trees:]), kind='stable')]])
(OUT / 'instances.bin').write_bytes(gzip.compress(struct.pack('<4I', 0x50474556, len(everything), trees, 8) + everything.tobytes(), 6))

# Trunks for the simulation: upright cylinders. See trunks.ts.
trunk = np.array([v['trunk'] for v in plants])[everything[:trees, 7].astype(int)] * everything[:trees, 4]
hard = {'liveoak': 1.35, 'juniper': 0.8, 'cypress': 1.0, 'pecan': 1.1, 'elm': 1.1, 'redoak': 1.1, 'crepe': 0.6, 'sabal': 0.7}
strength = np.array([hard.get(v['name'], 1) for v in plants])[everything[:trees, 7].astype(int)]
t = everything[:trees]; col = np.stack([t[:, 0], t[:, 1], t[:, 2], trunk, t[:, 5] * size[t[:, 7].astype(int), 0], strength], 1).astype('<f4')
(OUT / 'trunks.bin').write_bytes(struct.pack('<4I', 0x54474556, trees, 6, 0) + col.tobytes())

# Ground cover: 5 bits of density, 3 bits of kind. 1 lawn, 2 rough grass, 3 leaf litter under trees, 4 lush river bank, 5 mown sports turf.
kind = np.full((H, W), 2, np.uint8); yard = near_house < 30; kind[yard | lawn] = 1; kind[(closed > 0.62) & ~lawn & (near_house > 7)] = 3; kind[wood & (closed > 0.4)] = 3
kind[(near_water < 4) & (near_water > 0)] = 4; kind[turf] = 5
free = 1 - np.maximum.reduce([road, house, wet, paved]).astype(np.float32) / 255
dens_g = free * (1 - np.where(closed > 0.5, 0, greyness)) * np.clip(0.82 + 0.16 * clump, 0.4, 1); dens_g = np.where(kind == 3, dens_g * 0.8, dens_g); dens_g[dens_g < 0.12] = 0
packed = (np.round(dens_g * 31).astype(np.uint8) << 3) | np.where(dens_g > 0, kind, 0).astype(np.uint8)
(OUT / 'cover.bin').write_bytes(gzip.compress(struct.pack('<4I', 0x43474556, W, H, 1) + struct.pack('<2f', X0, Z0) + packed.tobytes(), 6))

on_road = int((at(road, x, z) > 100).sum()); in_house = int((at(house, x, z) > 100).sum())
report = {'surveyed': count_in, 'poles removed': int(pole.sum()), 'moved off roads and roofs': moved, 'dropped': dropped, 'merged': int(gone.sum()), 'trees': trees, 'trunks on roads': on_road, 'trunks in buildings': in_house,
          'species': {s: int((species == s).sum()) for s in np.unique(species.astype(str))}, 'undergrowth': und, 'total': len(everything)}
(OUT / 'placement.json').write_text(json.dumps(report, indent=1)); print(json.dumps(report))
if len(sys.argv) > 3:
    pic = (photo * 200).astype(np.uint8); tint = np.array([[0, 0, 0], [120, 220, 90], [220, 200, 90], [170, 110, 60], [60, 220, 200], [80, 255, 80]])[np.where(dens_g > 0, kind, 0)]; pic = np.where(tint.any(-1, keepdims=True), pic * 0.65 + tint * 0.35, pic).astype(np.uint8)
    im = Image.fromarray(pic); d = ImageDraw.Draw(im); colour = {'liveoak': '#0f0', 'juniper': '#084', 'cypress': '#f60', 'pecan': '#ccc', 'elm': '#fff', 'redoak': '#f22', 'crepe': '#f0f', 'sabal': '#0ff'}
    for a0, b0, s in zip(x, z, species): d.point((a0 - X0, b0 - Z0), fill=colour[s])
    im.save(sys.argv[3])
