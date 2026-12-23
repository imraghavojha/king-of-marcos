"""Lots, gardens and everything low: hedges, beds, leaf drifts, weeds, reeds and how each lawn is kept.
Imported by place.py. Rows are x, y, z, turn, width, height, seed, variant, lean x, lean z, flag. Flags: 1 may stand on paving, 2 height and slope are given, 3 grows in water."""
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

NONE, HARD, FIXED, WATER = 0, 1, 2, 3
HOMES = ('house', 'apartment', 'mobile_home', 'church')
CAMPUS = ('academic', 'dorm', 'civic', 'office', 'medical', 'mixed_use', 'motel', 'stadium')


class Yards:
    def __init__(self, W, H, X0, Z0, by, rng, surface, canopy, buildings, roads, water, city, barriers, naip, elevation):
        self.W, self.H, self.X0, self.Z0, self.by, self.rng = W, H, int(X0), int(Z0), by, rng
        self.surface, self.canopy, self.buildings, self.roads, self.water, self.city, self.barriers, self.naip, self.elevation = surface, canopy, buildings, roads, water, city, barriers, naip, elevation
        self.rows, self.roofs = [], []
        self.soft = np.isin(surface, (0, 1, 2, 3, 4, 5, 6)); self.hard = np.isin(surface, (8, 9, 10, 16)); self.road = self.raster_roads()
        self.house, self.owner = self.raster_houses()
        self.noise = {s: self.field(s) for s in (3, 9, 28)}
        self.lots()

    # ---- helpers
    def field(self, size):
        f = nd.gaussian_filter(self.rng.standard_normal((self.H // 2 + 1, self.W // 2 + 1)).astype(np.float32), size / 2); return np.repeat(np.repeat(f / f.std(), 2, 0), 2, 1)[:self.H, :self.W]
    def at(self, grid, x, z): return grid[np.clip((np.asarray(z) - self.Z0).astype(int), 0, self.H - 1), np.clip((np.asarray(x) - self.X0).astype(int), 0, self.W - 1)]
    def one(self, grid, x, z): return grid[min(max(int(z - self.Z0), 0), self.H - 1), min(max(int(x - self.X0), 0), self.W - 1)]
    def put(self, name, x, z, scale=(0.85, 1.15), turn=None, wide=1.0, flag=NONE, y=0.0, lean=(0.0, 0.0), pick=None):
        r = self.rng; opts = self.by[name]; s = r.uniform(*scale)
        self.rows.append((x, y, z, r.random() * 6.28318 if turn is None else turn, s * wide * r.uniform(0.94, 1.06), s * r.uniform(0.92, 1.1), r.random(), opts[r.integers(len(opts))] if pick is None else opts[pick % len(opts)], lean[0], lean[1], flag))
    def scatter(self, prob, names, scale, flag=NONE):
        r = self.rng; j, i = np.nonzero(r.random(prob.shape) < prob); k = len(i); opts = np.array(sum((self.by[q] for q in names), []))
        s = r.uniform(*scale, k); rows = np.stack([i + self.X0 + r.random(k), np.zeros(k), j + self.Z0 + r.random(k), r.random(k) * 6.28318, s, s * r.uniform(0.85, 1.15, k), r.random(k), opts[r.integers(0, len(opts), k)], np.zeros(k), np.zeros(k), np.full(k, flag)], 1); self.rows.append(rows); return k

    # ---- the map
    def raster_roads(self):
        im = Image.new('L', (self.W, self.H)); d = ImageDraw.Draw(im)
        for q in self.roads:
            if q['tunnel'] or q['class'] in ('footway', 'steps', 'path', 'cycleway', 'rail', 'service', 'track'): continue
            d.line([(p[0] - self.X0, p[2] - self.Z0) for p in q['points']], fill=255, width=max(3, round(q['width'])))
        return np.asarray(im) > 0
    def raster_houses(self):
        im = Image.new('I', (self.W, self.H)); d = ImageDraw.Draw(im); all_ = Image.new('L', (self.W, self.H)); e = ImageDraw.Draw(all_)
        for k, b in enumerate(self.buildings):
            ring = b['footprint'][0]
            if b['underground'] or len(ring) < 3: continue
            pts = [(x - self.X0, z - self.Z0) for x, z in ring]; e.polygon(pts, fill=1, outline=1)
            if b['use'] in HOMES: d.polygon(pts, fill=k + 1, outline=k + 1)
        return np.asarray(all_) > 0, np.asarray(im).astype(np.int32)

    def lots(self):
        """Every home owns the ground nearest to it, up to the street. Each lot is kept in its own way."""
        r = self.rng; dist, idx = nd.distance_transform_edt(self.owner == 0, return_indices=True); lot = self.owner[idx[0], idx[1]]; lot[(dist > 26) | self.road] = 0; self.lot, self.home = lot, dist
        n = len(self.buildings) + 1; self.neat = r.random(n); u = r.random(n)
        self.mow = np.select([u < 0.52, u < 0.80, u < 0.93], [1, 2, 3], 1).astype(np.uint8); self.mow[u >= 0.93] = 0  # clipped, a few weeks long, let go, mostly bare
        self.mow[(self.neat > 0.7) & (self.mow == 3)] = 1
        red, near = self.naip; ndvi = (near - red) / (near + red + 1); green = (ndvi > 0.24) & (self.canopy < 12)
        size = np.bincount(lot.ravel(), minlength=n); share = np.bincount(lot.ravel(), green.ravel(), n) / np.maximum(size, 1)
        self.watered = share > 0.34; self.rye = (self.watered & (r.random(n) < 0.42)) | (r.random(n) < 0.045); self.rye[0] = False; self.lawn_tone = r.random(n)

        curve = nd.gaussian_filter(self.elevation, 9) - nd.gaussian_filter(self.elevation, 2.5); self.hollow = np.clip(curve / 0.22, -1, 1)
        shade = nd.uniform_filter((self.canopy > 24).astype(np.float32), 7); wild = lot == 0
        mow = np.where(wild, np.where(self.noise[28] > 0.35, 3, 2), self.mow[lot]).astype(np.int16)
        campus = np.zeros_like(self.house); im = Image.new('L', (self.W, self.H)); d = ImageDraw.Draw(im)
        for b in self.buildings:
            if b['use'] in CAMPUS and not b['underground']:
                x, z = np.mean(b['footprint'][0], 0); d.ellipse([x - self.X0 - 62, z - self.Z0 - 62, x - self.X0 + 62, z - self.Z0 + 62], fill=1)
        campus = np.asarray(im) > 0; self.campus = campus; mow[wild & campus] = 1; verge = nd.binary_dilation(self.road, iterations=5) & ~self.road; mow[verge & wild] = np.where(self.noise[28][verge & wild] > 0.9, 2, 1)
        # Under old live oaks and along the lines people walk, the turf gives up.
        mow[(shade > 0.86) & (self.noise[9] > -0.55)] = 0; mow[(shade > 0.55) & (self.noise[3] > 1.1)] = 0; self.path_cells(mow)
        fringe = nd.binary_dilation(self.house, iterations=1) & ~self.house; mow[fringe & (self.noise[3] > 0.2) & (mow < 3)] = 3  # string trimmer missed it
        green = np.where(self.rye[lot], 6, 0) + np.clip(self.hollow * 2.2 + self.noise[9] * 0.8, 0, 2) + (self.watered[lot] & ~self.rye[lot]) * 1; green[self.surface == 5] = 7
        tone = 3.5 + (self.lawn_tone[lot] - 0.5) * 4.5 * ~wild - np.clip(self.hollow, 0, 1) * 2.4 + self.noise[28] * 0.9 + self.noise[9] * 0.6
        self.mowmap, self.greenmap, self.tonemap = mow.clip(0, 3).astype(np.uint8), np.clip(green, 0, 7).astype(np.uint8), np.clip(np.round(tone), 0, 7).astype(np.uint8)
        self.yard = self.mowmap | (self.greenmap << 2) | (self.tonemap << 5)

    def path_cells(self, mow):
        r = self.rng; im = Image.new('L', (self.W, self.H)); d = ImageDraw.Draw(im); self.street = nd.distance_transform_edt(~self.road, return_indices=True); self.paths = []; self.front = {}
        for k, b in enumerate(self.buildings):
            if b['use'] not in HOMES and b['use'] not in CAMPUS or b['underground'] or len(b['footprint'][0]) < 3: continue
            x, z = np.mean(b['footprint'][0], 0); i, j = min(max(int(z - self.Z0), 0), self.H - 1), min(max(int(x - self.X0), 0), self.W - 1); far = self.street[0][i, j]
            if far > 75: continue
            tx, tz = self.street[1][1][i, j] + self.X0 + 0.5, self.street[1][0][i, j] + self.Z0 + 0.5; self.front[k] = ((tx - x) / max(far, 1), (tz - z) / max(far, 1), far, tx, tz)
        for x, y, z, yaw in self.city['doors']:
            i, j = int(z - self.Z0), int(x - self.X0)
            if not (0 <= i < self.H and 0 <= j < self.W) or self.street[0][i, j] > 24 or r.random() > 0.30: continue
            tx, tz = self.street[1][1][i, j] + self.X0 + 0.5, self.street[1][0][i, j] + self.Z0 + 0.5; bend = r.uniform(-2.5, 2.5); mx, mz = (x + tx) / 2 + bend, (z + tz) / 2 - bend; pts = [((1 - t) ** 2 * x + 2 * t * (1 - t) * mx + t * t * tx, (1 - t) ** 2 * z + 2 * t * (1 - t) * mz + t * t * tz) for t in np.linspace(0, 1, 12)]
            self.paths.append(pts); d.line([(a - self.X0, b - self.Z0) for a, b in pts], fill=1, width=1)
        mow[(np.asarray(im) > 0) & (self.noise[3] > -0.9)] = 0

    # ---- planting
    def edges(self, ring):
        """Wall lines of a footprint with the direction that points away from the building."""
        p = np.asarray(ring, float); q = np.roll(p, -1, 0); area = np.sum(p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]); sign = 1 if area > 0 else -1
        for a, b in zip(p, q):
            d = b - a; l = np.hypot(*d)
            if l > 0.8: yield a, d / l, l, np.array([d[1], -d[0]]) / l * sign
    def free(self, x, z): return self.one(self.soft, x, z) and not self.one(self.house, x, z)

    def gardens(self):
        r = self.rng; doors = np.array([(x, z) for x, _, z, _ in self.city['doors']]) if self.city['doors'] else np.zeros((1, 2)); from scipy.spatial import cKDTree; tree = cKDTree(doors); clear = lambda x, z, d: tree.query((x, z))[0] > d
        kinds = ('none', 'boxwood', 'yaupon', 'nandina', 'mixed', 'dry', 'bare')
        for k, b in enumerate(self.buildings):
            use = b['use']
            if b['underground'] or len(b['footprint'][0]) < 3 or use in ('shed', 'garage', 'warehouse', 'stadium'): continue
            home = use in ('house', 'mobile_home'); neat = self.neat[k + 1]; front = self.front.get(k)
            weights = (0.24, 0.10, 0.15, 0.13, 0.20, 0.08, 0.10) if home else (0.20, 0.24, 0.24, 0.06, 0.12, 0.10, 0.04) if use in CAMPUS + ('apartment', 'church') else (0.62, 0.10, 0.12, 0.0, 0.06, 0.08, 0.02); style = kinds[r.choice(7, p=np.array(weights) / sum(weights))]
            if use == 'mobile_home' and r.random() < 0.5: style = 'none'
            for a, d, l, out in self.edges(b['footprint'][0]):
                facing = front is None or out[0] * front[0] + out[1] * front[1] > (0.35 if home else -0.2)
                if facing and style != 'none' and l > 2.2: self.bed(a, d, l, out, style, neat, clear)
                elif home and r.random() < 0.35:  # whatever seeded itself along the side wall
                    for t in np.arange(0.8, l, 2.3):
                        if r.random() < 0.30: self.wallside(a + d * t + out * r.uniform(0.4, 0.8), clear)
                self.wall_leaves(a, d, l, out)
            if home and front and r.random() < 0.46: self.accent(b, front)
    def bed(self, a, d, l, out, style, neat, clear):
        r = self.rng; turn = float(np.arctan2(-d[1], d[0])); mulch = neat > 0.42 or style == 'bare'; plant = {'boxwood': 'box', 'yaupon': 'box', 'nandina': 'nandina', 'mixed': None, 'dry': None, 'bare': None}[style]; gap = {'boxwood': 0.62, 'yaupon': 1.45, 'nandina': 1.05, 'mixed': 1.15, 'dry': 1.35, 'bare': 1.9}[style]; size = r.uniform(0.75, 1.2)
        if mulch:
            for t in np.arange(0.5, l, 1.2):
                p = a + d * t + out * 0.72
                if self.free(*p) and clear(p[0], p[1], 0.9): self.put('mulch', p[0], p[1], (0.95, 1.15), turn, 1.0)
        for t in np.arange(r.uniform(0.3, 0.7), l - 0.2, gap):
            p = a + d * (t + r.uniform(-0.1, 0.1) * (style != 'boxwood')) + out * (0.78 + r.uniform(-0.1, 0.12))
            if not self.free(*p) or not clear(p[0], p[1], 1.25): continue
            if style == 'boxwood': self.put('box', p[0], p[1], (0.80 * size, 0.88 * size), turn, 1.0, pick=0)
            elif style == 'yaupon': self.put('box', p[0], p[1], (0.85 * size, 1.25 * size), pick=1)
            elif style == 'nandina': r.random() < 0.88 and self.put('nandina', p[0], p[1], (0.7, 1.2))
            elif style == 'mixed': u = r.random(); u < 0.88 and self.put('box' if u < 0.24 else 'shrub' if u < 0.50 else 'nandina' if u < 0.66 else 'muhly' if u < 0.76 else 'rosemary' if u < 0.84 else 'yucca', p[0], p[1], (0.65, 1.15), pick=1 if u < 0.24 else None)
            elif style == 'dry': u = r.random(); u < 0.8 and self.put('rosemary' if u < 0.3 else 'muhly' if u < 0.52 else 'agave' if u < 0.66 else 'yucca', p[0], p[1], (0.7, 1.1))
            elif r.random() < 0.30: self.put('weed', p[0], p[1], (0.6, 1.1))
    def wallside(self, p, clear):
        if self.free(*p) and clear(p[0], p[1], 1.2): u = self.rng.random(); self.put('weed' if u < 0.45 else 'shrub' if u < 0.65 else 'sapling' if u < 0.80 else 'bunchgrass', p[0], p[1], (0.6, 1.0) if u >= 0.65 else (0.55, 0.95))
    def accent(self, b, front):
        r = self.rng; x, z = np.mean(b['footprint'][0], 0); fx, fz, far, _, _ = front
        if far < 9: return
        t, side = far * r.uniform(0.55, 0.86), r.uniform(3, 9) * r.choice((-1, 1)); px, pz = x + fx * t - fz * side, z + fz * t + fx * side; u = r.random()
        for name, count, scale in ((('agave', r.integers(1, 4), (0.8, 1.3)),) if u < 0.26 else (('pampas', 1, (0.8, 1.15)),) if u < 0.44 else (('yucca', r.integers(2, 5), (0.8, 1.2)),) if u < 0.60 else (('muhly', r.integers(3, 6), (0.7, 1.1)),) if u < 0.74 else (('pear', 1, (0.8, 1.4)),) if u < 0.82 else (('rosemary', 2, (0.8, 1.3)), ('agave', 1, (0.7, 1.0)))):
            for _ in range(count):
                q = px + r.normal(0, 0.75), pz + r.normal(0, 0.75)
                if self.free(*q): self.put(name, q[0], q[1], scale)

    def margins(self):
        """The line between two lots: a hedge, a row of volunteers, long grass nobody mows, or nothing at all."""
        r = self.rng; lot = self.lot; a, b = lot[1:-1, 1:-1], np.stack([lot[1:-1, 2:], lot[2:, 1:-1]]); edge = ((b != a) & (b > 0) & (a > 0)); j, i = np.nonzero(edge.any(0)); other = np.where(edge[0][j, i], b[0][j, i], b[1][j, i]); lo, hi = np.minimum(a[j, i], other), np.maximum(a[j, i], other)
        key = lo.astype(np.int64) * 9973 + hi * 31; u = np.modf(np.abs(np.sin(key * 12.9898) * 43758.5453))[0]; x, z = i + 1 + self.X0, j + 1 + self.Z0; ok = self.at(self.soft, x, z) & ~self.at(self.house, x, z); street = self.at(self.street[0], x, z); v = r.random(len(x)); self.mowmap_line = (x, z)
        for x_, z_, u_, v_, s_, good in zip(x, z, u, v, street, ok):
            if not good or s_ < 3: continue
            p = x_ + r.random(), z_ + r.random()
            if u_ < 0.10: v_ < 0.62 and self.put('box', *p, (0.95, 1.35), pick=1)
            elif u_ < 0.17: v_ < 0.42 and self.put('nandina' if v_ < 0.08 else 'shrub', *p, (0.8, 1.35))
            elif u_ < 0.44: v_ < 0.34 and self.put('sapling' if v_ < 0.10 else 'thicket' if v_ < 0.16 else 'bunchgrass' if v_ < 0.28 else 'weed', *p, (0.6, 1.2))
            elif u_ < 0.56: v_ < 0.10 and self.put('sapling' if v_ < 0.05 else 'bunchgrass', *p, (0.7, 1.3))
            elif v_ < 0.035: self.put('bunchgrass', *p, (0.5, 0.9))
        # Unmown lots and forgotten corners.
        left = (self.mowmap == 3) & self.soft & ~self.house & (self.canopy < 40); return self.scatter(left * (0.085 * np.clip(0.7 + 0.8 * self.noise[3], 0, 2.2)), ['bunchgrass', 'weed'], (0.5, 1.15))

    def fences(self, lines=()):
        """Climbers and seedlings on wire fences. `lines` are extra fences as lists of [x, z] with a kind."""
        r = self.rng; runs = [([(p[0], p[2]) for p in b['points']], b['kind']) for b in self.barriers if b['kind'] in ('fence', 'wall', 'hedge') and len(b['points']) > 1] + list(lines)
        for pts, kind in runs:
            grown = float(np.modf(np.abs(np.sin(np.floor(pts[0][0] / 14) * 12.9 + np.floor(pts[0][1] / 14) * 78.2) * 43758.5))[0])  # neighbouring pieces of one fence are equally overgrown
            for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
                l = float(np.hypot(x1 - x0, z1 - z0));
                if l < 0.5: continue
                dx, dz = (x1 - x0) / l, (z1 - z0) / l; turn = float(np.arctan2(-dz, dx))
                for t in np.arange(0.5, l, 0.95):
                    x, z = x0 + dx * t, z0 + dz * t; w = self.one(self.noise[9], x, z) + grown - 0.5
                    if kind == 'hedge': self.put('box', x, z, (1.0, 1.15), turn, pick=0); continue
                    if kind in ('fence', 'iron') and w > 0.80: self.put('vine', x, z, (0.85, 1.15), turn + (0 if r.random() < 0.5 else 3.14159), flag=HARD)
                    side = r.choice((-1, 1)); q = x - dz * side * r.uniform(0.25, 0.7), z + dx * side * r.uniform(0.25, 0.7)
                    if self.one(self.soft, *q):
                        if r.random() < 0.05: self.put('sapling', *q, (0.6, 1.1))
                        elif r.random() < 0.24: self.put('bunchgrass' if r.random() < 0.6 else 'weed', *q, (0.5, 1.0))
                    if self.one(self.canopy, x, z) > 16 and r.random() < 0.13: self.put('drift', x - dz * side * 0.3, z + dx * side * 0.3, (0.8, 1.2), turn, flag=HARD, pick=0)

    # ---- leaves, soil and weeds
    def wall_leaves(self, a, d, l, out):
        r = self.rng; turn = float(np.arctan2(-d[1], d[0]))
        for t in np.arange(0.7, l, 1.5):
            p = a + d * t + out * 0.34; over = self.one(self.canopy, *(a + d * t + out * 2.5)) > 20
            if r.random() < (0.26 if over else 0.03): self.put('drift', p[0], p[1], (0.75, 1.2), turn, flag=HARD, pick=0 if r.random() < 0.4 else 2)
    def kerbs(self):
        r = self.rng; count = 0
        for q in self.roads:
            if q['bridge'] or q['tunnel'] or q['class'] not in ('residential', 'tertiary', 'secondary', 'unclassified', 'primary', 'service') or q['surface'] in ('gravel', 'dirt', 'unpaved'): continue
            half = q['width'] / 2 - 0.20; pts = np.asarray(q['points'])[:, [0, 2]]
            for a, b in zip(pts, pts[1:]):
                d = b - a; l = float(np.hypot(*d))
                if l < 0.5: continue
                d /= l; turn = float(np.arctan2(-d[1], d[0]))
                for side in (-1, 1):
                    o = np.array([-d[1], d[0]]) * side
                    for t in np.arange(r.uniform(0, 1.3), l, 1.3):
                        p = a + d * t + o * half; over = max(self.one(self.canopy, *(p + o * 2.5)), self.one(self.canopy, *p)) > 20; thick = self.one(self.noise[9], *p) > 0.1
                        if self.one(self.surface, *(p - o * 1.4)) != 8 or self.one(self.surface, *p) not in (8, 9, 16) or self.one(self.surface, *(p + o * 1.1)) == 8 or self.one(self.surface, *(p + o * 2.2)) == 8 or r.random() > (0.55 if over and thick else 0.20 if over else 0.022): continue
                        self.put('drift', p[0], p[1], (0.7, 1.15), turn, r.uniform(0.8, 1.15), HARD, pick=2); count += 1
        return count
    def soils(self):
        """Worn paths, tyre ruts beside drives, and bare rings under big oaks: patches of earth lying on the turf."""
        r = self.rng
        for pts in self.paths:
            p = np.asarray(pts); seg = np.hypot(*np.diff(p, axis=0).T); s = np.concatenate([[0], np.cumsum(seg)])
            for t in np.arange(0.6, s[-1], 0.75):
                x, z = np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1]); k = min(np.searchsorted(s, t), len(p) - 1); d = p[k] - p[k - 1]
                if self.free(x, z) and r.random() < 0.85: self.put('soil', x + r.normal(0, 0.08), z + r.normal(0, 0.08), (0.75, 1.05), float(np.arctan2(-d[1], d[0])), 0.9, pick=0)
        for q in self.roads:
            if q['class'] != 'service' or q['bridge'] or q['tunnel'] or r.random() > 0.34: continue
            pts = np.asarray(q['points'])[:, [0, 2]]; side = r.choice((-1, 1)); half = q['width'] / 2 + r.uniform(0.3, 0.8)
            for a, b in zip(pts, pts[1:]):
                d = b - a; l = float(np.hypot(*d))
                if l < 1: continue
                d /= l; o = np.array([-d[1], d[0]]) * side
                for t in np.arange(0, l, 1.35):
                    for off in (half, half + 1.45):
                        p = a + d * t + o * (off + 0.25 * np.sin(t * 0.21))
                        if self.free(*p) and self.one(self.noise[9], *p) > 0.35: self.put('soil', p[0], p[1], (0.85, 1.1), float(np.arctan2(-d[1], d[0])), 1.05, pick=0)
        rings = (self.canopy > 30) & self.soft & ~self.house & (self.mowmap == 0) & (self.lot > 0); self.scatter(rings * 0.05, ['soil'], (0.9, 1.5))
        under = (self.canopy > 22) & self.soft & ~self.house; self.scatter(under * np.where((self.neat[self.lot] < 0.6) | (self.lot == 0), 0.012, 0.004) * np.where(self.lot == 0, 0.4, 1) * np.clip(1 + self.noise[9], 0, 2.2), ['drift'], (0.9, 1.7))
    def cracks(self):
        rim = nd.binary_dilation(self.hard, iterations=1) & self.soft; joint = nd.binary_dilation(self.soft, iterations=1) & self.hard & ~self.road; self.scatter(rim * 0.013 * np.clip(0.6 + self.noise[9], 0, 2), ['weed'], (0.35, 0.8)); self.scatter(joint * 0.018 * np.clip(0.5 + self.noise[9], 0, 2), ['weed'], (0.25, 0.5), HARD)
        self.scatter(((self.surface == 7) | (self.surface == 6)) * 0.016, ['weed'], (0.4, 0.9), HARD); self.scatter(np.isin(self.surface, (8, 9)) * ~self.road * (self.noise[3] > 1.5) * 0.010, ['weed'], (0.22, 0.45), HARD)
    def roof_leaves(self):
        """Live oak leaves settle along the lowest edge of a roof and in the gutter."""
        r = self.rng; group = {}
        for e in self.city['eaves']: group.setdefault((e[6], round(e[3], 1), e[5] > 0), []).append(e)
        for panels in group.values():
            low = min(p[1] for p in panels)
            for x, y, z, yaw, half, pitch, b, pid in panels:
                if y > low + 0.25: continue
                c, s, up = np.cos(yaw), np.sin(yaw), -np.sign(pitch); slope = np.tan(abs(pitch))
                for t in np.arange(-half + 0.6, half, 1.6):
                    px, pz = x + c * t + up * s * 0.34, z - s * t + up * c * 0.34; crown = self.one(self.canopy, px, pz) / 8; near = max(self.one(self.canopy, px + 3 * dx, pz + 3 * dz) for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1))) / 8
                    if r.random() > (0.55 if crown > 5 else 0.16 if near > 6 else 0.006): continue
                    self.put('drift', px, pz, (0.8, 1.15), yaw, 1.0, FIXED, y + 0.34 * slope + 0.045, (up * s * slope, up * c * slope), 2); self.roofs.append((len(self.rows) - 1, b, pid))
        for x, y, z, yaw, hx, hz, b, pid in self.city['flat']:
            if hx * hz > 2 and r.random() < 0.5 and self.one(self.canopy, x, z) > 24: self.put('drift', x, z, (0.9, 1.3), None, 1.0, FIXED, y + 0.045); self.roofs.append((len(self.rows) - 1, b, pid))

    # ---- water
    def banks(self, currents):
        r = self.rng; wet = self.surface == 14; rim = nd.binary_dilation(self.soft & ~self.house, iterations=1) & wet; shore = nd.binary_dilation(wet, iterations=1) & self.soft; rivers = np.zeros_like(wet); im = Image.new('L', (self.W, self.H)); d = ImageDraw.Draw(im)
        for q in self.water['polygons']:
            if q['kind'] == 'river' and len(q['polygon'][0]) > 2: d.polygon([(x - self.X0, z - self.Z0) for x, z in q['polygon'][0]], fill=1)
        rivers = np.asarray(im) > 0; still = ~nd.binary_dilation(rivers, iterations=3)
        self.scatter(rim * np.where(still, 0.42, 0.10) * (self.noise[9] > np.where(still, -0.1, 0.7)), ['reed'], (0.70, 1.35), WATER); self.scatter(shore * np.where(still, 0.20, 0.06) * (self.noise[9] > 0.1), ['reed'], (0.55, 1.05)); self.scatter(shore * 0.10, ['bunchgrass'], (0.7, 1.4)); self.scatter(shore * ~still * 0.30 * (self.noise[9] > 0.25), ['cane'], (0.55, 1.1))
        sewell = np.zeros_like(wet); sewell[20 - self.Z0:195 - self.Z0, 360 - self.X0:512 - self.X0] = True
        j, i = np.nonzero(r.random(wet.shape) < rivers * wet * np.where(sewell, 0.40, 0.045) * (self.noise[3] > np.where(sewell, -0.35, 0.3)) * np.clip(0.9 + self.noise[9], 0.15, 1.8))
        for a, b in zip(i + self.X0 + r.random(len(i)), j + self.Z0 + r.random(len(j))): dx, dz = currents(a, b); self.put('rice', a, b, (0.65, 1.55), float(np.arctan2(dx, dz)) + r.normal(0, 0.10), flag=WATER)

    def table(self):
        blocks, run = [], []
        order = []; at = 0
        for q in self.rows:
            if isinstance(q, tuple): run.append(q); order.append(at); at += 1
            else:
                if run: blocks.append(np.array(run)); run = []
                blocks.append(q); order.append(at); at += len(q)
        if run: blocks.append(np.array(run))
        return np.concatenate(blocks), [(order[k], b, p) for k, b, p in self.roofs]
