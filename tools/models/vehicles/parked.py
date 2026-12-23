"""Where ordinary cars stand: in painted stalls, along kerbs, abandoned on the road and dragged into barricades.
tools/geo/.venv/bin/python tools/models/vehicles/parked.py   writes assets/built/vehicles/parked.json"""
import json, math, re
from pathlib import Path
import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[3]; geo = root / 'data/geo'
read = lambda n: json.loads((geo / f'{n}.json').read_text())
roads, rng = read('roads'), np.random.default_rng(1911)
# How often each model turns up in the lots of a Texas college town.
MIX = dict(midsize00=13, compact10=12, economy=9, midsize20=9, crossover=10, suv00=8, truck10=9, truck90=6, fullsize90=5, coupe=4, hatch90=4, estate=3, boxcar=3, minivan=4, van=2)
SIZE = dict(midsize00=4.8, compact10=4.6, economy=4.3, midsize20=4.9, crossover=4.6, suv00=4.5, truck10=6.0, truck90=4.8, fullsize90=5.2, coupe=4.8, hatch90=4.0, estate=4.8, boxcar=4.1, minivan=5.1, van=5.5)
names = list(MIX); chance = np.array(list(MIX.values()), float); chance /= chance.sum()
LOOTED, ROOF, SIDE, BURNT, CRASHED = 1, 2, 4, 8, 16

buildings = read('buildings'); buildings = buildings if isinstance(buildings, list) else buildings['buildings']
rings = lambda b: b.get('footprint') or b.get('polygon') or b.get('outline')
def ground(b):
    r = rings(b); r = r[0] if isinstance(r[0][0], (list, tuple)) else r
    return sh.Polygon([(p[0], p[-1]) for p in r]).buffer(0)
houses = sh.STRtree([ground(b) for b in buildings])
trees = read('trees'); trees = trees if isinstance(trees, list) else trees['trees']
trunks = sh.STRtree([sh.Point(t['x'], t['z']) if isinstance(t, dict) else sh.Point(t[0], t[2]) for t in trees])
drives = [r for r in roads['roads'] if re.match('resid|service|tert|second|prim|uncl|trunk|motor', r['class'])]
lines = [sh.LineString([(p[0], p[2]) for p in r['points']]) for r in drives]; web = sh.STRtree(lines)
rails = sh.STRtree([sh.LineString([(p[0], p[2]) for p in r['points']]) for r in roads['roads'] if 'rail' in r['class']])
water = sh.STRtree([sh.Polygon(p['polygon'][0]).buffer(0) for p in read('water').get('polygons', [])])
# Anything a mission names keeps clear ground around it.
spots = [tuple(map(float, m)) for f in (root / 'content/missions').glob('*/*.ts') for m in re.findall(r'\[ *(-?\d[\d.]*), *(-?\d[\d.]*), *(-?\d[\d.]*) *\]', f.read_text())]
cues = sh.STRtree([sh.Point(x, z) for x, _, z in spots])
cars, taken, cells = [], [], {}

def add(x, z, yaw, model=None, flags=0, clear=4.5, tight=True):
    name = model or names[rng.choice(len(names), p=chance)]; L, W = SIZE[name] / 2, .98; f = (-math.sin(yaw), -math.cos(yaw)); s = (f[1], -f[0])
    box = sh.Polygon([(x + f[0] * a * L + s[0] * b * W, z + f[1] * a * L + s[1] * b * W) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
    here = (int(x // 12), int(z // 12))
    for i in range(-1, 2):
        for j in range(-1, 2):
            if any(taken[k].distance(box) < .16 for k in cells.get((here[0] + i, here[1] + j), [])): return False
    if len(houses.query(box, predicate='dwithin', distance=.35)) or len(trunks.query(box, predicate='dwithin', distance=.45)) or len(water.query(box, predicate='intersects')) or len(rails.query(box, predicate='dwithin', distance=3)): return False
    if len(cues.query(box, predicate='dwithin', distance=clear)): return False
    cells.setdefault(here, []).append(len(taken)); taken.append(box)
    cars.append([names.index(name), round(x, 2), round(z, 2), round(yaw % (2 * math.pi), 3), int(rng.integers(1, 65535)), flags]); return True

def mood(looted=.13, burnt=.015):
    r = rng.random(); return BURNT | LOOTED if r < burnt else LOOTED if r < looted else 0

# Stalls, with the same arithmetic as the painted lines in tools/city/ground/structures.py.
for lot in roads['parking']:
    polygon = sh.Polygon(lot['polygon'][0], lot['polygon'][1:]).buffer(0)
    if polygon.area < 30: continue
    corners = np.array(polygon.minimum_rotated_rectangle.exterior.coords); a, b, c = corners[:3]; w, h = np.linalg.norm(b - a), np.linalg.norm(c - b); u, v = (b - a) / w, (c - b) / h
    if w < h: u, v, w, h = v, u, h, w
    sh.prepare(polygon); full = rng.uniform(.22, .62)
    for i in np.arange(1, w - 2.8, 2.72):
        for j in np.arange(.7, h - 5.2, 16.8):
            for start, sign in [(j, 1), (j + 16, -1)]:
                points = np.array([a + (i + dx) * u + (start + sign * dy) * v for dx, dy in [(0, 0), (0, 5), (2.7, 0), (2.7, 5)]])
                if not sh.contains_xy(polygon, *points.T).all() or rng.random() > full: continue
                if len(web.query(sh.LineString([points[0], points[1]]), predicate='intersects')): continue
                nose_in = rng.random() < .82; d = -v * sign if nose_in else v * sign; p = a + (i + 1.35 + rng.normal(0, .09)) * u + (start + sign * (2.9 + rng.normal(0, .14))) * v
                add(p[0], p[1], math.atan2(-d[0], -d[1]) + rng.normal(0, .018), flags=mood())

# Along the kerb, facing the way the traffic went.
for road, line in zip(drives, lines):
    if road['bridge'] or road['tunnel'] or not re.match('resid|uncl|tert', road['class']) or line.length < 30: continue
    busy = rng.uniform(.03, .2) if road['class'] == 'residential' else rng.uniform(0, .07)
    for d in np.arange(10, line.length - 10, 6.8):
        for side in (1, -1):
            if rng.random() > busy or (road['oneway'] == 0 and road['width'] < 6): continue
            p, q = line.interpolate(d), line.interpolate(d + 1); t = np.array([q.x - p.x, q.y - p.y]); t /= np.linalg.norm(t); right = np.array([-t[1], t[0]])
            at = np.array([p.x, p.y]) + right * side * (road['width'] / 2 - 1.02)
            if any(lines[k] is not line for k in web.query(sh.Point(at), predicate='dwithin', distance=6.5)): continue
            way = t * (side if road['oneway'] == 0 else 1); add(at[0], at[1], math.atan2(-way[0], -way[1]) + rng.normal(0, .03), flags=mood(.16, .02))

# Left where the drivers ran: on the shoulder, nose in the ditch, some on their side or roof.
for road, line in zip(drives, lines):
    if road['bridge'] or road['tunnel'] or road['class'] == 'service': continue
    for _ in range(rng.poisson(line.length / 420)):
        if line.length < 40: continue
        d = rng.uniform(15, line.length - 15); p, q = line.interpolate(d), line.interpolate(d + 1); t = np.array([q.x - p.x, q.y - p.y]); t /= np.linalg.norm(t); right = np.array([-t[1], t[0]]); side = rng.choice([-1, 1])
        for k in range(1 + (rng.random() < .35)):
            at = np.array([p.x, p.y]) + right * side * (road['width'] / 2 + rng.uniform(-1.3, 1.0)) + t * k * rng.uniform(4.6, 5.4); r = rng.random()
            add(at[0], at[1], math.atan2(-t[0], -t[1]) + rng.normal(0, .5), flags=LOOTED | (ROOF if r < .13 else SIDE if r < .24 else CRASHED) | (BURNT if rng.random() < .16 else 0), clear=7)

# Barricades: cars dragged side on across half a street, with a gap to squeeze through.
crossings = [(l, r) for l, r in zip(lines, drives) if re.match('resid|tert|second', r['class']) and l.length > 90 and not r['bridge']]
for k in rng.choice(len(crossings), 46, replace=False):
    line, road = crossings[k]; d = rng.uniform(25, line.length - 25); p, q = line.interpolate(d), line.interpolate(d + 1); t = np.array([q.x - p.x, q.y - p.y]); t /= np.linalg.norm(t); right = np.array([-t[1], t[0]]); side = rng.choice([-1, 1])
    for n in range(int(max(1, road['width'] // 5))):
        at = np.array([p.x, p.y]) + right * side * (road['width'] / 2 - 2.0 - n * 5.0) + t * rng.normal(0, .5)
        if n * 5 < road['width'] - 5.5: add(at[0], at[1], math.atan2(-right[0], -right[1]) + rng.normal(0, .16), flags=LOOTED | CRASHED | (SIDE if rng.random() < .3 else 0) | (BURNT if rng.random() < .2 else 0), clear=12)

order = rng.permutation(len(cars)); cars = [cars[i] for i in order]
(root / 'assets/built/vehicles/parked.json').write_text(json.dumps(dict(models=names, cars=cars), separators=(',', ':')))
count = lambda bit: sum(1 for c in cars if c[5] & bit)
print(len(cars), 'cars; looted', count(LOOTED), 'roof', count(ROOF), 'side', count(SIDE), 'burnt', count(BURNT), 'crashed', count(CRASHED))
