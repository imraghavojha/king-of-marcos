"""The machines of the weight floor as parts for the building: each gym<Name>.py draws one with the kit of the small things, and this brings
it into the format of Machine hall's shop kit (landmark-ingram/shop/forge_kit.py), so that it stands on the panel of its machine, breaks with it,
has its own shade in every corner and a lighter list of triangles for Low.

  tools/geo/.venv/bin/python tools/city/heroes/landmark-rec/gear/make.py [Mill Rack ...]        writes <name>.bin beside this file

Axes of a part: x right, z up from the floor, and whoever uses the machine looks to +y. Metres."""
import importlib
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
sys.path[:0] = [str(HERE), str(ROOT / 'tools/models/things'), str(HERE.parent.parent / 'landmark-ingram/shop')]
from forge_kit import Model  # noqa: E402
from kit import Thing  # noqa: E402

# Which layer of the city's textures stands for a strip of the small things' sheet, how much of it is worn, and how bright the strip itself is.
LAYER = dict(paint=('paint', .3, .62), steel=('steel', .35, .5), zinc=('steel', .45, .5), vinyl=('paint', .25, .5), card=('paint', .2, .7), pine=('lumber', .3, .6), webbing=('canvas', .3, .5), cloth=('canvas', .3, .5), rope=('canvas', .3, .5), pages=('paint', .2, .8))
# The same machine under another number.
TWINS = dict(Press2=('Press', '17'), Press3=('Press', '23'), Mill2=('Mill', '38'), Mill3=('Mill', '46'), Rack2=('Rack', '5'), Glide2=('Glide', '12'))
NAMES = 'Ball Bells Bench Box Cable Glide Incline Leg Mat Mill Press Pull Rack Row Tree Seat Table Club Sack Drape'.split() + list(TWINS)


class Drawn(Thing):
    """Remembers what every triangle is made of."""
    def __init__(self, *a):
        super().__init__(*a); self.of = []

    def put(self, p, n, uv, tint, tris, metal=0., gloss=1., wear=0., strip=None):
        k = len(self.t); super().put(p, n, uv, tint, tris, metal, gloss, wear, strip); self.of += [strip or 'paint'] * (len(self.t) - k)


    def tube(self, strip, way, d, tint=(1, 1, 1), n=7, *a, **more):
        """The small things leave the ends of their tubes open. Here people see them from close by, so each end gets a lid."""
        k = len(self.p); super().tube(strip, way, d, tint, n, *a, **more); n = max(3, int(n * (1, .7, .5)[self.level]))
        if len(self.p) == k or d < .015 or more.get('closed'):
            return
        for ring, other in ((range(k, k + n), k + n + 1), (range(len(self.p) - n - 1, len(self.p) - 1), len(self.p) - 2 * n - 2)):
            P = np.array([self.p[i] for i in ring]); mid = P.mean(0); out = mid - np.array(self.p[other:other + n]).mean(0); out /= np.linalg.norm(out); was = self.R, self.o
            self.R, self.o = np.eye(3), np.zeros(3); self.put([*P, mid + out * d * .12], [out] * (n + 1), [(.3, .5)] * (n + 1), tint, [(i, (i + 1) % n, n) for i in range(n)], more.get('metal') or 0., 1., 0., strip); self.R, self.o = was


def srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)


def make(name, level=0, seed=1):
    what, called = TWINS.get(name, (name, None))
    t = Drawn(level, seed + len(name) * bool(called)); t.called = called; importlib.import_module('gym' + what).draw(t); d = t.done()
    P = d['p'] @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]).T + (0, 0, 1.2); N = d['n'] @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]).T
    m, base = Model(name, folder=HERE), []
    for tri, strip in zip(d['t'], t.of):
        layer, worn, own = LAYER[strip]; c = np.maximum(d['c'][tri].mean(0) * own, .004); big = c.max(); hue = c / big
        # Few materials: one for each colour, and what is only darker or paler of the same goes into the brightness of the corner.
        for l, h, b, mat in base:
            if l == strip and abs(h - hue).max() < .06 and .55 < big / b < 1.75:
                break
        else:
            r, g, bl = (srgb(c) * 255).round().astype(int); mat, b = f'{layer}#{r:02x}{g:02x}{bl:02x}@{worn}', big; base.append((strip, hue, b, mat))
        m.out.append((mat, [(P[i], N[i]) for i in tri], 1.0, big / b, None))
    n = m.finish(); print('   ', len(base), 'materials')
    return n


if __name__ == '__main__':
    print(sum(make(n) for n in sys.argv[1:] or NAMES), 'triangles')
