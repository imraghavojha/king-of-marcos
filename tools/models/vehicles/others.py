"""City bus, golf cart, dirt bike and glass-bottom boat."""
import json
import math
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas
import service
from carbody import wheel
from lib import A, Chart, Model, Surface, clean, curve, fillet, grow, resample, rmax, rotm, spline, unit

pi = math.pi


def steering(m, st, spokes=3, mat='plastic', part='steering', col=.5):
    c, wr, tilt = A(st['center']), st['radius'], st['tilt']; ax = A([0, math.sin(tilt), math.cos(tilt)]); up = A([0, math.cos(tilt), -math.sin(tilt)]); rt = A([1., 0, 0])
    m.part(part, c, ax); t = np.linspace(0, 2 * pi, 37)[:-1]; ring = c + np.cos(t)[:, None] * rt * wr + np.sin(t)[:, None] * up * wr
    m.sweep(ring, [(.014 * math.cos(a), .014 * math.sin(a)) for a in np.linspace(0, 2 * pi, 8, endpoint=False)], mat, part, up=np.tile(ax, (36, 1)), round_=True, closed=True, detail=1)
    m.lathe(c - ax * .04, ax, [(.05, 0), (.05, .02), (.035, .034), (0, .036)], mat, part, seg=16, detail=1)
    for i in range(spokes):
        a = pi / 2 * 3 + i * 2 * pi / spokes; d = math.cos(a) * rt + math.sin(a) * up; m.sweep([c - ax * .02 + d * .03, c + d * wr], [(-.013, -.004), (.013, -.004), (.013, .004), (-.013, .004)], mat, part, up=ax, detail=1)
    m.cyl(c - ax * .04, c - ax * col, .028, mat, detail=1)


# ---------------------------------------------------------------------------------------------- bus
def bus(spec):
    m = Model('bus', spec); W, H, zf, zr, yb = 1.27, 3.02, -5.95, 6.32, .34; aF, aR, tr = -3.55, 3.55, .48
    zfront = curve([(.3, .05), (.7, 0), (1.3, .0), (2.5, .16), (3.1, .24)])

    def f(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
        ds = x - W + .05 * np.clip((y - 1.45) / 1.5, 0, 1) ** 1.5 + .02 * np.clip((.6 - y) / .3, 0, 1)
        a = rmax(ds, zf + zfront(y) + .16 * (x / W) ** 2.6 - z, .16); a = rmax(a, z - zr + .05 * (x / W) ** 2 + .05 * np.clip((y - 1.6) / 1.4, 0, 1), .1)
        return rmax(rmax(a, y - H + .07 * (x / W) ** 2, .16), yb - y, .03)
    s = Surface(f, 1.6, zf + 1.6, zr - 1.5); S, F, R, T, CF, CR = (Chart(s, k) for k in ('section', 'front', 'rear', 'top', 'cylF', 'cylR'))
    Rarch = .58; side = lambda pts, st=.05: s.side(resample(pts, st))

    def arch(ax, n=20):
        t = np.linspace(-.25, pi + .25, n); q = np.c_[ax + Rarch * np.cos(t), tr + Rarch * np.sin(t)]; q[:, 1] = np.maximum(q[:, 1], yb + .04); return q
    seamF, seamR, ytop = zf + .62, zr - .3, H - .16
    dF, dR = (-5.32, -4.32), (.3, 1.42)  # door openings, right side only
    yd0, yd1 = .42, 2.42; w0, w1 = 1.42, 2.44
    n = 7; right = [w for w in np.array_split(np.linspace(-4.2, .22, 4), 1)[0]]
    wins = {'L': [(a + .035, b - .035) for a, b in zip(np.linspace(-5.2, 5.4, 9)[:-1], np.linspace(-5.2, 5.4, 9)[1:])],
            'R': [(a + .035, b - .035) for a, b in ((-4.22, -2.75), (-2.75, -1.25), (-1.25, .22), (1.5, 2.8), (2.8, 4.1), (4.1, 5.4))]}
    for sd, sx in (('R', 1), ('L', -1)):
        base = np.vstack([side([(seamF, ytop), (seamR, ytop), (seamR, yb + .04)], .12), s.side(arch(aR)), side([(aR - Rarch, yb + .04), (aF + Rarch, yb + .04)], .12), s.side(arch(aF)), side([(aF - Rarch, yb + .04), (seamF, yb + .04), (seamF, ytop)], .08)])
        holes = [s.side(fillet([(a, w0), (b, w0), (b, w1), (a, w1)], .06, .06)) for a, b in wins[sd]]
        if sd == 'R': holes += [s.side(fillet([(a, yd0), (b, yd0), (b, yd1), (a, yd1)], .04, .06)) for a, b in (dF, dR)]
        k = len(m.chunks); m.panel(S, base, 'paint', holes=holes, gap=0, grid=.13, hole_lip=.05, refine=1); m.panel(S, base, 'headliner', holes=holes, gap=.002, grid=.4, off=-.055, lip=0, flip=True, refine=0, detail=1)
        # colour band below the windows and rubber skirt
        for y0, y1, mt, o in ((1.18, 1.36, 'paint2', .0025), (.42, .5, 'rubber', .012)):
            zs = [z for z in np.linspace(seamF + .02, seamR - .02, 90)]; blocked = lambda z: (sd == 'R' and any(a - .04 < z < b + .04 for a, b in (dF, dR))) or (y0 < 1 and any(abs(z - q) < Rarch + .05 for q in (aF, aR)))
            run = []
            for z in zs + [None]:
                if z is not None and not blocked(z): run.append(z); continue
                if len(run) > 2:
                    P = s.side([(z_, y) for z_ in run for y in (y0, y1)]).reshape(-1, 2, 3); N = s.normal(P.reshape(-1, 3)).reshape(P.shape); m.grid(P + N * o, N, mt, detail=0 if y0 > 1 else 1)
                run = []
        for i, h in enumerate(holes[:len(wins[sd])]):
            nm = m.part(f'glass{sd}{i}', h.mean(0), kind='glass'); m.panel(S, h, 'glass', nm, gap=-.004, grid=.4, off=-.012, lip=0, thick=.006, refine=0)
            uv = S.inv(h); m.panel(S, h, 'rubber', holes=[S.fwd(clean(grow(uv if __import__('lib').area2(uv) > 0 else uv[::-1], -.022)))], gap=-.001, grid=.8, off=-.003, lip=.02, refine=0, detail=1)
            a, b = wins[sd][i]; q = s.side([(a + .03, 2.12), (b - .03, 2.12)]); m.sweep(q - s.normal(q) * .01, [(-.012, -.012), (.012, -.012), (.012, .01), (-.012, .01)], 'trim', up=s.normal(q), detail=1)
        z = np.arange(-3, 3.2, 1.0)
        if sx < 0:
            for c in m.chunks[k:]: c['pos'] = c['pos'] * [-1, 1, 1]; c['nrm'] = c['nrm'] * [-1, 1, 1]; c['tri'] = c['tri'][:, ::-1]
            for p in m.parts:
                if p['name'].startswith('glassL'): p['pivot'][0] *= -1
        q = s.side([(2.0, 1.27)])[0]; m.quad([sx * (W + .005), .96, -1.32 if sx > 0 else .2], [0, 0, -sx * 1.35], [0, .17, 0], atlas.sign('BUS_SIDE'))
        a = atlas.sign('BUS_NUM'); m.quad([sx * (W + .004), .98, 5.35], [0, 0, -sx * .3], [0, .1, 0], (a[0], a[1], a[0] + .195, a[3]), detail=1)
        a = atlas.sign('BUS_DEST'); q = s.side([(-3.5, 2.6)])[0]; m.quad([sx * (q[0] + .004), 2.64, -3.4 if sx > 0 else -4.4], [0, 0, -sx * .55], [0, .07, 0], a, 'bulbTurn' if 0 else 'gauge', detail=1)
    # doors: two folding leaves each
    for nm, (a, b), hinge in (('doorF', dF, 1), ('doorR', dR, 1)):
        mid = (a + b) / 2
        for leaf, (z0, z1, piv) in (('A', (a + .008, mid - .004, a)), ('B', (mid + .004, b - .008, b))):
            pn = m.part(nm + leaf, (W - .04, 1.4, piv), (0, 1, 0), door=nm, sign=1 if leaf == 'A' else -1)
            o = s.side(fillet([(z0, yd0 + .01), (z1, yd0 + .01), (z1, yd1 - .01), (z0, yd1 - .01)], .02, .1)); g = s.side(fillet([(z0 + .05, .62), (z1 - .05, .62), (z1 - .05, yd1 - .09), (z0 + .05, yd1 - .09)], .05, .1))
            m.panel(S, o, 'trim', pn, holes=[g], gap=.002, grid=.3, off=-.018, lip=.03, refine=0); m.panel(S, o, 'trim', pn, holes=[g], gap=.004, grid=.5, off=-.045, lip=0, flip=True, refine=0, detail=1)
            gp = m.part('glass_' + pn, g.mean(0), (0, 1, 0), pn, kind='glass'); m.panel(S, g, 'glass', gp, gap=-.004, grid=.4, off=-.03, lip=0, thick=.005, refine=0)
            m.cyl([W - .09, 1.0, (z0 + z1) / 2], [W - .09, 1.9, (z0 + z1) / 2], .014, 'gold', pn, seg=7, detail=2)
    # front: mask, two-piece windscreen, destination sign, lamps, bumper
    fp = lambda pts, st=.05: s.front(resample(pts, st)); mirr = lambda q: q * [-1, 1, 1]
    seam = side([(seamF, ytop), (seamF, .74)], .08); lk = lambda a, b, ch: ch.fwd(ch.inv(a[None])[0] + (ch.inv(b[None])[0] - ch.inv(a[None])[0]) * np.linspace(0, 1, 14)[1:-1, None])
    top0 = s.front([(x, ytop) for x in np.linspace(0, .9, 10)]); bot0 = s.front([(x, .74) for x in np.linspace(.95, 0, 10)])
    half = np.vstack([top0, lk(top0[-1], seam[0], CF), seam, lk(seam[-1], bot0[0], CF), bot0]); full = np.vstack([mirr(half), half[::-1]])
    wsr = CF.fwd(fillet(CF.inv(np.vstack([s.front([(.03, 1.3)]), s.front([(1.0, 1.3)]), s.side([(zf + .5, 1.42)]), s.side([(zf + .56, 2.34)]), s.front([(1.0, 2.42)]), s.front([(.03, 2.42)])])), .07, .05))
    sg = s.front(fillet([(-.86, 2.5), (.86, 2.5), (.86, 2.76), (-.86, 2.76)], .04, .08))
    lamps = [fillet(CF.inv(np.vstack([s.front([(x0, .8), (x1, .8), (x1, .98), (x0, .98)])])), .03, .03) for x0, x1 in ((.62, .79), (.82, 1.0))]
    lh = [CF.fwd(q * [sx, 1]) for q in lamps for sx in (1, -1)]
    m.panel(CF, full, 'paint', holes=[wsr, mirr(wsr), sg] + lh, gap=0, grid=.11, hole_lip=.04, refine=1)
    for sx, w, nm in ((1, wsr, 'glassWSR'), (-1, mirr(wsr), 'glassWS')):
        m.part(nm, w.mean(0), kind='glass'); m.panel(CF, w, 'glass', nm, gap=-.004, grid=.25, off=-.01, lip=0, thick=.007, refine=1)
        uv = CF.inv(w); m.panel(CF, w, 'rubber', holes=[CF.fwd(clean(grow(uv if __import__('lib').area2(uv) > 0 else uv[::-1], -.028)))], gap=-.002, grid=.8, off=.004, lip=.02, refine=0)
    gp = m.part('glassSign', sg.mean(0), kind='glass'); m.panel(F, sg, 'glass', gp, gap=-.003, grid=.5, off=-.005, lip=0, refine=0, detail=1); c = sg.mean(0); m.quad(c + [0, 0, .06], [-.82, 0, 0], [0, .11, 0], atlas.sign('BUS_DEST'), 'gauge'); m.box(c + [0, 0, .12], [.95, .19, .05], 'under', r=.01, detail=1)
    from carbody import Car
    lampf = Car.lamp; H_ = type('X', (), {})(); H_.m, H_.s = m, s
    for i, q in enumerate(lamps): lampf(H_, CF, q, 'body', 'lensClear', [(.5, .5, .06, 'bulbHead')], .08)
    bp = m.part('bumperF', (0, .56, zf), (0, 0, 1)); ang = np.linspace(-1.12, 1.12, 40)
    q = CF.fwd(np.c_[ang * .85, np.full(40, .56)]); nn = s.normal(q); m.sweep(q, [(-.13, -.05), (.13, -.05), (.13, .07), (.1, .09), (-.1, .09), (-.13, .07)], 'rubber', bp, up=nn * [1, 0, 1])
    m.box([0, .6, zf + .25], [.98, .1, .2], 'under', r=.02)
    m.quad([0, .56, float(q[:, 2].min()) - .093], [-.1525, 0, 0], [0, .0762, 0], atlas.PLATE, part=bp, detail=1)
    for i, (nm, x) in enumerate((('wiperL', -.62), ('wiperR', .62))):
        P = s.front([(x, 1.32), (x * .8, 1.7), (x * .7, 2.2)]); n_ = s.normal(P); m.part(nm, P[0], n_[0]); m.tube(P + n_ * .04, .008, 'trim', nm, smooth=False, detail=1); m.sweep(P[1:] + n_[1:] * .012, [(-.004, -.008), (.004, -.008), (.006, .012), (-.006, .012)], 'rubber', nm, up=n_[1:], detail=1)
    for sx in (-1, 1):  # mirrors on arms
        x = sx * 1.12; m.tube([(x, 2.36, zf + .3), (sx * 1.38, 2.4, zf - .02), (sx * 1.42, 2.25, zf - .1)], .016, 'trim', detail=1); m.box([sx * 1.42, 2.02, zf - .1], [.11, .2, .05], 'trim', r=.04, seg=2, detail=0); m.box([sx * 1.42, 2.02, zf - .048], [.095, .18, .003], 'reflector', r=.002, detail=1)
    # rear: engine door with louvres, lamps, sealed window
    seam = side([(seamR, ytop), (seamR, yb + .1)], .1); top0 = s.rear([(x, ytop) for x in np.linspace(0, 1.05, 10)]); bot0 = s.rear([(x, yb + .1) for x in np.linspace(1.05, 0, 10)])
    half = np.vstack([top0, lk(top0[-1], seam[0], CR), seam, lk(seam[-1], bot0[0], CR), bot0]); rl = [fillet(CR.inv(s.rear([(1.0, y0), (1.12, y0), (1.12, y1), (1.0, y1)])), .02, .04) for y0, y1 in ((.86, 1.02), (1.05, 1.21), (1.24, 1.4))]
    m.panel(CR, np.vstack([mirr(half), half[::-1]]), 'paint', holes=[CR.fwd(q * [sx, 1]) for q in rl for sx in (1, -1)], gap=0, grid=.14, hole_lip=.03, refine=1)
    for q, lens, b in zip(rl, ('lensRed', 'lensAmber', 'lensRed'), ('bulbTail', 'bulbTurn', 'bulbTail')): lampf(H_, CR, q, 'body', lens, [(.5, .5, .05, b)], .05)
    ep = m.part('hood', (0, 1.72, zr - .02), (-1, 0, 0)); o = s.rear(fillet([(-.86, .62), (.86, .62), (.86, 1.72), (-.86, 1.72)], .04, .1)); m.panel(R, o, 'paint', ep, gap=0, grid=.2, off=.012, lip=.02, refine=0)
    zl = float(s.rear([(0, 1.1)])[0][2]) + .032  # a dark opening with straight slats in a frame, two latches and a handle below it
    m.box([0, 1.12, zl - .012], [.72, .36, .006], 'under', ep, r=.004, detail=1); m.sweep([(-.73, .75, zl), (.73, .75, zl), (.73, 1.49, zl), (-.73, 1.49, zl)], [(-.018, -.016), (.018, -.016), (.014, .012), (-.014, .012)], 'trim', ep, up=(0, 0, 1), closed=True, detail=1)
    for i in range(13): m.box([0, .795 + i * .054, zl], [.715, .021, .0035], 'paint', ep, r=.002, rot=(-.6, 0, 0), detail=1)
    for sx in (-1, 0, 1): m.box([sx * .36, 1.12, zl + .003], [.008, .36, .012], 'trim', ep, r=.003, detail=2)
    for sx in (-1, 1): m.box([sx * .62, .685, zl + .004], [.05, .022, .008], 'steel', ep, r=.005, detail=1)
    m.tube([(-.12, .69, zl - .004), (-.12, .69, zl + .028), (.12, .69, zl + .028), (.12, .69, zl - .004)], .008, 'chrome', ep, smooth=False, detail=1)
    a = atlas.sign('BUS_DEST'); rw = s.rear(fillet([(-.7, 2.0), (.7, 2.0), (.66, 2.55), (-.66, 2.55)], .06, .1)); m.panel(R, rw, 'frit', gap=0, grid=.3, off=.004, lip=.01, refine=0); m.quad([0, 2.4, float(rw[:, 2].max()) + .008], [.3, 0, 0], [0, .04, 0], a, 'gauge', detail=1)
    q = CR.fwd(np.c_[np.linspace(-1.2, 1.2, 40) * .85, np.full(40, .52)]); m.part('bumperR', (0, .52, zr), (0, 0, 1)); m.sweep(q, [(-.12, -.05), (.12, -.05), (.12, .07), (-.12, .07)], 'rubber', 'bumperR', up=s.normal(q) * [1, 0, 1])
    m.quad([0, 1.86, zr - .02], [.1525, 0, 0], [0, .0762, 0], atlas.PLATE, detail=1)
    # roof with hatches and air-conditioning pod
    zz = np.linspace(seamF, seamR, 50); e = s.side(np.c_[zz, np.full(50, ytop)]); ft = np.vstack([seam[:0].reshape(-1, 3), lk(e[0], s.front([(.9, ytop)])[0], CF), s.front([(x, ytop) for x in np.linspace(.9, -.9, 18)]), mirr(lk(e[0], s.front([(.9, ytop)])[0], CF))[::-1]])
    rt = np.vstack([lk(e[-1], s.rear([(1.05, ytop)])[0], CR), s.rear([(x, ytop) for x in np.linspace(1.05, -1.05, 20)]), mirr(lk(e[-1], s.rear([(1.05, ytop)])[0], CR))[::-1]])
    loop = np.vstack([e[::-1], ft, mirr(e), rt[::-1]]); m.panel(T, loop, 'paint2' if 0 else 'paint', gap=0, grid=.2, refine=2); m.panel(T, loop, 'headliner', gap=.02, grid=.5, off=-.07, lip=0, flip=True, refine=0, detail=1)
    m.box([0, H + .06, 3.6], [.86, .1, 1.1], 'headliner', r=.07, seg=2); m.box([0, H + .03, -2.4], [.42, .035, .42], 'headliner', r=.03, seg=2, detail=1); m.box([0, H + .03, .9], [.42, .035, .42], 'headliner', r=.03, seg=2, detail=1)
    for sx in (-1, 1):
        for z in (zf + .5, zr - .4): m.box([sx * .7, H - .07 + (.0 if z > 0 else -.02), z], [.06, .02, .03], 'lensAmber' if z < 0 else 'lensRed', r=.015, detail=1)
    # inside: floor, step well, seats, poles, driver's place
    fy = .62; m.box([0, fy - .02, .2], [1.2, .025, 6.0], 'carpet', r=.01); m.box([0, .47, .2], [1.15, .1, 5.6], 'under', r=.02)
    for z0 in (dF, dR): m.box([W - .22, .5, (z0[0] + z0[1]) / 2], [.18, .02, .5], 'trim', r=.01, detail=1)
    for ax in (aF, aR):
        t = np.linspace(-.25, pi + .25, 14)
        for sx in (-1, 1):
            P = A([[(sx * x, max(tr + .6 * math.sin(a), yb), ax + .6 * math.cos(a)) for a in t] for x in (.62, 1.24)]); N = A([[(0, -math.sin(a), -math.cos(a)) for a in t]] * 2); m.grid(P, N, 'under'); m.grid(P + [0, .03, 0], -N, 'headliner', detail=1)
            m.add([(sx * .62, max(tr + .6 * math.sin(a), yb), ax + .6 * math.cos(a)) for a in t] + [(sx * .62, yb, ax)], np.tile([-sx * 1., 0, 0], (15, 1)), [(i, i + 1, 14) for i in range(13)], 'headliner', detail=1); m.add([(sx * .625, max(tr + .6 * math.sin(a), yb), ax + .6 * math.cos(a)) for a in t] + [(sx * .625, yb, ax)], np.tile([sx * 1., 0, 0], (15, 1)), [(i, i + 1, 14) for i in range(13)], 'under')

    def pair(x, z, f=1):
        for d in (-.225, .225):
            m.box([x + d, fy + .42, z], [.205, .035, .2], 'cloth', r=.03, seg=2, puff=.01, detail=1); m.box([x + d, fy + .72, z + .2 * f], [.205, .3, .03], 'cloth', r=.028, seg=2, puff=.012, rot=(.16 * f, 0, 0), detail=1); m.box([x + d, fy + .72, z + .235 * f], [.21, .31, .012], 'plastic', r=.01, rot=(.16 * f, 0, 0), detail=2)
        m.box([x, fy + .2, z + .05], [.03, .2, .03], 'steel', r=.01, detail=2); m.tube([(x - .42 * np.sign(x), fy + .7, z + .22), (x - .42 * np.sign(x), fy + 1.05, z + .29), (x + .4 * np.sign(x), fy + 1.05, z + .29)], .014, 'gold', smooth=False, detail=2)
    for z in np.arange(-2.5, 5.2, .82):
        if abs(z - aF) > .8 and abs(z - aR) > .9 or z > 4.6:
            pair(-.76, z)
            if not dR[0] - .5 < z < dR[1] + .35: pair(.76, z)
    for z in (-3.9, -2.9, -1.2, .2, 1.5, 3.0, 4.6):
        for x in (-.34, .34): m.cyl([x, fy, z], [x, H - .12, z], .016, 'gold', seg=7, detail=1)
    for x in (-.4, .4): m.tube([(x, H - .3, -4.0), (x, H - .3, 5.4)], .016, 'gold', smooth=False, detail=1)
    st = spec['steering']; steering(m, st, 2, col=.55); m.box([-.72, 1.02, -5.22], [.46, .16, .2], 'plastic', r=.06, seg=2, detail=1); m.quad([-.72, 1.2, -5.2], [.19, 0, 0], [0, .05, -.09], atlas.GAUGE[3], 'gauge', detail=1)
    m.box([0, 1.0, zf + .45], [1.05, .1, .22], 'plastic', r=.06, seg=2, detail=1); m.box([-.72, .72, -4.7], [.42, .1, .7], 'plastic', r=.03, detail=1); hz = -4.4
    m.box([-.72, 1.12, hz - .12], [.25, .07, .25], 'cloth', r=.05, seg=2, puff=.015, detail=1); m.box([-.72, 1.5, hz + .16], [.24, .36, .06], 'cloth', r=.05, seg=2, puff=.015, rot=(.12, 0, 0), detail=1); m.box([-.72, .92, hz - .05], [.14, .14, .14], 'trim', r=.03, detail=1)
    m.box([-.72, 1.55, hz + .42], [.5, .9, .012], 'plastic', r=.008, detail=1); m.box([.32, 1.1, -4.75], [.12, .48, .12], 'steel', r=.03, detail=1)
    # underneath and wheels
    m.box([0, .42, 5.2], [.7, .16, .8], 'iron', r=.05, detail=1); m.cyl([-.96, .48, aR], [.96, .48, aR], .09, 'iron', detail=1); m.cyl([-.96, .44, aF], [.96, .44, aF], .06, 'iron', detail=1)
    wheel(m, 'wheelFR', [1.08, .48, aF], .48, .28, 'steel', .29, 'alu', seg=40)
    wheel(m, 'wheelRR', [1.1, .48, aR], .48, .28, 'steel', .29, 'alu', seg=40)
    for sx in (-1, 1): m.lathe([sx * .77, .48, aR], [sx, 0, 0], [(.28, -.12), (.4, -.14), (.468, -.12), (.48, -.09), (.48, .09), (.468, .12), (.4, .14), (.28, .12)], 'tyre', 'wheelRR' if sx > 0 else 'wheelRL', seg=30, detail=1)
    m.tube([(-1.1, 2.3, 6.1), (-1.1, 2.9, 6.05), (-1.1, 2.98, 6.15)], .05, 'iron', detail=1)
    service.bus(m, s, wins, dF, dR, zf, zr, H, W, aF, aR)
    return m


# ---------------------------------------------------------------------------------------------- golf cart
def cart(spec):
    m = Model('golfCart', spec); aF, aR = -.83, .83
    yh = curve([(-1.31, .5), (-1.2, .66), (-.95, .78), (-.62, .84), (-.4, .86)])

    def f(p):  # nose cowl
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; fl = np.hypot(z - aF, y - .23)
        d = x - .52 + .1 * np.clip((-1.0 - z) / .3, 0, 1) ** 2 + .05 * np.clip((y - .5) / .4, 0, 1) - .035 * np.clip(1 - np.abs(fl - .3) / .09, 0, 1) ** 2
        d = rmax(d, -1.26 + .18 * (x / .56) ** 2.2 + .12 * np.clip((y - .45) / .4, 0, 1) - z, .12); d = rmax(d, y - yh(z) + .05 * (x / .5) ** 2, .09); d = rmax(d, z + .52, .03); return rmax(d, .26 - y, .03)
    s = Surface(f, .5, -.85, -.8); sc, cf, tp = Chart(s, 'section'), Chart(s, 'cylF'), Chart(s, 'top')
    t = np.linspace(pi + .1, -.1, 22); arc = [(aF + .3 * math.cos(a) * -1, .23 + .3 * math.sin(a)) for a in t][::-1]; arc = [(z, max(y, .28)) for z, y in arc if z < -.56]
    zs = np.linspace(-1.02, -.56, 14); sh = s.top([(.4, z) for z in zs])
    ym = float(s.front([(.3, .55)])[0][1])
    seam = s.side(resample([(-1.02, float(sh[0][1]) - .05), (-1.02, .3)], .03)); lk = sc.fwd(np.linspace(sc.inv(sh[:1])[0], sc.inv(seam[:1])[0], 8)[1:-1])
    side = np.vstack([sh, s.side(resample([(-.56, float(sh[-1][1]) - .04), (-.56, .52)], .03)), s.side([q for q in arc[::-1] if q[0] > -1.02 and q[0] < -.57 and q[1] > .3]), seam[::-1], lk[::-1]])
    m.panel(sc, side, 'paint', gap=0, grid=.05, mirror=True)
    fr = np.vstack([s.front([(x, .62) for x in np.linspace(0, .3, 6)])]); yn = .6
    a = s.front([(x, yn) for x in np.linspace(0, .33, 8)]); lk2 = cf.fwd(np.linspace(cf.inv(a[-1:])[0], cf.inv(s.side([(-1.02, yn)]))[0], 10)[1:]); half = np.vstack([a, lk2, s.side(resample([(-1.02, yn - .02), (-1.02, .3)], .03)), s.front([(x, .3) for x in np.linspace(.4, 0, 8)])])
    lp = fillet(cf.inv(s.front([(.24, .47), (.4, .48), (.4, .58), (.26, .58)])), .03, .02); mir = lambda q: q * [-1, 1, 1]
    m.panel(cf, np.vstack([mir(half), half[::-1]]), 'paint', holes=[cf.fwd(lp), cf.fwd(lp * [-1, 1])], gap=0, grid=.05, hole_lip=.02)
    sl = s.side([(-1.02, yn)]); hc = sc.fwd(np.linspace(sc.inv(sl)[0], sc.inv(sh[:1])[0], 8)); hood = np.vstack([a, lk2[:-1], hc, sh[1:]]); tpl = np.vstack([hood, mir(hood[::-1])]); m.part('hood', (0, .84, -.55), (1, 0, 0)); m.panel(tp, tpl, 'paint', 'hood', gap=.001, grid=.05)
    from carbody import Car
    h = type('X', (), {})(); h.m, h.s = m, s; Car.lamp(h, cf, lp, 'body', 'lensClear', [(.5, .5, .035, 'bulbHead')], .05)
    a_ = atlas.badge('4X4'); q = s.front([(0, .46)])[0]; m.quad(q + [0, 0, -.004], [-.1525, 0, 0], [0, .0762, 0], atlas.sticker('BOBCAD'), detail=1)
    m.box([0, .3, -1.2], [.42, .045, .05], 'rubber', m.part('bumperF', (0, .3, -1.2)), r=.03, seg=2)
    # floor, seat pod, rear body and flip seat
    m.box([0, .37, -.24], [.54, .02, .36], 'rubber', r=.01); m.box([0, .42, -.545], [.5, .06, .012], 'rubber', r=.006, rot=(-.6, 0, 0), detail=1)
    def pod(p): p = p.copy(); k = np.clip((-.0 - p[:, 1]) / .3, 0, 1); p[:, 0] *= 1 - .06 * k; return p
    m.box([0, .52, .22], [.545, .2, .09], 'paint', r=.05, seg=2, taper=pod); m.box([0, .62, .72], [.55, .13, .52], 'paint', r=.08, seg=3, sub=4)
    t = np.linspace(.0, pi, 16)
    for sx in (-1, 1):
        P = A([[(sx * x, .23 + .3 * math.sin(a), aR + .3 * math.cos(a)) for a in t] for x in (.3, .56)]); N = A([[(0, -math.sin(a), -math.cos(a)) for a in t]] * 2); m.grid(P, N, 'under'); m.sweep([(sx * .55, .23 + .31 * math.sin(a), aR + .31 * math.cos(a)) for a in t], [(-.03, -.012), (.03, -.012), (.03, .012), (-.03, .012)], 'trim')
        P = A([[(sx * x, .23 + .28 * math.sin(a), aF + .28 * math.cos(a)) for a in t] for x in (.3, .5)]); m.grid(P, N, 'under')
    for z, b, ln in ((.32, 1, .1), (.82, -1, -.1)):
        m.box([0, .76, z], [.5, .055, .22], 'leather', r=.045, seg=3, sub=4, puff=.02); 
    m.box([0, 1.06, .56], [.48, .15, .045], 'leather', r=.04, seg=3, sub=4, puff=.02, rot=(.12, 0, 0)); m.box([0, 1.06, .66], [.48, .15, .04], 'leather', r=.035, seg=3, sub=4, puff=.02, rot=(-.12, 0, 0))
    m.box([0, .4, 1.33], [.42, .015, .17], 'rubber', r=.01); 
    for sx in (-1, 1):
        m.tube([(sx * .4, .62, 1.1), (sx * .4, .42, 1.2), (sx * .4, .39, 1.45)], .013, 'steel', detail=1); m.tube([(sx * .51, .78, .1), (sx * .53, .96, .14), (sx * .53, .97, .46), (sx * .5, .8, .52)], .014, 'trim', detail=1)
        # roof posts
        m.tube([(sx * .46, .8, -.66), (sx * .5, 1.25, -.62), (sx * .5, 1.7, -.6)], .014, 'trim', smooth=False); m.tube([(sx * .5, .72, .58), (sx * .5, 1.2, .62), (sx * .5, 1.7, .72)], .014, 'trim', smooth=False)
    m.box([0, 1.745, .05], [.57, .028, .88], 'paint2', r=.026, seg=3, sub=8, taper=lambda p: p + np.c_[np.zeros(len(p)), -.035 * (p[:, 0] / .57) ** 2 - .02 * np.maximum(p[:, 2] / .88, 0) ** 4 * 0, np.zeros(len(p))])
    for sx in (-1, 1): m.box([sx * .57, 1.735, .05], [.015, .02, .87], 'trim', r=.012, detail=1)
    w = A([(-.46, .86), (.46, .86), (.48, 1.68), (-.48, 1.68)]); ws = Surface(lambda p: np.maximum(np.abs(p[..., 1] - 1.2) - .9, np.maximum(np.abs(p[..., 0]) - .9, (-.655 + (p[..., 1] - .86) * .06) - p[..., 2])), 1.2, -.3, .3); gf = Chart(ws, 'front', .3)
    lp = ws.front(fillet(w, .04, .05), .3); gp = m.part('glassWS', lp.mean(0), kind='glass'); m.panel(gf, lp, 'glass', gp, gap=0, grid=.15, thick=.005, lip=.004, refine=0)
    m.box([0, .84, -.5], [.44, .05, .07], 'plastic', r=.03, seg=2, detail=0); m.box([.24, .87, -.44], [.14, .012, .05], 'trim', r=.01, detail=1); q = atlas.GAUGE[1]; m.quad([-.05, .875, -.445], [.09, 0, 0], [0, .026, -.02], (q[0] + .06, q[1], q[2] - .06, q[3]), 'gauge', detail=1)
    steering(m, spec['steering'], 3, col=.5); m.box([-.28, .42, -.5], [.05, .012, .09], 'rubber', r=.008, rot=(-.6, 0, 0), detail=1); m.box([-.12, .42, -.5], [.04, .012, .08], 'rubber', r=.008, rot=(-.6, 0, 0), detail=1)
    for sx in (-1, 1): m.quad([sx * .5515, .64, .8], [0, 0, -sx * .4], [0, .05, 0], atlas.sign('CART'), detail=1); m.box([sx * .46, .66, 1.235], [.045, .035, .012], 'lensRed', r=.01, detail=0)
    m.box([0, .3, .2], [.34, .05, .95], 'under', r=.03); m.cyl([-.4, .23, aR], [.4, .23, aR], .04, 'iron', detail=1); m.cyl([-.4, .23, aF], [.4, .23, aF], .022, 'iron', detail=1); m.box([0, .27, .75], [.13, .1, .16], 'iron', r=.05, seg=2, detail=1)
    for tag, ax in (('F', aF), ('R', aR)): wheel(m, 'wheel' + tag + 'R', [.47, .23, ax], .23, .2, 'steel', .105, 'steel', seg=28)
    service.cart(m, s, spec)
    return m


# ---------------------------------------------------------------------------------------------- dirt bike
def bike(spec):
    m = Model('dirtBike', spec); wf, wr = A([0, .345, -.735]), A([0, .325, .735]); head = A([0, .93, -.44]); rake = unit(A([0, .89, .455])); L = lambda t: head + rake * t
    fk = m.part('fork', head, rake)
    # wheels: knobbly tyres, rims, spokes, discs
    for nm, c, R, w, par in (('wheelF', wf, .345, .08, fk), ('wheelR', wr, .325, .11, 'swingarm')):
        if par == 'swingarm': m.part('swingarm', (0, .42, .2), (1, 0, 0))
        m.part(nm, c, (1, 0, 0), par, kind='wheel', radius=R, width=w); r0 = R - w * .72; h = w / 2
        m.lathe(c, [1, 0, 0], [(r0, -h * .55), (r0 + (R - r0) * .45, -h * .95), (R - .028, -h), (R - .016, -h * .8), (R - .012, 0), (R - .016, h * .8), (R - .028, h), (r0 + (R - r0) * .45, h * .95), (r0, h * .55)], 'tyre', nm, seg=40)
        for i in range(30):
            a = i / 30 * 2 * pi; d = A([0, math.sin(a), math.cos(a)]); off = (-.3, .3) if i % 2 else (0,)
            for o in off: m.box(c + d * (R - .008) + [o * w * 1.0, 0, 0], [w * (.17 if i % 2 else .2), .009, .014], 'tyre', nm, r=.003, rot=(-a + pi / 2, 0, 0), detail=1)
            for sx in (-1, 1):
                if i % 2: m.box(c + d * (R - .024) + [sx * h * .92, 0, 0], [.008, .012, .013], 'tyre', nm, r=.003, rot=(-a + pi / 2, 0, 0), detail=2)
        m.lathe(c, [1, 0, 0], [(r0 - .012, -h * .5), (r0 + .004, -h * .55), (r0 - .006, -h * .3), (r0 - .012, 0), (r0 - .006, h * .3), (r0 + .004, h * .55), (r0 - .012, h * .5), (r0 - .022, 0), (r0 - .012, -h * .5)], 'alu', nm, seg=40)
        m.lathe(c, [1, 0, 0], [(0, -.055), (.02, -.055), (.034, -.045), (.034, -.045), (.026, -.03), (.026, .03), (.034, .045), (.034, .045), (.02, .055), (0, .055)], 'alu', nm, seg=16)
        for i in range(32):
            a = i / 32 * 2 * pi; b = a + (.35 if i % 4 < 2 else -.35); sx = 1 if i % 2 else -1; m.cyl(c + A([sx * .04, math.sin(a) * .032, math.cos(a) * .032]), c + A([sx * .006, math.sin(b) * (r0 - .012), math.cos(b) * (r0 - .012)]), .0016, 'chrome', nm, seg=4, cap=False, detail=1)
        m.lathe(c + [-.062, 0, 0], [1, 0, 0], [(.06, 0), (.12, 0), (.12, 0), (.12, .004), (.12, .004), (.06, .004)], 'steel', nm, seg=28, detail=1)
    m.lathe(wr + [.062, 0, 0], [1, 0, 0], [(.045, 0), (.105, 0), (.105, 0), (.105, .006), (.105, .006), (.045, .006)], 'alu', 'wheelR', seg=46, detail=1)
    # fork
    for sx in (-1, 1):
        x = A([sx * .1, 0, 0]); off = A([0, 0, 0]); ax = wf - head; ax = unit(ax * [0, 1, 1]); o = head + [0, 0, -.045] + x
        end = wf + x * .85; topp = end - ax * .86; m.cyl(end - ax * .02, end - ax * .42, .0235, 'chrome', fk, seg=12); m.cyl(end - ax * .4, topp, .029, 'gold', fk, seg=12); m.box(end, [.02, .045, .035], 'alu', fk, r=.015, seg=2)
        m.box(end - ax * .22 + [0, 0, -.034], [.024, .16, .006], 'paint', fk, r=.004, rot=(-.47 * 0 - .455, 0, 0), detail=1)
    for t in (.62, .82): c = (wf - unit(wf - head) * t); m.box(c + [0, 0, .012], [.14, .018, .038], 'alu', fk, r=.014, seg=2, rot=(-.455, 0, 0))
    # handlebar with pad, grips, levers, cables
    bc = A([0, 1.1, -.42]); bar = [(-.38, 1.15, -.34), (-.2, 1.14, -.385), (-.1, 1.075, -.42), (.1, 1.075, -.42), (.2, 1.14, -.385), (.38, 1.15, -.34)]
    m.tube(bar, .0115, 'alu', fk, step=.03, seg=8); m.cyl([-.14, 1.135, -.395], [.14, 1.135, -.395], .02, 'plastic', fk, seg=10)
    for sx in (-1, 1):
        m.lathe([sx * .27, 1.148, -.362], [sx * .98, .02, .2], [(.014, 0), (.024, .0), (.024, .006), (.0165, .01), (.0165, .118), (.019, .122), (0, .124)], 'rubber', fk, seg=12)
        m.tube([(sx * .25, 1.142, -.38), (sx * .3, 1.12, -.425), (sx * .39, 1.128, -.405)], .005, 'alu', fk, detail=1); m.box([sx * .235, 1.146, -.375], [.018, .016, .016], 'trim', fk, r=.006, detail=1)
        m.tube([(sx * .24, 1.13, -.4), (sx * .16, 1.09, -.56), (sx * .06, .93, -.56), (sx * .05, .8, -.47)], .004, 'rubber', fk, detail=2); m.box([sx * .33, 1.17, -.45], [.07, .03, .009], 'paint', fk, r=.008, seg=2, rot=(-.25, -sx * .4, 0), taper=None, detail=1)
    # plastics from soft shapes
    def shell(pts, wid, mat, part='body', th=.006, bend=.02, **k):
        """Curved fender: a centre line with a half width at each point."""
        p = spline(A(pts), .035); w = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(wid)), wid); tg = unit(np.gradient(p, axis=0)); up = unit(np.cross(tg, [1., 0, 0])); up *= np.sign(up[:, 1:2] + 1e-6)
        u = np.linspace(-1, 1, 9); P = p[:, None] + np.stack([u[None] * w[:, None], np.zeros((len(p), 9)), np.zeros((len(p), 9))], -1) - up[:, None] * (bend * np.abs(u) ** 2.5)[None, :, None]
        N = up[:, None] + np.stack([np.tile(u * abs(u) * bend * 30, (len(p), 1)), np.zeros((len(p), 9)), np.zeros((len(p), 9))], -1) * .5; N = unit(N); m.grid(P, N, mat, part, **k); m.grid(P - N * th, -N, mat, part, **k)
        for j, sg in ((0, -1), (-1, 1)): m.grid(np.stack([P[:, j], P[:, j] - N[:, j] * th], 1), np.tile(A([sg * 1., 0, 0]), (len(p), 2, 1)), mat, part)
        for j, sg in ((0, -1), (-1, 1)): m.grid(np.stack([P[j], P[j] - N[j] * th], 1), np.tile((tg[j] * sg)[None, None], (9, 2, 1)), mat, part)
    shell([(0, .72, -.28), (0, .8, -.5), (0, .82, -.75), (0, .77, -1.0), (0, .7, -1.12)], [.05, .075, .085, .07, .03], 'paint', fk, bend=.022)
    shell([(0, .86, .42), (0, .88, .6), (0, .92, .8), (0, .95, 1.0), (0, .95, 1.08)], [.07, .1, .1, .085, .05], 'paint', bend=.03)
    m.box([0, .98, -.6], [.105, .125, .014], 'paint2', fk, r=.012, seg=2, rot=(-.42, 0, 0), puff=.012, sub=3, taper=lambda p: p * np.c_[1 - .3 * np.clip(-p[:, 1] / .12, 0, 1), np.ones(len(p)), np.ones(len(p))])
    m.lathe([0, .985, -.6], unit(A([0, .2, -1])), [(.05, 0), (.058, .012), (.058, .012), (.05, .03), (.03, .036), (0, .038)], 'lensClear', fk, seg=20); m.lathe([0, .985, -.6], unit(A([0, .2, -1])), [(.054, .014), (.03, .004), (0, 0)], 'reflector', fk, seg=20, detail=1); m.lathe([0, .985, -.606], unit(A([0, .2, -1])), [(.014, .0), (.01, .014), (0, .016)], 'bulbHead', fk, seg=10, detail=0)
    seat = spline(A([(0, .955, -.17), (0, .93, .02), (0, .93, .25), (0, .955, .5), (0, .97, .68)]), .04); ws_ = np.interp(np.linspace(0, 1, len(seat)), [0, .25, .6, 1], [.045, .06, .085, .07])
    pr = [(math.copysign(abs(math.cos(a)) ** .6, math.cos(a)), math.copysign(abs(math.sin(a)) ** .6, math.sin(a)) * .55) for a in np.linspace(0, 2 * pi, 14, endpoint=False)]; m.sweep(seat, pr, 'leather', round_=True, scale=ws_)
    def tank(p): p = p.copy(); k = np.clip((p[:, 2] + .16) / .32, 0, 1); p[:, 0] *= .6 + .5 * np.sin(k * pi) ** .8 * np.clip(1 - p[:, 1] / .3, .4, 1.1); p[:, 1] -= .07 * k; return p
    m.box([0, .87, -.22], [.115, .1, .17], 'paint', r=.07, seg=3, sub=5, taper=tank); m.lathe([0, .955, -.24], [0, 1, 0], [(.028, 0), (.028, .018), (.022, .024), (0, .025)], 'trim', seg=14, detail=1)
    for sx in (-1, 1):
        def blade(p): p = p.copy(); k = np.clip((p[:, 2] + .22) / .44, 0, 1); p[:, 1] = p[:, 1] * (.45 + .75 * np.sin(np.clip(1 - k, 0, 1) * 2.2) ** 1.5) + .05 * k - .02; p[:, 0] += sx * .05 * np.sin((1 - k) * pi * .6); return p
        m.box([sx * .115, .8, -.27], [.008, .115, .2], 'paint', r=.007, seg=2, sub=6, taper=blade, rot=(0, sx * .1, 0)); m.box([sx * .105, .84, .5], [.007, .07, .2], 'paint2', r=.006, sub=4, taper=lambda p: p * np.c_[np.ones(len(p)), .6 + .4 * np.clip(.5 - p[:, 2] / .4, 0, 1), np.ones(len(p))], rot=(-.1, 0, 0))
        m.quad([sx * .116, .85, .52], [0, 0, -sx * .1], [0, .045, 0], atlas.sticker('STAR'), detail=1); m.box([sx * .13, .62, -.36], [.02, .13, .06], 'under', r=.01, detail=1)  # radiators
        # frame rails, pegs, swingarm
        m.tube([(sx * .03, .92, -.41), (sx * .09, .8, -.1), (sx * .1, .62, .17), (sx * .09, .36, .22), (sx * .08, .29, .1), (sx * .07, .28, -.2), (sx * .03, .45, -.36), (sx * .02, .82, -.42)], .017, 'alu', step=.04); m.tube([(sx * .08, .84, -.02), (sx * .07, .86, .3), (sx * .06, .88, .72)], .011, 'alu', detail=1); m.tube([(sx * .09, .56, .2), (sx * .07, .85, .6)], .011, 'alu', detail=1)
        m.box([sx * .19, .395, .12], [.055, .008, .024], 'steel', r=.004, detail=0); m.sweep([(sx * .1, .42, .2), (sx * .095, .39, .45), (sx * .085, .325, .76)], [(-.012, -.026), (.012, -.026), (.012, .026), (-.012, .026)], 'alu', 'swingarm', up=(0, 1, 0))
    # engine: cases, cylinder with fins, pipe and silencer, chain, shock
    m.box([0, .42, .02], [.095, .11, .19], 'iron', r=.05, seg=2, sub=3); m.lathe([.095, .42, .04], [1, 0, 0], [(.1, 0), (.095, .02), (.07, .03), (0, .032)], 'alu', seg=22); m.lathe([-.095, .41, .06], [-1, 0, 0], [(.085, 0), (.08, .022), (.05, .03), (0, .032)], 'alu', seg=22); m.lathe([.095, .45, -.1], [1, 0, 0], [(.05, 0), (.046, .02), (0, .024)], 'iron', seg=16, detail=1)
    for i in range(8): m.box([0, .55 + i * .022, -.09 - i * .006], [.068, .005, .078], 'alu', r=.004, detail=1 if i % 2 else 0)
    m.box([0, .63, -.1], [.052, .11, .06], 'iron', r=.01); m.box([0, .75, -.13], [.06, .03, .07], 'iron', r=.02, detail=1)
    m.tube([(.02, .64, -.17), (.05, .6, -.3), (.1, .46, -.32), (.135, .4, -.15), (.14, .5, .08), (.13, .66, .28), (.13, .74, .4)], .019, 'chrome', step=.03, seg=9); m.lathe([.135, .74, .4], unit(A([.04, .12, 1])), [(.02, -.02), (.044, .02), (.048, .05), (.048, .36), (.04, .39), (.018, .4), (.018, .4), (.014, .34)], 'alu', seg=18)
    m.sweep([(-.075, .46, .16), (-.07, .435, .4), (-.066, .43, .735)], [(-.005, -.007), (.005, -.007), (.005, .007), (-.005, .007)], 'iron', 'swingarm', up=(0, 1, 0), detail=1); m.sweep([(-.075, .36, .16), (-.07, .3, .4), (-.066, .222, .735)], [(-.005, -.007), (.005, -.007), (.005, .007), (-.005, .007)], 'iron', 'swingarm', up=(0, 1, 0), detail=1)
    m.lathe([0, .44, .34], unit(A([0, 1, -.35])), [(.018, 0), (.018, .3)], 'chrome', seg=10, detail=1); t = np.linspace(0, 7 * 2 * pi, 90); d = unit(A([0, 1, -.35])); e = np.cross(d, [1., 0, 0]); m.sweep(A([0, .47, .33]) + d * (t / t[-1] * .22)[:, None] + np.cos(t)[:, None] * A([1., 0, 0]) * .034 + np.sin(t)[:, None] * e * .034, [(.0055 * math.cos(a), .0055 * math.sin(a)) for a in np.linspace(0, 2 * pi, 5, endpoint=False)], 'paint2', round_=True, cap=False, detail=1)
    m.box([0, .93, 1.0], [.045, .022, .012], 'lensRed', r=.01); m.quad([0, .82, 1.02], [.09, 0, 0], [0, .045, .02], atlas.PLATE, detail=1); m.tube([(-.1, .3, .1), (-.16, .1, .16), (-.2, .02, .2)], .009, 'steel', m.part('stand', (-.1, .32, .08), (1, 0, .3)), detail=1)
    return m


# ---------------------------------------------------------------------------------------------- glass-bottom boat
def boat(spec):
    m = Model('glassBoat', spec); zb, zs = -4.85, 4.75
    half = curve([(-4.85, .55), (-4.5, .88), (-3.8, 1.18), (-2.8, 1.38), (-1.5, 1.45), (4.75, 1.42)]); keel = curve([(-4.85, .3), (-4.4, .0), (-3.4, -.28), (-2.2, -.42), (4.75, -.42)]); sheer = curve([(-4.85, .92), (-3, .8), (0, .74), (4.75, .74)])
    zz = np.linspace(zb, zs, 44); prof = lambda z: A([(0.0, keel(z)), (half(z) * .8, keel(z)), (half(z) * .92, keel(z) + .06), (half(z), keel(z) + .3), (half(z) + .02, sheer(z) - .16), (half(z) + .03, sheer(z))])
    P = A([[(x, y, z) for x, y in prof(z)] for z in zz]); g1 = np.gradient(P, axis=0); g2 = np.gradient(P, axis=1); N = unit(np.cross(g1, g2)); N *= np.sign((N * A([1, -.3, 0])).sum(-1, keepdims=True)); 
    well = (zz > -1.9) & (zz < 3.3)
    for a, b, mt in ((0, 2, 'paint'), (1, 5, 'paint'), (4, 6, 'paint2')): 
        if a == 0:
            for sel in (zz <= -1.85, zz >= 3.2): m.grid(P[sel][:, 0:2], N[sel][:, 0:2], mt, mirror=True)
            Q = P[well][:, 0:2].copy(); Q[:, 0, 0] = .62; m.grid(Q, N[well][:, 0:2], mt, mirror=True)
        else: m.grid(P[:, a:b], N[:, a:b], mt, mirror=True)
    for z, sg in ((zz[0], -1), (zz[-1], 1)):
        q = prof(z); q = np.vstack([q, [(0, float(sheer(z)))]]); m.add(np.c_[q, np.full(len(q), z)], np.tile([0, 0, sg * 1.], (len(q), 1)), [(0, i, i + 1) for i in range(1, len(q) - 1)], 'paint', mirror=True)
    ins = [(half(z) - .06, z) for z in zz]
    for sx in (-1, 1):
        m.sweep([(sx * (half(z) + .0), float(sheer(z)) + .015, z) for z in zz], [(-.07, -.02), (.07, -.02), (.06, .02), (-.06, .02)], 'woodDark'); m.sweep([(sx * (half(z) + .05), float(sheer(z)) - .17, z) for z in zz], [(-.03, -.025), (.03, -.025), (.03, .025), (-.03, .025)], 'rubber', detail=1)
        G = A([[(sx * x, y, z) for y in (.32, float(sheer(z)))] for x, z in ins]); m.grid(G, np.tile(A([-sx * 1., 0, 0]), (44, 2, 1)), 'paint2')
    fy = .34; zf_ = zz[zz > -4.4]
    for z0, z1, x0 in ((-4.3, -1.95, 0), (3.3, 4.7, 0)):
        for i, x in enumerate(np.arange(-1.3, 1.31, .145)):
            zz2 = np.linspace(z0, z1, 12); ok = zz2[np.abs(x) < half(zz2) - .1]
            if len(ok) > 1: m.box([x, fy - .015, (ok[0] + ok[-1]) / 2], [.069, .014, (ok[-1] - ok[0]) / 2], 'wood', r=.004, detail=0)
    for sx in (-1, 1): m.box([sx * 1.12, fy - .015, .68], [.26, .014, 2.64], 'wood', r=.004)
    # the viewing well: sloped rail, sills, panes just under the waterline
    for sx in (-1, 1):
        m.box([sx * .82, .62, .68], [.035, .3, 2.6], 'paint2', r=.01); m.box([sx * .82, .94, .68], [.075, .022, 2.66], 'woodDark', r=.018, seg=2); m.box([sx * .7, -.02, .68], [.012, .4, 2.58], 'paint2', r=.006, rot=(0, 0, -sx * .22))
    for z in (-1.93, 3.29): m.box([0, .3, z], [.84, .64, .03], 'paint2', r=.01); m.box([0, .94, z], [.88, .022, .07], 'woodDark', r=.018, seg=2)
    for i in range(4):
        z = -1.92 + .65 + i * 1.3; m.box([0, -.4, z + .65 if i < 3 else 9], [.63, .035, .03], 'alu', r=.01) if i < 3 else None
        g = m.part(f'glassFloor{i}', (0, -.4, z), kind='glass'); m.box([0, -.405, z], [.62, .012, .62], 'glass', g, r=.004)
    for sx in (-1, 1): m.box([sx * .625, -.4, .68], [.03, .04, 2.6], 'alu', r=.01)
    # benches along the sides, facing in
    for sx in (-1, 1):
        m.box([sx * 1.16, .74, .68], [.21, .03, 2.55], 'wood', r=.02, seg=2)
        for z in np.linspace(-1.6, 2.9, 5): m.box([sx * 1.16, .53, z], [.17, .19, .025], 'paint2', r=.01, detail=1)
        for z in np.linspace(-1.2, 2.6, 4): m.box([sx * 1.16, .79, z], [.18, .03, .42], 'leather', r=.025, seg=2, puff=.01, detail=0)
    # posts, canopy with ribs, rolled side curtains, lettering, life rings
    for z in (-3.6, -1.8, 0, 1.8, 3.7):
        for sx in (-1, 1): x = float(half(z)) - .02; m.cyl([sx * x, .74, z], [sx * min(x, 1.4), 2.38, z], .026, 'paint2', seg=9)
    n = 24; zc = np.linspace(-4.05, 4.15, n); xs = np.linspace(-1.5, 1.5, 15); Y = lambda x: 2.5 - .1 * (x / 1.5) ** 2
    RP = A([[(x, Y(x), z) for x in xs] for z in zc]); RN = A([[(x * .09, 1, 0) for x in xs] for z in zc]); m.grid(RP, RN, 'paint2'); m.grid(RP - [0, .035, 0], -RN, 'headliner')
    for sx in (-1, 1): m.box([sx * 1.5, 2.37, .05], [.018, .075, 4.12], 'paint', r=.008); m.quad([sx * 1.5195, 2.37, .1], [0, 0, -sx * 1.1], [0, .066, 0], atlas.sign('BOAT'), detail=0)
    for z in (-4.06, 4.16): m.box([0, 2.42, z], [1.5, .06, .018], 'paint', r=.008)
    for z in np.linspace(-3.6, 3.7, 7): m.sweep([(x, Y(x) - .06, z) for x in xs[::2]], [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], 'woodDark', up=(0, 1, 0), detail=1)
    for sx in (-1, 1): m.cyl([sx * 1.42, 2.27, -3.5], [sx * 1.42, 2.27, 3.7], .055, 'canvas', seg=9, detail=1)
    for sx, z in ((1, -2.6), (-1, 3.2)):
        t = np.linspace(0, 2 * pi, 25)[:-1]; m.sweep(A([(sx * 1.36, 1.35 + .27 * math.sin(a), z + .27 * math.cos(a)) for a in t]), [(.055 * math.cos(a), .055 * math.sin(a)) for a in np.linspace(0, 2 * pi, 9, endpoint=False)], 'lensRed' if 0 else 'canvas', up=np.tile([1., 0, 0], (24, 1)), round_=True, closed=True, detail=1)
    # helm
    m.box([-.55, .85, -3.42], [.42, .52, .16], 'woodDark', r=.02); m.box([-.55, 1.39, -3.4], [.45, .022, .2], 'wood', r=.015, rot=(.18, 0, 0)); steering(m, spec['steering'], 5, 'woodDark', col=.22); q = atlas.GAUGE[2]; m.quad([-.55, 1.43, -3.36], [.2, 0, 0], [0, .03, -.07], q, 'gauge', detail=1)
    m.box([-.12, 1.42, -3.28], [.03, .06, .03], 'chrome', r=.02, seg=2, detail=1); m.cyl([-.12, 1.45, -3.28], [-.12, 1.6, -3.22], .008, 'chrome', seg=6, detail=1); m.lathe([-.12, 1.6, -3.22], [0, 1, 0], [(0, -.02), (.018, -.012), (.02, 0), (.012, .014), (0, .018)], 'rubber', seg=10, detail=1)
    m.box([-.55, .76, -2.52], [.24, .045, .22], 'leather', r=.04, seg=2, puff=.015); m.box([-.55, 1.1, -2.28], [.23, .24, .035], 'leather', r=.03, seg=2, puff=.01, rot=(.1, 0, 0)); m.cyl([-.55, .34, -2.52], [-.55, .72, -2.52], .035, 'steel', detail=1)
    g = m.part('glassWS', (0, 1.75, -3.9), kind='glass'); m.box([0, 1.72, -3.92], [1.0, .5, .004], 'glass', g, r=.003); 
    for x in (-1.0, 0, 1.0): m.box([x, 1.72, -3.92], [.025, .54, .022], 'woodDark', r=.008)
    for y in (1.2, 2.26): m.box([0, y, -3.92], [1.02, .025, .022], 'woodDark', r=.008)
    # stern drive, lamps, cleats, fenders, rope
    m.box([0, .62, 4.35], [.42, .3, .26], 'paint2', r=.05, seg=2); m.box([0, .1, 4.86], [.09, .3, .09], 'trim', r=.04, seg=2); pr_ = m.part('propeller', (0, -.28, 5.02), (0, 0, 1)); m.lathe([0, -.28, 4.8], [0, 0, 1], [(.05, 0), (.06, .1), (.045, .22), (0, .27)], 'trim', seg=14)
    for i in range(3): a = i * 2 * pi / 3; m.box([math.cos(a) * .1, -.28 + math.sin(a) * .1, 5.0], [.075, .006, .045], 'gold', pr_, r=.004, rot=(.0, 0, a), detail=0)
    for sx in (-1, 1):
        m.lathe([sx * .5, 2.5, -4.08], [0, .1, -1], [(.07, -.06), (.085, 0), (.085, .02), (.08, .03), (0, .036)], 'lensClear', seg=18, detail=0); m.lathe([sx * .5, 2.5, -4.07], [0, .1, -1], [(.082, .02), (.05, -.03), (0, -.04)], 'reflector', seg=16, detail=1); m.lathe([sx * .5, 2.5, -4.05], [0, .1, -1], [(.02, -.02), (.018, .01), (0, .014)], 'bulbHead', seg=10); m.lathe([sx * .5, 2.5, -4.02], [0, 0, 1], [(.085, 0), (.06, .08), (0, .1)], 'steel', seg=16, detail=1)
        m.box([sx * 1.3, .62, 4.77], [.05, .035, .015], 'lensRed', r=.01)
        for z in (-3.9, 4.3): x = float(half(z)); m.sweep([(sx * x, .84 if z > 0 else .9, z - .1), (sx * x, .86 if z > 0 else .92, z), (sx * x, .84 if z > 0 else .9, z + .1)], [(-.012, -.012), (.012, -.012), (.012, .012), (-.012, .012)], 'chrome', detail=1)
        for z in (-1.0, 2.0): m.lathe([sx * 1.56, .2, z], [0, 1, 0], [(0, 0), (.07, .03), (.09, .1), (.09, .42), (.07, .49), (.02, .52), (0, .52)], 'rubber', seg=14, detail=1); m.tube([(sx * 1.5, .78, z), (sx * 1.56, .7, z)], .008, 'rope', detail=2)
    t = np.linspace(0, 5 * 2 * pi, 80); m.tube(np.c_[.5 + np.cos(t) * (.12 + t * .004), .37 + t * 0 + np.abs(np.sin(t * .37)) * .02, -3.7 + np.sin(t) * (.12 + t * .004)], .012, 'rope', step=.05, seg=5, detail=1)
    return m


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(f'{here}/../../..')
    specs = json.loads(subprocess.check_output(['node', '--experimental-strip-types', '--no-warnings', '-e', f"import('{root}/src/client/vehicles/specs.ts').then(m=>console.log(JSON.stringify(m.SPECS)))"]))
    fast = '--fast' in sys.argv
    for n in [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('-')]:
        try: m = dict(bus=bus, golfCart=cart, dirtBike=bike, glassBoat=boat)[n](specs[n])
        except Exception:
            import traceback; print('FAILED', n); traceback.print_exc(); continue
        m.bake(rays=6 if fast else 28, ground=0 if n != 'glassBoat' else None); m.write(f'{root}/data/raw/vehicles/mesh')
