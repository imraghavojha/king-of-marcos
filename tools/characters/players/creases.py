"""Folds, from what cloth does and where: it piles up above a cuff and a shoe, breaks into Vs in the crook of an elbow and behind a knee, hangs
slack over a waistband and is dragged into rays by a raised arm. All of it is a height above the smooth garment that depends on nothing but
the place on the resting body, so whatever is sewn on moves along. Five states: always there, arms bent, left knee, right knee, aiming."""
import numpy as np

import base as B
from base import J

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
_g = np.random.default_rng(11); _k = unit(_g.normal(size=(24, 3))) * _g.uniform(0.7, 1.5, 24)[:, None]; _a = _g.uniform(0, 6.28, 24)


def noise(p, size, n):
    """A slow random number in about -1..1 over the body; n picks another one."""
    o = (n * 5) % 20; return sum(np.sin((p @ _k[(o + i) % 24]) * 6.28 / size + _a[(o + i) % 24]) for i in range(4)) / 2.2


def ridge(x):
    """Folds have round backs and narrow valleys. Zero on average, one from valley to back. x counts folds."""
    return np.abs(np.sin(np.pi * x)) ** 0.75 - 0.68


def some(p, size, n, share=0.5):
    """No fold runs all the way round: it begins and ends. share: how much of the cloth has any."""
    return smooth(0.15 - share, 0.55 - share, noise(p, size, n) * 0.5)


def limb(p, a, b):
    """Metres along a limb from a, and the angle round it: 0 in front, positive outwards."""
    d = unit(b - a); s = (p - a) @ d; q = p - a - s[:, None] * d; front = unit(np.array([0, 0, -1.0]) - d * (np.array([0, 0, -1.0]) @ d)); out = np.cross(d, front); out = out * np.sign(out[0] * (a[0] + b[0]) or 1); return s, np.arctan2(q @ out, q @ front), unit(q)


def heights(p, style):
    """(5, n) heights in metres and (n, 3) the way each point rises."""
    top, legs, trunk, wave, cuff, hem = (style.get(k, d) for k, d in (("top", 1.0), ("legs", 1.0), ("trunk", 1.0), ("wave", 1.0), ("cuff", 0.935), ("hem", 0.96))); h = np.zeros((5, len(p))); rise = unit(p * [1, 0, 1] - [0, 0, -0.012]); x = np.abs(p[:, 0])
    for S in "LR":
        mine = (p[:, 0] < 0) == (S == "L"); A, E, H = J["upperarm" + S], J["forearm" + S], J["hand" + S]; up, lo = np.linalg.norm(E - A), np.linalg.norm(H - E); s1, t1, r1 = limb(p, A, E); s2, t2, r2 = limb(p, E, H); fore = smooth(-0.02, 0.02, s2); s = np.where(s2 > 0, up + s2, s1); t = t1 * (1 - fore) + t2 * fore; arm = smooth(0.185, 0.235, x) * smooth(-0.06, 0.02, s1) * (p[:, 1] > 0.62) * mine
        rise = np.where((arm > 0.5)[:, None], unit(r1 * (1 - fore)[:, None] + r2 * fore[:, None]), rise); inner = smooth(-0.35, 0.5, np.cos(t)); end = lo * cuff; q = noise(p, 0.11, 1)
        stack = smooth(end - 0.15, end - 0.03, s2) * smooth(end - 0.005, end - 0.022, s2); h[0] += arm * top * 0.0038 * stack * ridge(s2 / (0.031 * wave) + 0.42 * np.sin(t + 0.8) + 0.5 * q) * some(p, 0.10, 2, 0.75)
        crook = np.exp(-(s2 / 0.055) ** 2); vee = ridge(s2 / (0.027 * wave) + 0.55 * np.abs(t) + 0.3 * q); h[0] += arm * top * 0.0034 * crook * (0.25 + 0.75 * inner) * vee; h[1] += arm * top * 0.0062 * crook * inner * vee - arm * top * 0.0016 * crook * (1 - inner)
        drag = smooth(0.02, 0.07, s1) * smooth(up - 0.02, up - 0.09, s1) * smooth(0.02, -0.02, s2); long = ridge(s1 / (0.062 * wave) + 1.15 * t / np.pi + 0.45 * q); h[0] += arm * top * 0.0030 * drag * long * some(p, 0.13, 3, 0.7); h[1] += arm * top * 0.0026 * drag * long
        low = smooth(0.03, 0.08, s2) * smooth(end - 0.02, end - 0.10, s2); h[1] += arm * top * 0.0030 * low * ridge(s2 / (0.040 * wave) - 0.9 * t / np.pi + 0.5 * q) * some(p, 0.10, 4, 0.7)
        # The raised arm: cloth bunches on the shoulder and is dragged out of the back and the side towards it.
        pit = A + np.array([-np.sign(A[0]) * 0.03, -0.085, 0.01]); v = p - pit; far = np.linalg.norm(v, axis=1); ang = np.arctan2(v[:, 1], -np.sign(A[0]) * v[:, 0]); body = mine * (x < 0.215) * smooth(0.075, 0.12, far) * np.exp(-np.maximum(far - 0.12, 0) / 0.10) * smooth(1.46, 1.41, p[:, 1]); rays = ridge(ang / (0.36 * wave) + 0.4 * noise(p, 0.2, 5)); behind = smooth(-0.02, 0.05, p[:, 2])
        h[4] += trunk * body * (0.35 + 0.65 * behind) * 0.0075 * rays; h[0] += trunk * body * (0.4 + 0.6 * behind) * 0.0026 * rays; bunch = arm * smooth(-0.05, 0.0, s1) * smooth(0.12, 0.05, s1) * smooth(0.3, -0.3, np.cos(t - np.pi / 2) * -1); h[4] += top * bunch * 0.0050 * ridge(s1 / (0.030 * wave) + 0.4 * q)
        # Legs.
        K, F = J["calf" + S], J["foot" + S]; T = J["thigh" + S]; leg = smooth(0.90, 0.84, p[:, 1]) * mine * (x < 0.32); y = p[:, 1]; axis = T + (K - T) * ((y - T[1]) / (K[1] - T[1]))[:, None]; below = y < K[1]; axis = np.where(below[:, None], K + (F - K) * ((y - K[1]) / (F[1] - K[1]))[:, None], axis); r = unit((p - axis) * [1, 0, 1]); a = np.arctan2(r[:, 0] * np.sign(A[0]), -r[:, 2]); rise = np.where((leg > 0.5)[:, None], r, rise); back = smooth(0.2, -0.5, np.cos(a)); d = y - K[1]
        knee = np.exp(-(d / 0.07) ** 2); vee = ridge(d / (0.033 * wave) + 0.5 * np.abs(np.sin(a)) + 0.35 * noise(p, 0.12, 6)); h[0] += leg * legs * 0.0036 * knee * back * vee; h[2 if S == "L" else 3] += leg * legs * (0.0085 * knee * back * vee + 0.0032 * np.exp(-((d - 0.09) / 0.06) ** 2) * (1 - back) * ridge(d / (0.05 * wave) + 0.8 * np.abs(a)))
        h[0] += leg * legs * 0.0050 * smooth(0.30, 0.15, y) * smooth(0.045, 0.075, y) * ridge(y / (0.036 * wave) + 0.5 * np.sin(a * 1.0 + 0.6) + 0.45 * noise(p, 0.14, 7)) * some(p, 0.12, 8, 0.8); h[0] += leg * legs * 0.0022 * smooth(0.56, 0.62, y) * ridge(y / (0.075 * wave) - 0.9 * a / np.pi + 0.5 * noise(p, 0.2, 9)) * some(p, 0.18, 10, 0.55); h[0] += leg * legs * 0.0024 * smooth(0.24, 0.32, y) * smooth(0.46, 0.40, y) * ridge(a / 0.95 + y * 5 + 0.4 * noise(p, 0.2, 11)) * some(p, 0.2, 12, 0.6)
    # Slack over the waistband, more behind and at the sides, and a few long folds down the back.
    y = p[:, 1]; a = np.arctan2(p[:, 0], -p[:, 2]); body = smooth(0.235, 0.20, x) * (y > hem); slack = body * smooth(hem + 0.020, hem + 0.045, y) * smooth(hem + 0.20, hem + 0.07, y) * (0.45 + 0.55 * smooth(0.6, -0.4, np.cos(a))); h[0] += trunk * 0.0046 * slack * ridge((y - hem) / (0.042 * wave) + 0.38 * np.sin(2 * a + 0.7) + 0.55 * noise(p, 0.16, 13)) * some(p, 0.16, 14, 0.75)
    h[0] += trunk * 0.0024 * body * smooth(hem + 0.10, hem + 0.20, y) * smooth(1.43, 1.36, y) * smooth(-0.02, 0.04, p[:, 2]) * ridge(p[:, 0] / (0.085 * wave) + 0.8 * noise(p, 0.3, 15) + (y - 1.2) * np.sign(p[:, 0]) * 2.2) * some(p, 0.22, 16, 0.65); return h, rise


def crease(p, n, style):
    """Folds for points p with normals n: the points and normals at rest, offsets and changes of normal for the four poses, and how deep in a
    valley each point lies, 0 to 1."""
    h, rise = heights(p, style); e = 0.0022; t1 = unit(np.cross(n, np.where((np.abs(n[:, 1]) < 0.8)[:, None], [0, 1.0, 0], [1.0, 0, 0]))); t2 = np.cross(n, t1); g1 = (heights(p + t1 * e, style)[0] - heights(p - t1 * e, style)[0]) / (2 * e); g2 = (heights(p + t2 * e, style)[0] - heights(p - t2 * e, style)[0]) / (2 * e)
    out = np.sign((n * rise).sum(1)); soft = np.clip(np.abs((n * rise).sum(1)) * 1.6, 0, 1); tilt = -(g1[:, :, None] * t1 + g2[:, :, None] * t2) * (out * soft)[None, :, None]; size = np.linalg.norm(tilt, axis=2, keepdims=True); tilt = tilt / np.maximum(1, size / 0.95); d = rise[None] * h[:, :, None]; return p + d[0], unit(n + tilt[0]), d[1:], tilt[1:], np.clip(-h[0] / 0.0026, 0, 1)
