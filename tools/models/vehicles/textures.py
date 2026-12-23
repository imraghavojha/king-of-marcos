"""Tiling weathering masks and glass cracks. blender -b --python textures.py"""
import os
import bpy
import numpy as np
out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/built/vehicles')); N = 1024; rng = np.random.default_rng(11)


def octave(f):  # periodic value noise with smooth interpolation
    g = rng.random((f, f)); t = np.arange(N) / N * f; i = t.astype(int); u = t - i; u = u * u * u * (u * (u * 6 - 15) + 10); j = (i + 1) % f
    a = g[np.ix_(i, i)] * (1 - u)[None] + g[np.ix_(i, j)] * u[None]; b = g[np.ix_(j, i)] * (1 - u)[None] + g[np.ix_(j, j)] * u[None]
    return a * (1 - u)[:, None] + b * u[:, None]


def norm(a, lo=1, hi=99):
    p, q = np.percentile(a, (lo, hi)); return np.clip((a - p) / (q - p), 0, 1)


def cells(n, r=1):  # periodic voronoi: distance to border, id
    p = rng.random((n, 2)); y, x = np.mgrid[0:N, 0:N] / N; d1 = np.full((N, N), 9.); d2 = d1.copy(); idx = np.zeros((N, N), int)
    for k, (a, b) in enumerate(p):
        dx = np.abs(x - a); dy = np.abs(y - b); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1); idx = np.where(m, k, idx)
    return d2 - d1, rng.random(n)[idx]


def save(name, r, g, b):
    im = bpy.data.images.new(name, N, N); a = np.dstack([r, g, b, np.ones((N, N))]).astype(np.float32); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.ravel())
    s = bpy.context.scene.render.image_settings; s.file_format = 'JPEG'; s.quality = 92; s.color_mode = 'RGB'; bpy.context.scene.view_settings.view_transform = 'Raw'
    im.save_render(f'{out}/{name}.jpg', scene=bpy.context.scene)


blot = norm(sum(octave(2 ** k * 4) / 2 ** (k * .8) for k in range(7)))
grain = norm(octave(256) + octave(512) * .8 + octave(128) * .5)
scr = np.zeros((N, N)); t = np.linspace(0, 1, 400)
for _ in range(420):
    x, y, a, L = rng.random(), rng.random(), rng.normal(0, .5) + (np.pi / 2 if rng.random() < .2 else 0), rng.exponential(.12) + .02
    X, Y = ((x + np.cos(a) * L * t + .02 * L * np.sin(t * 6)) * N).astype(int) % N, ((y + np.sin(a) * L * t) * N).astype(int) % N
    scr[Y, X] = np.maximum(scr[Y, X], rng.random() * np.sin(t * np.pi) ** .4)
scr = np.maximum(scr, .5 * np.roll(scr, 1, 0))
save('detail', blot, grain, np.clip(scr, 0, 1))
# cracks: spider web round the centre, and tempered-glass crumble
y, x = np.mgrid[0:N, 0:N] / N - .5; R = np.hypot(x, y); th = np.arctan2(y, x); web = np.zeros((N, N))
for k in range(26):
    a = -np.pi + (k + rng.random() * .8) / 26 * 2 * np.pi; w = .05 * np.sin(R * 30 + k * 2) * R + .06 * np.sin(R * 13 + k); d = np.abs(np.angle(np.exp(1j * (th - a - w)))) * R; L = rng.uniform(.18, .7)
    web = np.maximum(web, np.exp(-(d * N / 1.1) ** 2) * (R < L))
for k in range(9):
    r0 = .015 * 1.55 ** k; seg = np.floor((th + np.pi) / (2 * np.pi) * 26); jit = rng.random(27)[seg.astype(int)]; d = np.abs(R - r0 * (1 + .18 * jit) * (1 + .05 * np.sin(th * 26))); web = np.maximum(web, np.exp(-(d * N / 1.1) ** 2) * (jit > .15 + k * .06))
web = np.maximum(web, np.exp(-(R / .012) ** 2)); e, i = cells(900)
save('crack', np.clip(web, 0, 1), np.exp(-(e * N / 2.2) ** 2), i)
