"""Three cars that burnt out weeks ago: a saloon, an estate on high wheels, a small pickup. Models of their own, not cars in black.
blender -b --python wrecks.py -- wreckSedan|wreckWagon|wreckTruck [--fast]

What a fire of an hour leaves of a car, as anybody can see beside a road (general knowledge, no single picture was copied):
- Paint is gone. The sheet is pale grey with ash where it was hottest and orange with rust after the first rain. It is not black: soot stays
  only where the fire was cool, low on the outside and in corners.
- Everything soft is gone: glass, lamps, plastic bumpers, grille, trim, dash, cloth, foam, tyres. What was behind it shows: the beam of the
  bumper, the radiator, springs of the seats, the bare ring of the steering wheel.
- The car sits on its rims, a hand lower than before, with loops of steel wire from the tyres round them.
- The roof sinks in the middle, the bonnet arches, thin sheet ripples. Aluminium wheels and the engine's covers run and lie on the ground as puddles.
"""
import json, math, os, subprocess, sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carbody import Car, wheel
from cars import cars
from lib import A, clean, unit

TAU = 2 * math.pi
BASE = {'wreckSedan': ('midsize00', dict(rim='steel', rimR=.195, wheels='alloy')), 'wreckWagon': ('suv00', dict(rim='steel', rimR=.2)), 'wreckTruck': ('truck90', dict(rim='steel', rimR=.185))}


def noise(P, f, seed):
    """Smooth, the same at the same place, so that seams stay shut."""
    r = np.random.default_rng(seed); out = 0
    for k in range(5):
        w = r.normal(size=3); w *= f * (1 + k * .55) / np.linalg.norm(w); out = out + np.sin(P @ w + r.uniform(0, TAU)) / (1 + k * .5)
    return out / 2.4


class Wreck(Car):
    def __init__(self, name, S, seed):
        S = dict(S); S.update(antenna=None, racks=None, stickers=[], badgeR=None, badgeF=None, mould=[], bumpStrip=None, sideMat='paint', beltMat='rubber'); S.pop('quarterMat', None)
        super().__init__(name, S, None); self.rng = np.random.default_rng(seed); self.seed = seed; self.kind = name

    # ---- what the fire took
    def plate(self, *a): pass
    def mirrors(self): pass
    def fittings(self, *a): pass
    def glass(self, name, chart, loop, parent, mirror=False, trim=False): self.S.setdefault('panes', []).append((name, A(loop), mirror))
    def lamp(self, chart, uv, part, lens, bulbs, depth=.09, ribs=0, off=0, mirror=True, **k):
        """An empty socket with a scrap of its bracket."""
        m, s = self.m, self.s; uv = clean(uv); P = chart.fwd(uv); n = unit(s.normal(P).mean(0)); c = P.mean(0); d = -unit(n * [.35, .2, 1])
        R = A([P - n * .004, c + (P - c) * .96 + d * depth * .6, c + (P - c) * .7 + d * depth * 1.3]); N = np.stack([unit(c - P) - d * .3 * i for i in range(3)])
        m.grid(R, N, 'under', part, closev=True, mirror=mirror, detail=0); q = R[2]; k_ = len(q); m.add(np.vstack([q, q.mean(0)]), np.tile(-d, (k_ + 1, 1)), [(i, (i + 1) % k_, k_) for i in range(k_)], 'under', part, mirror=mirror, detail=0)
    def grille(self, ch, uv, part, bars): pass  # a hole: the radiator stands behind it

    def wheels(self):
        S, m, r = self.S, self.m, self.rng; rr = S['rimR'] + .02
        for tag, ax in (('F', S['axF']), ('R', S['axR'])):
            k = len(m.chunks); pn = 'wheel' + tag + 'R'; wheel(m, pn, [S['track'] / 2, S['tyre'], ax], S['tyre'], S['tyreW'], 'steel', S['rimR'], 'steel')
            m.chunks[k:] = [c for c in m.chunks[k:] if c['mat'] != 'tyre' and c['mat'] != 'rubber']
            for sx in (1, -1):  # the bead and the belts of the tyre: wire, slack, on the ground
                for j in range(9):
                    t = np.linspace(0, TAU, 41)[:-1]; slack = r.uniform(.004, .05); a, b = r.uniform(0, TAU, 2)
                    y = np.cos(t) * (rr + slack * (.5 + .5 * np.sin(2 * t + a))); z = np.sin(t) * (rr + slack * (1 + .4 * np.sin(3 * t + b))) ; y = np.maximum(y - slack * .8, -rr - .004 + r.uniform(0, .006))
                    x = sx * (S['track'] / 2 + r.uniform(-.5, .5) * S['tyreW'] + .012 * np.sin(2 * t + b))
                    m.tube(np.c_[np.broadcast_to(x, t.shape), S['tyre'] + y, ax + z], .0022, 'steel', pn if sx > 0 else pn[:-1] + 'L', seg=4, smooth=False, detail=2 if j > 2 else 1)

    def cabin(self):
        S, m = self.S, self.m; belt, yf, W, hip, zd, xd = S['belt'], S['floor'], S['W'], S['hip'], S['hipZ'], S['hipX']; z0 = S['ws'][0][0] + .02; z1 = S.get('cabEnd', S['bl'][1][0] if not S.get('gate') else S['seamR'] + .1) - .05
        m.box([0, yf - .02, (z0 + z1) / 2 - .1], [W - .17, .025, (z1 - z0) / 2 + .15], 'steel', r=.01, sub=8); m.box([0, (yf + belt) / 2 - .08, z0 - .03], [W - .16, (belt - yf) / 2 - .04, .015], 'steel', r=.01, sub=4)
        m.box([0, yf + .05, (z0 + z1) / 2 - .1], [.12, .07, (z1 - z0) / 2], 'steel', r=.05, seg=2)
        rod = lambda p, r=.008, d=1, **k: m.tube(A(p), r, 'steel', smooth=False, seg=6, detail=d, **k)
        # behind the dash only its beam, the column and a bare ring
        y, z = belt - .13, z0 + .28; rod([(-W + .12, y, z), (W - .12, y, z)], .022); wc = A([-xd, belt - .06, zd - .5]); tilt = .5; up, n = A([0, math.cos(tilt), -math.sin(tilt)]), A([0, math.sin(tilt), math.cos(tilt)])
        t = np.linspace(0, TAU, 33)[:-1]; ring = wc + np.cos(t)[:, None] * A([1, 0, 0]) * .18 + np.sin(t)[:, None] * up * .18 - n * (.05 * np.maximum(np.sin(t + 2.4), 0) ** 2)[:, None]
        rod(np.vstack([ring, ring[:1]]), .0055); rod([wc - n * .03, wc - n * .42], .018)
        for a in (.2, 2.9, 4.7): rod([wc - n * .03, wc + (math.cos(a) * A([1, 0, 0]) + math.sin(a) * up) * .18], .005)
        for x in (-.3, 0, .28): rod([(x, y, z), (x * 1.05, yf, z + .1)], .009); rod([(x, y + .02, z), (x + .05, y + .1, z - .12)], .004, 2)
        for x0, x1, y0 in ((.12, .5, y - .12), (-.1, .1, y - .1)): m.box([(x0 + x1) / 2, y0, z + .04], [(x1 - x0) / 2, .06, .05], 'steel', r=.004, rot=(.2, 0, .06), detail=1)
        def springs(x, z, w, back, lean, deep=.22):
            """What a seat is under its cover: a frame, a hoop and zigzag springs."""
            fr = lambda u, v: A([x + u * w, hip - .1 + .03 * v, z - .06 + (v - 1) * deep]); bk = lambda u, v: A([x + u * w * (1 - .1 * v), hip - .06 + v * back * math.cos(lean), z + .03 + v * back * math.sin(lean)])
            rod([fr(-1, -1), fr(1, -1), fr(1, 1), fr(-1, 1), fr(-1, -1)], .012); rod([bk(-1, 0), bk(-1, .85), bk(-.7, 1), bk(.7, 1), bk(1, .85), bk(1, 0)], .012)
            for u in (-.85, .85): rod([fr(u, -.9), (x + u * w, yf, z - .5)], .012); rod([fr(u, .9), (x + u * w, yf, z)], .012)
            n = max(4, int(w / .055))
            for i in range(n):
                u = -1 + (2 * i + 1) / n; k = np.arange(19); zz = np.where(k // 1 % 2, .35, -.35) / n; sag = .05 * np.sin(k / 18 * math.pi)
                rod([fr(u + a, -1 + 2 * j / 18) - [0, s, 0] for a, j, s in zip(zz, k, sag)], .0028, 2); rod([bk(u + a, j / 18) + [0, 0, s] for a, j, s in zip(zz, k, sag)], .0028, 2)
            for v in (.3, .65): rod([bk(-.98, v), bk(.98, v)], .004, 1)
        for sx in (-1, 1): springs(sx * xd, zd + .02 * sx, S.get('seatW', .245) * .92, S.get('backH', .58) * .92, .3 if sx < 0 else .85)
        for z in S.get('rows', [])[:1]: springs(0, z, min(W - .3, xd + .22), .5, .4)
        # what fell from the roof: ash in heaps
        for i in range(7): self.heap([self.rng.uniform(-.6, .6) * W, yf + .004, self.rng.uniform(z0 + .3, z1 - .2)], self.rng.uniform(.1, .24), self.rng.uniform(.02, .05))
        self.engine()

    def heap(self, c, r, h, mat='headliner', part='body'):
        n = 11; t = np.linspace(0, TAU, n + 1)[:-1]; e = 1 + .3 * np.sin(2 * t + c[0] * 9) + .2 * np.sin(3 * t + c[2] * 7); V = [A(c) + [0, h, 0]]; N = [A([0, 1., 0])]
        for f, y in ((.45, .7), (1, 0)):
            for a, k in zip(t, e): V.append(A(c) + [math.cos(a) * r * k * f, h * y, math.sin(a) * r * k * f]); N.append(unit(A([math.cos(a) * h * 1.6, r * .6, math.sin(a) * h * 1.6])))
        T = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [q for i in range(n) for q in ((1 + i, 1 + n + i, 1 + n + (i + 1) % n), (1 + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n))]
        self.m.add(V, N, T, mat, part, detail=1)

    def engine(self):
        """Under the arched bonnet: a block, a leaning radiator, strut towers, a battery's tray, hoses that are only wire now."""
        S, m, r = self.S, self.m, self.rng; zn, ax, W = S['nose'][0][1], S['axF'], S['W']; yh = S['hoodF']; y0 = S['tyre'] + .02; z = (zn + S['ws'][0][0]) / 2 + .02
        m.box([.04, y0 + .13, z], [.24, .17, .17], 'iron', r=.03, seg=2, rot=(.12, 0, 0)); m.box([.02, y0 + .33, z + .03], [.22, .06, .1], 'alu', r=.03, seg=2, rot=(.16, 0, .05))
        for i in range(4): m.cyl([-.13 + i * .1, y0 + .28, z - .1], [-.13 + i * .1, y0 + .14, z - .22], .021, 'iron', seg=8)
        for x, y, q in ((.22, .22, .07), (.2, .08, .09), (.26, .02, .05)): m.lathe([x + .06, y0 + y, z - .02 * q], [1, 0, 0], [(0, 0), (q, 0), (q, .012), (q * .8, .018), (q, .024), (q, .036), (0, .036)], 'iron', seg=16, detail=1)
        yr = (S['bumpF'][0] + yh) / 2; h = (yh - S['bumpF'][0]) / 2 - .05; zr = zn + .24
        m.box([0, yr, zr], [W * .44, h, .02], 'under', r=.004, rot=(.1, 0, .03))
        for i in range(13): k = -1 + 2 * (i + .5) / 13; m.box([k * W * .42, yr, zr - .024], [.0035, h * .95, .006], 'steel', r=.002, rot=(.1, 0, .03), detail=1)
        for y in (yr - h, yr + h): m.box([0, y, zr - .01], [W * .8, .025, .035], 'steel', r=.01)
        for sx in (-1, 1): m.lathe([sx * W * .62, y0 + .28, ax], [0, 1, 0], [(.13, -.3), (.12, .02), (.08, .05), (0, .055)], 'steel', seg=14); m.box([sx * W * .66, y0 + .16, (zn + S['ws'][0][0]) / 2 + .05], [.02, .15, (S['ws'][0][0] - zn) / 2 - .12], 'steel', r=.01)
        m.box([-W * .5, y0 + .2, zn + .5], [.09, .008, .12], 'steel', r=.004, rot=(.1, .1, 0), detail=1)
        for i in range(5):
            p = [A([r.uniform(-.5, .5) * W, y0 + r.uniform(.15, .38), z + r.uniform(-.25, .3)]) for _ in range(4)]; m.tube(p, .004, 'steel', seg=5, step=.05, detail=2)

    def bumper(self, end, y0, y1, prof, ar):
        """The steel bar stayed, dull and bent at one end."""
        super().bumper(end, y0, y1, prof, ar)

    # ---- after everything stands
    def after(self):
        S, m, r = self.S, self.m, self.rng; gone = {'glass', 'frit', 'decal', 'gauge', 'rubber', 'trim', 'lensClear', 'lensRed', 'lensAmber', 'bulbHead', 'bulbTail', 'bulbTurn', 'bulbReverse', 'reflector', 'cloth', 'carpet'}
        plastic = not S.get('oldF')
        keep = []
        for c in m.chunks:
            if c['part'] in ('bumperF', 'bumperR'):
                if plastic: continue
                if c['mat'] == 'trim': c['mat'] = 'steel'
            if c['mat'] in gone: continue
            if c['mat'] == 'plastic' or c['mat'] == 'headliner' and c['pos'].shape[0] > 40: c['mat'] = 'steel'  # inner skins
            elif c['mat'] in ('chrome', 'paint2', 'alloy'): c['mat'] = 'steel' if c['mat'] != 'paint2' else 'paint'
            keep.append(c)
        m.chunks[:] = keep
        if plastic:  # behind the melted bumpers: a beam on two brackets
            for end, prof, f in (('F', S['nose'], -1), ('R', S['tail'], 1)):
                y = sum(S['bump' + end]) / 2; z = prof[0][1] - f * .1; bow = S.get('bow' + end, .1) * .8; xs = np.linspace(-.8, .8, 17) * S['W']; pn = m.part('bumper' + end, (0, y, z), (0, 0, 1))
                m.sweep(np.c_[xs, y + .02 * np.sin(xs * 3 + f), z - f * bow * (xs / S['W']) ** 2 * 1.4], [(-.05, -.02), (.05, -.02), (.05, .02), (.018, .02), (.012, .004), (-.012, .004), (-.018, .02), (-.05, .02)], 'steel', pn, up=(0, 0, f))
                for sx in (-1, 1): m.box([sx * S['W'] * .55, y, z - f * .14], [.035, .045, .13], 'steel', r=.006)
        # glass ran down and hangs on the sills in beads
        for name, P, mir in S.get('panes', []):
            y = P[:, 1]; low = P[y < y.min() + .02]
            if len(low) < 2: continue
            for sx in ((1, -1) if mir else (1,)):
                for i in range(3):
                    q = low[r.integers(len(low))] * [sx, 1, 1]; self.blob(q - [sx * .02 * (abs(q[0]) > .5), .004, 0], r.uniform(.012, .03), 'under')
        # heat: the roof sinks, the bonnet arches, thin sheet ripples, all by position so that seams stay together
        zr0, zr1 = S['ws'][1][0], S['bl'][0][0]; zm, zl = (zr0 + zr1) / 2, max((zr1 - zr0) / 2, .3) + .25; bt = S['belt']; zh0, zh1 = S['nose'][0][1], S['ws'][0][0]
        for c in m.chunks:
            p = c['pos']; x, y, z = p.T; w = S['W']
            up = np.clip((y - bt - .12) / .3, 0, 1); d = np.zeros_like(p); k = np.clip(1 - ((z - zm) / zl) ** 2, 0, 1) * np.clip(1 - (x / (S['gwr'] * 1.05)) ** 2, 0, 1)
            d[:, 1] -= up * k * (.085 + .03 * noise(p, 5, self.seed)); d[:, 1] -= up * .02
            if c['mat'] in ('paint', 'steel') and c['part'] not in ('wheelFR', 'wheelFL', 'wheelRR', 'wheelRL'): d += .0055 * np.stack([noise(p, 9, self.seed + 1) * .8, noise(p, 8, self.seed + 2), noise(p, 9, self.seed + 3) * .5], -1)
            if c['part'] == 'hood':
                t = np.clip((z - zh0) / (zh1 - zh0), 0, 1); d[:, 1] += .05 * np.sin(t * math.pi) * np.cos(np.clip(x / w, -1, 1) * 1.4) + .055 * (1 - t) ** 1.5 + .016 * noise(p, 7, self.seed + 4); d[:, 0] += .015 * (1 - t)
            if c['part'] == 'trunk': d[:, 1] += .02 * np.clip((z - z.min()) / max(np.ptp(z), .1), 0, 1) + .008 * noise(p, 7, self.seed + 5)
            c['pos'] = p + d
            if np.abs(d).max() > .004 and c['mat'] in ('paint', 'steel') and len(c['tri']):  # normals follow the new shape
                q = c['pos'][c['tri']]; o = p[c['tri']]; nw = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); ol = np.cross(o[:, 1] - o[:, 0], o[:, 2] - o[:, 0]); a, b = np.zeros_like(p), np.zeros_like(p)
                for j in range(3): np.add.at(a, c['tri'][:, j], nw); np.add.at(b, c['tri'][:, j], ol)
                c['nrm'] = unit(c['nrm'] + unit(a + 1e-12) - unit(b + 1e-12))
        # rust, soot and ash go by place: `edge` adds rust in the shader
        for c in m.chunks: c['edge'] = np.clip(.5 + .75 * noise(c['pos'], 2.6, self.seed + 6), 0, 1) if c['mat'] in ('paint', 'steel') else c['edge']
        # down on the rims, a little lower where it burnt longest
        drop = S['tyre'] - S['rimR'] - .024
        for c in m.chunks: c['pos'] = c['pos'] - [0, drop, 0]
        for p in m.parts: p['pivot'] = [p['pivot'][0], round(p['pivot'][1] - drop, 4), p['pivot'][2]]
        m.parts[0]['pivot'] = [0, 0, 0]
        # puddles of aluminium, ash and lumps below: a part of its own, for it stays behind when somebody pushes the wreck
        ash = m.part('ash', (0, 0, 0))
        for i in range(6): self.heap([r.uniform(-.7, .7) * S['W'], .001, r.uniform(zh0 + .25, zh1 + .2)], r.uniform(.05, .13), .009, 'alu', ash)
        for sx in (-1, 1):
            for ax in (S['axF'], S['axR']): self.heap([sx * (S['track'] / 2 - .14), .001, ax], r.uniform(.14, .19), .03, 'under', ash)
        for i in range(8): self.heap([r.uniform(-.68, .68) * S['W'], .001, r.uniform(zh0 + .3, S['tail'][0][1] - .3)], r.uniform(.07, .2), r.uniform(.01, .03), 'headliner' if i % 2 else 'under', ash)
        used = {c['part'] for c in m.chunks}; m.parts[:] = [p for p in m.parts if p['name'] in used or p['name'] == 'body']

    def blob(self, c, r, mat): self.m.lathe(A(c) - [0, r * .4, 0], [0, 1, 0], [(0, 0), (r * .8, r * .2), (r, r * .6), (r * .6, r * 1.1), (0, r * 1.25)], mat, seg=7, detail=2)


if __name__ == '__main__':
    root = os.path.abspath(f'{os.path.dirname(os.path.abspath(__file__))}/../../..'); C = cars(); fast = '--fast' in sys.argv
    for i, n in enumerate(sys.argv[sys.argv.index('--') + 1:]):
        if n.startswith('-'): continue
        base, more = BASE[n]
        try: car = Wreck(n, {**C[base], **more}, sorted(BASE).index(n) + 11); m = car.build(); car.after()
        except Exception:
            import traceback; print('FAILED', n); traceback.print_exc(); continue
        m.bake(rays=6 if fast else 28); m.write(f'{root}/data/raw/vehicles/mesh')
