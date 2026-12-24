"""Turns one car description into a full model: panels, glass, lamps, trim, interior, underbody, wheels."""
import math

import numpy as np

from lib import clip_above, shrink, A, Chart, Model, Surface, bump, clean, curve, fillet, grow, area2, resample, rmax, smin, spline, unit, wobble
import atlas


class Body:
    """The implicit outer surface: a lower body and a greenhouse, blended."""

    def __init__(self, S):
        self.S = S
        sharp = curve(S['sect']); self.plan = curve(S['plan']); self.sect = lambda y: sum(sharp(np.asarray(y) + d) for d in np.linspace(-.04, .04, 5)) / 5
        self.topc, self.bot = curve(S['top']), curve(S['bot'])
        self.nose, self.tail = curve(S['nose']), curve(S['tail'])
        self.roof = curve(S['roof']); self.gplan = curve(S.get('gplan', [(-9, 1), (9, 1)]))
        self.rtop, self.kb = curve(S['rtop']), curve(S['blend'])
        self.crown = curve(S.get('crown', [(-9, .05), (9, .05)]))
        (self.wz0, self.wy0), (self.wz1, self.wy1) = S['ws']; (self.bz1, self.by1), (self.bz0, self.by0) = S['bl']
        self.wc = (self.wy1 - self.wy0) / math.hypot(self.wy1 - self.wy0, self.wz1 - self.wz0)
        self.bc = (self.by1 - self.by0) / math.hypot(self.by1 - self.by0, self.bz1 - self.bz0)
        self.surface = Surface(self.f, S.get('yc', 0.55), S['axF'], S['axR'])

    def zws(self, y):
        s = np.clip((y - self.wy0) / (self.wy1 - self.wy0), -.12, 1.4)
        return self.wz0 + (self.wz1 - self.wz0) * s - self.S.get('wsag', .02) * 4 * s * (1 - s) * (s > 0)

    def zbl(self, y):
        s = np.clip((y - self.by0) / (self.by1 - self.by0), -.05, 1.4)
        return self.bz0 + (self.bz1 - self.bz0) * s + self.S.get('bsag', .02) * 4 * s * (1 - s) * (s > 0)

    def gw(self, y, z):
        S = self.S; t = np.clip((y - S['belt']) / (S['roofY'] - S['belt']), -0.6, 1.2)
        return (S['gwb'] + (S['gwr'] - S['gwb']) * np.sign(t) * np.abs(t) ** S.get('tumble', 1.3)) * self.gplan(z)

    def hw(self, y, z):
        return self.S['W'] * self.plan(z) - self.sect(y) + self.feat(y, z)

    def feat(self, y, z):
        S = self.S; o = 0
        for ax, k in ((S['axF'], 'F'), (S['axR'], 'R')):
            fl = S.get('flare' + k, S.get('flare', 0.012))
            if fl:
                n = S.get('archp', 2.2); d = (np.abs((z - ax)) ** n + np.maximum(np.abs(y - S['tyre']), 0) ** n + 1e-9) ** (1 / n) - S['arch']
                w = S.get('flareW', 0.05); o = o + fl * np.where(d < w, 0.5 + 0.5 * np.cos(np.pi * np.clip(d / w, 0, 1)), 0) * (y > 0.1)
        for y0, z0, z1, depth, w in S.get('creases', []):  # a ledge: full above the line, easing in below
            w = max(w, .075); depth = depth * .8  # sharper than a triangle and the edge turns into a saw
            o = o - depth * np.clip((y0 - y) / w + 0.5, 0, 1) * np.clip(1 - (y0 - y) / 0.22, 0, 1) * bump(z, z0, z1, 0.12)
        for y0, z0, z1, depth, w in S.get('grooves', []):
            o = o + depth * bump(y, y0 - w / 2, y0 + w / 2, w * 0.35) * bump(z, z0, z1, 0.05)
        return o

    def f(self, p):
        S = self.S; x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; W = S['W']
        ds = x - self.hw(y, z)
        dt = y - (self.topc(z) - self.crown(z) * np.minimum(x / W, 1.1) ** 2 + self.hoodfeat(x, z))
        a = rmax(ds, self.nose(y) + S.get('bowF', .1) * (x / W) ** 2.4 - z, S.get('rF', .1))
        a = rmax(a, z - self.tail(y) + S.get('bowR', .07) * (x / W) ** 2.4, S.get('rR', .1))
        a = rmax(a, dt, self.rtop(z)); a = rmax(a, self.bot(z) - y, 0.03)
        if S.get('cabover'): return a
        g = (x - self.gw(y, z)) * 0.96
        g = rmax(g, (self.zws(y) + S.get('wbow', .16) * (x / S['gwb']) ** 2 - z) * self.wc, S.get('rA', .06))
        g = rmax(g, (z - self.zbl(y) + S.get('bbow', .08) * (x / S['gwb']) ** 2) * self.bc, S.get('rC', .07))
        g = rmax(g, y - (self.roof(z) - S.get('crownR', .045) * (x / S['gwr']) ** 2), S.get('rR2', .07))
        g = np.maximum(g, S['belt'] - 0.3 - y)
        return smin(a, g, self.kb(z))

    def hoodfeat(self, x, z):
        o = 0
        for x0, z0, z1, h, w in self.S.get('hoodlines', []):
            o = o + h * np.clip((x0 - x) / w + 0.5, 0, 1) * bump(z, z0, z1, 0.3)
        return o


class Car:
    def __init__(self, name, S, spec=None):
        self.S = S; self.b = Body(S); self.s = self.b.surface; self.m = Model(name, spec); self.spec = spec
        self.C = {k: Chart(self.s, k) for k in ('section', 'top', 'cylF', 'cylR')}
        zin = (S['ws'][1][0] + S['bl'][0][0]) / 2
        self.C['front'] = Chart(self.s, 'front', zin); self.C['rear'] = Chart(self.s, 'rear', zin)
        self.zin = zin; w = S.get('flareW', .05); rg = []
        for ax in (S['axF'], S['axR']):
            for k in (.25, .6, 1.0): rg.append(self.s.side(self.arch(ax, S['botY'] + .03, S['botY'] + .03, S['arch'] + w * k, 40)))
        for y0, z0, z1, _, w_ in S.get('creases', []):
            for k in (-.5, -.17, .17, .5): rg.append(self.s.side([(z, y0 + k * w_) for z in np.arange(z0, z1, .06)]))
        self.C['section'].rings = self.C['section'].inv(np.vstack(rg)); rg = []
        for x0, z0, z1, _, w_ in S.get('hoodlines', []):
            for k in (-.5, -.17, .17, .5): rg += [(sx * (x0 + k * w_), z) for z in np.arange(z0, z1, .06) for sx in (1, -1)]
        if rg: self.C['top'].rings = A(rg)

    def ytop(self, z, x):
        """Highest y at which a level ray still meets the flank or face below the top edge."""
        b, S = self.b, self.S; return float(b.topc(z) - b.crown(z) * (x / S['W']) ** 2 - .55 * b.rtop(z))

    # curve helpers
    def sv(self, pts, step=0.03): return self.s.side(resample(pts, step))
    def tv(self, pts, step=0.03): return self.s.top(resample(pts, step))
    def fv(self, pts, step=0.03, cab=False): return self.s.front(resample(pts, step), self.zin if cab else None)
    def rv(self, pts, step=0.03, cab=False): return self.s.rear(resample(pts, step), self.zin if cab else None)

    def link(self, a, b, step=.03, kind='section'):
        """Dense curve on the surface between two points, straight in a chart."""
        ch = self.C[kind]; u = ch.inv(A([a, b])); n = max(2, int(np.linalg.norm(A(a) - A(b)) / step) + 1)
        return ch.fwd(u[0] + (u[1] - u[0]) * np.linspace(0, 1, n)[:, None])

    def arch(self, ax, y0, y1, R=None, n=26):
        """Arch edge from the rear foot at height y0 over to the front foot at height y1, as (z, y)."""
        S = self.S; R = R or S['arch']; yr = S['tyre']; p = 2 / S.get('archp', 2.2)
        t = np.linspace(-0.6, math.pi + 0.6, 90); c, s = np.cos(t), np.sin(t)
        z = ax + R * np.sign(c) * np.abs(c) ** p; y = yr + R * np.sign(s) * np.abs(s) ** p
        half = len(t) // 2; keep = np.where(np.arange(len(t)) < half, y >= y0, y >= y1)
        q = np.c_[z, y][keep]
        a, b = q[0].copy(), q[-1].copy(); a[1], b[1] = y0, y1
        return np.vstack([a, q, b])

    def cp(self, chart, pts, mirror=1):
        """Control points: (x, y) seen from the front or rear, or ('s', z, y) seen from the side."""
        out = []
        for p in pts:
            if p[0] == 's': q = self.s.side([(p[1], p[2])])[0]
            else: q = (self.s.front if chart.kind == 'cylF' else self.s.rear)([(p[0], p[1])])[0]
            out.append(q)
        return chart.inv(A(out) * [mirror, 1, 1])

    def build(self):
        S, m, s, C = self.S, self.m, self.s, self.C; b = self.b
        belt = S['belt']; yrk = S['rocker']; ybb = S['botY']; two = S.get('two', False)
        hinge = lambda z, y: (float(s.side([(z, y)])[0][0]) - 0.03, y, z + 0.015)

        # ---- shared edges, right half
        yh = S['hoodF']; xh = S['hoodX']  # hood front edge height, hood half widths [(z, x)]
        hx = curve(xh); x0 = float(hx(S['nose'][0][1]))
        zn = S['nose'][0][1]; dr = S.get('hoodDrop', .01); hy = lambda x: min(yh - dr * (x / x0) ** 2, self.ytop(zn + S.get('bowF', .1) * (x / S['W']) ** 2.4 + .06, x))
        hoodfront = self.fv([(x, hy(x)) for x in np.linspace(0, x0, 9)])
        p0 = hoodfront[-1]
        gwb = S['gwb']; wbow = S.get('wbow', .16)
        cowlz = lambda x: S['ws'][0][0] + wbow * (x / gwb) ** 2 - S.get('cowl', .1)
        xc = float(hx(S['ws'][0][0])); zc = cowlz(xc)
        zs = np.linspace(p0[2] + 0.03, zc, 40); hoodside = self.s.top(np.c_[hx(zs), zs])
        hoodrear = self.tv([(x, cowlz(x)) for x in np.linspace(xc, 0, 14)])
        # A pillar line on the windscreen
        y0w, y1w = S['ws'][0][1] + S.get('wsLift', .015), S['ws'][1][1] - 0.012 - S.get('rR2', .07) * .3
        cr = S.get('crownR', .045)
        ya = np.linspace(y0w, y1w - cr * .8, 18); xa = np.array([float(b.gw(y, b.zws(y))) for y in ya]) - S.get('apil', .05)
        Acurve = s.front(np.c_[xa, ya], self.zin)
        wstop = self.fv([(x, y1w - cr * (x / S['gwr']) ** 2 * .9) for x in np.linspace(xa[-1], 0, 14)], cab=True)
        # rear glass or gate line
        y1b = S['bl'][0][1] - 0.012 - S.get('rR2', .07) * .45; y0b = S['bl'][1][1] + S.get('blLift', .02)
        yb = np.linspace(y1b - cr * .8, y0b, 18); xb = np.array([float(b.gw(y, b.zbl(y))) for y in yb]) - S.get('cpil', .06)
        Bcurve = s.rear(np.c_[xb, yb], self.zin)
        bltop = self.rv([(x, y1b - cr * (x / S['gwr']) ** 2 * .9) for x in np.linspace(0, xb[0], 14)], cab=True)
        za, zb = Acurve[-1][2] + .02, Bcurve[0][2] - .02
        zz = np.linspace(za, zb, 40); xr = (S['gwr'] - S.get('ditch', .045)) * b.gplan(zz)
        roofside = s.top(np.c_[xr, zz])
        # doors
        d1, d2 = S['doors'][0], S['doors'][1]; d3 = S['doors'][2] if len(S['doors']) > 2 else None
        pw = S.get('pillar', .075)
        pil = np.c_[Acurve[:, 2] + pw, Acurve[:, 1]]; ybl = lambda z: b.by0 + (b.bz0 - np.asarray(z) - .05) / (b.bz0 - b.bz1) * (b.by1 - b.by0) - .1
        hd = lambda z: np.minimum(b.roof(z) - S.get('header', .1), ybl(z))
        pil = pil[(pil[:, 1] > belt + .004)]; pil = pil[pil[:, 1] < hd(pil[:, 0]) - .015]
        zp0 = float(np.interp(belt, Acurve[:, 1], Acurve[:, 2] + pw)) if Acurve[0, 1] < belt else float(Acurve[0, 2] + pw)
        front = [(d1, yrk), (d1, belt - .02)] + ([(d1, belt), (max(zp0, d1 + .01), belt + .003)] if zp0 > d1 + .02 else [])
        pil = pil[pil[:, 0] > d1 + .005]
        zz = np.linspace(pil[-1][0] + .05, d2, 16)
        last = d3 or d2; seamR = S.get('rearSeam')  # rear edge of the last door, top to bottom, (z, y)
        door1 = np.vstack([front, pil, np.c_[zz, hd(zz)], S.get('seamB', [(d2, belt)]), [(d2, yrk)]])
        doors = [('F', door1, d1, d2)]
        if d3:
            c2 = resample(A(S['c2']), .02); c2 = c2[c2[:, 1] <= hd(c2[:, 0]) + .002]; zz2 = np.linspace(d2, c2[0][0], 16); arc = self.arch(S['axR'], yrk, yrk, S['arch'] + S.get('archGap', .035))
            q = []
            for z, y in resample(c2, .03):  # follow the C line until it meets the wheel arch
                n = S.get('archp', 2.2); R = S['arch'] + S.get('archGap', .035)
                if abs(z - S['axR']) ** n + abs(max(y - S['tyre'], 0)) ** n < R ** n: break
                q.append((z, y))
            low = arc[(arc[:, 0] < S['axR']) & (arc[:, 1] < q[-1][1])]
            low = low[low[:, 0] < q[-1][0] + .02] if len(low) else low
            door2 = np.vstack([[(d2, yrk), (d2, belt)], np.c_[zz2, hd(zz2)], q, low[::1], ])
            if low is None or not len(low) or low[-1][1] > yrk + .01: door2 = np.vstack([door2, [(q[-1][0] if not len(low) else low[-1][0], yrk)]])
            doors.append(('R', door2, d2, d3))
        lastdoor = doors[-1][1]

        # ---- hood
        m.part('hood', (0, float(hoodrear[-1][1]) - .01, zc), (1, 0, 0))
        hl = hoodfront[::-1]
        hood = np.vstack([hoodfront * [-1, 1, 1], (hoodside * [-1, 1, 1]), hoodrear * [-1, 1, 1], hoodrear[::-1][1:], hoodside[::-1], hl])
        m.panel(C['top'], hood, 'paint', 'hood', gap=.003, grid=.09)
        # cowl strip
        cl = self.link(hoodside[-1], Acurve[0]); cw = np.vstack([cl[::-1][:-1] * [-1, 1, 1], hoodrear * [-1, 1, 1], hoodrear[::-1][1:], cl[1:],
                        self.fv([(x, y0w) for x in np.linspace(xa[0], -xa[0], 24)], cab=True)])
        m.panel(C['top'], cw, 'trim', gap=.003, grid=.12, off=-.006, detail=1, refine=1)
        # ---- windscreen
        ws = np.vstack([Acurve * [-1, 1, 1], (wstop * [-1, 1, 1]), wstop[::-1][1:], Acurve[::-1], self.fv([(x, y0w) for x in np.linspace(xa[0], -xa[0], 24)], cab=True)[1:-1]])
        self.glass('glassWS', C['front'], ws, None)
        # ---- roof
        roof = np.vstack([wstop[::-1], roofside, bltop[::-1], (bltop * [-1, 1, 1])[1:], roofside[::-1] * [-1, 1, 1], (wstop * [-1, 1, 1])[:-1]])
        m.panel(C['top'], roof, S.get('roofMat', 'paint'), 'body', gap=.0015, grid=.11)
        m.panel(C['top'], roof, 'headliner', 'body', gap=.01, grid=.3, off=S.get('linerOff', -.035), lip=0, flip=True, refine=1, detail=1)
        for sx in (1, -1):  # drip rail
            m.sweep(roofside * [sx, 1, 1] + [0, .002, 0], [(-.006, -.004), (.006, -.004), (.006, .003), (-.006, .003)], 'rubber', detail=1)
        # ---- fender
        arF = self.arch(S['axF'], ybb, S['bumpF'][1])
        zfs = S['seamF']; cl = self.link(hoodside[-1], Acurve[0]); fend = np.vstack([hoodside, cl[1:], self.s.side([(max(zp0, d1 + .01), belt + .003), (d1, belt)]) if zp0 > d1 + .02 else self.s.side([(d1, belt)]),
                          self.sv([(d1, belt - .02), (d1, ybb), tuple(arF[0])])[:-1], s.side(arF), self.sv([tuple(arF[-1]), (zfs, S['bumpF'][1]), (zfs, self.seamtop(p0, zfs))])[1:], self.nose_link(p0, zfs)[::-1]])
        m.part('fenderFR', hinge(d1, .6), (0, 1, 0))
        m.panel(C['section'], fend, 'paint', 'fenderFR', gap=.0005, grid=.075, mirror=True)
        # ---- body side
        hatch = S.get('gate', False); zts = S['seamR']; ybt = S['bumpR'][1]
        arR = self.arch(S['axR'], ybt if not S.get('oldR') else ybb, ybb)
        up = [Acurve, roofside]
        if S.get('bed'):
            zc_ = S['cabEnd']; up += [Bcurve, self.sv([(zc_, S['belt'] + .01), (zc_, ybb)])]
        elif hatch:
            # On a sloping tail the roof is long gone where the side seam stands, so the seam stops below what is there.
            self.gate_y = min(float(roofside[-1][1]), float(s.top([(S['gwr'] * .96, zts)])[0][1])) - .06
            e_ = self.link(roofside[-1], s.side([(zts, self.gate_y)])[0]); self.dlink = e_; up += [e_[1:-1], self.sv([(zts, self.gate_y), (zts, ybt)])]
        else:
            dx = curve(S['deckX']); xe = float(dx(9)); ze = S['tail'][-1][1]
            deckrear = self.rv([(x, self.ytop(ze - S.get('bowR', .07) * (x / S['W']) ** 2.4 - .03, x)) for x in np.linspace(0, xe, 9)]); pr = deckrear[-1]; yst = self.seamtop(pr, zts)
            z2 = np.linspace(Bcurve[-1][2] + .02, pr[2] - .025, 26); deckside = s.top(np.c_[dx(z2), z2])
            dk0 = self.link(Bcurve[-1], deckside[0]); dkt = self.link(pr, s.side([(zts, yst)])[0], kind='cylR')
            up += [Bcurve, dk0[1:-1], deckside, dkt, self.sv([(zts, yst), (zts, ybt)])[1:]]
            self.deckx = (dk0, dkt)
        notch = np.vstack([[(d1, yrk)], lastdoor[::-1] if d3 is None else np.vstack([[(d2, yrk)], lastdoor[::-1][:-1]])])
        # notch path: rocker top rearward, round the last door, header forward, A pillar down
        if d3:
            tail_ = lastdoor[::-1]; i = int(np.argmin(np.abs(tail_[:, 0] - d2) + (tail_[:, 1] < belt) * 9))
            notch = np.vstack([[(d1, yrk)], tail_[:i], np.c_[zz, hd(zz)][::-1], pil[::-1]])
        else:
            tail_ = door1[::-1]; j = len(front); notch = np.vstack([[(d1, yrk)], tail_[:len(door1) - j]])
        sill = [(arR[-1][0], ybb), (d1, ybb), (d1, yrk)]
        rear_ = [self.sv([(zts, ybt), (zts, ybb + .06), tuple(arR[0])] if S.get('oldR') else [(zts, ybt), tuple(arR[0])])[1:-1], s.side(arR), self.sv(sill)[1:-1]] if not S.get('bed') else [self.sv([(S['cabEnd'], ybb), (d1, ybb), (d1, yrk)])[1:-1]]
        side = np.vstack(up + rear_ + [self.sv(notch),
                               self.s.side([(max(zp0, d1 + .01), belt + .004)]) if zp0 > d1 + .02 else self.s.side([(d1 + .004, belt + .004)])])
        holes = []
        for i, q in enumerate(S.get('quarter', [])):
            h = s.side(fillet(q, S.get('quarterR', .04))); holes.append(h)
        if S.get('bed'):
            pass
        m.panel(C['section'], side, S.get('sideMat', 'paint'), 'body', holes=holes, gap=.0005, grid=.075, mirror=True, hole_lip=.05)
        m.panel(C['section'], side, 'plastic', 'body', holes=holes, gap=.004, grid=.25, off=-.06, lip=0, flip=True, refine=1, mirror=True, detail=1)
        for i, h in enumerate(holes):
            self.glass(f'glassQ{i}FR'.replace('FR', 'RR'), C['section'], h, None, mirror=True, trim=True)
        # ---- doors
        for k, (tag, o, zf_, zr_) in enumerate(doors):
            nm = 'door' + tag + 'R'; m.part(nm, hinge(zf_, .7), (0, 1, 0)); loop = s.side(self.even(clean(o)))
            w = self.window(tag, o, zf_, zr_); win = s.side(self.even(w))
            m.panel(C['section'], loop, S.get('sideMat', 'paint'), nm, holes=[win] + self.doorholes(tag, zf_, zr_), gap=.0035, grid=.07, mirror=True, lip=.02, hole_lip=.045)
            m.panel(C['section'], loop, 'plastic', nm, holes=[win], gap=.02, grid=.16, off=-.075, lip=.05, flip=True, refine=1, mirror=True, detail=1)
            self.glass('glass' + tag + 'R', C['section'], win, nm, mirror=True, trim=True)
            self.doorkit(nm, tag, o, zf_, zr_, w)
            # belt weatherstrip
            zl = np.linspace(w[:, 0].min() - .01, w[:, 0].max() + .01, 14)
            q = s.side(np.c_[zl, np.interp(zl, *self.sill(w)) - .004]); nn = s.normal(q)
            m.sweep(q + nn * .001, [(-.011, -.003), (.011, -.003), (.009, .006), (-.009, .006)], S.get('beltMat', 'rubber'), nm, up=nn, detail=1, mirror=True)
            for y_, h_, mt in S.get('mould', []):
                zl = np.linspace(zf_ + .012, zr_ - .012 if y_ > S['tyre'] + S['arch'] or tag == 'F' and d3 else min(zr_ - .012, S['axR'] - S['arch'] - .02), 16)
                self.strip(zl, y_, h_, mt, nm)
        for y_, h_, mt in S.get('mould', []):
            a_ = S['axF'] + S['arch'] + .03 if y_ < S['tyre'] + S['arch'] else zfs + .02
            if d1 - a_ > .08: self.strip(np.linspace(a_, d1 - .012, 10), y_, h_, mt, 'fenderFR')
            if S.get('bed'): continue
            a_ = (S['axR'] + S['arch'] + .03) if y_ < S['tyre'] + S['arch'] else (d3 or d2) + .012
            if zts - a_ > .1: self.strip(np.linspace(a_, zts - .01, 14), y_, h_, mt, 'body')
        # ---- nose
        self.nosepart(hoodfront, p0, arF); self.tailpart(None if hatch else (deckrear, deckside, Bcurve) if not S.get('bed') else 1, bltop, Bcurve, y0b, xb, roofside, arR)
        self.S['zts'] = zts
        self.mirrors(); self.cabin(); self.under(); self.wheels(); self.fittings(y0w, xa[0])
        return m

    # ------------------------------------------------ pieces
    def doorholes(self, tag, zf_, zr_): return []

    def doorkit(self, nm, tag, o, zf_, zr_, w):
        """What is screwed to a door: handle, armrest, winder, inner handle."""
        S, m, s = self.S, self.m, self.s; belt, yrk = S['belt'], S['rocker']
        xo = float(s.side([(zr_ - .13, S['handleY'])])[0][0]); hm = S.get('handleMat', 'trim')
        n = s.normal(s.side([(zr_ - .13, S['handleY'])]))[0]
        m.box([xo - .004, S['handleY'], zr_ - .15], [.003, .026, .085], 'trim', nm, r=.002, detail=1, mirror=True)
        m.box([xo + .02, S['handleY'] + .006, zr_ - .15], [.008, .012, .075], hm, nm, r=.007, seg=2, detail=1, mirror=True)
        # armrest, winder, inner handle
        xi = xo - .11; ym = (belt + yrk) / 2 + .02; zm = (zf_ + zr_) / 2
        m.box([xi - .02, ym, zm + .05], [.035, .022, .2], 'plastic', nm, r=.018, seg=2, detail=2, mirror=True)
        m.box([xi + .012, ym - .16, zm], [.02, .06, .28], 'cloth', nm, r=.015, detail=2, mirror=True)
        m.box([xi - .005, ym + .11, zf_ + .3], [.008, .014, .045], 'chrome', nm, r=.006, detail=2, mirror=True)

    def even(self, p, step=.03):
        return resample(clean(p, 2e-3), step, True)

    def sill(self, w):
        lo = w[w[:, 1] < w[:, 1].min() + .05]; lo = lo[np.argsort(lo[:, 0])]
        return lo[:, 0], lo[:, 1]

    def strip(self, z, y, h, mat, part):
        q = self.s.side(np.c_[z, np.full(len(z), y)]); n = self.s.normal(q); a = h / 2
        self.m.sweep(q - n * .001, [(-a, 0), (a, 0), (a * .8, .011), (a * .3, .015), (-a * .3, .015), (-a * .8, .011)], mat, part, up=n, detail=1, mirror=True)

    def window(self, tag, o, z0, z1):
        """Window opening inside a door outline."""
        S = self.S; fr = S.get('frame', .045); y0 = S['belt'] + .012
        p = clip_above(clean(A(o), 2e-3), y0 - fr)
        q = shrink(resample(p, .03, True), fr); q = clean(q, 6e-3)
        lo = q[:, 1] < y0 + .004; zl, zr = q[lo, 0].min(), q[lo, 0].max()
        i = int(np.argmax(lo & ~np.roll(lo, 1))); q = np.roll(q, -i, 0); lo = np.roll(lo, -i)  # base first
        up = q[~lo]; ends = [(zl, y0), (zr, y0)] if up[0][0] > up[-1][0] else [(zr, y0), (zl, y0)]
        q = clean(np.vstack([ends, up]), 6e-3)
        return fillet(q[:], .02)

    def glass(self, name, chart, loop, parent, mirror=False, trim=False):
        m = self.m; c = A(loop).mean(0); m.part(name, c, (0, 1, 0), parent, kind='glass')
        o = 'glass' if name not in self.S.get('tinted', []) else 'glass'
        m.panel(chart, loop, o, name, gap=-.006, grid=.12, off=-.007, lip=0, thick=.005, mirror=mirror, refine=2, uvbox=(0, 0, 1, 1))
        uv = clean(chart.inv(loop)); uv = uv if area2(uv) > 0 else uv[::-1]
        inner = chart.fwd(clean(grow(uv, -(.012 if trim else .028))))
        if trim:
            m.panel(chart, loop, 'rubber', parent or 'body', holes=[inner], gap=-.001, grid=.5, off=-.004, lip=.01, mirror=mirror, refine=0, detail=1)
        else:
            m.panel(chart, loop, 'frit', name, holes=[inner], gap=.0, grid=.5, off=-.0045, lip=.004, mirror=mirror, refine=0, detail=0)

    def lamp(self, chart, uv, part, lens, bulbs, depth=.09, ribs=0, off=-.002, mirror=True, back='reflector', shrink=.72, name=None):
        """Bowl, bulbs and a clear or coloured cover in an opening."""
        m, s = self.m, self.s; uv = clean(uv); uv = uv if area2(uv) > 0 else uv[::-1]
        P = chart.fwd(uv); n = unit(s.normal(P).mean(0)); c = P.mean(0)
        d = -unit(n * [.35, .2, 1]); rings = []
        for k, t in ((1, .0), (.97, .25), (shrink + .1, .75), (shrink * .6, 1)):
            rings.append(c + (P - c) * k + d * (t * depth + .004) if t else P - n * .004)
        R = A(rings); N = np.zeros_like(R)
        for i in range(4): N[i] = unit(unit(c - P) * (1 - i * .22) - d * (.15 + .33 * i))
        ln = name or ('lampH' if chart.kind == 'cylF' else 'lampT')
        m.grid(R, N, back, part, closev=True, mirror=mirror, detail=1)
        q = R[3]; k = len(q); m.add(np.vstack([q, q.mean(0)]), np.tile(-d, (k + 1, 1)), [(i, (i + 1) % k, k) for i in range(k)], back, part, mirror=mirror, detail=1)
        for bx, by, r, mt in bulbs:  # bulb centres as fractions of the opening
            lo, hi = P.min(0), P.max(0); q = A([lo[0] + (hi[0] - lo[0]) * bx, lo[1] + (hi[1] - lo[1]) * by, c[2]]) + d * depth * .45
            m.lathe(q + d * .03, -d, [(r * .75, -.02), (r, 0), (r * .85, .012), (r * .5, .022), (0, .026)], mt, part, seg=12, mirror=mirror, detail=0)
            if mt == 'bulbHead': m.lathe(q + d * .03, -d, [(r * 1.0, 0), (r * 1.16, .002), (r * 1.6, .03), (r * 1.5, .034)], back, part, seg=14, mirror=mirror, detail=1)
        m.panel(chart, P, lens, part, gap=.0018, grid=.06, off=off, lip=.012, mirror=mirror, refine=1)

    def nose_link(self, p0, zfs):
        return self.link(p0, self.s.side([(zfs, self.seamtop(p0, zfs))])[0], kind='cylF')

    def seamtop(self, p, z): return min(p[1] - .004, self.ytop(z, self.S['W'] * .97))

    def nosepart(self, hoodfront, p0, arF):
        S, m, s, C = self.S, self.m, self.s, self.C; ch = C['cylF']; y0, y1 = S['bumpF']; zfs = S['seamF']; old = S.get('oldF')
        full = lambda r: np.vstack([r * [-1, 1, 1], r[::-1][1:] if abs(r[0][0]) < 1e-6 else r[::-1]])
        seam = self.sv([(zfs, self.seamtop(p0, zfs)), (zfs, y1)])
        lampuv = [self.cp(ch, q) for q in S['lamps']]; lampuv = [fillet(q, S.get('lampR', .02), .02) for q in lampuv]
        gr = [fillet(self.cp(ch, q), S.get('grilleR', .02), .025) for q in S.get('grille', [])]
        lows = [fillet(self.cp(ch, q), .02, .03) for q in S.get('lower', [])]
        mir = lambda uv: uv * [-1, 1]
        m.part('bumperF', (0, (y0 + y1) / 2, S['nose'][0][1] + .3), (0, 0, 1))
        holes_h = [ch.fwd(q) for q in lampuv] + [ch.fwd(mir(q)) for q in lampuv]; holes_g = [ch.fwd(q) for q in gr]
        holes_l = []
        for q in lows: holes_l += [ch.fwd(q)] + ([ch.fwd(mir(q))] if q[:, 0].min() > .02 else [])
        toarch = self.sv([(zfs, y1), tuple(arF[-1])]); archdn = s.side(self.arch(S['axF'], y0, y0)[::-1])
        archdn = archdn[(archdn[:, 1] < y1) & (archdn[:, 2] < S['axF'])][::-1]
        bottom = self.fv([(S['W'] * .55, y0), (0, y0)]); side = np.vstack([toarch, archdn])
        corner = self.sv([(archdn[-1][2], y0), (zfs + .02, y0)])
        if old:  # sheet-metal header with a separate bumper
            half = np.vstack([hoodfront, self.nose_link(p0, zfs)[1:-1], seam, self.fv([(float(S['W']) * .8, y1), (0, y1)])])
            m.panel(ch, full(half)[:], S.get('faceMat', 'paint'), 'body', holes=holes_h + holes_g, gap=.0008, grid=.08, hole_lip=.03)
            self.bumper('F', y0, y1, S['nose'], arF)
        else:
            half = np.vstack([hoodfront, self.nose_link(p0, zfs)[1:-1], seam, side, corner, bottom])
            m.panel(ch, full(half), S.get('bumpMat', 'paint'), 'bumperF', holes=holes_h + holes_g + holes_l, gap=.0008, grid=.075, hole_lip=.035)
        fp = 'body' if old else 'bumperF'
        for i, q in enumerate(lampuv):
            self.lamp(ch, q, fp, *S['lampKind'][i])
        for q in gr: self.grille(ch, q, fp, S.get('bars', ('h', 5, 'trim')))
        for q in lows:
            self.grille(ch, q, fp, ('h', 3, 'trim')); 
            if q[:, 0].min() > .02: self.grille(ch, mir(q), fp, ('h', 3, 'trim'))
        # lower valance keeps the view closed
        m.box([0, y0 - .02, S['nose'][0][1] + .32], [S['W'] * .78, .03, .16], 'under', 'body', r=.02, detail=1)
        m.box([0, (y0 + S['hoodF']) / 2 - .03, S['nose'][0][1] + .3], [S['W'] * .62, (S['hoodF'] - y0) / 2 - .06, .03], 'under', 'body', r=.01, detail=0)
        # badge
        if S.get('badgeF'):
            bx, by, bw = S['badgeF'][1:]; q = s.front([(bx, by)])[0]; n = s.normal(q[None])[0]; r = unit(np.cross([0, 1, 0], n)); u = np.cross(n, r)
            m.quad(q + n * .012, r * bw, u * bw / 2, atlas.badge(S['badgeF'][0]), part=fp, detail=1)
        self.plate('F', y0, y1, fp if not old else 'bumperF')

    def grille(self, ch, uv, part, bars):
        m, s = self.m, self.s; kind, n, mat = bars[:3]; uv = clean(uv); uv = uv if area2(uv) > 0 else uv[::-1]; P = ch.fwd(uv)
        m.panel(ch, P, 'under', part, gap=-.004, grid=.2, off=-.045, lip=0, refine=0)
        lo, hi = uv.min(0), uv.max(0)
        def cut(a, b):  # clip a chart segment to the opening
            t = np.linspace(0, 1, 60)[:, None]; q = a + (b - a) * t; from lib import inside
            q = q[inside(uv, q)]; return q
        depth = bars[3] if len(bars) > 3 else .014
        if kind in ('h', 'x'):
            for y in lo[1] + (hi[1] - lo[1]) * (np.arange(n) + .5) / n:
                q = cut(A([lo[0] - .01, y]), A([hi[0] + .01, y]))
                if len(q) < 3: continue
                q = ch.fwd(q[::3] if len(q) > 6 else q); nn = s.normal(q); w = (hi[1] - lo[1]) / n * .24
                m.sweep(q - nn * depth, [(-w, -.012), (w, -.012), (w * .7, .004), (-w * .7, .004)], mat, part, up=nn, detail=1)
        if kind in ('v', 'x'):
            k = bars[4] if len(bars) > 4 else n
            for x in lo[0] + (hi[0] - lo[0]) * (np.arange(k) + .5) / k:
                q = cut(A([x, lo[1] - .01]), A([x, hi[1] + .01]))
                if len(q) < 3: continue
                q = ch.fwd(q[[0, len(q) // 2, -1]]); nn = s.normal(q)
                m.sweep(q - nn * (depth + .002), [(-.004, -.012), (.004, -.012), (.003, .003), (-.003, .003)], mat, part, up=nn, detail=1)
        if len(bars) > 5 or self.S.get('grilleRim'):
            q = ch.fwd(uv); nn = s.normal(q)
            m.sweep(q + nn * .001, [(-.009, -.006), (.009, -.006), (.006, .006), (-.006, .006)], self.S.get('grilleRim', 'chrome'), part, up=nn, closed=True, detail=1)

    def bumper(self, end, y0, y1, prof, ar):
        """Stand-off bumper: its own rounded bar wrapped round the corner."""
        S, m = self.S, self.m; f = -1 if end == 'F' else 1; W = S['W'] * float(self.b.plan(prof[0][1])) + S.get('bumpOut', .015); mat = S.get('bumpMat', 'chrome')
        z0 = (min(p[1] for p in prof) if f < 0 else max(p[1] for p in prof)) + f * S.get('bumpGap', .06); bow = S.get('bowF' if f < 0 else 'bowR', .1) * .9
        h, yc = (y1 - y0) / 2 - .012, (y0 + y1) / 2 - .006; r = S.get('bumpRad', .03)
        def g(p):
            x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
            d = rmax(x - W + S.get('bumpTuck', 0) * np.clip(yc - y, 0, 1), f * (z - z0) + bow * (x / W) ** 2.4, S.get('bumpCorner', .1))
            face = S.get('bumpFace', 0) * np.clip((yc - y) / h, 0, 1) ** 2  # lower half rolls under
            return rmax(d + face, np.abs(y - yc) - h, r)
        bs = Surface(g, yc, S['axF'], S['axR']); ch = Chart(bs, 'cylF' if f < 0 else 'cylR')
        zw = ar[-1][0] - .03 if f < 0 else ar[0][0] + .03
        e = 1e-3; xs = np.linspace(0, W * .75, 14)
        c0 = (bs.front if f < 0 else bs.rear)(np.c_[xs, np.full(14, yc + h - r * .35)]); c1 = c0 * [1, 0, 1] + [0, yc - h + r * .35, 0]
        zc = z0 - f * S.get('bumpWrap', .45); zc = max(zc, zw) if f > 0 else min(zc, zw)
        w0 = bs.side(resample([(z0 - f * .14, yc + h - r * .35), (zc, yc + h - r * .35), (zc, yc - h + r * .35), (z0 - f * .14, yc - h + r * .35)], .04))
        c1 = (bs.front if f < 0 else bs.rear)(np.c_[xs, np.full(14, yc - h + r * .35)])
        half = np.vstack([c0, w0, c1[::-1]]); loop = np.vstack([half * [-1, 1, 1], half[::-1]])
        pn = 'bumper' + end; m.part(pn, (0, yc, z0), (0, 0, 1))
        m.panel(ch, loop, mat, pn, gap=0, grid=.07, lip=.05)
        if S.get('bumpStrip'):
            q = np.linspace(-1, 1, 60)[:, None] * [ch.inv(w0[len(w0) // 3][None])[0][0], 0] + [0, yc + S.get('stripY', 0)]
            q = ch.fwd(q); nn = bs.normal(q); a = S['bumpStrip']
            m.sweep(q, [(-a, -.004), (a, -.004), (a * .7, .012), (-a * .7, .012)], 'rubber', pn, up=nn, detail=1)
        if mat == 'chrome' or S.get('bumpFill'):  # filler panel between bar and body
            m.box([0, yc, z0 - f * .13], [W * .8, h * .7, .07], 'under', 'body', r=.02, detail=1)
        self.bz = getattr(self, 'bz', {}); self.bz[end] = (bs, z0)

    def tailpart(self, deck, bltop, Bcurve, y0b, xb, roofside, arR):
        S, m, s, C = self.S, self.m, self.s, self.C; ch = C['cylR']; y0, y1 = S['bumpR']; zts = S['seamR']; old = S.get('oldR')
        mirr = lambda q: q * [-1, 1, 1]
        if S.get('bed'): return self.bedpart(Bcurve, bltop, y0b, xb, ch, arR)
        lampuv = [fillet(self.cp(ch, q), S.get('tlampR', .02), .02) for q in S['tlamps']]
        holes = [ch.fwd(q) for q in lampuv] + [ch.fwd(q * [-1, 1]) for q in lampuv]
        if deck:
            deckrear, deckside, _ = deck; full = np.vstack([mirr(deckrear[::-1])[:-1], deckrear])
            self.glass('glassBL', C['rear'], np.vstack([mirr(bltop[::-1])[:-1], bltop, Bcurve, self.rv([(x, y0b) for x in np.linspace(xb[-1], -xb[-1], 24)], cab=True)[1:-1], mirr(Bcurve[::-1])]), None)
            dk0, dkt = self.deckx; xd0 = deckside[0][0]; front = np.vstack([s.top([(x, deckside[0][2] + S.get('bbow', .08) * (1 - (x / xd0) ** 2)) for x in np.linspace(0, xd0, 12)[:-1]]), deckside[:1]])
            sidel = deckside[1:]
            half = np.vstack([front, sidel, deckrear[::-1][:1]])
            m.part('trunk', (0, float(front[0][1]) - .02, front[0][2]), (-1, 0, 0))
            m.panel(C['top'], np.vstack([half, deckrear[::-1][1:], mirr(deckrear)[1:], mirr(half[::-1])[1:]]), 'paint', 'trunk', gap=.003, grid=.09)
            panel = np.vstack([front, mirr(front[::-1])[:-0 or None]])
            low = self.rv([(x, y0b) for x in np.linspace(-xb[-1], xb[-1], 24)], cab=True)
            m.panel(C['top'], np.vstack([low, dk0[1:-1], front[::-1], mirr(front)[1:], mirr(dk0[1:-1])[::-1]]), 'paint', 'body', gap=.0005, grid=.12, refine=1)
            # tail face
            seam = np.vstack([dkt[1:], self.sv([(zts, self.seamtop(deckrear[-1], zts)), (zts, y1)])[1:]])
            hf = np.vstack([deckrear, seam, self.rv([(S['W'] * .8, y1), (0, y1)])])
            m.panel(ch, np.vstack([mirr(hf), hf[::-1]]), 'paint', 'body', holes=holes, gap=.0008, grid=.08, hole_lip=.03)
            lp = 'body'; zt = 'trunk'
            m.box([0, .42, S['axR'] + .55], [S['W'] * .6, .1, .3], 'carpet', 'body', r=.03, detail=2)
        else:  # hatch, tailgate or van doors
            xg = S['gateX']; gx = curve(xg); ys = np.linspace(S['bl'][0][1] - .05, y1 + .005, 34)
            gs = np.vstack([Bcurve[:1], s.rear(np.c_[gx(ys), ys], self.zin)]); hw = np.vstack([bltop, gs[1:]]); hinge = 'side' if S.get('barn') else 'top'
            crn = S.get('crownR', .045) * .9; yt = float(bltop[0][1]) - .025 - S.get('gtop', .02); xt = float(gx(yt)) - S.get('gframe', .07) - .02
            gt = [(x, yt - crn * (x / S['gwr']) ** 2) for x in np.linspace(0, xt, 8)]
            gl = [(float(gx(y)) - S.get('gframe', .07), y) for y in np.linspace(gt[-1][1] - .018, y0b + S.get('gsill', .04), 14)]
            wl = s.rear(np.vstack([gt, gl, [(x, gl[-1][1]) for x in np.linspace(gl[-1][0] - .03, 0, 6)]]), self.zin)
            win = np.vstack([mirr(wl)[1:-1], wl[::-1]]); m.part('tailgate', (0, float(bltop[0][1]) - .02, float(bltop[0][2]) - .02), (-1, 0, 0))
            rc = Chart(s, 'rear', self.zin); bot = self.rv([(float(gx(y1)), y1 + .003), (0, y1 + .003)], cab=True)
            loop = np.vstack([hw, bot]); loop = np.vstack([mirr(loop)[1:-1], loop[::-1]])
            tl = [ch.fwd(q) for q in lampuv]; ing = [q for q in tl if q[:, 0].max() < float(gx(q[:, 1].mean())) - .01]; out = [q for q in tl if not any(q is r for r in ing)]
            gh = [q for a in ing for q in (a, mirr(a))]
            m.panel(rc, loop, 'paint', 'tailgate', holes=[win] + gh, gap=.0035, grid=.09, hole_lip=.04)
            m.panel(rc, loop, 'plastic', 'tailgate', holes=[win], gap=.02, grid=.25, off=-.07, lip=.05, flip=True, refine=1, detail=1)
            self.glass('glassBL', rc, win, 'tailgate', trim=False)
            # corner posts carrying the lamps, from gate edge to side seam
            a = roofside[-1]; post = np.vstack([gs, self.rv([(float(gx(y1)), y1), (S['W'] * .82, y1)]), self.sv([(zts, y1), (zts, self.gate_y)]), self.dlink[::-1][1:], self.link(a, gs[0])[1:-1]])
            o2 = [q for q in out]
            m.panel(ch, post, 'paint', 'body', holes=o2, gap=.0005, grid=.075, mirror=True, hole_lip=.03)
            m.panel(ch, post, 'plastic', 'body', gap=.004, grid=.25, off=-.06, lip=0, flip=True, refine=1, mirror=True, detail=1)
            lp = 'body'; zt = 'tailgate'
        for i, q in enumerate(lampuv): self.lamp(ch, q, lp if not (S.get('gate') and ch.fwd(q)[:, 0].max() < .45) else 'tailgate', *S['tlampKind'][i])
        # bumper
        if old: self.bumper('R', y0, y1, S['tail'], arR)
        else:
            arc = self.arch(S['axR'], y0, y0); arc = s.side(arc[(arc[:, 0] > S['axR']) & (arc[:, 1] <= y1)])
            hf = np.vstack([self.rv([(0, y1), (S['W'] * .8, y1)]), self.sv([(zts, y1), (float(arc[-1][2]), y1)]), arc[::-1], self.sv([(float(arc[0][2]), y0), (zts - .02, y0)]), self.rv([(S['W'] * .55, y0), (0, y0)])])
            m.part('bumperR', (0, (y0 + y1) / 2, S['tail'][0][1] - .3), (0, 0, 1))
            m.panel(ch, np.vstack([mirr(hf), hf[::-1]]), S.get('bumpMat', 'paint'), 'bumperR', gap=.002, grid=.08)
            if S.get('valance'):
                h = S['valance']; q = np.vstack([self.rv([(0, y0 + h), (S['W'] * .62, y0 + h)]), self.rv([(S['W'] * .7, y0 + .02), (0, y0 + .02)])])
                m.panel(ch, np.vstack([mirr(q), q[::-1]]), 'trim', 'bumperR', gap=0, grid=.12, off=.003, lip=.006, refine=1, detail=1)
        m.box([0, y0 + .02, S['tail'][0][1] - .3], [S['W'] * .72, .05, .16], 'under', 'body', r=.02, detail=1)
        self.plate('R', *S.get('plateY', (y1 + .04, y1 + .2)), zt if not S.get('plateBump') else 'bumperR')
        if S.get('badgeR'):
            for nm, bx, by, bw in S['badgeR']:
                q = s.rear([(bx, by)])[0]; n = s.normal(q[None])[0]; r = unit(np.cross([0, 1, 0], n)); u = np.cross(n, r)
                m.quad(q + n * .005, r * bw, u * bw / 2, atlas.badge(nm), part=zt, detail=1)

    def bedpart(self, Bcurve, bltop, y0b, xb, ch, arR):
        """Cab back wall, cargo box, tailgate."""
        S, m, s = self.S, self.m, self.s; mirr = lambda q: q * [-1, 1, 1]; y0, y1 = S['bumpR']; z0, z1 = S['bed']; rail = S['railY']; W = S['W']; ft = S['floorBed']
        rc = Chart(s, 'rear', self.zin); hw = np.vstack([bltop, Bcurve])
        zcab = float(Bcurve[-1][2]); win = s.rear(fillet([(-.62, y0b + .05), (.62, y0b + .05), (.57, S['bl'][0][1] - .12), (-.57, S['bl'][0][1] - .12)], .06), self.zin)
        m.panel(rc, np.vstack([mirr(hw)[1:], hw[::-1]]), 'paint', 'body', holes=[win], gap=.0005, grid=.1, hole_lip=.04)
        m.panel(rc, np.vstack([mirr(hw)[1:], hw[::-1]]), 'headliner', 'body', holes=[win], gap=.004, grid=.3, off=-.05, lip=0, flip=True, refine=1, detail=1)
        self.glass('glassBL', rc, win, None)
        zc = S['cabEnd']; xw = float(s.side([(zc, .8)])[0][0]) - .004
        m.box([0, (y0b + S['botY']) / 2 + .05, zc - .025], [xw - .02, (y0b - S['botY']) / 2 + .02, .022], 'paint', 'body', r=.006)
        # outer box side
        arc = self.arch(S['axR'], S['botY'] + .06, S['botY'] + .06); zt = z1
        zl = np.linspace(z0, zt, 30)
        tl = [fillet(self.cp(Chart(s, 'section'), q), .012, .02) for q in S['tlamps']]; sc = self.C['section']
        loop = np.vstack([self.sv([(z0, S['botY'] + .06), (z0, rail - .02)]), s.side(np.c_[zl, np.full(30, rail - .012)]), self.sv([(zt, rail - .02), (zt, S['botY'] + .1), tuple(arc[0])]), s.side(arc), self.sv([tuple(arc[-1]), (z0, S['botY'] + .06)])[1:-1]])
        holes = [sc.fwd(q) for q in tl]
        m.part('bedSide', (0, .8, 1.8)); bp = 'body'
        m.panel(sc, loop, S.get('sideMat', 'paint'), bp, holes=holes, gap=.001, grid=.07, mirror=True, lip=.05)
        for q, k in zip(tl, S['tlampKind']): self.lamp(sc, q, bp, *k, name='lampT')
        xo = float(s.side([(1.9, rail - .03)])[0][0])
        # top rail, inner wall, wheel boxes, floor ribs
        m.box([xo - .035, rail - .008, (z0 + zt) / 2], [.042, .012, (zt - z0) / 2], 'paint', bp, r=.01, seg=2, sub=8, mirror=True)
        m.box([xo - .085, (rail + ft) / 2, (z0 + zt) / 2], [.008, (rail - ft) / 2, (zt - z0) / 2 - .002], 'paint', bp, r=.003, sub=10, mirror=True)
        for z in np.linspace(z0 + .25, zt - .25, 5): m.box([xo - .097, (rail + ft) / 2, z], [.006, (rail - ft) / 2 - .05, .02], 'paint', bp, r=.004, mirror=True, detail=2)
        ax = S['axR']; m.box([xo - .2, ft + .11, ax], [.13, .12, .5], 'paint', bp, r=.07, seg=3, mirror=True)
        m.box([0, ft - .02, (z0 + zt) / 2], [xo - .08, .02, (zt - z0) / 2], 'paint', bp, r=.004, sub=8)
        for x in np.linspace(-.66, .66, 9): m.box([x, ft + .004, (z0 + zt) / 2], [.045, .008, (zt - z0) / 2 - .02], 'steel', bp, r=.007, detail=1)
        m.box([0, (rail + ft) / 2, z0 + .012], [xo - .08, (rail - ft) / 2, .012], 'paint', bp, r=.004, sub=6)
        # tailgate
        m.part('tailgate', (0, ft, zt - .01), (1, 0, 0)); gh, gc = (rail - ft) / 2 - .002, (rail + ft) / 2
        m.box([0, gc, zt - .005], [xo - .1, gh, .028], 'paint', 'tailgate', r=.012, seg=2, sub=10)
        m.box([0, gc, zt + .026], [xo - .25, gh - .07, .004], S.get('gateMat', 'paint2'), 'tailgate', r=.003, sub=4, detail=1)
        m.box([0, rail - .06, zt + .03], [.09, .02, .008], 'trim', 'tailgate', r=.006, detail=2)
        if S.get('badgeR'): 
            for nm, bx, by, bw in S['badgeR']: m.quad([bx, by, zt + .0315], [bw, 0, 0], [0, bw / 2, 0], atlas.badge(nm), part='tailgate', detail=1)
        for sx in (1, -1): m.box([sx * (xo - .05), gc - .02, zt - .02], [.045, gh, .02], 'paint', bp, r=.008, detail=1)
        self.S['seamR'] = zt - .02; self.bumper('R', y0, y1, [(0.6, zt - .02)], arR); self.plate('R', y0 + .0, y1, 'bumperR')
        if S.get('mould'):
            for y_, h_, mt in S['mould']:
                self.strip(np.linspace(z0 + .01, ax - S['arch'] - .03, 12), y_, h_, mt, bp); self.strip(np.linspace(ax + S['arch'] + .03, zt - .16, 8), y_, h_, mt, bp)

    def plate(self, end, y0, y1, part):
        S, m, s = self.S, self.m, self.s; f = -1 if end == 'F' else 1; yc = (y0 + y1) / 2
        if end == 'F' and S.get('plateF') is not None: yc = S['plateF']
        if end in getattr(self, 'bz', {}): surf = self.bz[end][0]
        else: surf = s
        q = (surf.front if f < 0 else surf.rear)([(0, yc)])[0]; n = surf.normal(q[None])[0]; n = unit(A([0, n[1] * .4, n[2]])); r = A([-f * -1.0, 0, 0]); u = np.cross(n, r)
        if f * r[0] < 0: r = -r; u = np.cross(n, r)
        m.box(q + n * .006, [.158, .081, .005], 'trim', part, r=.004, rot=(math.asin(-n[1]) * (1 if n[2] > 0 else -1), 0, 0), detail=2)
        m.quad(q + n * .0125, r * .1525, u * .0762, atlas.PLATE, part=part, detail=1)

    def mirrors(self):
        S, m, s = self.S, self.m, self.s; z, y, w, h, mt = S['mirror']; x = float(s.side([(z, y - h * .2)])[0][0])
        out = S.get('mirrorOut', .09); pn = 'doorFR'
        m.box([x + out + w / 2, y, z], [w / 2, h / 2, .045], mt, pn, r=.03, seg=3, mirror=True)
        m.box([x + out + w / 2, y, z + .044], [w / 2 - .012, h / 2 - .012, .003], 'reflector', pn, r=.002, detail=1, mirror=True)
        if S.get('mirrorArm'):
            m.tube([(x - .01, y - .1, z - .02), (x + out, y - .1, z - .01), (x + out + w * .5, y - h / 2, z)], .008, 'chrome', pn, detail=1, mirror=True)
            m.tube([(x - .03, y + .1, z - .02), (x + out, y + .1, z - .01), (x + out + w * .5, y + h / 2 - .02, z)], .008, 'chrome', pn, detail=1, mirror=True)
        else: m.box([x + out / 2, y - h * .22, z], [out / 2 + .03, .022, .03], mt, pn, r=.015, seg=2, detail=1, mirror=True)

    def seat(self, x, hip, z, w=.25, back=.6, lean=.38, rest=True, mat='cloth', bench=False, side='plastic'):
        """Cushioned seat with bolsters. z is the hip, the cushion runs forward of it."""
        m = self.m; L = .27; yb = hip - .1
        n = 1
        m.box([x, yb - .03, z - .19], [w, .075, L], mat, r=.055, seg=2, sub=3, puff=.018, rot=(.1, 0, 0), detail=1)
        c, s_ = math.cos(lean), math.sin(lean); bh = back / 2
        ctr = lambda t, o=0: [x, yb + .02 + (t * back) * c + o * s_, z + .1 + (t * back) * s_ - o * c]
        m.box(ctr(.5), [w * .97, bh, .06], mat, r=.05, seg=2, sub=3, puff=.012, rot=(lean, 0, 0), detail=1)
        for sx in ((-1, 1) if not bench else ()):
            q = ctr(.45, .05); q[0] = x + sx * w * .84
            m.box(q, [w * .13, bh * .8, .045], mat, r=.03, seg=2, rot=(lean, 0, 0), detail=2)
            m.box([x + sx * w * .86, yb + .03, z - .2], [w * .12, .045, L * .9], mat, r=.03, seg=2, rot=(.1, 0, 0), detail=2)
        xs = [x] if not bench else [x - w * .5, x + w * .5]
        if rest:
            for xx in xs:
                q = ctr(1.16); q[0] = xx; m.box(q, [.12, .085, .04], mat, r=.035, seg=2, puff=.01, rot=(lean * .7, 0, 0), detail=1)
                for sx in (-.05, .05): p = ctr(1.0); m.cyl([xx + sx, p[1], p[2]], [xx + sx, q[1], q[2]], .006, 'chrome', cap=False, seg=6, detail=2)
        m.box([x, yb - .15, z - .15], [w * .8, .05, .2], side, r=.02, detail=2)

    def cabin(self):
        S, m, s, b = self.S, self.m, self.s, self.b; belt = S['belt']; yf = S['floor']; W = S['W']; hip = S['hip']; zd = S['hipZ']; xd = S['hipX']
        z0 = S['ws'][0][0] + .02; z1 = S.get('cabEnd', S['bl'][1][0] if not S.get('gate') else S['seamR'] + .1) - .05
        m.box([0, yf - .02, (z0 + z1) / 2 - .1], [W - .17, .025, (z1 - z0) / 2 + .15], 'carpet', r=.01, detail=0)
        m.box([0, (yf + belt) / 2 - .08, z0 - .03], [W - .16, (belt - yf) / 2 - .04, .03], 'under', r=.01, detail=1)
        m.box([0, yf + .06, zd + .1], [.1, .07, .95 if z1 - zd > .9 else .5], 'carpet', r=.05, seg=2, detail=2)
        # dash: slab, brow over the gauges, vents, glovebox line, radio stack
        st = self.spec['steering'] if self.spec else None
        wc = A(st['center']) if st else A([-xd, belt - .02 + S.get('wheelUp', 0), zd - .52]); tilt = st['tilt'] if st else .45; wr = st['radius'] if st else .185
        dy = belt - .055; dz0 = z0 + .2; dz1 = wc[2] - .16; hw_ = float(b.gw(belt, z0 + .4)) - .07
        dl = max((dz1 - dz0) / 2, .1)
        m.box([0, dy - .02, dz0 + dl - .05], [hw_, .035, dl + .08], 'plastic', r=.03, seg=2, sub=6, puff=.006, detail=0)
        m.box([0, dy - .15, dz1 - .1], [hw_ - .01, .13, .09], 'plastic', r=.035, seg=2, sub=4, detail=1)
        m.box([wc[0], dy + .02, dz1 - .04], [.2, .032, .1], 'plastic', r=.028, seg=2, detail=1, puff=.008)
        gy = dy - .065; m.quad([wc[0], gy, dz1 - .004], [.165, 0, 0], [0, .058, -.018], atlas.GAUGE[S.get('gauge', 0)], 'gauge', detail=1)
        m.box([0, dy - .16, dz1 - .008], [.115, .11, .006], 'trim', r=.005, detail=2)
        m.quad([0, dy - .12, dz1 + .0], [.088, 0, 0], [0, .028, 0], atlas.RADIO, 'gauge', detail=2)
        for i in range(3): m.cyl([-.06 + i * .06, dy - .2, dz1 - .004], [-.06 + i * .06, dy - .2, dz1 + .016], .018, 'plastic', seg=10, detail=2)
        for x in (-.05, .05, hw_ - .09, -hw_ + .06):
            for k in range(4): m.box([x, dy - .045 - k * .012, dz1 - .008], [.042, .0025, .008], 'trim', r=.001, detail=2)
        m.box([xd + .02, dy - .15, dz1 - .006], [.17, .06, .004], 'plastic', r=.003, detail=2)
        # steering wheel
        m.part('steering', wc, (0, math.sin(tilt), math.cos(tilt)))
        ax = A([0, math.sin(tilt), math.cos(tilt)]); up = A([0, math.cos(tilt), -math.sin(tilt)]); rt = A([1., 0, 0])
        t = np.linspace(0, 2 * math.pi, 37)[:-1]; ring = wc + np.cos(t)[:, None] * rt * wr + np.sin(t)[:, None] * up * wr
        c8 = [(.0145 * math.cos(a), .0145 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
        m.sweep(ring, c8, 'plastic', 'steering', up=np.tile(ax, (36, 1)), round_=True, closed=True, detail=1)
        m.box(wc - ax * .025, [.062, .05, .022], 'plastic', 'steering', r=.018, seg=2, rot=(-tilt, 0, 0), detail=1)
        for a in S.get('spokes', (0, math.pi, -math.pi / 2)):
            d = math.cos(a) * rt + math.sin(a) * up; m.sweep([wc - ax * .022 + d * .04, wc - ax * .01 + d * wr * .7, wc + d * wr], [(-.016, -.005), (.016, -.005), (.016, .005), (-.016, .005)], 'plastic', 'steering', up=ax, detail=1)
        m.cyl(wc - ax * .04, wc - ax * .34, .032, 'plastic', detail=1)
        m.cyl(wc - ax * .07, wc - ax * .07 - rt * .14 + up * .015, .006, 'plastic', seg=6, detail=2)
        if S.get('columnShift'): m.cyl(wc - ax * .08, wc - ax * .05 + rt * .17 + up * .07, .006, 'chrome', seg=6, detail=2)
        else: m.cyl([0, yf + .12, zd - .32], [0, yf + .3, zd - .28], .007, 'chrome', seg=6, detail=2); m.box([0, yf + .31, zd - .28], [.022, .03, .025], 'plastic', r=.018, seg=2, detail=2)
        for i, x in enumerate((-.17, -.05, .06)): m.box([wc[0] + x + .08, yf + .13, z0 + .1], [.03, .045, .008], 'rubber', r=.004, rot=(-.5, 0, 0), detail=2)
        # seats
        mt = S.get('seatMat', 'cloth')
        if S.get('benchF'): self.seat(0, hip, zd, w=xd + .24, back=.5, lean=.3, rest=False, mat=mt, bench=True)
        else:
            for sx in (-1, 1): self.seat(sx * xd, hip, zd, w=S.get('seatW', .245), back=S.get('backH', .58), mat=mt)
        for z in S.get('rows', []):
            self.seat(0, hip + .02, z, w=min(W - .27, xd + .27), back=.52, lean=.35, mat=mt, bench=True, rest=S.get('rests', True))
        if not S.get('gate') and not S.get('bed'):  # parcel shelf
            zb = S['bl'][1][0]; zr = S['rows'][-1] + .34 if S.get('rows') else zd + .4
            m.box([0, belt - .03, (zb + zr) / 2 - .02], [W - .24, .012, max((zb - zr) / 2 + .03, .05)], 'headliner', r=.005, detail=1)
        # rear-view mirror, sun visors, belts
        yt = S['ws'][1][1] - .1; zt = float(b.zws(yt)) + .09
        m.box([0, yt - .02, zt], [.115, .03, .014], 'plastic', r=.013, seg=2, detail=2); m.box([0, yt - .02, zt + .012], [.105, .023, .004], 'reflector', r=.003, detail=2)
        for sx in (-1, 1): m.box([sx * xd, S['ws'][1][1] - .055, S['ws'][1][0] + .06], [.16, .006, .075], 'headliner', r=.005, rot=(.12, 0, 0), detail=2)
        zb = S['doors'][1]; xb = float(b.gw(belt + .3, zb)) - .075
        m.sweep([(xb, hd_ := b.roof(zb) - .2, zb + .03), (xb + .02, belt - .1, zb + .04), (xb + .02, yf + .1, zb + .02)], [(-.022, -.001), (.022, -.001), (.022, .001), (-.022, .001)], 'trim', up=(1, 0, 0), mirror=True, detail=2)
        # engine under the hood, visible when it is open or gone
        ex = S['nose'][0][1]; ey = min(float(b.topc(S['axF'] + d) - b.crown(S['axF']) * .3) for d in (-.5, -.2, .2)) - .17
        m.box([0, ey - .16, S['axF'] - .1], [.2, .13, .26], 'iron', r=.03, detail=2); m.box([0, ey, S['axF'] - .1], [.09, .05, .24], S.get('coverMat', 'iron'), r=.025, seg=2, detail=2)
        m.cyl([.02, ey + .02, S['axF'] - .3], [.02, ey + .09, S['axF'] - .3], .13, 'trim', seg=18, detail=2)
        m.box([0, ey - .13, S['axF'] - .52 if S['axF'] - .52 > ex + .3 else ex + .33], [.36, .2, .025], 'under', r=.006, detail=2)
        m.box([.48, ey - .1, S['axF'] - .3], [.09, .09, .12], 'trim', r=.01, detail=2); m.box([-.5, ey - .08, S['axF'] - .15], [.07, .08, .1], 'headliner', r=.02, detail=2)
        m.tube([(.05, ey, S['axF'] - .35), (.2, ey + .02, S['axF'] - .45), (.28, ey - .1, S['axF'] - .5)], .02, 'rubber', detail=2)
        m.box([0, ey - .34, S['axF'] - .05], [W * .72, .03, .5], 'under', r=.02, detail=1)

    def under(self):
        S, m = self.S, self.m; W, yb = S['W'], S['botY']; z0, z1 = S['nose'][0][1] + .3, S['tail'][0][1] - .25; tr = S['track'] / 2; tw = S['tyreW']
        xi = tr - tw / 2 - .05; R = S['arch'] + .012; yr = S['tyre']; fy = S['floor'] - .05
        a, c = S['axF'] + R, S['axR'] - R
        m.box([0, fy, (a + c) / 2], [W - .1, .02, (c - a) / 2], 'under', r=.01)
        m.box([0, fy + .06, (z0 + a) / 2], [xi, .02, (a - z0) / 2], 'under', r=.01, detail=1); m.box([0, fy + .04, (c + z1) / 2], [xi, .02, (z1 - c) / 2], 'under', r=.01, detail=1)
        p = 2 / S.get('archp', 2.2); t = np.linspace(-.5, math.pi + .5, 22); q = np.c_[np.sign(np.cos(t)) * np.abs(np.cos(t)) ** p, np.sign(np.sin(t)) * np.abs(np.sin(t)) ** p] * R
        for ax in (S['axF'], S['axR']):  # wheel housings
            xo = float(self.s.side([(ax, yr + S['arch'] + .02)])[0][0]) - .02; xs = [xi - .02, xi + .1, xo]
            ql = max(yb - .01, 0) - yr; q = np.c_[q[:, 0], np.maximum(q[:, 1], ql)]; P = A([[(x, yr + b, ax + a) for a, b in q] for x in xs]); N = A([[(0, -b, -a) for a, b in q] for x in xs])
            m.grid(P, N, 'under', mirror=True)
            m.add([(xi - .02, yr + b, ax + a) for a, b in q] + [(xi - .02, yb, ax)], np.tile([1., 0, 0], (len(q) + 1, 1)), [(i, i + 1, len(q)) for i in range(len(q) - 1)], 'under', mirror=True)
        for sx in (-1, 1): m.box([sx * W * .42, fy - .05, .0], [.035, .05, (z1 - z0) / 2 - .1], 'under', r=.01, detail=1)
        ex = S.get('exhaust', (W * .55, yb + .05)); y = fy - .07
        zt = S['tail'][0][1] - .02
        m.tube([(.12, y, S['axF'] + .3), (.15, y, -.2), (ex[0] * .7, y, .5), (ex[0] * .8, y, S['axR'] - .45), (ex[0], y + .06, S['axR']), (ex[0], ex[1], S['axR'] + .4), (ex[0], ex[1], zt)], .027, 'iron', seg=8, step=.15, detail=1)
        m.cyl([ex[0] * .8, y, .35], [ex[0] * .85, y, .85], .085, 'iron', seg=12, detail=1); m.lathe([ex[0], ex[1], zt], [0, 0, 1], [(.024, -.05), (.031, 0), (.031, .035), (.027, .035), (.024, -.04)], 'chrome' if S.get('tip') else 'iron', seg=12, detail=1)
        for ax, solid in ((S['axF'], False), (S['axR'], S.get('solidAxle', False))):
            if solid:
                m.cyl([-tr + .1, yr, ax], [tr - .1, yr, ax], .04, 'iron', detail=1); m.lathe([0, yr, ax + .14], [0, 0, -1], [(0, 0), (.08, .02), (.13, .08), (.14, .14), (.12, .2), (.05, .3), (.04, .34)], 'iron', seg=14, detail=1)
                for sx in (-1, 1): m.sweep(A([(sx * .5, yr + .06 + .05 * (1 - (k / 4) ** 2), ax + k * .14) for k in np.linspace(-4, 4, 9)]), [(-.03, -.012), (.03, -.012), (.03, .012), (-.03, .012)], 'iron', detail=2)
            else:
                m.box([0, yr - .03, ax], [xi - .05, .035, .06], 'iron', r=.02, detail=1)
                for sx in (-1, 1): m.sweep([(sx * .25, yr - .08, ax), (sx * (tr - .1), yr - .1, ax)], [(-.05, -.012), (.05, -.012), (.04, .012), (-.04, .012)], 'iron', detail=2)
            m.cyl([tr - .24, yr - .05, ax + .05], [tr - .28, yr + .36, ax + .05], .028, 'iron', seg=8, mirror=True, detail=2)
        m.box([-.1, fy - .06, S['axR'] - .55], [.38, .08, .2], 'under', r=.04, seg=2, detail=1)

    def wheels(self):
        S = self.S
        for tag, ax in (('F', S['axF']), ('R', S['axR'])):
            wheel(self.m, 'wheel' + tag + 'R', [S['track'] / 2, S['tyre'], ax], S['tyre'], S['tyreW'], S['rim'], S['rimR'], S.get('rimMat'))

    def fittings(self, y0w, xw):
        S, m, s, b = self.S, self.m, self.s, self.b
        # wipers parked along the base of the glass
        for i, (nm, x0, x1) in enumerate((('wiperL', -xw * .62, xw * .02), ('wiperR', xw * .1, xw * .74)) if not S.get('oneWiper') else (('wiperL', -.5, .5),)):
            y = y0w + .02; P = s.front([(x0, y), (x0 + (x1 - x0) * .5, y + .012), (x1, y + .03)], self.zin); n = s.normal(P)
            m.part(nm, P[0] - n[0] * .0, n[0]); m.meta.setdefault('wiperNormal', [float(c) for c in n[0]])
            m.sweep(P + n * .022, [(-.006, -.004), (.006, -.004), (.004, .004), (-.004, .004)], 'trim', nm, up=n, detail=1)
            a = P[1] + n[1] * .008; L = (x1 - x0) * .52
            q = s.front([(x0 + (x1 - x0) * t, y + .012 + (t - .5) * .03) for t in (.12, .3, .5, .7, .9, 1.05)], self.zin); nn = s.normal(q)
            m.sweep(q + nn * .006, [(-.004, -.006), (.004, -.006), (.005, .006), (-.005, .006)], 'rubber', nm, up=nn, detail=1)
        if S.get('antenna'):
            x, z = S['antenna']; q = s.top([(x, z)])[0]; m.cyl(q, q + [0, .02, 0], .014, 'trim', detail=2); m.cyl(q, q + A([.02, .75, .12]), .0022, 'chrome', seg=5, r2=.0012, cap=False, detail=2)
        if S.get('racks'):
            z0, z1 = S['racks']; zz = np.linspace(z0, z1, 12); x = S['gwr'] - .1; q = s.top(np.c_[np.full(12, x), zz]) + [0, .045, 0]; q[0, 1] -= .04; q[-1, 1] -= .04
            m.tube(q, .014, S.get('rackMat', 'trim'), step=.2, mirror=True, detail=1)
            for z in (z0 + .3, z1 - .3): 
                p = s.top([(x, z)])[0] + [0, .05, 0]; m.sweep([p * [-1, 1, 1], p + [-x, .012, 0], p], [(-.02, -.008), (.02, -.008), (.015, .008), (-.015, .008)], S.get('rackMat', 'trim'), detail=1)
        for nm, x, y, w in S.get('stickers', []):  # rear glass or bumper stickers
            q = s.rear([(x, y)], self.zin if y > S['belt'] else None)[0]; n = s.normal(q[None])[0]; r = unit(np.cross([0, 1, 0], n)); u = np.cross(n, r); a = atlas.sticker(nm)
            m.quad(q + n * (.001 if y > S['belt'] else .003), r * w, u * w * (a[3] - a[1]) / (a[2] - a[0]), a, part='body' if y < S['belt'] else ('glassBL'), detail=2)
        fz, fy = S.get('fuel', (S['axR'] + .1, S['belt'] - .16)); q = s.side(fillet([(fz - .085, fy - .08), (fz + .085, fy - .08), (fz + .085, fy + .08), (fz - .085, fy + .08)], .03, .02))
        q = q * ([-1, 1, 1] if S.get('fuelLeft', True) else 1)
        ch = Chart(s, 'section')
        if not S.get('fuelLeft', True): m.panel(ch, q, 'paint', gap=.002, grid=.06, off=.0012, lip=.004, refine=1, detail=2)
        else:
            k = len(m.chunks); m.panel(ch, q * [-1, 1, 1], 'paint', gap=.002, grid=.06, off=.0012, lip=.004, refine=1, detail=2)
            c = m.chunks[k]; c['pos'] = c['pos'] * [-1, 1, 1]; c['nrm'] = c['nrm'] * [-1, 1, 1]; c['tri'] = c['tri'][:, ::-1]


def wheel(m, part, c, R, w, rim='steel', rr=.19, mat=None, mirror=True, seg=36, dual=False):
    """Tyre with a real sidewall section, rim barrel, face and hub. c is the hub on the right side."""
    c = A(c); h = w / 2; m.part(part, c, (1, 0, 0), kind='wheel', radius=float(R), width=float(w))
    prof = [(rr - .004, -h * .72), (rr + .008, -h * .82), (rr + (R - rr) * .3, -h * .98), (rr + (R - rr) * .55, -h * 1.02), (R - .035, -h * .95), (R - .012, -h * .84), (R - .012, -h * .84),
            (R - .002, -h * .74), (R, -h * .3), (R, h * .3), (R - .002, h * .74), (R - .012, h * .84), (R - .012, h * .84), (R - .035, h * .95), (rr + (R - rr) * .55, h * 1.02), (rr + (R - rr) * .3, h * .98), (rr + .008, h * .82), (rr - .004, h * .72)]
    ax = [1, 0, 0]; kw = dict(mirror=mirror)
    m.lathe(c, ax, prof, 'tyre', part, seg=seg, **kw)
    for sx in (1,): m.lathe(c, ax, [(rr + (R - rr) * .62, h * 1.012), (rr + (R - rr) * .64, h * 1.03), (rr + (R - rr) * .7, h * 1.02)], 'tyre', part, seg=seg, detail=2, **kw)
    barrel = mat or ('alloy' if rim not in ('steel', 'steelcap') else 'steel')
    m.lathe(c, ax, [(rr - .02, -h * .8), (rr + .006, -h * .82), (rr + .006, -h * .82), (rr - .012, -h * .7), (rr - .03, -h * .3), (rr - .03, h * .3), (rr - .012, h * .66), (rr + .008, h * .82), (rr + .008, h * .82), (rr + .002, h * .87), (rr - .008, h * .82)], barrel, part, seg=seg, detail=1, **kw)
    m.lathe(c, ax, [(.05, -h * .2), (rr - .06, -h * .2), (rr - .06, -h * .2), (rr - .06, -h * .08), (.05, -h * .08)], 'iron', part, seg=24, detail=1, **kw)  # brake disc
    m.lathe(c, ax, [(rr - .025, -h * .75), (0, -h * .72)], 'under', part, seg=16, detail=0, **kw)
    zf = h * .55
    if rim in ('steel', 'steelcap'):
        m.lathe(c, ax, [(rr - .012, h * .5), (rr - .035, zf - .035), (rr - .06, zf - .03), (rr * .55, zf + .004), (rr * .42, zf + .004), (rr * .36, zf - .022), (.0, zf - .022)], barrel, part, seg=seg, detail=0, **kw)
        n = 8
        for i in range(n):
            a = i / n * 2 * math.pi; q = c + A([zf - .012, math.sin(a) * rr * .68, math.cos(a) * rr * .68]); m.lathe(q, ax, [(rr * .11, 0), (rr * .085, .004), (0, .0041)], 'under', part, seg=10, detail=1, **kw)
        if rim == 'steelcap': m.lathe(c, ax, [(rr * .44, zf), (rr * .42, zf + .03), (rr * .3, zf + .048), (0, zf + .052)], 'chrome', part, seg=24, detail=0, **kw)
        else:
            m.lathe(c, ax, [(.034, zf - .022), (.032, zf + .02), (0, zf + .025)], 'iron', part, seg=14, detail=1, **kw)
    else:
        kind, n = rim[0], rim[1]; hub = rr * .27
        m.lathe(c, ax, [(hub * 1.25, zf - .03), (hub, zf - .002), (hub * .6, zf + .004), (hub * .55, zf + .004), (hub * .5, zf + .012), (0, zf + .014)], barrel, part, seg=20, detail=0, **kw)
        for i in range(n):
            for off in ((-.17, .17) if kind == 'twin' else (0,)):
                a = i / n * 2 * math.pi + off * (5 / n) ; d = A([0, math.sin(a), math.cos(a)]); t = A([0, math.cos(a), -math.sin(a)])
                wd = {'spoke': .034, 'twin': .017, 'blade': .05, 'mesh': .012}[kind] * rr / .2
                P = [c + d * hub * .8 + A([zf - .008, 0, 0]), c + d * rr * .6 + A([zf + .004, 0, 0]), c + d * (rr - .02) + A([zf - .004, 0, 0])]
                m.sweep(P, [(-wd, -.03), (wd, -.03), (wd * .72, .002), (wd * .35, .007), (-wd * .35, .007), (-wd * .72, .002)], barrel, part, up=(1, 0, 0), scale=[1.15, .85, 1.15], cap=False, detail=0, **kw)
        m.lathe(c, ax, [(rr - .012, zf + .001), (rr - .03, zf + .004), (rr - .036, zf - .012)], barrel, part, seg=seg, detail=0, **kw)
    for i in range(5):
        a = i / 5 * 2 * math.pi + .3; q = c + A([zf - .02, math.sin(a) * rr * .31, math.cos(a) * rr * .31]); m.cyl(q, q + [.022, 0, 0], .009, 'chrome', part, seg=6, detail=2, **kw)
    m.cyl(c + [h * .7, rr - .02, 0], c + [h * .95, rr - .03, 0], .004, 'rubber', part, seg=5, detail=2, **kw)
