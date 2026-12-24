"""What years and people leave on and in a vehicle: tools to lay wear on its skin, clutter for its dash, marks for every ordinary car.
Which car carries what is in LIFE, one line per model. Everything is seeded by the model's name, so a build repeats itself."""
import math
import zlib

import numpy as np

import atlas
from carbody import Car
from lib import A, unit

TAU = 2 * math.pi
#      on the dash, at the glass, on the seats                      marks
LIFE = {
    'sedan': ('papers permit tree', 'chips leaves film mud scrape'), 'suburban': ('cup permit papers phone', 'chips leaves film mud key'),
    'hatch90': ('papers cup cap tree bag', 'chips leaves film mud lips blister scrape'), 'economy': ('club tissue papers tree', 'chips leaves film mud lips blister drip'),
    'midsize00': ('permit cup glasses jacket', 'chips leaves film mud scrape'), 'fullsize90': ('tissue papers shade box', 'chips leaves film mud lips blister drip'),
    'compact10': ('phone cup bag', 'chips leaves film mud'), 'midsize20': ('phone glasses permit', 'leaves film mud'), 'coupe': ('tree cap cup', 'chips leaves film mud key'),
    'estate': ('papers permit blanket', 'chips leaves film mud drip'), 'suv00': ('map cup child', 'chips leaves film mud lips'), 'crossover': ('phone tissue child', 'leaves film mud scrape'),
    'boxcar': ('plush tree cup', 'chips leaves film mud'), 'minivan': ('papers cup shade child', 'chips leaves film mud scrape'), 'truck10': ('cap papers permit helmet', 'chips leaves film mud key'),
    'truck90': ('papers map cup tree jacket', 'chips leaves film mud lips blister scrape drip'), 'van': ('papers map helmet cup permit box', 'chips leaves film mud lips blister drip scrape'),
}


def gradnormal(P, out):
    """Normals of a grid of points, on the side of `out`."""
    n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); n = unit(n)
    return n * np.where((n * A(out)).sum(-1, keepdims=True) < 0, -1, 1)


class Kit:
    """Needs m, the model, and s, its surface. polar() also reads S."""
    def surf(self, P, out, mat, part='body', **kw): P = A(P); self.m.grid(P, gradnormal(P, out), mat, part, **kw)

    def ink(self, name, dx, dy, n):
        """One solid colour of the atlas, for things whose colour no material has."""
        r = atlas.sticker(name); return np.tile([r[0] + (r[2] - r[0]) * dx, r[1] + (r[3] - r[1]) * dy], (n, 1))

    def inked(self, k, name, dx, dy):
        """Everything added since chunk k takes that colour."""
        for c in self.m.chunks[k:]: c['mat'] = 'decal'; c['uv'] = self.ink(name, dx, dy, len(c['pos']))

    def dent(self, parts, c, r, push, mats=None):
        """Pushes the sheet metal in around a point. push is a vector, r how far the bruise reaches."""
        c, push = A(c), A(push)
        for k in self.m.chunks:
            if k['part'] not in parts or mats and k['mat'] not in mats: continue
            q = k['pos'] - c; t = np.linalg.norm(q, axis=1) / r; w = t < 1
            if not w.any(): continue
            f = np.where(w, (1 - np.minimum(t, 1) ** 2) ** 2, 0)
            slope = np.where(w, 4 * t * (1 - np.minimum(t, 1) ** 2) / r, 0)[:, None] * (k['nrm'] @ push)[:, None]
            k['nrm'] = unit(k['nrm'] + q / np.maximum(t * r, 1e-6)[:, None] * slope); k['pos'] = k['pos'] + push * f[:, None]

    def wear(self, P, name, part='body', off=.0022, keep=None, surf=None, detail=2, flipu=False, flipv=False):
        """A worn patch that follows the surface: P is a grid of points on it, first axis along the picture, second down."""
        P = A(P); a, b = P.shape[:2]; n = (surf or self.s).normal(P.reshape(-1, 3)); u0, v0, u1, v1 = atlas.wear(name); e = 1.5 / 2048
        u, v = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'); u = 1 - u if flipu else u; v = 1 - v if flipv else v
        uv = np.stack([u0 + e + (u1 - u0 - 2 * e) * u, v0 + e + (v1 - v0 - 2 * e) * v], -1).reshape(-1, 2)
        i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); q = lambda x, y: x * b + y
        T = np.vstack([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
        if keep is not None: T = T[keep(P.reshape(-1, 3))[T].all(1)]
        self.m.add(P.reshape(-1, 3) + n * off, n, T, 'decal', part, uv, detail=detail)

    def sidegrid(self, z, y, sx=1): return self.s.side([(a, b) for a in z for b in y]).reshape(len(z), len(y), 3) * [sx, 1, 1]
    def topgrid(self, x, z): return self.s.top([(a, b) for a in x for b in z]).reshape(len(x), len(z), 3)

    def polar(self, ax, a0, a1, r0, r1, n, k, sx=1):
        """Round a wheel arch: angle from straight back over the top, then outward."""
        t = np.radians(np.linspace(a0, a1, n)); r = np.linspace(r0, r1, k); p = 2 / self.S['archp']; c, s = np.cos(t), np.sin(t)
        c, s = np.sign(c) * np.abs(c) ** p, np.sign(s) * np.abs(s) ** p
        q = np.stack([ax + c[:, None] * r, self.S['tyre'] + s[:, None] * r], -1)
        return self.s.side(q.reshape(-1, 2)).reshape(n, k, 3) * [sx, 1, 1]

    def swept(self, c, rim, prof, mat, part='body', up=None, **kw): self.m.lathe(A(c), up or [0, 1, 0], prof, mat, part, seg=rim, **kw)

    # ------------------------------------------------ things people leave
    def sheet(self, c, w, h, turn, name, lean=.0):
        """Paper on something level."""
        a = A([math.cos(turn), 0, math.sin(turn)]); f = A([math.sin(turn), lean, -math.cos(turn)]); self.m.quad(A(c) + [0, .003, 0], a * w, f * h, atlas.wear(name), detail=2)

    def cup(self, c):
        self.m.lathe(c, [0, 1, 0], [(.03, 0), (.039, .098), (.041, .1), (.041, .104), (.03, .106), (0, .106)], 'headliner', seg=12, detail=2); self.m.lathe(A(c) + [0, .027, 0], [0, 1, 0], [(.0345, 0), (.0375, .045)], 'leather', seg=12, detail=2)

    def cap(self, c):
        m = self.m; c = A(c); th = np.linspace(0, TAU, 13); ph = np.linspace(0, math.pi / 2, 5); k = len(m.chunks)
        self.surf(A([[(c[0] + math.cos(a) * math.cos(p) * .082, c[1] + .07 * math.sin(p) ** .75, c[2] + math.sin(a) * math.cos(p) * .098) for p in ph] for a in th]), [0, 1, 0], 'cloth', detail=2)
        m.chunks[-1]['nrm'] = unit((m.chunks[-1]['pos'] - c) * [1, 1.1, 1]); a = np.linspace(-1.1, 1.1, 8) + math.pi / 2 - .5
        self.surf(A([[(c[0] + math.cos(q) * r * (.082 if r <= 1 else .1), c[1] + .008 - (r - 1) * .02, c[2] + math.sin(q) * r * .098) for r in (.95, 1.3, 1.62)] for q in a]), [0, 1, 0], 'cloth', detail=2); self.inked(k, 'BOBCAD', .05, .1)

    def glasses(self, c):
        m = self.m; g = A(c) + [0, .02, 0]
        for sx in (-1, 1):
            t = np.linspace(0, TAU, 11)[:-1]; q = np.c_[g[0] + sx * .033 + np.cos(t) * .026, g[1] + np.sin(t) * .019, np.full(10, g[2])]
            for d in (1., -1.): m.add(np.vstack([q, q.mean(0)]), np.tile([0, 0, d], (11, 1)), [(i, (i + 1) % 10, 10) for i in range(10)], 'frit', detail=2)
            m.tube(np.vstack([q, q[:1]]), .0022, 'trim', seg=4, smooth=False, detail=2); m.tube([g + [sx * .06, .01, 0], g + [sx * .062, .008, -.09], g + [sx * .058, -.01, -.12]], .0025, 'trim', seg=4, detail=2)

    def tree(self, c, turn=.45):
        """An air freshener on its string."""
        m = self.m; c = A(c); m.cyl(c, c - [0, .1, 0], .0012, 'rope', seg=4, detail=2)
        p = A([(0, .05), (.022, .018), (.012, .02), (.03, -.012), (.016, -.01), (.036, -.042), (.007, -.042), (.007, -.056), (-.007, -.056), (-.007, -.042), (-.036, -.042), (-.016, -.01), (-.03, -.012), (-.012, .02), (-.022, .018), (0, -.01)])
        r = A([math.cos(turn), 0, math.sin(turn)]); n = A([-math.sin(turn), 0, math.cos(turn)]); q = c - [0, .145, 0] + p[:, :1] * r + p[:, 1:] * A([0, 1, 0])
        for d in (1, -1): m.add(q + n * .001 * d, np.tile(n * d, (16, 1)), [(i, (i + 1) % 15, 15) for i in range(15)], 'decal', uv=self.ink('PERMIT', .04, .92, 16), detail=2)

    def tissue(self, c):
        m = self.m; c = A(c); k = len(m.chunks); m.box(c + [0, .035, 0], [.11, .035, .058], 'cloth', r=.005, rot=(0, .2, 0), detail=2); self.inked(k, 'MESS', .06, .56)
        self.surf(A([[c + [(a - .5) * .07, .068 + b * .05 * (1 - .5 * abs(a - .5)), .012 * math.sin(a * 9) * (1 + b)] for b in (0, .6, 1)] for a in np.linspace(0, 1, 6)]), [0, .3, 1], 'headliner', detail=2)

    def phone(self, c):
        """A holder on its sucker with the cable that never leaves it."""
        m = self.m; c = A(c); m.lathe(c, [0, 1, 0], [(.034, 0), (.03, .012), (.01, .02), (0, .02)], 'plastic', seg=12, detail=2); m.tube([c + [0, .015, 0], c + [0, .05, .01], c + [0, .075, .04]], .006, 'trim', seg=6, detail=2)
        m.box(c + [0, .085, .045], [.034, .05, .005], 'trim', r=.004, rot=(-.25, .15, 0), detail=2); m.tube([c + [0, .04, .05], c + [.03, .01, .06], c + [.09, .004, .05], c + [.15, -.03, .1]], .002, 'headliner', seg=4, detail=2)

    def plush(self, c):
        m = self.m; c = A(c)
        for o, r in (((0, .05, 0), .05), ((0, .12, .006), .036), ((-.028, .148, 0), .014), ((.028, .148, 0), .014), ((-.05, .06, .03), .02), ((.05, .06, .03), .02), ((-.03, .015, .05), .022), ((.03, .015, .05), .022)):
            p = np.linspace(-math.pi / 2, math.pi / 2, 6); m.lathe(c + A(o), [0, 1, 0], [(max(r * math.cos(a), 0), r * math.sin(a)) for a in p], 'hide', seg=9, detail=2)

    def helmet(self, c):
        m = self.m; c = A(c); k = len(m.chunks); p = np.linspace(0, math.pi / 2, 6); m.lathe(c, [0, 1, .15], [(.15, 0), (.15, .006), (.125, .01)] + [(.122 * math.cos(a), .01 + .125 * math.sin(a)) for a in p[1:]], 'headliner', seg=18, detail=2); self.inked(k, 'FLEET', .05, .1)

    def shade(self, y0):
        """A folding sunshade behind the windscreen, a little crooked, silver outside."""
        S, m, s = self.S, self.m, self.s; y1 = S['ws'][1][1] - .13; w = S['gwr'] - .12; n = 17; P = []
        for i, u in enumerate(np.linspace(-1, 1, n)):
            col = s.front([(u * w * (1.12 - .12 * v), y0 + .02 + (y1 - y0) * v + .02 * u) for v in (0, .5, 1)], self.zin); P.append(col - s.normal(col) * (.045 + .014 * (i % 2)))
        P = A(P); f = unit(s.normal(P.reshape(-1, 3))).reshape(P.shape); t = unit(np.gradient(P, axis=0)); N = unit(f + t * (.5 * np.where(np.arange(n) % 2, 1, -1))[:, None, None]); m.grid(P, N, 'alu', detail=1); m.grid(P - f * .003, -N, 'headliner', detail=1)

    def child(self, x, hip, z):
        m = self.m; m.box([x, hip + .05, z - .12], [.2, .06, .19], 'plastic', r=.05, seg=2, rot=(-.15, 0, 0), detail=1); m.box([x, hip + .32, z + .06], [.19, .27, .05], 'plastic', r=.05, seg=2, rot=(.3, 0, 0), detail=1); m.box([x, hip + .32, z + .015], [.13, .24, .03], 'cloth', r=.028, seg=2, puff=.01, rot=(.3, 0, 0), detail=2)
        for sx in (-1, 1): m.box([x + sx * .19, hip + .24, z - .04], [.022, .17, .13], 'plastic', r=.02, seg=2, rot=(.2, 0, 0), detail=1); m.sweep([(x + sx * .05, hip + .5, z + .09), (x + sx * .05, hip + .3, z - .03), (x, hip + .13, z - .11)], [(-.012, -.001), (.012, -.001), (.012, .001), (-.012, .001)], 'trim', up=(0, .3, -1), detail=2)
        m.box([x, hip + .13, z - .115], [.02, .025, .008], 'lensRed', r=.004, rot=(.3, 0, 0), detail=2)

    def heapcloth(self, c, w, h, d, mat, seed):
        """Something soft that was thrown down: a coat, a blanket."""
        r = np.random.default_rng(seed); u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 9), indexing='ij'); q = np.clip(1 - np.abs(u) ** 3, 0, 1) * np.clip(1 - np.abs(v) ** 3, 0, 1); a, b, e = r.uniform(0, TAU, 3)
        y = q ** .6 * h * (.75 + .25 * np.sin(u * 5 + v * 2 + a) + .15 * np.sin(v * 8 - u * 3 + b)); P = np.stack([c[0] + u * w * (1 + .1 * np.sin(v * 4 + e)), c[1] + y, c[2] + v * d * (1 + .12 * np.sin(u * 4 + a))], -1); self.surf(P, [0, 1, 0], mat, detail=2)

    def bag(self, c):
        m = self.m; c = A(c); m.box(c + [0, .17, 0], [.15, .19, .1], 'canvas', r=.06, seg=2, puff=.02, rot=(.25, .3, 0), detail=2); m.box(c + [.0, .12, -.1], [.11, .09, .035], 'canvas', r=.03, seg=2, rot=(.25, .3, 0), detail=2); m.tube([c + [-.05, .34, .03], c + [0, .4, .05], c + [.05, .34, .03]], .007, 'trim', seg=5, detail=2)


class Aged(Kit, Car):
    """An ordinary car that somebody uses."""
    def build(self):
        super().build(); has, marks = LIFE.get(self.m.name, ('papers', 'film')); self.rng = np.random.default_rng(zlib.crc32(self.m.name.encode())); self.litter(has.split()); self.age(marks.split()); self.S.get('cargoVan') and self.vandoors(); self.m.meta['keepDecals'] = True; return self.m

    def litter(self, has):
        S, m, s, b, r = self.S, self.m, self.s, self.b, self.rng; belt = S['belt']; xd, zd, hip = S['hipX'], S['hipZ'], S['hip']; z0 = S['ws'][0][0] + .02; y = belt - .055 + .022; hw = float(b.gw(belt, z0 + .4)) - .2
        spots = iter([(x, z0 + .33 + dz) for x, dz in ((hw * .8, 0.), (hw * .2, .03), (hw * .5, .05), (-hw * .95, .02), (0, .0), (hw, .05))]); yt = S['ws'][1][1] - .1; zt = float(b.zws(yt)) + .09
        for what in has:
            if what in ('papers', 'map', 'cup', 'cap', 'glasses', 'tissue', 'phone', 'plush'):
                x, z = next(spots); c = A([x, y, z])
                if what == 'papers': self.sheet(c, .05, .1, r.uniform(-.9, .9), 'PAPER'); self.sheet(c + [.03, .002, .02], .04, .02, r.uniform(-.6, .6), 'NOTE')
                elif what == 'map': self.sheet(c, .11, .11, r.uniform(-.5, .5), 'MAP')
                else: getattr(self, what)(c)
            elif what == 'tree': self.tree([.01, yt - .05, zt + .004], r.uniform(.2, 1.2))
            elif what == 'permit':
                xw = float(b.gw(S['ws'][0][1] + .08, b.zws(S['ws'][0][1] + .08))) - .16; q = s.front([(xw, S['ws'][0][1] + .1)], self.zin)[0]; n = s.normal(q[None])[0]; e = unit(np.cross([0, 1, 0], n)); m.quad(q - n * .016, e * .035, np.cross(n, e) * .022, atlas.sticker('PERMIT'), part='glassWS', detail=2)
            elif what == 'shade': self.shade(S['ws'][0][1])
            elif what == 'child': self.child(xd * .95, hip, S.get('rows', [zd + .9])[0])
            elif what == 'club':  # a red bar across the steering wheel
                w = next(p for p in m.parts if p['name'] == 'steering'); c, ax = A(w['pivot']), A(w['axis']); k = len(m.chunks); d = unit(A([1, 0, 0]) * .86 + np.cross(ax, [1, 0, 0]) * .5); m.cyl(c + ax * .022 - d * .19, c + ax * .022 + d * .4, .013, 'chrome', 'steering', seg=8, detail=2); self.inked(k, 'MESS', .06, .56); m.box(c + ax * .024 + d * .06, [.045, .02, .02], 'trim', 'steering', r=.008, detail=2)
            elif what == 'jacket': self.heapcloth([xd, hip - .02, zd - .16], .19, .1, .2, 'canvas', 5)
            elif what == 'blanket': self.heapcloth([0, hip + .0, S.get('rows', [zd + .9])[0] - .16], .42, .09, .2, 'hide', 6)
            elif what == 'bag': self.bag([xd * .9, hip - .06, zd - .16])
            elif what == 'helmet': self.helmet([xd, hip - .03, zd - .2])
            elif what == 'box':
                z = S['rows'][0] if S.get('rows') else zd + .9; yb = hip if S.get('rows') else S['floor']
                m.box([-xd * .6, yb + .12, z - .1], [.2, .14, .16], 'canvas', r=.006, rot=(0, .2, 0), detail=2); m.box([xd * .5, yb + .08, z - .05], [.17, .1, .2], 'hide', r=.006, rot=(0, -.15, 0), detail=2)

    def age(self, marks):
        S, s, m, r = self.S, self.s, self.m, self.rng; F, R, ar, tw = S['axF'], S['axR'], S['arch'], S['W']; S.setdefault('archp', 2.2); d1, d2 = S['doors'][:2]; rk, yb = S['rocker'], S['botY']; zts, zn = S.get('zts', S['seamR']), S['nose'][0][1]; side = lambda sx: 'R' if sx > 0 else 'L'
        x = lambda z, y: float(s.side([(z, y)])[0][0]); four = len(S['doors']) > 2; back = min(S['bed'][1] if S.get('bed') else zts, zts) - .012; ytop = S['belt'] - .16
        for sx, z, part in ((1, r.uniform(d1 + .3, d2 - .3), 'doorFR'), (-1, r.uniform(d1 + .3, d2 - .3), 'doorFL'), (r.choice([-1, 1]), F - ar * .3, 'fender')):  # doors opened against it
            y = r.uniform(rk + .2, S['belt'] - .22) if part != 'fender' else S['tyre'] + ar + .07; part = part if part != 'fender' else 'fenderF' + side(sx); self.dent({part}, [sx * x(z, y), y, z], r.uniform(.09, .17), [-sx * r.uniform(.006, .012), 0, 0], {'paint'})
        for k in marks:
            if k == 'mud':
                for sx in (1, -1):
                    for ax, h in ((F, .42), (R, .4)):
                        P = self.polar(ax, 34, -30, ar + .004, ar + h, 9, 8, sx)
                        if ax == F: self.wear(P, 'MUD', 'fenderF' + side(sx), .0028, lambda p: (p[:, 2] < d1 - .005) & (p[:, 1] > yb + .015)); self.wear(P, 'MUD', 'doorF' + side(sx), .0028, lambda p: (p[:, 2] > d1 + .005) & (p[:, 1] > rk + .006))
                        else: self.wear(P, 'MUD', 'body', .0028, lambda p: (p[:, 1] > max(yb + .09, S['bumpR'][1] + .012 if not S.get('oldR') else 0)) & (p[:, 2] < back))
            elif k == 'lips':
                for sx in (1, -1):
                    for ax, part, a0, a1 in ((F, 'fenderF' + side(sx), 8, 150), (R, 'body', 8, 82 if four else 160)): self.wear(self.polar(ax, a1, a0, ar + .06, ar + .002, 22, 3, sx), 'LIP', part, flipu=sx < 0)
                    self.wear(self.sidegrid(np.linspace(d1 + .02, d2 - .02, 8), [rk + .05, rk + .004], sx), 'LIP', 'doorF' + side(sx), flipu=sx > 0)
            elif k == 'blister':
                for sx in (1, -1): self.wear(self.sidegrid(np.linspace(d1 - .19, d1 - .03, 3), [yb + .3, yb + .2, yb + .1], sx), 'BLISTER', 'fenderF' + side(sx), flipu=sx > 0, keep=lambda p: np.hypot(p[:, 2] - F, p[:, 1] - S['tyre']) > ar + .01)
            elif k == 'chips':
                y0 = zn + S.get('bowF', .1) * .3 + .12
                for a in (-.42, -.02, .32): self.wear(self.topgrid(np.linspace(a * tw, (a + .3) * tw, 5), np.linspace(y0 + .17, y0, 3)), 'CHIPS', 'hood', flipu=a > 0)
            elif k == 'leaves':  # washed into the well below the windscreen
                zc = S['ws'][0][0]
                for i in range(7):
                    u = r.uniform(-.78, .78); a = r.uniform(0, TAU); c = s.top([(u * S['gwb'], zc + S.get('wbow', .16) * u * u - r.uniform(.03, .1))])[0]; n = s.normal(c[None])[0]; e = unit(np.cross(n, [math.cos(a), 0, math.sin(a)])); g = r.uniform(.8, 1.3); f = r.integers(0, 3)
                    u0, v0, u1, v1 = atlas.wear('LEAF'); m.quad(c + n * (.006 + .002 * i), e * .036 * g, np.cross(n, e) * .036 * g, (u0 + (u1 - u0) * f / 3, v0, u0 + (u1 - u0) * (f + 1) / 3, v1), detail=2)
            elif k == 'film':
                w = float(self.b.gw(S['ws'][0][1] + .04, self.b.zws(S['ws'][0][1] + .04))) - .12
                for a, b_ in ((-w, -.02), (.02, w)): self.wear(s.front([(p, q) for p in np.linspace(a, b_, 7) for q in np.linspace(S['ws'][0][1] + .075, S['ws'][0][1] + .03, 3)], self.zin).reshape(7, 3, 3), 'FILM', 'glassWS', .003)
            elif k == 'scrape':
                sx = r.choice([-1, 1]); z = R + ar + .03; y = S['tyre'] + ar * .75
                if back - z > .2: self.wear(self.sidegrid(np.linspace(z, back, 6), np.linspace(y + .12, y, 4), sx), 'SCRAPE', off=.0024, flipu=sx < 0, keep=lambda p: p[:, 1] > S['bumpR'][1] + .01)
                if not S.get('oldF'): self.wear(self.sidegrid(np.linspace(zn + .2, F - ar - .05, 5), np.linspace(S['bumpF'][1] - .06, S['bumpF'][0] + .08, 4), -sx), 'SCRAPE', 'bumperF', .0024, flipu=sx > 0)
            elif k == 'key': sx = r.choice([-1, 1]); self.wear(self.sidegrid(np.linspace(d1 + .1, d2 - .25, 9), [ytop + .04, ytop - .04], sx), 'KEY', 'doorF' + side(sx), .0024, flipu=sx > 0)
            elif k == 'drip':
                for sx in (1, -1): z = S['mirror'][0]; self.wear(self.sidegrid(np.linspace(z - .05, z + .07, 3), np.linspace(S['belt'] - .05, S['belt'] - .22, 4), sx), 'DRIP', 'doorF' + side(sx), keep=lambda p: p[:, 2] > d1 + .005)

    def seam(self, P, part='body', w=.0035, mat='under', up=None):
        """A gap between two panels, as a dark line with a lip."""
        n = self.s.normal(A(P)); self.m.sweep(A(P) + n * .0006, [(-w, -.004), (w, -.004), (w * .8, .0012), (-w * .8, .0012)], mat, part, up=n, detail=1)

    def vandoors(self):
        S, s, m = self.S, self.s, self.m; W = S['W']; y0, y1 = S['bumpR'][1] + .03, S['bl'][0][1] - .04; rr = lambda pts: s.rear(pts, self.zin)
        self.seam(rr([(.0, y) for y in np.linspace(y0, S['belt'] + .02, 12)]), 'tailgate'); m.box(rr([(.0, (y1 + S['belt']) / 2)])[0] + [0, .0, .004], [.02, (y1 - S['belt']) / 2 + .02, .012], 'trim', 'tailgate', r=.006, detail=1)
        q = rr([(.07, S['belt'] - .1)])[0]; m.box(q + [0, 0, .004], [.03, .05, .008], 'trim', 'tailgate', r=.006, detail=1); m.box(q + [0, 0, .022], [.011, .042, .006], 'chrome', 'tailgate', r=.004, detail=1)
        for sx in (-1, 1):
            for y in (y0 + .12, S['belt'] - .02, y1 - .06):  # hinges stand proud and rust
                q = rr([(sx * (float(np.interp(y, *zip(*[(b, a) for b, a in S['gateX']]))) - .05), y)])[0]; m.box(q + [0, 0, .006], [.05, .02, .007], 'steel', 'tailgate', r=.004, detail=1); m.cyl(q + [sx * .05, -.028, .008], q + [sx * .05, .028, .008], .009, 'steel', 'tailgate', seg=8, detail=1)
        # right: a sliding door behind the front one, its rail along the flank
        z0, z1, yt, yb = S['doors'][1] + .06, S['doors'][1] + 1.16, S['belt'] + .56, S['rocker']; self.seam(s.side([(z0, y) for y in np.linspace(yb, yt, 22)])); self.seam(s.side([(z1, y) for y in np.linspace(yt, S['belt'] - .3, 16)])); self.seam(s.side([(z, yt) for z in np.linspace(z0, z1, 12)])); self.seam(s.side([(z, yb) for z in np.linspace(z0, min(z1, S['axR'] - S['arch'] - .02), 12)]))
        q = s.side([(z, S['belt'] - .12) for z in np.linspace(z1 - .04, S['zts'] - .06, 12)]); n = s.normal(q); m.sweep(q + n * .002, [(-.022, -.004), (.022, -.004), (.022, .008), (.008, .008), (.006, .001), (-.006, .001), (-.008, .008), (-.022, .008)], 'steel', up=n, detail=1)
        q = s.side([(z0 + .11, S['belt'] - .1)])[0]; m.box(q + [.004, 0, 0], [.008, .026, .055], 'trim', r=.006, detail=1); m.box(q + [.018, 0, 0], [.006, .01, .045], 'chrome', r=.004, detail=1)
        self.wear(self.sidegrid(np.linspace(z1 - .02, z1 + .3, 5), np.linspace(S['belt'] - .15, S['belt'] - .42, 4), 1), 'DRIP')
        # the firm's name on a dark band, both sides
        for sx in (1, -1):
            u0, v0, u1, v1 = atlas.sign('TOW'); z = np.linspace(z1 + .08, z1 + 1.42, 8) if z1 + 1.42 < S['zts'] else np.linspace(z1 + .02, S['zts'] - .12, 8); h = (z[-1] - z[0]) / 16; yc = S['belt'] + .24; P = self.sidegrid(z, np.linspace(yc + h * 1.25, yc - h * 1.25, 4), sx); n = s.normal(P.reshape(-1, 3)).reshape(P.shape); m.grid(P + n * .0015, n, 'paint2', detail=0)
            P = self.sidegrid(z, np.linspace(yc + h, yc - h, 4), sx); q = P.reshape(-1, 3); n = s.normal(q); u, v = np.meshgrid(np.linspace(0, 1, 8), np.linspace(0, 1, 4), indexing='ij'); u = 1 - u if sx > 0 else u; i, j = [w.ravel() for w in np.meshgrid(np.arange(7), np.arange(3), indexing='ij')]; e = i * 4 + j; T = np.vstack([np.c_[e, e + 4, e + 5], np.c_[e, e + 5, e + 1]])
            m.add(q + n * .003, n, T, 'decal', 'body', np.stack([u0 + (u1 - u0) * u, v0 + (v1 - v0) * v], -1).reshape(-1, 2), detail=0)
