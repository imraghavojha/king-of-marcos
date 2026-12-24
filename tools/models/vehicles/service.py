"""The working life of the town bus and of the campus golf cart: joints, hatches, rivets, dirt, and what people left inside.
others.py builds the bodies and calls bus() and cart() here last. Seats, aisle and doors stay free for the people who ride."""
import math

import numpy as np

import atlas
from aged import Kit
from lib import A, unit

TAU = 2 * math.pi


class Flat:
    """Stands in for a surface where the body is a plain box."""
    def __init__(self, n): self.n = A(n)
    def normal(self, p): return np.tile(self.n, (len(p), 1))


class Service(Kit):
    def __init__(self, m, s, tyre): self.m, self.s, self.S = m, s, dict(tyre=tyre, archp=2.)

    def joint(self, P, w=.003, mat='under', part='body', n=None):
        P = A(P); n = self.s.normal(P) if n is None else np.tile(A(n), (len(P), 1)); self.m.sweep(P + n * .0008, [(-w, -.004), (w, -.004), (w * .8, .001), (-w * .8, .001)], mat, part, up=n, detail=1)

    def rivets(self, P, r=.008, mat='paint', part='body', n=None):
        """Low domes, six triangles each, all in one piece."""
        P = A(P); n = self.s.normal(P) if n is None else np.tile(A(n), (len(P), 1)); e = unit(np.cross(n, [0, 1, .01])); f = np.cross(n, e); a = np.arange(6) * TAU / 6
        rim = P[:, None] + (np.cos(a)[None, :, None] * e[:, None] + np.sin(a)[None, :, None] * f[:, None]) * r + n[:, None] * .0004; nr = unit(rim - P[:, None] + n[:, None] * r * .6); pos = np.concatenate([rim, (P + n * .0048)[:, None]], 1).reshape(-1, 3); nrm = np.concatenate([nr, n[:, None]], 1).reshape(-1, 3)
        T = A([[k * 7 + i, k * 7 + (i + 1) % 6, k * 7 + 6] for k in range(len(P)) for i in range(6)]).astype(int); self.m.add(pos, nrm, T, mat, part, detail=2)

    def hatch(self, z0, z1, y0, y1, sx, hinge='top', latches=1):
        """A flap in the skirt: gap all round, a hinge, quarter-turn latches worn bright."""
        s, m = self.s, self.m; q = lambda pts: s.side(pts) * [sx, 1, 1]
        for a, b in (((z0, y0), (z1, y0)), ((z0, y1), (z1, y1)), ((z0, y0), (z0, y1)), ((z1, y0), (z1, y1))): self.joint(q([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, 6)]))
        if hinge == 'top': p = q([(z0 + .03, y1 + .004), (z1 - .03, y1 + .004)]); m.tube(p + s.normal(p) * .004, .006, 'steel', seg=6, smooth=False, detail=2)
        for z in np.linspace(z0, z1, latches + 2)[1:-1]:
            c = q([(z, y0 + .05)])[0]; n = s.normal(c[None])[0]; m.lathe(c, n, [(.019, 0), (.018, .003), (0, .003)], 'steel', seg=12, detail=2); m.box(c + n * .0035, [.0008, .002, .012], 'under', r=.0005, detail=2)


def bus(m, s, wins, dF, dR, zf, zr, H, W, aF, aR):
    k = Service(m, s, .48); r = np.random.default_rng(4417); fy = .62; both = (1, -1); blocked = lambda z, sx, e=.03: sx > 0 and any(a - e < z < b + e for a, b in (dF, dR)); archy = lambda z, e=.6: any(abs(z - q) < e for q in (aF, aR))
    q = lambda z, y, sx: s.side(np.c_[np.broadcast_to(A(z), np.broadcast(z, y).shape), np.broadcast_to(A(y), np.broadcast(z, y).shape)]) * [sx, 1, 1]
    # sheets riveted to the frame: a joint under every window post, an alloy rail over the band, a gutter over the windows
    for sx, sd in ((1, 'R'), (-1, 'L')):
        posts = sorted({round(e + d, 3) for a, b in wins[sd] for e, d in ((a, -.035), (b, .035))})
        for z in posts:
            if blocked(z, sx, .06): continue
            y0 = .52 if not archy(z, .62) else 1.075
            k.joint(q(z, np.linspace(y0, 1.172, 5), sx)); k.joint(q(z, np.linspace(2.47, 2.84, 4), sx))
            for d in (-.022, .022): k.rivets(q(z + d, np.arange(y0 + .03, 1.165, .085), sx)); k.rivets(q(z + d, np.arange(2.5, 2.83, .085), sx))
        runs, run = [], []
        for z in list(np.arange(-5.2, 5.95, .09)) + [None]:
            if z is not None and not blocked(z, sx, .05): run.append(z); continue
            if len(run) > 3: runs.append(run)
            run = []
        for run in runs:
            a, b = run[0], run[-1]; z = np.linspace(a, b, max(2, int((b - a) / .4)))
            for y, h in ((1.37, .011), (.775, .016)):
                if y < 1: zz = [[t for t in run if t < aF - .45], [t for t in run if aF + .45 < t < aR - .45], [t for t in run if t > aR + .45]]
                else: zz = [run]
                for g in zz:
                    if len(g) > 2: p = q(np.linspace(g[0], g[-1], max(2, len(g) // 4)), y, sx); m.sweep(p, [(-h, 0), (h, 0), (h * .8, .009), (-h * .8, .009)], 'alu', up=s.normal(p), detail=1)
        p = q(np.linspace(-5.25, 5.95, 30), 2.5, sx); m.sweep(p, [(-.004, 0), (.012, 0), (.012, .016), (.007, .016), (.006, .005), (-.004, .005)], 'paint', up=s.normal(p), detail=1); z = np.arange(-5.2, 5.9, .16); k.rivets(q(z, 2.545, sx))
        # flaps in the skirt
        for z0, z1, y0, y1, n in ([(2.22, 2.58, .82, 1.08, 1), (-2.7, -1.75, .53, .745, 2), (4.45, 5.3, .53, .745, 2)] if sx > 0 else [(-2.75, -1.6, .53, .745, 2), (-.4, .7, .53, .745, 2), (4.5, 5.6, .53, .745, 2)]): k.hatch(z0, z1, y0, y1, sx, latches=n)
        for z in (-5.0, -.55, 1.7, 5.75):  # small lamps and reflectors the law wants
            if not blocked(z, sx): c = q(z, 1.11, sx)[0]; m.box(c, [.006, .024, .05], 'lensRed' if z > 5 else 'lensAmber', r=.005, detail=2); m.box(c, [.003, .031, .058], 'rubber', r=.003, detail=2)
        for a, b in wins[sd][1::2]:  # the red bars of the emergency windows
            c = q((a + b) / 2, 1.475, sx)[0]; n = s.normal(c[None])[0]; m.box(c - n * .05, [.008, .012, .16], 'lensRed', r=.004, detail=2)
        # ---- dirt, from the road upward
        edges = np.arange(-5.28, 6.0, .94)
        for i, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
            for y1, y0, o in ((.6, .395, .003),):
                k.wear(k.sidegrid(np.linspace(a, b, 14), np.linspace(y1, y0, 6), sx), 'FILM', off=o, flipu=bool(i % 2), keep=lambda P, sx=sx: ~np.array([blocked(z, sx, .012) for z in P[:, 2]]) & (np.hypot(P[:, 2] - aF, P[:, 1] - .48) > .59) & (np.hypot(P[:, 2] - aR, P[:, 1] - .48) > .59))
        for ax, rr in ((aF, .62), (aR, .72)): k.wear(k.polar(ax, 34, -20, .586, .586 + rr, 12, 10, sx), 'MUD', off=.0036, keep=lambda P: P[:, 1] > .4)
        for ax in (aF, aR): k.wear(k.polar(ax, 172, 6, .64, .584, 26, 3, sx), 'LIP', off=.003, flipu=sx < 0)
        for i, z in enumerate(posts):  # rain has run down from the window corners for years
            if not blocked(z, sx, .1): h = r.uniform(.2, .42); k.wear(k.sidegrid(np.linspace(z - .09, z + .09, 3), np.linspace(1.415, 1.415 - h, 5), sx), 'DRIP', off=.0045, flipu=bool(i % 2))
    k.wear(k.sidegrid(np.linspace(2.28, 2.56, 4), np.linspace(.82, .5, 5), 1), 'DRIP', off=.004)
    # the corner that has met every gatepost of the campus, a long scrape past a wall, a dent from a trolley
    k.dent({'body'}, [W, .58, 5.72], .3, [-.04, 0, 0], {'paint', 'rubber', 'alu', 'steel', 'under', 'decal'}); k.dent({'body'}, [-W, .98, -2.2], .3, [.022, 0, 0], {'paint', 'paint2', 'alu', 'steel', 'under', 'decal'})
    k.wear(k.sidegrid(np.linspace(4.85, 5.97, 10), np.linspace(.86, .56, 5), 1), 'SCRAPE', off=.0055); k.wear(k.sidegrid(np.linspace(-1.5, -.2, 10), np.linspace(1.15, .93, 4), -1), 'SCRAPE', off=.0055, flipu=True); k.wear(k.sidegrid(np.linspace(-5.25, -4.75, 6), np.linspace(.86, .62, 4), -1), 'SCRAPE', off=.0055)
    # ---- the face: bezels round the lamps, number, marks of flies and stones
    for sx in both:
        for x0, x1 in ((.605, .805), (.805, 1.015)):
            p = s.front([(x0, .785), (x1, .785), (x1, .995), (x0, .995)]) * [sx, 1, 1]; m.tube(np.vstack([p, p[:1]]), .009, 'chrome', seg=6, smooth=False, detail=1)
        for a, b, y in ((.1, .38, .95), (.36, .64, 1.1), (.66, .94, 1.14)): k.wear(s.front([(x, y - .1 * v) for x in np.linspace(sx * a, sx * b, 5) for v in (0, .5, 1)]).reshape(5, 3, 3), 'CHIPS', off=.003)
        k.wear(s.front([(x, y) for x in np.linspace(sx * .02, sx * .98, 9) for y in np.linspace(.8, .72, 3)]).reshape(9, 3, 3), 'FILM', off=.0036)
    a = atlas.sign('BUS_NUM'); c = s.front([(0, 1.02)])[0]; m.quad(c + [0, 0, -.004], [-.2, 0, 0], [0, .064, 0], (a[0], a[1], a[0] + .195, a[3]), detail=1)
    for a, b in ((-.95, -.05), (.05, .95)): k.wear(s.front([(x, y) for x in np.linspace(a, b, 9) for y in np.linspace(1.42, 1.335, 3)]).reshape(9, 3, 3), 'FILM', 'glassWS' if a < 0 else 'glassWSR', .003)
    # ---- the back: soot over everything, fingers have written in it
    for a, b in ((-1.1, -.37), (-.37, .37), (.37, 1.1)):
        k.wear(s.rear([(x, y) for x in np.linspace(a, b, 8) for y in np.linspace(.66, .47, 5)]).reshape(8, 5, 3), 'FILM', 'body', .003, flipu=a > 0)
    k.wear(s.rear([(x, y) for x in np.linspace(-1.05, -.8, 4) for y in np.linspace(2.75, 1.85, 8)]).reshape(4, 8, 3), 'DRIP', off=.003); c = s.rear([(.62, 1.86)])[0]
    m.quad(c + [0, 0, .004], [.13, 0, 0], [0, .08, 0], atlas.sticker('HONK'), detail=1); c = s.rear([(-.6, 1.86)])[0]; m.quad(c + [0, 0, .004], [.13, .004, 0], [-.003, .08, 0], atlas.sticker('RIVER'), detail=1)
    # ---- inside: straps on the rails, the cord for the bell, cards over the windows
    for x in (-.4, .4):
        for z in np.arange(-3.7, 5.2, .52):
            if (dR[0] - .1 < z < dR[1] + .1 and x > 0) or abs(z + 3) < .12 or abs(z + .2) < .12 or abs(z - 1.6) < .12: continue
            w = r.uniform(-.25, .25); t = A([math.sin(w), -math.cos(w), 0]); o = A([x, H - .3, z]); b = o + t * .15; e = A([math.cos(w), math.sin(w), 0]); m.sweep([o, b], [(-.012, -.0015), (.012, -.0015), (.012, .0015), (-.012, .0015)], 'plastic', up=(1, 0, 0), detail=2); m.tube([b, b + t * .035 + e * .045, b + t * .1 + e * .05, b + t * .1 - e * .05, b + t * .035 - e * .045, b], .006, 'headliner', seg=5, smooth=False, detail=2)
    for sx, sd in ((1, 'R'), (-1, 'L')):
        for a, b in wins[sd]: z = np.linspace(a, b, 5); m.tube(np.c_[np.full(5, sx * (W - .125)), 1.98 - .02 * (1 - np.linspace(-1, 1, 5) ** 2), z], .0035, 'gold', seg=4, detail=2)
    cards = [('sign', 'TAXI'), ('sticker', 'TACO'), ('sign', 'TOW'), ('sticker', 'TUBE'), ('sticker', 'RADIO'), ('sign', 'SCHOOL'), ('sticker', 'VOTE')]
    for sx, sd in ((-1, 'L'), (1, 'R')):
        for i, (a, b) in enumerate(wins[sd]):
            kind, name = cards[(i * 2 + (sx > 0)) % len(cards)]; c = A([sx * (W - .19), 2.58, (a + b) / 2]); n = unit(A([-sx, -.45, 0])); up = unit(A([0, 1, 0]) - n * n[1]); e = np.cross(up, n); h = .1; l = .52 if kind == 'sign' else .16
            j = len(m.chunks); m.add(np.vstack([c + e * u * l + up * v * h for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), np.tile(n, (4, 1)), [(0, 1, 2), (0, 2, 3)], 'paint2' if kind == 'sign' else 'headliner', detail=2); m.quad(c + n * .003, e * l * .94, up * (l * .94 / 8 if kind == 'sign' else h * .94), getattr(atlas, kind)(name), detail=2)
    # things that stayed on seats when it was cleared in a hurry
    k.bag([.98, fy + .44, -2.5]); k.heapcloth([-.98, fy + .455, -1.68], .19, .1, .17, 'canvas', 3); k.heapcloth([.55, fy + .455, 3.98 if abs(3.98 - aR) > .9 else 4.88], .19, .08, .18, 'hide', 9); k.cap([-.54, fy + .46, -.86]); k.plush([-.98, fy + .46, -.04])
    for x, z, a, n in ((-.2, -2.2, .7, 'PAPER'), (.18, 2.4, -.5, 'NOTE'), (.1, 4.3, 1.3, 'PAPER'), (-.15, -.9, 2.2, 'MAP')): k.sheet([x, fy + .006, z], .1, .14 if n != 'NOTE' else .06, a, n)
    j = len(m.chunks); k.cup([0, 0, 0]);  # a cup that has rolled under a rail
    for c in m.chunks[j:]: c['pos'] = c['pos'] @ A([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T + [.28, fy + .046, .62]; c['nrm'] = c['nrm'] @ A([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T
    # the driver's corner: route papers, coffee, radio, a small fan, a photo; the fare box; the big inside mirror
    y = 1.102; k.sheet([.12, y, zf + .42], .1, .15, .3, 'PAPER'); k.sheet([.42, y, zf + .44], .16, .16, -.4, 'MAP'); k.cup([-.2, y, zf + .4]); k.glasses([-.05, y, zf + .46]); k.cap([.75, y + .003, zf + .45])
    c = A([-1.0, 1.24, -5.2]); m.lathe(c + [0, .1, 0], [.35, -.1, 1], [(.075, -.012), (.082, 0), (.075, .012)], 'trim', seg=16, detail=2); m.cyl(c - [0, .08, 0], c + [0, .1, 0], .008, 'trim', seg=6, detail=2)
    for i in range(4): a = i * TAU / 4; m.box(c + [math.cos(a) * .035, .1 + math.sin(a) * .035, 0], [.03, .016, .002], 'headliner', r=.001, rot=(.4, .3, a), detail=2)
    m.box([-.36, 1.24, -5.16], [.035, .06, .022], 'trim', r=.01, detail=2); t = np.linspace(0, 1, 60); m.tube(np.c_[-.36 + .12 * t + .011 * np.cos(t * 75), 1.19 - .14 * np.sin(t * math.pi) + .011 * np.sin(t * 75), -5.14 + .1 * t], .003, 'rubber', seg=4, smooth=False, detail=2)
    m.box([.32, 1.6, -4.75], [.13, .05, .13], 'trim', r=.012, detail=2); m.quad([.32, 1.6, -4.618], [.08, 0, 0], [0, .025, 0], atlas.RADIO, 'gauge', detail=2)
    m.box([-.1, 2.36, zf + .62], [.36, .085, .014], 'trim', r=.012, rot=(.25, 0, 0), detail=2); m.box([-.1, 2.357, zf + .636], [.34, .07, .002], 'reflector', r=.001, rot=(.25, 0, 0), detail=2); k.tree([-.72, 2.38, zf + .6], .6)
    for i in range(9):  # leaves on the step, the dash and under the wipers
        u0, v0, u1, v1 = atlas.wear('LEAF'); f = r.integers(0, 3); a = r.uniform(0, TAU); c = A([W - .3 + r.uniform(-.1, .1), .523 + .001 * i, r.choice([-4.8, .85]) + r.uniform(-.4, .4)]) if i < 6 else A([r.uniform(-.3, .3), fy + .008 + .001 * i, -4.5 + r.uniform(-.4, .6)]); e = A([math.cos(a), 0, math.sin(a)]); m.quad(c, e * .036, np.cross([0, 1, 0], e) * .036, (u0 + (u1 - u0) * f / 3, v0, u0 + (u1 - u0) * (f + 1) / 3, v1), detail=2)
    m.meta['keepDecals'] = True


def cart(m, s, spec):
    k = Service(m, s, .23); r = np.random.default_rng(14); aF, aR = -.83, .83; st = A(spec['steering']['center'])
    # cowl: joint round the nose, scuffs of kerbs and bins, mud thrown up by the front wheels
    for sx in (1, -1):
        k.wear(k.polar(aF, 30, -25, .305, .52, 7, 5, sx), 'MUD', off=.0028, keep=lambda p: (p[:, 2] < -.57) & (p[:, 1] > .3)); k.wear(k.polar(aF, 150, 60, .305, .45, 9, 4, sx), 'MUD', off=.0028, flipu=True, keep=lambda p: (p[:, 2] > -1.0) & (p[:, 1] < .72))
        z = np.linspace(.36, 1.2, 7); fl = Flat([sx, 0, 0]); w = lambda y: A([[(sx * .5505, a, b) for a in y] for b in z])
        k.wear(w(np.linspace(.66, .535, 3)), 'FILM', off=.002, surf=fl, flipu=sx < 0); k.wear(A([[(sx * .5505, a, b) for a in np.linspace(.7, .56, 3)] for b in np.linspace(.9, 1.18, 4)]), 'SCRAPE', off=.003, surf=fl)
    k.dent({'body'}, [.36, .42, -1.2], .15, [-.004, 0, .016], {'paint'}); k.wear(s.front([(x, y) for x in np.linspace(.12, .44, 6) for y in np.linspace(.47, .33, 4)]).reshape(6, 4, 3), 'SCRAPE', off=.0028); k.wear(s.front([(x, y) for x in np.linspace(-.46, -.18, 6) for y in np.linspace(.42, .31, 4)]).reshape(6, 4, 3), 'FILM', off=.0028, flipu=True)
    k.wear(k.topgrid(np.linspace(-.36, .3, 7), np.linspace(-1.02, -1.12, 3)), 'CHIPS', 'hood'); k.wear(k.topgrid(np.linspace(-.1, .3, 6), np.linspace(-.92, -.66, 5)), 'PEEL', 'hood')
    for sx in (1, -1): c = s.top([(sx * .3, -.62)])[0]; m.box(c + [0, .006, 0], [.02, .008, .03], 'rubber', 'hood', r=.005, detail=2)
    # folding windscreen: two halves in a rubber hinge, clips, dust under the reach of any sleeve
    zw = lambda y: -.655 + (y - .86) * .06
    m.box([0, 1.27, zw(1.27)], [.47, .012, .008], 'rubber', 'glassWS', r=.004, detail=1)
    for sx in (1, -1): m.box([sx * .488, 1.27, zw(1.27)], [.016, .028, .014], 'trim', r=.006, detail=2); m.box([sx * .492, 1.62, zw(1.62)], [.014, .02, .014], 'trim', r=.005, detail=2)
    for a, b in ((-.45, 0), (0, .45)): k.wear(A([[(x, y, zw(y) - .003) for y in (.96, .92, .88)] for x in np.linspace(a, b, 5)]), 'FILM', 'glassWS', .002, surf=Flat([0, .06, -1]), flipu=a < 0)
    m.quad([.33, 1.55, zw(1.55) - .004], [-.045, 0, 0], [0, .028, 0], atlas.sticker('PERMIT'), part='glassWS', detail=2)
    # dash: clipboard with the round, coffee, keys on a tag, a two-way radio in its clip
    k.cup([.4, .885, -.46]); m.box([.14, .9, -.45], [.075, .004, .1], 'woodDark', r=.002, rot=(.35, .2, 0), detail=2); a = A([math.cos(.2), 0, -math.sin(.2)]); f = unit(np.cross([math.sin(.2) * .35, 1, .35], a)); f = f * np.sign(-f[2]); m.quad([.14, .907, -.448], a * .062, f * .082, atlas.wear('PAPER'), detail=2)
    m.box([.44, 1.0, -.6], [.028, .055, .018], 'trim', r=.008, detail=2); m.cyl([.455, 1.05, -.6], [.455, 1.17, -.6], .005, 'rubber', seg=6, detail=2); c = A([.02, .85, -.425]); m.cyl(c, c + [0, 0, .014], .009, 'chrome', seg=8, detail=2); m.box(c + [0, -.04, .016], [.014, .024, .002], 'gold', r=.001, rot=(0, 0, .2), detail=2)
    # seats: split along the seam, closed with silver tape
    lth = np.vstack([c['pos'][c['nrm'][:, 1] > .5] for c in m.chunks if c['mat'] == 'leather']); lth = lth[lth[:, 1] < .87]
    def top(p): d = np.hypot(lth[:, 0] - p[0], lth[:, 2] - p[2]); i = np.argsort(d, kind='stable')[:4]; return float(lth[i, 1].max()) + .003
    for x, z, a, l in ((-.3, .3, .3, .11), (.22, .4, -1.2, .09), (.3, .86, .5, .1)):
        e = A([math.cos(a), 0, math.sin(a)]); g = np.cross([0, 1, 0], e); P = A([[A([x, 0, z]) + e * u * l + g * v * .024 for v in (-1, 1)] for u in np.linspace(-1, 1, 5)]); P[..., 1] = [[top(p) for p in q] for q in P]; k.surf(P, [0, 1, 0], 'alu', detail=2)
    # behind the back wheels: the job. A bin for litter with its picker, a rope, an orange triangle for slow vehicles
    c = A([0, .56, 1.262]); t = A([(0, .14), (.13, -.08), (-.13, -.08)]); j = len(m.chunks); m.add(np.c_[t, np.zeros(3)] * 1. + c, np.tile([0, 0, 1.], (3, 1)), [(0, 1, 2)], 'lensRed', detail=1); j = len(m.chunks); m.add(np.c_[t * .66, np.zeros(3)] + c + [0, -.004, .002], np.tile([0, 0, 1.], (3, 1)), [(0, 1, 2)], 'lensAmber', detail=1)
    # roof: rake, broom and a folded canopy under two straps, leaves, an amber lamp
    y = 1.79
    m.cyl([-.3, y + .014, -.72], [-.26, y + .014, .72], .013, 'wood', seg=7, detail=1); m.cyl([-.2, y + .013, -.7], [-.19, y + .013, .74], .012, 'wood', seg=7, detail=1); m.box([-.26, y + .012, .76], [.13, .014, .012], 'steel', r=.004, detail=1)
    for i in range(11): x = -.385 + i * .025; m.cyl([x, y + .01, .765], [x - .003, y - .035, .78], .0028, 'steel', seg=4, detail=2)
    m.box([-.19, y + .02, -.77], [.12, .022, .03], 'woodDark', r=.006, detail=1); m.box([-.19, y + .01, -.83], [.115, .02, .045], 'hide', r=.008, seg=2, detail=1)
    m.box([.2, y + .03, .02], [.09, .045, .62], 'canvas', r=.04, seg=2, sub=4, puff=.012, detail=1)
    for z in (-.35, .42): m.sweep([(-.36, y - .012, z), (-.3, y + .03, z), (-.18, y + .032, z), (.05, y + .015, z), (.13, y + .078, z), (.27, y + .08, z), (.33, y + .02, z), (.55, y - .03, z)], [(-.014, -.001), (.014, -.001), (.014, .001), (-.014, .001)], 'headliner', up=(0, 1, 0), detail=1)
    m.lathe([.42, y - .02, -.6], [0, 1, 0], [(.05, 0), (.05, .018), (.044, .02)], 'trim', seg=16, detail=1); m.lathe([.42, y, -.6], [0, 1, 0], [(.043, 0), (.042, .05), (.03, .066), (0, .07)], 'lensAmber', seg=16, detail=1)
    for i in range(8):
        u0, v0, u1, v1 = atlas.wear('LEAF'); f = r.integers(0, 3); a = r.uniform(0, TAU); x, z = r.uniform(-.5, .5), r.uniform(-.75, .85); c = A([x, 1.776 - .035 * (x / .57) ** 2 + .003, z]) if i < 5 else A([x * .8, .394, r.uniform(-.42, -.0)]); e = A([math.cos(a), 0, math.sin(a)]); m.quad(c, e * .034, np.cross([0, 1, 0], e) * .034, (u0 + (u1 - u0) * f / 3, v0, u0 + (u1 - u0) * (f + 1) / 3, v1), detail=2)
    # extinguisher on the right post, a water bottle in the net behind the front seat
    m.lathe([.545, .84, .6], [0, 1, 0], [(0, 0), (.034, .006), (.036, .02), (.036, .2), (.02, .235), (.012, .25), (0, .25)], 'lensRed', seg=12, detail=1); m.box([.545, 1.105, .6], [.01, .016, .026], 'trim', r=.004, detail=2); m.box([.53, .95, .605], [.02, .012, .042], 'steel', r=.003, detail=2)
    m.meta['keepDecals'] = True
