"""Army machines in hewn oak: wagon, cart, ram, siege tower, mantlet, trebuchet, ballista. Every named part can fly loose."""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import A, Model, resample, spline, unit, wobble

pi = math.pi; rng = np.random.default_rng(5)


class Wood(Model):
    def beam(self, a, b, w, h=None, part='body', mat='wood', up=None, detail=0, rough=.006, ends=True):
        a, b = A(a), A(b); h = w if h is None else h; L = np.linalg.norm(b - a); n = max(3, int(L / .55) + 1); t = np.linspace(0, 1, n)[:, None]
        p = a + (b - a) * t; p = p + np.c_[wobble(p, rough * 1.6, 1.3, rng.random() * 99), wobble(p, rough * 1.6, 1.3, rng.random() * 99), wobble(p, rough * 1.6, 1.3, rng.random() * 99)]
        c = min(w, h) * .14; x, y = w / 2, h / 2; pr = [(-x + c, -y), (x - c, -y), (x, -y + c), (x, y - c), (x - c, y), (-x + c, y), (-x, y - c), (-x, -y + c)]
        o = rng.random() * 3; k = len(self.chunks); self.sweep(p, pr, mat, part, up=up, detail=detail, cap=ends)
        for q in self.chunks[k:]: q['uv'] = q['uv'] + [o, o * 1.7]
        return self

    def plank(self, c, half, part='body', mat='wood', rot=None, detail=0, r=.006):
        half = A(half) * (1 + rng.uniform(-.012, .012, 3)); rot = A(rot if rot is not None else (0, 0, 0)) + rng.normal(0, .004, 3); k = len(self.chunks)
        self.box(A(c) + rng.normal(0, .002, 3), half, mat, part, r=min(r, half.min() * .6), rot=tuple(rot), sub=max(1, int(half.max() / .4)), detail=detail)
        self.chunks[k]['uv'] = self.chunks[k]['uv'] + rng.random(2) * 4

    def lash(self, c, axis, r, part='body', turns=4, mat='rope', detail=1):
        axis = unit(A(axis)); u = unit(np.cross(axis, [.31, .8, .5])); v = np.cross(axis, u); t = np.linspace(0, turns * 2 * pi, turns * 10)
        sq = 1 / np.maximum(np.abs(np.cos(t)), np.abs(np.sin(t))) ** .75; p = A(c) + (np.cos(t) * sq)[:, None] * u * r + (np.sin(t) * sq)[:, None] * v * r + axis * ((t / t[-1] - .5) * turns * .026)[:, None]
        self.sweep(p, [(.012 * math.cos(a), .012 * math.sin(a)) for a in np.linspace(0, 2 * pi, 6, endpoint=False)], mat, part, round_=True, detail=detail)

    def rope(self, a, b, r=.014, sag=0, part='body', detail=0):
        t = np.linspace(0, 1, 9)[:, None]; self.tube(A(a) + (A(b) - A(a)) * t - [0, 1, 0] * (4 * sag * t * (1 - t)), r, 'rope', part, smooth=False, seg=6, detail=detail)

    def strap(self, c, half, part='body', rot=None):
        self.box(c, half, 'iron', part, r=.003, rot=rot, detail=1)
        for sx in (-.7, .7):
            i = int(np.argmax(half)); q = A(c, ) + 0.; o = np.zeros(3); o[i] = sx * half[i]; self.box(q + o, A(half) * [1, 1, 1] * 0 + [min(half[0] + .006, .016), min(half[1] + .006, .016), min(half[2] + .006, .016)], 'iron', part, r=.005, detail=2)

    def cartwheel(self, name, c, R, w=.07, spokes=12, dish=.03, solid=False):
        c = A(c); s = np.sign(c[0]) or 1; self.part(name, c, (1, 0, 0), kind='wheel', radius=float(R), width=w, mirrorAxis=False); ax = [s, 0, 0]
        if solid:
            for i, y in enumerate((-.62, 0, .62)):
                hw = R * (.33 if i != 1 else .33); L = math.sqrt(max(R * R - (y * R + (0 if i == 1 else np.sign(y) * hw * .6)) ** 2, .02)) if 0 else R
            n = 40; t = np.linspace(0, 2 * pi, n + 1)
            self.lathe(c, ax, [(0, -w / 2), (R, -w / 2), (R, -w / 2), (R, w / 2), (R, w / 2), (0, w / 2)], 'wood', name, seg=30)
            for z in (-.33, .33): self.box(c + [s * w * .52, 0, z * R * 1.15], [.022, R * .82, R * .12], 'woodDark', name, r=.01)
            self.lathe(c, ax, [(R + .006, -w * .5), (R + .006, w * .5)], 'iron', name, seg=30); self.lathe(c, ax, [(0, w * .4), (R * .24, w * .5), (R * .22, w * 1.4), (0, w * 1.45)], 'woodDark', name, seg=14); return
        r0, r1 = R - .085, R - .012; h = w / 2
        self.lathe(c, ax, [(r0, -h), (r1, -h), (r1, -h), (r1, h), (r1, h), (r0, h), (r0, h), (r0, -h)], 'wood', name, seg=36)
        self.lathe(c, ax, [(r1, -h * .9), (R, -h * .9), (R, -h * .9), (R, h * .9), (R, h * .9), (r1, h * .9)], 'iron', name, seg=36)
        self.lathe(c, ax, [(0, -.14), (.065, -.14), (.09, -.06), (.095, .02), (.07, .13), (.07, .13), (.0, .135)], 'woodDark', name, seg=16)
        for x in (-.11, .1): self.lathe(c + [s * x, 0, 0], ax, [(.074, -.012), (.082, -.012), (.082, .012), (.074, .012)], 'iron', name, seg=16, detail=1)
        self.cyl(c + [s * .13, 0, 0], c + [s * .17, 0, 0], .026, 'iron', name, seg=8, detail=1)
        for i in range(spokes):
            a = i / spokes * 2 * pi; d = A([0, math.sin(a), math.cos(a)]); self.sweep([c + d * .08 - [s * dish, 0, 0], c + d * (r0 + .01)], [(-.02, -.016), (.02, -.016), (.02, .016), (-.02, .016)], 'wood', name, up=(1, 0, 0), cap=False)


def cloth(m, P, mat, part, N=None):
    P = A(P); g1, g2 = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unit(np.cross(g1, g2)); c = P.reshape(-1, 3).mean(0); N = N * np.sign(((P - c) * N).sum(-1).sum() or 1)
    uv = np.stack(np.meshgrid(np.arange(P.shape[1]) * .2, np.arange(P.shape[0]) * .2), -1); m.grid(P, N, mat, part, uv=uv); m.grid(P - N * .006, -N, mat, part, uv=uv)


def sacks(m, spots, part):
    for x, y, z, r in spots: m.box([x, y, z], [.2, .13, .3], 'canvas', part, r=.11, seg=2, sub=3, puff=.03, rot=(rng.normal(0, .1), r, rng.normal(0, .1)), detail=0)


def barrel(m, c, part, R=.2, H=.62, axis=(0, 1, 0)):
    h = H / 2; m.lathe(c, axis, [(0, -h + .03), (R * .8, -h + .03), (R * .8, -h), (R * .86, -h), (R * .97, -h * .5), (R, 0), (R * .97, h * .5), (R * .86, h), (R * .8, h), (R * .8, h - .03), (0, h - .03)], 'wood', part, seg=18)
    for y in (-.86, -.45, .45, .86): m.lathe(c, axis, [(R * (1.0 - abs(y) ** 2.2 * .13) + .003, y * h - .018), (R * (1.0 - abs(y) ** 2.2 * .13) + .003, y * h + .018)], 'iron', part, seg=18, detail=1)


def wagon():
    m = Wood('wagon'); parts = [m.part(f'bed{s}', (x, 1, 0)) for s, x in (('L', -.6), ('R', .6))]; m.part('floor', (0, .8, 0)); m.part('cover', (0, 2, 0)); m.part('load', (0, 1.1, .3)); m.part('front', (0, .7, -1.2), (0, 1, 0)); m.part('pole', (0, .7, -1.6), (1, 0, 0), 'front')
    for i, x in enumerate(np.linspace(-.66, .66, 7)): m.plank([x, .84, 0], [.107, .022, 1.85], 'floor')
    for z in (-1.6, -.55, .55, 1.6): m.beam([-.8, .78, z], [.8, .78, z], .09, .09, 'floor', 'woodDark')
    for s, sx in (('bedL', -1), ('bedR', 1)):
        for k in range(3): m.plank([sx * (.79 + k * .045), .96 + k * .2, 0], [.018, .098, 1.9 + k * .03], s, rot=(0, 0, -sx * .2))
        for z in (-1.7, -.6, .6, 1.7): m.beam([sx * .77, .78, z], [sx * .98, 1.56, z], .06, .05, s, 'woodDark'); m.strap([sx * .83, .92, z], [.005, .07, .022], s, rot=(0, 0, -sx * .2))
        m.beam([sx * .94, 1.5, -1.98], [sx * .94, 1.5, 1.98], .06, .06, s)
    for z in (-1.86, 1.86):
        for k in range(3): m.plank([0, .96 + k * .2, z], [.79 + k * .04, .098, .018], 'floor')
    # running gear
    m.beam([-.98, .58, 1.15], [.98, .58, 1.15], .12, .13, 'body', 'woodDark'); m.beam([-.98, .58, -1.2], [.98, .58, -1.2], .12, .13, 'front', 'woodDark'); m.beam([0, .64, 1.2], [0, .64, -1.25], .09, .09, 'body')
    for z, p in ((1.15, 'body'), (-1.2, 'front')): m.beam([-.72, .7, z], [.72, .7, z], .14, .13, p)
    m.beam([0, .62, -1.3], [0, .76, -4.35], .085, .085, 'pole'); m.beam([-.62, .74, -2.55], [.62, .74, -2.55], .06, .06, 'pole'); m.beam([-.5, .8, -4.2], [.5, .8, -4.2], .06, .06, 'pole'); m.lash([0, .76, -4.2], (0, 0, 1), .06, 'pole'); m.lash([0, .7, -2.55], (0, 0, 1), .06, 'pole')
    for sx in (-1, 1):
        for t, z in (('F', -1.2), ('R', 1.15)): m.cartwheel('wheel' + t + ('L' if sx < 0 else 'R'), [sx * .92, .58, z], .58)
    # bows and canvas tilt with sag between the hoops
    zs = np.linspace(-1.85, 1.85, 25); t = np.linspace(0, pi, 19); hoops = np.linspace(-1.8, 1.8, 5)
    for z in hoops: m.tube([(.95 * math.cos(a) * -1, 1.45 + 1.14 * math.sin(a) ** .8, z) for a in t], .02, 'woodDark', 'cover', smooth=False, detail=1)
    P = [[(-.97 * math.cos(a), 1.42 + (1.17 - .07 * (1 - math.exp(-(np.abs(hoops - z).min() / .16) ** 2))) * math.sin(a) ** .8 + .012 * math.sin(z * 9 + a * 5), z) for a in t] for z in zs]; cloth(m, P, 'canvas', 'cover')
    for z in hoops[::2]:
        for sx in (-1, 1): m.rope([sx * .97, 1.45, z], [sx * 1.0, 1.2, z + .05], .008, 0, 'cover', 1)
    m.plank([0, 1.4, -1.72], [.72, .025, .15], 'floor'); sacks(m, [(-.35, 1.0, .9, .2), (.25, 1.0, 1.1, 1.4), (-.1, 1.24, 1.0, .7), (.4, 1.0, .3, .1)], 'load'); barrel(m, [-.4, 1.18, -.2], 'load', .24, .64); barrel(m, [.35, 1.18, -.6], 'load', .24, .64); m.box([-.3, 1.05, -1.0], [.3, .2, .22], 'woodDark', 'load', r=.01)
    return m


def cart():
    m = Wood('cart'); m.part('bedL', (-.6, .9, 0)); m.part('bedR', (.6, .9, 0)); m.part('floor', (0, .75, 0)); m.part('load', (0, 1, 0)); 
    for x in np.linspace(-.5, .5, 6): m.plank([x, .76, .15], [.095, .018, .98], 'floor')
    for sx, s in ((-1, 'bedL'), (1, 'bedR')):
        m.beam([sx * .52, .7, 1.2], [sx * .46, .82, -2.1], .075, .085, s, 'woodDark'); 
        for k in range(2): m.plank([sx * .61, .9 + k * .19, .15], [.016, .088, .98], s)
        for z in (-.75, .15, 1.05): m.beam([sx * .64, .7, z], [sx * .64, 1.24, z], .05, .045, s, 'woodDark')
        m.cartwheel('wheel' + ('L' if sx < 0 else 'R'), [sx * .78, .62, .15], .62, spokes=10)
    for z in (-.8, 1.1):
        for k in range(2): m.plank([0, .9 + k * .19, z], [.59, .088, .016], 'floor')
    m.beam([-.82, .62, .15], [.82, .62, .15], .1, .1, 'floor', 'woodDark'); m.beam([-.5, .8, -1.6], [.5, .8, -1.6], .055, .055, 'floor')
    for i in range(16): a = rng.uniform(-.4, .4); m.beam([a, .84 + rng.random() * .3, -.6], [a * .9 + rng.normal(0, .05), .86 + rng.random() * .3, .98], .045, .045, 'load', 'wood' if i % 2 else 'woodDark', detail=0 if i < 9 else 1)
    return m


def ram():
    m = Wood('ram'); m.part('log', (0, 1.25, 0)); [m.part(n, p, (1, 0, 0)) for n, p in (('ropeF', (0, 2.62, -1.5)), ('ropeR', (0, 2.62, 1.5)))]
    m.part('roofL', (0, 3.05, 0), (0, 0, 1)); m.part('roofR', (0, 3.05, 0), (0, 0, 1)); m.part('sideL', (-1, 1.2, 0)); m.part('sideR', (1, 1.2, 0))
    for sx, s in ((-1, 'sideL'), (1, 'sideR')):
        m.beam([sx * .95, .5, -2.75], [sx * .95, .5, 2.75], .18, .2, s, 'woodDark'); m.beam([sx * 1.0, 2.2, -2.7], [sx * 1.0, 2.2, 2.7], .15, .16, s)
        for z in (-2.5, -.85, .85, 2.5): m.beam([sx * .95, .55, z], [sx * .98, 2.2, z], .15, .15, s, 'woodDark'); m.lash([sx * .99, 2.14, z], (0, 0, 1), .11, s, 3)
        for z0, z1 in ((-2.4, -.95), (.95, 2.4)): m.beam([sx * .97, .62, z0], [sx * .99, 2.1, z1], .1, .1, s)
        for z in np.linspace(-2.55, 2.55, 7): m.beam([0, 3.02, z], [sx * 1.35, 2.02, z], .1, .1, 'roofL' if sx < 0 else 'roofR', 'woodDark')
        rn = 'roofL' if sx < 0 else 'roofR'; sl = math.atan2(1.0, 1.35)
        for k in range(8): c = (k + .5) / 8; m.plank([sx * 1.42 * c, 3.12 - 1.05 * c, 0], [.1, .02, 2.8], rn, rot=(0, 0, -sx * sl))
        zs, us = np.linspace(-2.75, 2.75, 23), np.linspace(-.02, 1.04, 9)  # wet hides nailed over the boards
        P = [[(sx * 1.45 * u, 3.19 - 1.06 * u + .02 * math.sin(z * 7 + u * 9) * math.sin(u * 11 + z * 2), z) for u in us] for z in zs]; N = np.tile(unit(A([sx * .6, .8, 0])), (23, 9, 1)); m.grid(P, N, 'hide', rn, uv=np.stack(np.meshgrid(us * 1.7, zs), -1)); m.grid(A(P) - N * .012, -N, 'hide', rn)
        for z in (-1.8, 1.8): m.cartwheel('wheel' + ('F' if z < 0 else 'R') + ('L' if sx < 0 else 'R'), [sx * 1.14, .42, z], .42, .11, solid=True)
    for z in (-2.5, 0, 2.5): m.beam([-1.0, 2.24, z], [1.0, 2.24, z], .14, .15, 'body', 'woodDark')
    for z in (-1.8, 1.8): m.beam([-1.15, .42, z], [1.15, .42, z], .13, .13, 'body', 'woodDark')
    m.beam([0, 3.0, -2.8], [0, 3.0, 2.8], .16, .16, 'body')
    zz = np.linspace(-2.6, 2.7, 12); m.lathe([0, 1.25, 0], [0, 0, 1], [(0, -2.6)] + [(.27 + .012 * math.sin(z * 5), z) for z in zz] + [(0, 2.7)], 'wood', 'log', seg=16)
    m.lathe([0, 1.25, 0], [0, 0, 1], [(0, -3.3), (.1, -3.28), (.2, -3.18), (.235, -3.0), (.235, -3.0), (.3, -2.98), (.3, -2.5), (.27, -2.5)], 'iron', 'log', seg=16)
    for z in (-1.5, 0, 1.5): m.lathe([0, 1.25, z], [0, 0, 1], [(.295, -.05), (.295, .05)], 'iron', 'log', seg=16, detail=1)
    for z, n in ((-1.5, 'ropeF'), (1.5, 'ropeR')):
        for sx in (-1, 1): m.rope([sx * .2, 2.95 if 0 else 2.62, z], [sx * .26, 1.25, z], .022, 0, n); 
        m.beam([-.62, 2.62, z], [.62, 2.62, z], .1, .1, 'body'); m.lash([0, 1.25, z], (0, 0, 1), .25, 'log', 3)
    return m


def tower():
    m = Wood('siegeTower'); W, D, H = 2.0, 2.4, 9.4; lv = (.95, 3.7, 6.5, H); cor = lambda y: (W - .035 * y, D - .035 * y)
    m.part('ramp', (0, 6.5, -2.22), (-1, 0, 0)); [m.part(f'{s}{i}', (x, y, z)) for i, y in enumerate((2.3, 5.1, 8)) for s, x, z in (('front', 0, -2.3), ('back', 0, 2.3), ('left', -1.9, 0), ('right', 1.9, 0))]; m.part('top', (0, 10, 0))
    for sx in (-1, 1):
        m.beam([sx * W, .62, -2.7], [sx * W, .62, 2.7], .26, .3, 'body', 'woodDark')
        for sz in (-1, 1):
            a, b = cor(.6), cor(10.4); m.beam([sx * a[0], .6, sz * a[1]], [sx * b[0], 10.4, sz * b[1]], .21, .21, 'body', 'woodDark')
        for z in (-1.9, 1.9): m.cartwheel('wheel' + ('F' if z < 0 else 'R') + ('L' if sx < 0 else 'R'), [sx * 2.26, .62, z], .62, .16, solid=True)
    for z in (-1.9, 1.9): m.beam([-2.3, .62, z], [2.3, .62, z], .18, .18, 'body', 'woodDark')
    for y in lv:
        x, z = cor(y)
        for sz in (-1, 1): m.beam([-x, y - .12, sz * z], [x, y - .12, sz * z], .17, .18)
        for sx in (-1, 1): m.beam([sx * x, y - .12, -z], [sx * x, y - .12, z], .17, .18)
        for z_ in (-1, 0, 1): m.beam([-x, y - .13, z_ * z * .6], [x, y - .13, z_ * z * .6], .12, .13, detail=1)
        for k in range(16):
            zc = -z + (k + .5) * 2 * z / 16
            if y > 1 and zc > z * .45: m.plank([-x * .3, y - .02, zc], [x * .68, .022, z / 16 - .004], 'body')
            else: m.plank([0, y - .02, zc], [x - .06, .022, z / 16 - .004], 'body')
    for i, (y0, y1) in enumerate(zip(lv[:-1], lv[1:])):
        (x0, z0), (x1, z1) = cor(y0), cor(y1)
        for sx, s in ((-1, 'left'), (1, 'right')):
            m.beam([sx * x0, y0, -z0], [sx * x1, y1 - .2, z1], .11, .12, 'body'); n = 15
            for k in range(n):
                z = -z0 + (k + .5) * 2 * z0 / n; hole = i > 0 and k in (4, 10)
                for a, b in (((y0 - .1, y0 + 1.15), (y0 + 1.6, y1 - .05)) if hole else ((y0 - .1, y1 - .05),)):
                    ym = (a + b) / 2; m.plank([sx * (cor(ym)[0] + .12), ym, z * cor(ym)[1] / z0], [.02, (b - a) / 2 + rng.uniform(-.02, .05), z0 / n - .005], f'{s}{i}', rot=(0, 0, sx * .035))
        for sz, s in ((-1, 'front'), (1, 'back')):
            if s == 'back' and i == 0: continue
            n = 13
            for k in range(n):
                x = -x0 + (k + .5) * 2 * x0 / n; mid = abs(x) < 1.1
                if i == 2 and s == 'front' and mid: continue
                if s == 'back' and mid and abs(x) < .5: continue
                hole = i == 1 and s == 'front' and k in (3, 9)
                for a, b in (((y0 - .1, y0 + 1.1), (y0 + 1.55, y1 - .05)) if hole else ((y0 - .1, y1 - .05),)):
                    ym = (a + b) / 2; m.plank([x * cor(ym)[0] / x0, ym, sz * (cor(ym)[1] + .12)], [x0 / n - .005, (b - a) / 2 + rng.uniform(-.02, .05), .02], f'{s}{i}', rot=(sz * -.035, 0, 0))
        m.beam([.9, y0, 2.2], [.9, y1 + .7, 1.5], .07, .07, 'body', 'woodDark'); m.beam([1.45, y0, 2.2], [1.45, y1 + .7, 1.5], .07, .07, 'body', 'woodDark')
        for k in range(9): t = (k + .5) / 9; m.beam([.88, y0 + t * (y1 - y0 + .6), 2.2 - .68 * t], [1.47, y0 + t * (y1 - y0 + .6), 2.2 - .68 * t], .045, .045, 'body', detail=1)
    # hides on the front, ramp, crenellated top, banners
    for i, (y0, y1, x) in enumerate(((1.0, 3.4, 1.7), (3.8, 6.2, 1.65))):
        us, vs = np.linspace(-1, 1, 13), np.linspace(0, 1, 11); P = [[(u * x + .04 * math.sin(v * 13), y1 - v * (y1 - y0) - .12 * abs(math.sin(u * 5)) * v, -(cor(y1 - v * (y1 - y0))[1] + .165) - .025 * math.sin(u * 9 + v * 4)) for u in us] for v in vs]
        N = np.tile(A([0, 0, -1.]), (11, 13, 1)); m.grid(P, N, 'hide', f'front{i}', uv=np.stack(np.meshgrid(us * 1.6, vs * 2.4), -1))
    x, z = cor(6.5); rz = -z - .14
    for k in range(9): m.plank([-1.06 + k * .265, 8.2 - 0, rz], [.128, 1.75, .03], 'ramp')
    for y in (6.75, 7.9, 9.4): m.beam([-1.2, y, rz - .06], [1.2, y, rz - .06], .12, .1, 'ramp', 'woodDark')
    for sx in (-1, 1): m.box([sx * 1.0, 9.98, rz], [.03, .16, .02], 'iron', 'ramp', r=.006); m.rope([sx * 1.1, 9.8, rz], [sx * 1.0, 10.0, -1.9], .02, .1, 'body')
    x, z = cor(9.4)
    for sx in (-1, 1):
        for k in range(9): m.plank([sx * (x + .03), 9.4 + (.72 if k % 2 else .5), -z + (k + .5) * 2 * z / 9], [.022, .72 if k % 2 else .5, z / 9 - .006], 'top')
    for sz in (-1, 1):
        for k in range(8): m.plank([-x + (k + .5) * 2 * x / 8, 9.4 + (.72 if k % 2 else .5), sz * (z + .03)], [x / 8 - .006, .72 if k % 2 else .5, .022], 'top')
    m.beam([1.5, 9.4, 1.9], [1.5, 12.2, 1.9], .06, .06, 'top'); us, vs = np.linspace(0, 1, 12), np.linspace(0, 1, 7); P = [[(1.5 + .03 + u * 1.5, 12.1 - v * .8 * (1 - .15 * u) - .1 * u, 1.9 + .13 * math.sin(u * 7 + v) * u) for u in us] for v in vs]; N = np.tile(A([0, 0, 1.]), (7, 12, 1)); m.grid(P, N, 'canvas', m.part('banner', (1.5, 11.6, 1.9), (0, 1, 0))); m.grid(P, -N, 'canvas', 'banner')
    return m


def mantlet():
    m = Wood('mantlet'); m.part('frame', (0, .5, .3)); [m.part(f'board{i}', (-.75 + i * .3, 1, -.2)) for i in range(6)]
    for i in range(6):
        for a, b in (((.06, 1.98),) if i not in (2, 3) else ((.06, 1.36), (1.54, 1.94))): h = (b - a) / 2 + rng.uniform(-.02, .03); ym = (a + b) / 2; m.plank([-.76 + i * .304, ym, -.36 + (ym - .1) * .162], [.148, h, .032], f'board{i}', rot=(.16, 0, 0))
    for y in (.4, 1.2, 1.78): m.beam([-.92, y, -.31 + y * .162], [.92, y, -.31 + y * .162], .09, .07, 'frame', 'woodDark')
    for y in (.4, 1.78): m.strap([0, y, -.405 + y * .162], [.9, .025, .004], 'frame', rot=(.16, 0, 0))
    for sx in (-1, 1): m.beam([sx * .62, 1.75, 0], [sx * .62, .2, .85], .08, .08, 'frame'); m.beam([sx * .62, .28, -.3], [sx * .62, .22, .85], .08, .08, 'frame', 'woodDark'); m.cartwheel('wheel' + ('L' if sx < 0 else 'R'), [sx * .8, .26, .1], .26, .06, solid=True); m.lash([sx * .62, .3, .75], (1, 0, 0), .06, 'frame', 3)
    m.beam([-.8, .26, .1], [.8, .26, .1], .07, .07, 'frame'); return m


def trebuchet():
    m = Wood('trebuchet'); yax = 5.1; [m.part(n, p, a, q) for n, p, a, q in (('frameL', (-.85, 2.5, 0), (0, 1, 0), None), ('frameR', (.85, 2.5, 0), (0, 1, 0), None), ('arm', (0, yax, 0), (1, 0, 0), None), ('weight', (0, yax, -1.45), (1, 0, 0), 'arm'), ('sling', (0, yax, 5.7), (1, 0, 0), 'arm'), ('winch', (0, .95, 2.9), (1, 0, 0), None), ('stone', (0, yax, 3.0), (1, 0, 0), 'sling'))]
    for sx in (-1, 1): m.beam([sx * 1.0, .22, -3.6], [sx * 1.0, .22, 3.6], .3, .32, 'body', 'woodDark')
    for z in (-3.4, -1.6, 0, 1.6, 3.4): m.beam([-2.1 if abs(z) < 3 else -1.3, .46, z], [2.1 if abs(z) < 3 else 1.3, .46, z], .24, .22, 'body')
    for k in range(4): m.plank([-.3 + k * .2, .6, 1.6], [.095, .03, 1.9], 'body')
    for sx, s in ((-1, 'frameL'), (1, 'frameR')):
        x = sx * .85
        for sz in (-1, 1): m.beam([x, .5, sz * 2.2], [x, yax + .1, sz * .16], .24, .24, s, 'woodDark'); m.beam([x, .5, sz * .9], [x, 3.4, sz * .22], .14, .14, s)
        m.beam([x, .5, 0], [x, yax - .1, 0], .22, .24, s); m.beam([x, 2.5, -1.4], [x, 2.5, 1.4], .15, .17, s); m.beam([x, 3.9, -.75], [x, 3.9, .75], .13, .15, s)
        m.beam([sx * 2.0, .5, 0], [x, 3.6, 0], .17, .17, s); 
        for y, z in ((2.5, 1.33), (2.5, -1.33), (3.9, .7), (3.9, -.7)): m.lash([x, y, z], (0, .4, 1), .13, s, 4)
        m.box([x, yax, 0], [.14, .16, .2], 'iron', s, r=.03, detail=0)
    m.beam([-.72, 2.5, -1.35], [.72, 2.5, -1.35], .13, .13, 'body'); m.beam([-.72, 2.5, 1.35], [.72, 2.5, 1.35], .13, .13, 'body')
    # The arm is modelled level: long end to +z (loaded side), short end and weight to -z.
    m.cyl([-1.08, yax, 0], [1.08, yax, 0], .09, 'iron', 'arm', seg=12); p = [A([0, yax, z]) for z in np.linspace(-1.7, 5.75, 9)]; m.sweep(p, [(-.17, -.2), (.17, -.2), (.2, -.17), (.2, .17), (.17, .2), (-.17, .2), (-.2, .17), (-.2, -.17)], 'wood', 'arm', up=(0, 1, 0), scale=np.linspace(1.15, .42, 9))
    for z in (-1.2, -.5, .5, 1.4, 2.4, 3.5, 4.6): m.lash([0, yax, z], (0, 0, 1), .24 - .02 * z, 'arm', 4)
    m.box([0, yax, 5.86], [.02, .02, .14], 'iron', 'arm', r=.008, rot=(-.3, 0, 0)); m.cyl([-.34, yax, -1.45], [.34, yax, -1.45], .06, 'iron', 'arm', seg=10)
    for sx in (-1, 1): m.beam([sx * .28, yax, -1.45], [sx * .28, yax - 1.2, -1.45], .11, .12, 'weight', 'woodDark')
    for k in range(5): 
        for sz in (-1, 1): m.plank([0, yax - 1.25 - k * .24, -1.45 + sz * .62], [.52, .115, .03], 'weight')
        for sx in (-1, 1): m.plank([sx * .52, yax - 1.25 - k * .24, -1.45], [.03, .115, .62], 'weight')
    m.plank([0, yax - 2.4, -1.45], [.55, .04, .65], 'weight'); 
    for sx in (-1, 1): m.strap([sx * .4, yax - 1.75, -2.105], [.03, .62, .006], 'weight'); m.strap([sx * .4, yax - 1.75, -.795], [.03, .62, .006], 'weight')
    for i in range(26): m.box([rng.uniform(-.38, .38), yax - 1.12 + rng.uniform(-.05, .07), -1.45 + rng.uniform(-.48, .48)], rng.uniform(.07, .14, 3), 'under' if 0 else 'headliner', 'weight', r=.05, rot=tuple(rng.random(3) * 3), detail=0 if i < 14 else 1)
    # Sling: hangs along -z from the arm tip when loaded, pouch around the stone.
    for sx in (-1, 1): m.rope([sx * .03, yax, 5.7], [sx * .16, yax, 3.15], .016, 0, 'sling')
    t = np.linspace(-1, 1, 9); P = [[(u * .24, yax - .2 * (1 - u * u) - .0, 3.0 + v * .3 * (1 - .4 * u * u)) for u in t] for v in np.linspace(-1, 1, 7)]; N = np.tile(A([0, -1., 0]), (7, 9, 1)); m.grid(P, N, 'hide', 'sling'); m.grid(P, -N, 'hide', 'sling')
    q = np.linspace(0, pi, 9); m.lathe([0, yax, 3.0], [0, 1, 0], [(.19 * math.sin(a) * (1 + .05 * math.sin(a * 7)), -.19 * math.cos(a)) for a in q], 'headliner', 'stone', seg=14)
    m.lathe([-.8, .95, 2.9], [1, 0, 0], [(0, 0), (.12, 0), (.12, 0), (.12, 1.6), (.12, 1.6), (0, 1.6)], 'wood', 'winch', seg=12); m.lash([0, .95, 2.9], (1, 0, 0), .14, 'winch', 12)
    for sx in (-1, 1):
        m.beam([sx * .85, .5, 2.9], [sx * .85, 1.15, 2.9], .16, .2, 'body', 'woodDark')
        for a in range(3): d = A([0, math.sin(a * pi / 3), math.cos(a * pi / 3)]); m.beam(A([sx * 1.05, .95, 2.9]) - d * .6, A([sx * 1.05, .95, 2.9]) + d * .6, .05, .05, 'winch')
        m.cyl([sx * .8, .95, 2.9], [sx * 1.1, .95, 2.9], .04, 'iron', 'winch', detail=1)
    return m


def ballista():
    m = Wood('ballista'); [m.part(n, p, a, q) for n, p, a, q in (('head', (0, .95, 0), (0, 1, 0), None), ('armL', (-.42, 1.38, -.62), (0, 1, 0), 'head'), ('armR', (.42, 1.38, -.62), (0, 1, 0), 'head'), ('slider', (0, 1.38, 0), (0, 0, 1), 'head'), ('stringL', (-1.05, 1.38, -.42), (0, 1, 0), 'head'), ('stringR', (1.05, 1.38, -.42), (0, 1, 0), 'head'), ('bolt', (0, 1.44, 0), (0, 0, 1), 'slider'), ('crank', (0, 1.3, 1.15), (1, 0, 0), 'head'))]
    m.beam([0, .1, 0], [0, .95, 0], .16, .16, 'body', 'woodDark')
    for a in range(4): d = A([math.cos(a * pi / 2 + pi / 4), 0, math.sin(a * pi / 2 + pi / 4)]); m.beam(d * .06 + [0, .1, 0], d * .95 + [0, .08, 0], .12, .12, 'body', 'woodDark'); m.beam(d * .75 + [0, .14, 0], d * .08 + [0, .7, 0], .08, .08, 'body')
    m.lathe([0, .88, 0], [0, 1, 0], [(.0, 0), (.15, 0), (.15, .07), (0, .07)], 'iron', seg=16)
    for sx in (-1, 1): m.beam([sx * .085, 1.27, -.85], [sx * .085, 1.27, 1.25], .07, .13, 'head'); m.strap([sx * .125, 1.27, -.5], [.004, .05, .2], 'head')
    m.beam([-.1, 1.05, 0], [.1, 1.05, 0], .2, .3, 'head', 'woodDark')
    for y in (1.13, 1.63): m.beam([-.62, y, -.62], [.62, y, -.62], .2, .07, 'head', 'woodDark'); m.strap([0, y, -.725], [.6, .025, .004], 'head')
    for sx in (-1, 1):
        for x in (.27, .58): m.beam([sx * x, 1.13, -.62], [sx * x, 1.63, -.62], .06, .16, 'head')
        m.lathe([sx * .42, 1.08, -.62], [0, 1, 0], [(.075, 0), (.085, .03), (.07, .05), (.055, .12), (.05, .3), (.055, .48), (.07, .55), (.085, .57), (.075, .6)], 'rope', 'head', seg=14)
        for y in (1.07, 1.69): m.lathe([sx * .42, y, -.62], [0, 1, 0], [(0, -.02), (.09, -.02), (.09, .02), (0, .02)], 'iron', 'head', seg=14, detail=1)
        nm = 'armL' if sx < 0 else 'armR'; m.sweep([(sx * .34, 1.38, -.63), (sx * .7, 1.38, -.55), (sx * 1.05, 1.38, -.42)], [(-.03, -.04), (.03, -.04), (.03, .04), (-.03, .04)], 'wood', nm, up=(0, 1, 0), scale=[1.2, 1, .7]); m.lash([sx * .98, 1.38, -.45], (sx * 1, 0, .4), .035, nm, 3)
        m.cyl([sx * 1.05, 1.38, -.42], [0, 1.38, -.42], .009, 'rope', 'stringL' if sx < 0 else 'stringR', seg=6)
        m.box([sx * .3, 1.38, -.72 if 0 else -.74], [.0, .0, .0] if 0 else [.02, .22, .01], 'iron', 'head', r=.004, detail=1)
    m.beam([0, 1.37, -.75], [0, 1.37, .55], .08, .05, 'slider'); m.box([0, 1.43, .05], [.03, .035, .06], 'iron', 'slider', r=.01)
    m.cyl([0, 1.44, .0], [0, 1.44, -1.15], .017, 'wood', 'bolt', seg=8); m.lathe([0, 1.44, -1.15], [0, 0, -1], [(.018, -.04), (.03, 0), (.028, .04), (0, .17)], 'iron', 'bolt', seg=8)
    for a in range(3): d = A([math.cos(a * 2 * pi / 3 + pi / 2), math.sin(a * 2 * pi / 3 + pi / 2), 0]); m.box(A([0, 1.44, -.12]) + d * .045, [.0025, .035, .1], 'leather', 'bolt', r=.002, rot=(0, 0, a * 2 * pi / 3), detail=1)
    m.lathe([-.16, 1.3, 1.15], [1, 0, 0], [(0, 0), (.05, 0), (.05, 0), (.05, .32), (.05, .32), (0, .32)], 'woodDark', 'crank', seg=10)
    for sx in (-1, 1):
        for a in range(2): d = A([0, math.sin(a * pi / 2), math.cos(a * pi / 2)]); m.beam(A([sx * .19, 1.3, 1.15]) - d * .26, A([sx * .19, 1.3, 1.15]) + d * .26, .03, .03, 'crank')
        m.rope([sx * .03, 1.34, 1.12], [sx * .02, 1.4, .1], .008, 0, 'slider', 1)
    return m


if __name__ == '__main__':
    root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); fast = '--fast' in sys.argv
    for n in [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('-')]:
        try: m = dict(wagon=wagon, cart=cart, ram=ram, siegeTower=tower, mantlet=mantlet, trebuchet=trebuchet, ballista=ballista)[n]()
        except Exception:
            import traceback; print('FAILED', n); traceback.print_exc(); continue
        m.bake(rays=6 if fast else 28); m.write(f'{root}/assets/built/vehicles/raw')
