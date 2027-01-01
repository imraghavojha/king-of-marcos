"""Decides which plant stands where. Reads data/geo, writes plants, trunk collision and the ground cover map.
place.py GEO_DIR OUT_DIR SURVEY_DIR NAIP_NPY"""
import gzip, json, struct, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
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

roads, land, water, buildings, barriers = read('roads.json')['roads'], read('landuse.json'), read('water.json'), read('buildings.json'), read('barriers.json')
SURVEY = Path(sys.argv[3]); surface = np.fromfile(SURVEY / 'surface.bin', np.uint8).reshape(H, W); canopy = np.load(SURVEY / 'canopy.npy')[:H, :W].astype(np.float32); city = json.loads((SURVEY / 'city.json').read_text())
im, d = canvas(); im_b, db = canvas(); im_w, dw = canvas()
for r in roads:
    if r['tunnel'] or r['class'] in ('footway', 'steps', 'path', 'cycleway', 'rail'): continue
    d.line(pts([(p[0], p[2]) for p in r['points']]), fill=255, width=max(1, round(r['width'] * SS)), joint='curve')
# Torn down since the survey: the city's own list of corrections.
GONE = set(json.loads((Path(__file__).parents[2] / 'city/buildings/overrides.json').read_text())['remove'])
for b in buildings:
    b['underground'] = b['underground'] or b['id'] in GONE
    if not b['underground']: fill(db, b['footprint'])
for p in water['polygons']: fill(dw, p['polygon'])
im_wood, dwd = canvas(); im_turf, dt = canvas(); im_g, dg = canvas()
for l in land:
    if l['kind'] in ('grass', 'garden', 'park', 'recreation_ground', 'golf_course', 'cemetery', 'playground'): fill(dg, l['polygon'])
    if l['kind'] == 'pitch' and l['surface'] in (None, 'grass'): fill(dt, l['polygon'])
    if l['kind'] in ('wood', 'nature_reserve'): fill(dwd, l['polygon'])
road, house, wet = cover(im), cover(im_b), cover(im_w); wet = np.maximum(wet, (surface == 14) * 255).astype(np.uint8)
lawn, turf, wood = cover(im_g) > 127, cover(im_turf) > 127, cover(im_wood) > 127
near_water, near_house, near_road = (nd_.astype(np.float32) for nd_ in (ndimage.distance_transform_edt(wet < 128), ndimage.distance_transform_edt(house < 128), ndimage.distance_transform_edt(road < 100)))
paving = np.isin(surface, (8, 9, 10, 16)); at = lambda grid, x, z: grid[np.clip((np.asarray(z) - Z0).astype(int), 0, H - 1), np.clip((np.asarray(x) - X0).astype(int), 0, W - 1)]
solid = paving | (house > 60) | (road > 60); blocked = solid | (wet > 127)

# Crowns come from the lidar (canopy.py), each with the way it leans out from its trunk.
a = np.load(SURVEY / 'crowns.npy').astype(np.float64); count_in = len(a); x, z, h, cr, ox, oz, ev, over = a.T; ev = ev > 0.5; n = len(a); y = ground(x, z)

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
sy = np.clip(h / size[variant, 0], 0.42, 1.7); wide = cr / size[variant, 1]; bare = np.isin(species.astype(str), ['pecan', 'elm', 'redoak', 'cypress', 'crepe', 'sabal'])
# Wide old crowns stay wide. Bare trees are stretched less, because their twigs show it.
sx = np.where(bare, np.clip(wide, sy * 0.72, sy * np.where(species.astype(str) == 'cypress', 1.2, 1.5)), np.clip(wide, sy * 0.62, sy * 2.0)); rot = rng.random(n) * 6.28318
# How far the crown is pushed sideways at height y is about lean * y * y / (y + 3); drawn is nothing up to the head of a man and the same from six metres on (leanAt in materials.ts), so trunks stay where they are.
mid = 0.6 * h; reach = np.maximum(mid * mid / (mid + 3), 0.8); lean = np.stack([ox, oz], 1) / reach[:, None]; most = np.select([np.isin(species.astype(str), ['cypress', 'juniper', 'sabal']), bare], [0.06, 0.24], 0.44); lean /= np.maximum(np.hypot(*lean.T) / most, 1)[:, None]  # only oaks lean far
rows = [np.stack([x, y, z, rot, sx, sy, rng.random(n), variant, lean[:, 0], lean[:, 1], np.zeros(n)], 1)]

# Undergrowth and garden plants.
def scatter(prob, names, scale):
    p = np.where(blocked, 0, prob); m = rng.random(p.shape) < p; j, i = np.nonzero(m); k = len(i)
    px, pz = i + X0 + rng.random(k), j + Z0 + rng.random(k); v = np.array(sum([BY[q] for q in names], []))[rng.integers(0, sum(len(BY[q]) for q in names), k)]
    s = rng.uniform(*scale, k); rows.append(np.stack([px, ground(px, pz), pz, rng.random(k) * 6.28318, s, s * rng.uniform(0.85, 1.15, k), rng.random(k), v, np.zeros(k), np.zeros(k), np.zeros(k)], 1)); return k
up2 = lambda g: np.repeat(np.repeat(g, 8, 0), 8, 1)[:H, :W]; clump = up2(patch)
wildmap = ((closed > 0.5) & (near_house > 12) & ~turf & (~lawn | wood)) | wood; edge = np.exp(-((closed - 0.45) / 0.15) ** 2) * (near_house > 8) * ~lawn * ~turf
yfull = np.asarray(Image.fromarray(Y.astype(np.float32)).resize((W, H), Image.BILINEAR)); high = yfull > float(ground(540.0, -330.0)) + 14
bank = (near_water > 0) & (near_water < 5); bed = (near_house > 0.8) & (near_house < 3.2) & (near_road > 1)
und = {
    'shrub': scatter(0.022 * wildmap * np.clip(0.6 + 0.6 * clump, 0.1, 2) + 0.012 * edge, ['shrub'], (0.7, 1.35)),
    'thicket': scatter(0.026 * wildmap * np.clip(0.7 - 0.5 * clump, 0.1, 2) + 0.012 * edge, ['thicket'], (0.7, 1.4)),
    'pear': scatter(0.0030 * edge * high + 0.0012 * wildmap * high, ['pear'], (0.7, 1.4)), 'yucca': scatter(0.0009 * edge * high, ['yucca'], (0.8, 1.25)),
    'bunch': scatter(0.030 * edge * (closed < 0.45) + 0.05 * bank, ['bunchgrass'], (0.7, 1.4)),
    'cane': scatter(0.10 * bank * (clump > 0.55) + 0.02 * ((near_water < 9) & (clump > 1.0)) * (near_water > 0), ['cane'], (0.75, 1.25)),
}
c = np.where((species == 'cypress') & (nw < 8))[0]; kx, kz = x[c] + rng.normal(0, 1.4, len(c)), z[c] + rng.normal(0, 1.4, len(c)); ok = ~at(solid, kx, kz); c, kx, kz = c[ok], kx[ok], kz[ok]; und['knees'] = len(c); o = np.zeros(len(c))
rows.append(np.stack([kx, ground(kx, kz), kz, rng.random(len(c)) * 6.28, o + 1, rng.uniform(0.6, 1.3, len(c)), rng.random(len(c)), o + BY['knees'][0], o, o, o], 1))

# Lots, gardens and the lowest layer.
from yards import Yards
naip = np.load(sys.argv[4], mmap_mode='r'); v_, u_ = np.minimum((np.arange(H) / 0.6).astype(int), naip.shape[1] - 1), np.minimum((np.arange(W) / 0.6).astype(int), naip.shape[2] - 1); red, infra = (np.asarray(naip[k])[v_[:, None], u_].astype(np.float32) for k in (0, 3))
def current(px, pz):  # the same bend the water shader uses at Sewell; elsewhere the river runs roughly south-east
    if 360 < px < 512 and 20 < pz < 195: g = 0.13 - 1.29 * max(0, min(1, (pz - 103) / 26, (161 - pz) / 20)); return np.sin(g), np.cos(g)
    return 0.55, 0.83
yard = Yards(W, H, X0, Z0, BY, rng, surface, canopy, buildings, roads, water, city, barriers, (red, infra), yfull); extra_fences = json.loads((SURVEY / 'fences.json').read_text()) if (SURVEY / 'fences.json').exists() else []
for step in (yard.gardens, yard.margins, lambda: yard.fences([(q['points'], q['kind']) for q in extra_fences]), yard.kerbs, yard.soils, yard.cracks, yard.roof_leaves, lambda: yard.banks(current)): step()
# The round pansy bed on Old Main's west plaza: a plant on each of the 230 spots the plaza model marks.
for i in range(230):
    t, r = i * 2.39996, 4.1 * np.sqrt(i / 230); u, w = r * np.cos(t), r * np.sin(t); cy, sn = np.cos(0.1309), np.sin(0.1309); yard.put('pansy', -53.0 + u * cy - w * sn, -6.0 - u * sn - w * cy, (1.45, 1.7), flag=4, pick=0 if (i * 7) % 9 % 4 in (0, 1, 2) else 1)
low, roofs = yard.table(); base = sum(len(q) for q in rows); rows.append(low); und['yards'] = len(low); names_ = [v['name'] for v in plants]
und['by kind'] = {names_[k]: int(c) for k, c in zip(*np.unique(low[:, 7].astype(int), return_counts=True))}

everything = np.concatenate(rows); trees = n; tag = np.full((len(everything), 2), -1.0)
for k, b, p in roofs: tag[base + k] = b, p
everything = np.concatenate([everything, tag], 1).astype('<f4')
# Sort by 32 m cell inside each group so nearby plants sit together in memory.
key = lambda r: ((r[:, 2] - Z0) // 32).astype(int) * 1000 + ((r[:, 0] - X0) // 32).astype(int)
everything = np.concatenate([everything[:trees][np.argsort(key(everything[:trees]), kind='stable')], everything[trees:][np.argsort(key(everything[trees:]), kind='stable')]])
np.save(SURVEY / 'plants.npy', everything); (SURVEY / 'plants.json').write_text(json.dumps({'trees': trees}))  # settle.mjs turns this into instances.bin
everything.tofile(SURVEY / 'plants.f32')

# Trunks for the simulation: upright cylinders. See trunks.ts.
# As thick as the bark is drawn, see barkOf() in trunks.mjs.
trunk = np.array([v['trunk'] for v in plants])[everything[:trees, 7].astype(int)] * np.minimum(everything[:trees, 4], np.sqrt(everything[:trees, 4] * everything[:trees, 5]))
hard = {'liveoak': 1.35, 'juniper': 0.8, 'cypress': 1.0, 'pecan': 1.1, 'elm': 1.1, 'redoak': 1.1, 'crepe': 0.6, 'sabal': 0.7}
strength = np.array([hard.get(v['name'], 1) for v in plants])[everything[:trees, 7].astype(int)]
t = everything[:trees]; col = np.stack([t[:, 0], t[:, 1], t[:, 2], trunk, t[:, 5] * size[t[:, 7].astype(int), 0], strength], 1).astype('<f4')
(OUT / 'trunks.bin').write_bytes(struct.pack('<4I', 0x54474556, trees, 6, 0) + col.tobytes())

# Ground cover: 5 bits of density, 3 bits of kind. 1 lawn, 2 rough grass, 3 leaf litter under trees, 4 lush river bank, 5 mown sports turf.
# A second layer says how each square metre is kept: 2 bits of height (0 worn bare, 1 mown, 2 long, 3 never mown), 3 bits of green, 3 bits of tone.
kind = np.full((H, W), 2, np.uint8); kept = (yard.lot > 0) | lawn | yard.campus | (near_house < 24); kind[kept] = 1; kind[(yard.mowmap == 3) & (yard.lot > 0)] = 2; under = canopy > 20
kind[(under & (closed > 0.55) & ~lawn & (yard.lot == 0) & (near_house > 7)) | (wood & under)] = 3; kind[(near_water < 4) & (near_water > 0)] = 4; kind[turf] = 5
soil = np.isin(surface, (3, 4, 6)); dens_g = np.where(yard.soft & (house < 60), 1.0, 0.0) * np.where(soil, 0.35, 1) * np.where(yard.mowmap == 0, 0.16, 1) * np.clip(0.84 + 0.16 * clump, 0.45, 1); dens_g = np.where(kind == 3, dens_g * 0.8, dens_g)
packed = (np.round(dens_g * 31).astype(np.uint8) << 3) | np.where(dens_g > 0, kind, 0).astype(np.uint8)
(OUT / 'cover.bin').write_bytes(gzip.compress(struct.pack('<4I', 0x43474556, W, H, 2) + struct.pack('<2f', X0, Z0) + packed.tobytes() + yard.yard.tobytes(), 6))

on_road = int((at(road, x, z) > 100).sum()); in_house = int((at(house, x, z) > 100).sum())
report = {'crowns': count_in, 'trees': trees, 'trunks on roads': on_road, 'trunks in buildings': in_house, 'species': {s: int((species == s).sum()) for s in np.unique(species.astype(str))}, 'undergrowth': und, 'total': len(everything)}
(OUT / 'placement.json').write_text(json.dumps(report, indent=1)); print(json.dumps(report))
