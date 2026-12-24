"""Where ordinary cars stand: in painted stalls, along kerbs, abandoned on the road and dragged into barricades.
tools/geo/.venv/bin/python tools/models/vehicles/parked.py   writes assets/built/vehicles/parked.json
--keep updates a populated file while preserving mission row identities.
Use --input and --output for comparisons without touching the shared game."""
import argparse, json, math, re, subprocess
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

def add(x, z, yaw, model=None, flags=0, clear=4.5, lane=None):
    name = model or names[rng.choice(len(names), p=chance)]; L, W = SIZE[name] / 2, .98; f = (-math.sin(yaw), -math.cos(yaw)); s = (f[1], -f[0])
    box = sh.Polygon([(x + f[0] * a * L + s[0] * b * W, z + f[1] * a * L + s[1] * b * W) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
    if lane is not None and len(lane.query(box, predicate='dwithin', distance=1.7)): return False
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

path = root / 'assets/built/vehicles/parked.json'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--keep', action='store_true')
parser.add_argument('--input', type=Path, help='existing parked.json (implies --keep)')
parser.add_argument('--output', type=Path, default=path)
options = parser.parse_args()
keep = options.keep or options.input is not None
# Stalls, with the same arithmetic as the painted lines in tools/city/ground/structures.py.
for lot in [] if keep else roads['parking']:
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
for road, line in [] if keep else zip(drives, lines):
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
for road, line in [] if keep else zip(drives, lines):
    if road['bridge'] or road['tunnel'] or road['class'] == 'service': continue
    for _ in range(rng.poisson(line.length / 420)):
        if line.length < 40: continue
        d = rng.uniform(15, line.length - 15); p, q = line.interpolate(d), line.interpolate(d + 1); t = np.array([q.x - p.x, q.y - p.y]); t /= np.linalg.norm(t); right = np.array([-t[1], t[0]]); side = rng.choice([-1, 1])
        for k in range(1 + (rng.random() < .35)):
            at = np.array([p.x, p.y]) + right * side * (road['width'] / 2 + rng.uniform(-1.3, 1.0)) + t * k * rng.uniform(4.6, 5.4); r = rng.random()
            add(at[0], at[1], math.atan2(-t[0], -t[1]) + rng.normal(0, .5), flags=LOOTED | (ROOF if r < .13 else SIDE if r < .24 else CRASHED) | (BURNT if rng.random() < .16 else 0), clear=7)

# Barricades: cars dragged side on across half a street, with a gap to squeeze through.
crossings = [(l, r) for l, r in zip(lines, drives) if re.match('resid|tert|second', r['class']) and l.length > 90 and not r['bridge']]
for k in [] if keep else rng.choice(len(crossings), 46, replace=False):
    line, road = crossings[k]; d = rng.uniform(25, line.length - 25); p, q = line.interpolate(d), line.interpolate(d + 1); t = np.array([q.x - p.x, q.y - p.y]); t /= np.linalg.norm(t); right = np.array([-t[1], t[0]]); side = rng.choice([-1, 1])
    for n in range(int(max(1, road['width'] // 5))):
        at = np.array([p.x, p.y]) + right * side * (road['width'] / 2 - 2.0 - n * 5.0) + t * rng.normal(0, .5)
        if n * 5 < road['width'] - 5.5: add(at[0], at[1], math.atan2(-right[0], -right[1]) + rng.normal(0, .16), flags=LOOTED | CRASHED | (SIDE if rng.random() < .3 else 0) | (BURNT if rng.random() < .2 else 0), clear=12)

order = rng.permutation(len(cars)); cars = [cars[i] for i in order]
if keep:
    source = options.input or path
    saved = json.loads(source.read_text())
    assert saved['models'] == names
    cars = saved['cars']

# Stalls that the lot outlines miss, read off the aerial photo of August 2024: first and last car of a row, where the noses point, metres
# from one car to the next, how many of the stalls are taken. Angled stalls follow the one-way streets round the courthouse.
PHOTO = [
    ('Square, Guadalupe, courthouse side', (-235.8, 716.5), (-229.6, 765), (.81, .59), 3.8, .75), ('Square, Guadalupe, shops', (-247.8, 726), (-241.6, 770), (-.78, .62), 3.8, .6),
    ('Square, LBJ, courthouse side', (-123.8, 728), (-120.6, 756), (-.9, -.42), 3.3, .75), ('Square, LBJ, shops', (-110.5, 706), (-102, 766), (.86, -.5), 3.4, .8),
    ('Square, San Antonio, courthouse side', (-204, 777.8), (-131, 767.8), (-.6, -.8), 3.2, .6), ('Square, San Antonio, shops', (-155.5, 784.8), (-137, 782), (.6, .8), 3.2, .9),
    ('Square, Hopkins, north shops', (-218.5, 680.5), (-209, 678.3), (-.6, -.8), 3.6, .9),
    ('Sewell, reserve lot R13, west', (514.6, 41.5), (516.8, 61.5), (-1, -.06), 2.75, .85), ('Sewell, reserve lot R13, east', (528, 41), (530, 57), (1, .15), 2.75, .8),
    ('Sewell North P14, west', (535.4, -10), (539, 7.5), (-1, .12), 2.75, .8), ('Sewell North P14, middle', (548.6, -11), (551.3, 3.5), (1, .15), 2.75, .8), ('Sewell North P14, east', (553.8, -12), (557.2, 3), (-1, -.15), 2.75, .85),
    ('Jowers R14, inner', (571, 279.5), (596, 303), (.66, -.75), 2.8, .75), ('Jowers R14, outer', (564.5, 281), (586, 299.5), (-.66, .75), 2.8, .75), ('Jowers R14, fence', (551.5, 287), (570, 302), (-.66, .75), 2.8, .7),
]
# Unmapped stalls. The long sides of the strip face the access lane. The two
# conspicuous full decks on campus are rooftops, so only use surface parking.
PHOTO += [
    ('Arba, north entrance', (3472, -408), (3490, -396), (.56, -.83), 2.85, .52),
    ('Arba, office', (3509, -407), (3527, -400), (.36, -.93), 2.85, .6),
    ('Arba, north fence', (3537, -405), (3553, -421), (-.7, -.71), 2.8, .62),
    ('Arba, west fence', (3404, -350), (3427, -373), (-.7, -.71), 2.8, .56),
    ('Arba, west wing', (3417, -328), (3439, -306), (.7, -.71), 2.8, .6),
    ('Arba, building two', (3476, -269), (3509, -302), (.71, .7), 2.8, .7),
    ('Arba, back road', (3504, -243), (3525, -222), (.7, -.71), 2.8, .6),
    ('Arba, east fence', (3600, -411), (3647, -364), (.7, -.71), 2.85, .54),
    ('Strip, restaurant north', (2571, -289), (2616, -316), (-.52, -.85), 2.8, .72),
    ('Strip, restaurant door', (2594, -289), (2614, -301), (.51, .86), 2.8, .6),
    ('Strip, drive through', (2572, -276), (2594, -263), (-.52, .85), 2.85, .46),
    ('Strip, side entrance', (2627, -264), (2641, -278), (-.71, -.7), 2.8, .67),
    ('Strip, side road', (2630, -246), (2662, -278), (.71, .7), 2.8, .58),
    ('Strip, south', (2608, -252), (2622, -245), (-.45, .89), 2.8, .6),
    ('Strip, north of road', (2719, -431), (2733, -447), (.75, .66), 2.8, .64),
    ('Strip, shop', (2716, -356), (2725, -366), (.74, .68), 2.8, .72),
    ('Strip, shop east', (2742, -359), (2751, -370), (-.76, -.65), 2.8, .65),
    ('Square, west Hopkins', (-303, 691), (-268, 686), (-.6, -.8), 3.45, .72),
    ('Square, west San Antonio', (-296, 792), (-253, 786), (-.6, -.8), 3.45, .78),
    ('Square, south Guadalupe', (-247, 804), (-244, 829), (-.78, .62), 3.7, .62),
    ('Square, east San Antonio', (-88, 783), (-66, 779), (.6, .8), 3.45, .65),
    ('Square, north lot', (-218, 624), (-216, 641), (-.99, .12), 2.8, .64),
    ('Sewell, Jowers south', (411, 342), (451, 338), (-.13, -.99), 2.8, .59),
    ('Sewell, Jowers island', (417, 361), (449, 359), (.13, .99), 2.8, .48),
    ('Sewell, Jowers road', (423, 399), (465, 391), (.13, .99), 2.8, .45),
    ('Campus, north inner', (-170, -270), (-120, -282), (-.23, -.97), 2.8, .46),
    ('Campus, north outer', (-168, -265), (-118, -277), (.23, .97), 2.8, .48),
    ('Campus, north entrance', (-166, -252), (-117, -264), (-.23, -.97), 2.8, .45),
    ('Campus, north street', (-152, -248), (-113, -258), (.23, .97), 2.8, .36),
    ('Campus, bend', (-119, -123), (-104, -132), (.51, .86), 2.85, .5),
    ('Campus, south entrance', (-377, 226), (-361, 224), (-.13, -.99), 2.8, .54),
    ('Campus, south middle', (-372, 239), (-356, 237), (.13, .99), 2.8, .48),
    ('Campus, south lower', (-365, 271), (-351, 269), (.13, .99), 2.8, .58),
    ('Campus, south road', (-374, 285), (-344, 281), (.13, .99), 2.8, .44),
]

# Do not renumber a single car that a mission already uses, even when its
# locations were computed in local coordinates. Abort before writing if a
# mission fails to load. This file is shared with the simulation and server.
zones = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--no-warnings', Path(__file__).with_name('parking-areas.mjs')
]))
cues = sh.STRtree([sh.Point(x, z) for x, _, z in spots] + [sh.Point(x, z) for x, z, _ in zones])
# Three shop awning posts were added after the west kerb was surveyed.
# Pull back along the stall, retaining each row and its seed on --keep.
def clear_posts(x, z, yaw):
    if -248 < x < -245 and 728 < z < 738 and x < -246.62 + (z - 730) * .13:
        return x + math.sin(yaw) * 1.32, z + math.cos(yaw) * 1.32
    return x, z

# Cars that stood where the run of mission 1 comes out of Arba's building 3. They keep their row, seed and number and wait in free
# stalls by the east fence, because recordings, missions and co-op know cars by their number.
MOVED = {(3588.55, -325.06): (3616.12, -394.88, 2.364), (3593.25, -317.8): (3628.21, -382.79, -.778), (3594.06, -320.4): (3630.23, -380.77, 2.364),
    # Eight solid cars from far away, where no mission goes, now stand round the hedge island at Arba.
    (-2032.88, 1565.7): (3513.59, -322.3, 0.798), (-1918.57, 1576.02): (3511.64, -320.29, 0.798), (-1582.41, 1547.39): (3509.68, -318.29, 0.798), (-2087.77, 1318.34): (3505.45, -328.27, 3.94), (-1775.98, 1469.42): (3503.5, -326.27, 3.94), (-2107.48, 1291.25): (3495.68, -318.25, 3.94), (-2148.15, -1327.85): (3493.73, -316.24, 3.94), (1839.45, 1571.17): (3491.77, -314.24, 3.94)}

taken, cells, old = [], {}, cars; cars = []
for c in old: # what is there already keeps its place
    if (round(c[1], 2), round(c[2], 2)) in MOVED: c[1], c[2], c[3] = MOVED[round(c[1], 2), round(c[2], 2)]
    x, z = clear_posts(c[1], c[2], c[3])
    c[1], c[2] = round(x, 2), round(z, 2)
    L = SIZE[names[c[0]]] / 2; f = (-math.sin(c[3]), -math.cos(c[3])); s = (f[1], -f[0]); taken.append(sh.Polygon([(c[1] + f[0] * a * L + s[0] * b * .98, c[2] + f[1] * a * L + s[1] * b * .98) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])); cells.setdefault((int(c[1] // 12), int(c[2] // 12)), []).append(len(taken) - 1)
short = ['midsize00', 'compact10', 'economy', 'midsize20', 'crossover', 'suv00', 'truck90', 'hatch90', 'coupe', 'boxcar', 'estate']
# Where the strip was under construction in the photo, match the finished
# buildings' painted bays (strip-kit/lot.py and strip-tapo/model.py). Keep
# both drive-up approaches clear, including the width of the parked car.
shops = json.loads((root / 'tools/city/ground/forecourts.json').read_text())
approaches = sh.STRtree([sh.LineString(line) for store in shops.values() for line in store['roads']])
fronts = {
    'burger': (-13, 13, 7.5), 'coffee': (-15.55, 16.8, 10.96),
    'chicken': (-11.82, 16.15, 18.74), 'drive': (-7.84, 7.91, 17.58),
    'exxen': (-14.82, 14.82, 6.42), 'stripes': (-7.72, 6.97, 13.07),
    'tapo': (-10.85, 10.99, -17.95),
}
for k, (slug, (left, right, edge)) in enumerate(fronts.items()):
    site = json.loads((root / f'tools/city/heroes/strip-{slug}/hero.json').read_text())
    X, _, Z = site['origin']
    angle = site['yaw']
    s, c = math.sin(angle), math.cos(angle)
    special = slug == 'tapo'
    count = 7 if special else 2 * math.ceil((right - left) / 5.8)
    pitch = (right - left) / count
    depth = edge if special else edge + 6.05
    before = len(cars)
    for i in range(count):
        if special and i == 3: continue
        if not special and abs((i // 2 * 2 + 1 - count / 2) * pitch) <= 3: continue
        rng = np.random.default_rng([1203, k, i])
        if rng.random() > .82: continue
        u = left + (i + .5) * pitch + rng.normal(0, .04)
        x, z = X + u * c - depth * s, Z - u * s - depth * c
        add(x, z, angle + (0 if special else math.pi) + rng.normal(0, .018),
            model=str(rng.choice(short)), flags=mood(.16, .01), clear=3.5, lane=approaches)
    print(slug, len(cars) - before, 'at storefront')

# The courthouse planters and three street lights take these bays.
blocked = {'Square, LBJ, shops': (0, 7), 'Square, San Antonio, shops': (2,)}
for row, (title, a, b, nose, step, full) in enumerate(PHOTO):
    a, b = np.array(a), np.array(b)
    length = np.linalg.norm(b - a)
    n = int(length / step) + 1
    before = len(cars)
    for i in range(n):
        if i in blocked.get(title, ()): continue
        # A rejected stall must not change the choices in later stalls.
        rng = np.random.default_rng([1229, row, i])
        if rng.random() >= full: continue
        x, z = a + (b - a) * i * step / length + rng.normal(0, .075, 2)
        yaw = math.atan2(-nose[0], -nose[1]) + rng.normal(0, .025)
        x, z = clear_posts(x, z, yaw)
        downtown = title.startswith(('Square', 'Sewell'))
        if not downtown and rng.random() < .18: yaw += math.pi
        add(x, z, yaw, model=str(rng.choice(short)) if downtown else None,
            flags=mood(.08 if title.startswith('Arba') else .16, .006), clear=8 if downtown else 5,
            lane=approaches if title.startswith('Strip') else None)
    print(f'{title}: {len(cars) - before} of {n} stalls')
# Aerial row under the Arba awnings. Match the actual pairs of support
# posts in arba/grounds.py. Keep the aisle alongside the glovebox clear.
awnings = [
    ((3461.6, -296.6), (3474.4, -309.4)), ((3478.2, -313.2), (3490.6, -325.4)),
    ((3493.7, -296.9), (3506.0, -309.7)), ((3530.5, -230.8), (3542.6, -242.6)),
    ((3545.8, -246.0), (3558.4, -257.8)), ((3590.6, -338.6), (3617.0, -311.4)),
    ((3603.4, -357.6), (3617.2, -345.0)),
]
before = len(cars)
for k, (a, b) in enumerate(awnings):
    a, b = np.array(a), np.array(b)
    length = np.linalg.norm(b - a)
    bays = round(length / 4.6)
    yaw = math.atan2(a[1] - b[1], b[0] - a[0])
    for i in range(bays):
        # The route from the dryer to the hedge crosses this covered walk.
        if k == 2 and i in (1, 2): continue
        rng = np.random.default_rng([122901, k, i])
        if rng.random() > .8: continue
        x, z = a + (b - a) * ((i + .5) / bays)
        add(x, z, yaw + (math.pi if rng.random() < .5 else 0), model=str(rng.choice(short)), clear=3)
# Fill gaps along the painted wheel stops facing building two.
for i in range(-6, 7):
    rng = np.random.default_rng([122902, i + 6])
    if rng.random() < .7:
        add(3483.39 + i * 1.94, -296.2 - i * 1.91, .82 + rng.normal(0, .02),
            model=str(rng.choice(short)), clear=4)
print('Arba carports and centre aisle:', len(cars) - before)

# Promote existing stalls in busy districts too. Leave the winter campus
# quieter than the shops. Do not promote wrecks abandoned in traffic.
def district(x, z):
    if 3390 < x < 3665 and -424 < z < -183: return 'Arba'
    if 1990 < x < 2760 and -457 < z < -230: return 'Strip'
    if -315 < x < -45 and 610 < z < 842: return 'Square'
    if 396 < x < 637 and -55 < z < 386: return 'Sewell'
    if -625 < x < 290 and -342 < z < 295: return 'Campus'
    return None

first = int(len(old) * .45)
roster = int((len(old) + len(cars)) * .45)
reserve = []
for i, (_, x, z, yaw, seed, flags) in enumerate(old[first:], first):
    area = district(x, z)
    if not area or flags & (CRASHED | ROOF | SIDE): continue
    if area == 'Campus' and seed % 4 == 0: continue
    if len(cues.query(sh.Point(x, z), predicate='dwithin', distance=10.8 if area in ('Square', 'Sewell') else 7.5)): continue
    reserve.append(i)

# Growing the array grows its physical prefix. Fill those extra slots first
# so unrelated scenery does not silently become collision along a mission.
def distant(row):
    _, x, z, *_ = row
    return not district(x, z) and all((x-a)**2 + (z-b)**2 > (r+15)**2 for a, b, r in zones)

added = len(cars)
cars = old + cars
promote = reserve + list(range(len(old), len(cars)))
slots = [i for i in range(first, roster) if i not in promote]
slots.extend(i for i in range(first - 1, -1, -1) if distant(cars[i]))
sources = [i for i in promote if i >= roster]
assert len(slots) >= len(sources) >= sum(i >= first for i in slots)
for i, j in zip(slots, sources):
    cars[i], cars[j] = cars[j], cars[i]
print('New stalls occupied:', added, 'existing stalls promoted:', len(reserve))
assert len(cars) <= 8192, 'parked texture exceeds minimum WebGPU height'
path = options.output
tmp = path.with_suffix('.tmp')
tmp.write_text(json.dumps(dict(models=names, cars=cars), separators=(',', ':')))
tmp.replace(path)
count = lambda bit: sum(1 for c in cars if c[5] & bit)
print(len(cars), 'cars; looted', count(LOOTED), 'roof', count(ROOF), 'side', count(SIDE), 'burnt', count(BURNT), 'crashed', count(CRASHED))
