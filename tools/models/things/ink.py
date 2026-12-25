"""Numbers and ink for the sheet: noise that closes on itself, and letters. Runs inside Blender, needs nothing but what comes with it."""
import math
from pathlib import Path

import bpy
import numpy as np

F = np.float32
ROOT = Path(__file__).resolve().parents[3]


def rng(*key):
    return np.random.default_rng([ord(c) for c in ''.join(map(str, key))])


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def value(h, w, cy, cx, key):
    """Smooth noise 0..1 over h x w pixels with cy x cx cells. Closes on itself both ways."""
    cy, cx = max(1, round(cy)), max(1, round(cx))
    g = rng(key, cy, cx).random((cy, cx), dtype=F)
    y, x = np.arange(h, dtype=F) * cy / h, np.arange(w, dtype=F) * cx / w
    i, j = np.floor(y).astype(int), np.floor(x).astype(int)
    s, t = y - i, x - j
    s, t = (s * s * (3 - 2 * s))[:, None], (t * t * (3 - 2 * t))[None]
    a, b = g[i % cy], g[(i + 1) % cy]
    j0, j1 = j % cx, (j + 1) % cx
    return (a[:, j0] * (1 - t) + a[:, j1] * t) * (1 - s) + (b[:, j0] * (1 - t) + b[:, j1] * t) * s


def fbm(h, w, cy, cx, key, octaves=5, fall=.55):
    s, a, total = 0, 1., 0
    for i in range(octaves):
        s = s + a * value(h, w, cy * 2 ** i, cx * 2 ** i, f'{key}/{i}')
        total += a
        a *= fall
    return s / total


def lines(h, w, cy, cx, key, thin, octaves=3):
    """Long cracks and scratches: where noise passes through its middle."""
    return 1 - sm(0, thin, np.abs(fbm(h, w, cy, cx, key, octaves) - .5))


def tap(img, y, x):
    """Bilinear, wrapping, in pixels."""
    h, w = img.shape[:2]
    i, j = np.floor(y).astype(int), np.floor(x).astype(int)
    s, t = (y - i).astype(F), (x - j).astype(F)
    i0, i1, j0, j1 = i % h, (i + 1) % h, j % w, (j + 1) % w
    return (img[i0, j0] * (1 - t) + img[i0, j1] * t) * (1 - s) + (img[i1, j0] * (1 - t) + img[i1, j1] * t) * s


def rgb(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], F) / 255


def ramp(t, *stops):
    """Colour between (place, hex) stops."""
    t = np.asarray(t, F)
    return np.stack([np.interp(t, [s[0] for s in stops], [rgb(s[1])[k] for s in stops]) for k in range(3)], -1).astype(F)


def over(base, colour, mask):
    m = np.clip(mask, 0, 1)[..., None]
    return base * (1 - m) + (rgb(colour) if isinstance(colour, int) else colour) * m


def soft(a, r):
    """Box blur, three times, wrapping."""
    r = int(r)
    if r < 1:
        return a
    for _ in range(3):
        for ax in (0, 1):
            a = sum(np.roll(a, k, ax) for k in range(-r, r + 1)) / (2 * r + 1)
    return a


def fill(h, w, tris, fine=3):
    """Triangles in pixels, y down, as a mask with soft edges."""
    m = np.zeros((h * fine, w * fine), bool)
    for t in np.asarray(tris, F) * fine:
        lo, hi = np.floor(t.min(0)).astype(int), np.ceil(t.max(0)).astype(int) + 1
        x0, y0, x1, y1 = max(lo[0], 0), max(lo[1], 0), min(hi[0], w * fine), min(hi[1], h * fine)
        if x0 >= x1 or y0 >= y1:
            continue
        x, y = np.arange(x0, x1) + .5, (np.arange(y0, y1) + .5)[:, None]
        e = [(t[(k + 1) % 3][0] - t[k][0]) * (y - t[k][1]) - (t[(k + 1) % 3][1] - t[k][1]) * (x - t[k][0]) for k in range(3)]
        m[y0:y1, x0:x1] |= ((e[0] >= 0) & (e[1] >= 0) & (e[2] >= 0)) | ((e[0] <= 0) & (e[1] <= 0) & (e[2] <= 0))
    return m.reshape(h, fine, w, fine).mean((1, 3), dtype=F)


def poly(h, w, points, fine=3):
    """An outline that may be hollow, as a mask."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    return fill(h, w, [[points[i] for i in t] for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in points]])], fine)


def stroke(h, w, points, width, fine=3):
    p, out = np.asarray(points, F), []
    wide = np.broadcast_to(np.asarray(width, F), (len(p),))
    d = np.gradient(p, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(np.linalg.norm(d, axis=1), 1e-5)[:, None] * wide[:, None] / 2
    for i in range(len(p) - 1):
        a, b, c, e = p[i] + n[i], p[i] - n[i], p[i + 1] + n[i + 1], p[i + 1] - n[i + 1]
        out += [(a, b, c), (b, e, c)]
    return fill(h, w, out, fine)


FONTS = {}


def text(h, w, words, x, y, size, wide=1., bold=0., lean=0., turn=0., font='sign', gap=1., align='CENTER'):
    """Words with their middle at x, y (pixels, y down), capitals `size` high. Letters come from Overpass, which the game ships (OFL)."""
    if font not in FONTS:
        FONTS[font] = bpy.data.fonts.load(str(ROOT / 'node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2'))
    c = bpy.data.curves.new('t', 'FONT')
    c.body, c.font, c.size, c.align_x, c.offset, c.shear, c.space_character, c.resolution_u = words, FONTS[font], 1, align, bold, lean, gap, 5
    o = bpy.data.objects.new('t', c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    m.calc_loop_triangles()
    v = np.empty(len(m.vertices) * 3, F)
    m.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)[:, :2]
    t = np.empty(len(m.loop_triangles) * 3, np.int32)
    m.loop_triangles.foreach_get('vertices', t)
    # A capital of this face is half of its size.
    v = (v - (0, .25)) * (size * 2 * wide, -size * 2)
    a = math.radians(turn)
    v = v @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]], F) + (x, y)
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(c)
    return fill(h, w, v[t.reshape(-1, 3)])
