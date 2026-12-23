"""Sculpts the campus bronzes and the tethered horses as blended volumes, the way clay is built up on an armature.

tools/heavy.sh tools/geo/.venv/bin/python tools/city/heroes/quad-kit/sculpt.py [stallions bobcat horse student] [--preview dir]
node --experimental-strip-types tools/city/heroes/quad-kit/reduce.ts     turns the raw surfaces into sculpted/*.bin

The Fighting Stallions follow the university's own photographs. Positions are written as pixels of the front view, so
they can be checked against it. In that view right is u, toward the viewer is v and up is w. That is a left-handed set, so
the finished group is turned over in v: in its file the viewer stands at -y.
"""

import math
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage
from skimage.measure import marching_cubes

HERE = Path(__file__).resolve().parent
RAW = Path("/tmp/king-of-marcos-sculpt")


def spline(points, steps):
    p = np.asarray(points, float)
    if len(p) < 3: return np.stack([p[0] + (p[-1] - p[0]) * t for t in np.linspace(0, 1, steps + 1)])
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for t in np.linspace(0, 1, steps, endpoint=False): out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-1]])


class Clay:
    """A distance field on a grid. Pieces are melted together, or cut away, with a soft edge."""

    def __init__(self, low, high, cell):
        self.low, self.cell = np.array(low, float), cell
        self.shape = tuple(int(math.ceil((h - l) / cell)) + 1 for l, h in zip(low, high)); self.field = np.full(self.shape, 0.6, np.float32)

    def window(self, low, high):
        a = np.clip(np.floor((np.asarray(low) - self.low) / self.cell).astype(int), 0, np.array(self.shape) - 1); b = np.clip(np.ceil((np.asarray(high) - self.low) / self.cell).astype(int) + 1, 1, self.shape)
        cut = tuple(slice(i, j) for i, j in zip(a, b)); axes = [self.low[k] + self.cell * np.arange(a[k], b[k], dtype=np.float32) for k in range(3)]
        return cut, np.stack(np.meshgrid(*axes, indexing="ij"), -1)

    def melt(self, cut, d, k, away=False):
        f = self.field[cut]
        if away: h = np.clip(0.5 - 0.5 * (f + d) / k, 0, 1); self.field[cut] = f * (1 - h) - d * h + k * h * (1 - h)
        else: h = np.clip(0.5 + 0.5 * (f - d) / k, 0, 1); self.field[cut] = f * (1 - h) + d * h - k * h * (1 - h)

    def limb(self, points, radii, k=0.06, flat=1.0, side=(0, 1, 0), away=False, grooves=None, steps=5):
        """A tapering tube through points. `flat` squeezes it along `side`. `grooves` = (count, depth, twist) combs it like hair."""
        path = spline([(*p, r) for p, r in zip(points, radii)], steps * (2 if max(radii) > 0.2 else 1)); r = np.maximum(path[:, 3], 0.003); q = path[:, :3]; pad = r.max() + k + 0.03
        cut, P = self.window(q.min(0) - pad, q.max(0) + pad)
        if not P.size: return
        side = np.asarray(side, float) / np.linalg.norm(side); squeeze = lambda v: v + np.multiply.outer(v @ side, side) * (1 / flat - 1)
        best = np.full(P.shape[:3], 9.0, np.float32); angle = np.zeros(P.shape[:3], np.float32) if grooves else None; done = 0.0
        for a, b, ra, rb in zip(q, q[1:], r, r[1:]):
            A, D = squeeze(P - a), squeeze(b - a); l = max(float(D @ D), 1e-9); t = np.clip((A @ D) / l, 0, 1); V = A - t[..., None] * D
            d = np.sqrt((V * V).sum(-1)) - (ra + (rb - ra) * t); near = d < best; best = np.where(near, d, best)
            if grooves:
                n = b - a; n = n / (np.linalg.norm(n) + 1e-9); e = np.cross(n, side); e /= np.linalg.norm(e) + 1e-9
                angle = np.where(near, np.arctan2(V @ side, V @ e) + (done + t * math.sqrt(l)) * grooves[2], angle)
            done += math.sqrt(l)
        d = best * min(1.0, flat ** 0.5)
        if grooves: d = d + grooves[1] * (0.5 + 0.5 * np.sin(angle * grooves[0]))
        self.melt(cut, d.astype(np.float32), k, away)

    def ball(self, at, r, k=0.06, away=False):
        r = np.broadcast_to(np.asarray(r, float), 3); at = np.asarray(at, float); cut, P = self.window(at - r - k - 0.03, at + r + k + 0.03)
        if not P.size: return
        n = np.sqrt((((P - at) / r) ** 2).sum(-1)); self.melt(cut, ((n - 1) * r.min()).astype(np.float32), k, away)

    def rough(self, seed, amount, size, where=None):
        """Tool marks and stone grain."""
        rng = np.random.default_rng(seed); n = ndimage.gaussian_filter(rng.standard_normal(self.shape).astype(np.float32), size / self.cell); n *= amount / (n.std() + 1e-9)
        if where is not None:
            axes = [self.low[k] + self.cell * np.arange(self.shape[k], dtype=np.float32) for k in range(3)]; n *= where(*np.meshgrid(*axes, indexing="ij", sparse=True))
        self.field += n

    def surface(self):
        v, f, _, _ = marching_cubes(self.field, 0.0); g = np.gradient(self.field); n = np.stack([ndimage.map_coordinates(c, v.T, order=1) for c in g], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        a, b, c = (v[f[:, i]] for i in range(3))
        if (np.cross(b - a, c - a) * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
        # Loose crumbs come from noise. Keep the pieces that are part of the figure.
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        m = coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v), len(v))); _, which = connected_components(m, False); big = np.bincount(which); f = f[big[which[f[:, 0]]] > 400]
        used, back = np.unique(f, return_inverse=True)
        return (v[used] * self.cell + self.low).astype("<f4"), n[used].astype("<f4"), back.reshape(-1, 3).astype("<u4")


# The Fighting Stallions, from the front view: 262 pixels to the metre, ground at pixel row 1705.
def P(x, y, v): return ((x - 590) / 262, v, (1705 - y) / 262)
def line(v, *pts): return [P(x, y, p[0] if p else v) for x, y, *p in pts]


def hoof(c, top, tip, r, feather=True, k=0.02):
    """Pastern, wedge-shaped hoof and the long hair of a heavy horse."""
    top, tip = np.array(top), np.array(tip); d = tip - top; l = np.linalg.norm(d); d /= l
    c.limb([top, top + d * l * 0.55], [r * 0.72, r * 0.8], 0.03); c.limb([top + d * l * 0.5, tip], [r * 0.95, r * 1.32], k, steps=2)
    if feather:
        for i in range(9):
            a = i * 2.4; o = np.array([math.cos(a), math.sin(a), 0]) * r * 0.75; s = top - d * r * 0.5 + o * 0.7; e = top + d * l * 0.62 + o * 1.5
            c.limb([s, (s + e) / 2 + o * 0.28, e], [r * 0.34, r * 0.26, 0.004], 0.018, steps=3)


def mane(c, crest, lift, length, count, v, spread=0.06, seed=0, curl=0.55):
    """Locks that stand off the crest like flames. `lift` turns the crest's own direction to the way the wind takes them."""
    path = spline(crest, 8); rng = np.random.default_rng(seed)
    for i in range(count):
        t = (i + 0.5) / count; at = path[int(t * (len(path) - 1))]; ahead = path[min(int(t * (len(path) - 1)) + 2, len(path) - 1)] - path[max(int(t * (len(path) - 1)) - 2, 0)]; ahead /= np.linalg.norm(ahead) + 1e-9
        a = lift + rng.uniform(-0.18, 0.18); out = np.array([ahead[0] * math.cos(a) - ahead[2] * math.sin(a), 0, ahead[0] * math.sin(a) + ahead[2] * math.cos(a)]); up = np.array([-out[2], 0, out[0]]) * (1 if curl > 0 else -1)
        l = length * rng.uniform(0.75, 1.15); y = np.array([0, rng.uniform(-spread, spread), 0]); s = at + y
        c.limb([s - out * 0.05, s + out * l * 0.35 + y * 0.6, s + out * l * 0.75 + up * l * abs(curl) * 0.22 + y, s + out * l * 0.95 + up * l * abs(curl) * 0.62 + y * 1.3], [0.075, 0.088, 0.046, 0.003], 0.020, 0.34, grooves=(8, 0.010, 2.0), steps=7)


def hair(c, runs, r=0.06, seed=0, strands=5, spread=0.05):
    """A tail: several combed strands along each line."""
    rng = np.random.default_rng(seed)
    for run in runs:
        run = np.array(run)
        for j in range(strands):
            o = rng.normal(0, spread, 3); w = np.linspace(0.15, 1.6, len(run))[:, None]; e = rng.uniform(0.82, 1.0); q = run + o * w; q[-1] = q[-2] + (q[-1] - q[-2]) * e
            c.limb(q, np.linspace(r * 1.05, r * 0.18, len(run)) * (1 + 0.35 * np.sin(np.linspace(0, math.pi, len(run)))), 0.022, 0.7, (0.3, 1, 0.2), grooves=(8, 0.010, 1.6), steps=6)


def stallions():
    c = Clay((-2.35, -1.55, -0.04), (2.95, 1.45, 5.56), 0.019)
    side = (0, 1, 0); A, B = 0.24, -0.27
    # Rock first, so that everything stands on it.
    for at, r in (((-0.72, 0, 0.12), (1.38, 1.26, 0.86)), ((0.5, 0, 0.12), (1.5, 1.26, 0.80)), ((1.38, -0.18, 0.15), (0.80, 1.05, 0.62)), ((-1.45, 0.1, 0.1), (0.66, 0.9, 0.62))): c.ball(at, r, 0.22)
    for at, r in ((P(195, 1492, 0.42), 0.37), (P(300, 1512, 0.60), 0.19), ((-1.68, -0.18, 0.66), 0.40), (P(850, 1432, -0.62), 0.41), (P(720, 1452, -0.50), 0.30)): c.ball(at, r, 0.05)
    c.rough(3, 0.020, 0.20, lambda u, v, w: np.clip((1.02 - w) * 6, 0, 1)); c.rough(4, 0.0045, 0.05, lambda u, v, w: np.clip((1.02 - w) * 6, 0, 1)); c.rough(5, 0.0025, 0.022)

    # --- The ridden horse, left.
    c.limb(line(A, (335, 1020), (415, 942), (495, 885), (565, 820), (632, 752), (688, 728)), [0.49, 0.43, 0.50, 0.51, 0.46, 0.32], 0.10, 0.84, side)
    c.limb(line(A, (585, 700), (632, 612), (694, 556), (762, 532), (815, 534)), [0.45, 0.375, 0.305, 0.25, 0.20], 0.12, 0.60, side)
    c.limb(line(A, (520, 640), (560, 565), (622, 505), (700, 475), (775, 478), (832, 503)), [0.13, 0.10, 0.09, 0.085, 0.08, 0.07], 0.10, 0.7, side)
    head(c, line(0.26, (830, 526), (862, 566, 0.29), (878, 612, 0.32), (889, 645, 0.34), (893, 660, 0.35)), jowl=P(818, 585, 0.27), jaw=line(0.29, (826, 606), (858, 648, 0.31), (872, 668, 0.33)), out=1)
    for s in (-1, 1): c.limb([P(812, 516, A + 0.10 * s), P(792, 508, A + 0.17 * s), P(770, 507, A + 0.20 * s)], [0.045, 0.048, 0.008], 0.02, 0.6, side)
    mane(c, line(A, (548, 588), (585, 528), (640, 490), (705, 472), (775, 478), (835, 505)), math.pi - 0.62, 0.62, 9, A, seed=2)
    for i, (x, y) in enumerate(((566, 590), (590, 545), (630, 512))): c.limb([P(x, y, A + 0.12), P(x - 6, y + 28, A + 0.24), P(x - 14, y + 62, A + 0.27)], [0.05, 0.045, 0.006], 0.02, 0.5, side, grooves=(6, 0.007, 2.0))
    foreleg = lambda pts, tip, k=0.055: (c.limb(pts, [0.27, 0.185, 0.125, 0.10, 0.063, 0.074], k, 0.86, side), hoof(c, pts[-1], tip, 0.074))
    foreleg([P(655, 772, 0.42), P(732, 792, 0.52), P(795, 752, 0.55), P(850, 716, 0.55), P(880, 752, 0.52), P(903, 786, 0.50)], P(948, 834, 0.47)); foreleg([P(655, 780, 0.02), P(735, 800, -0.10), P(800, 735, -0.42), P(850, 700, -0.70), P(882, 740, -0.80), P(905, 780, -0.82)], P(945, 830, -0.80))
    c.ball(P(700, 800, 0.55), (0.20, 0.10, 0.15), 0.07); c.ball(P(622, 712, 0.56), (0.17, 0.09, 0.24), 0.09)
    hind = lambda pts, tip: (c.limb(pts, [0.36, 0.275, 0.175, 0.125, 0.088, 0.066, 0.080], 0.06, 0.82, side), hoof(c, pts[-1], tip, 0.080))
    hind([P(345, 1032, 0.40), P(432, 1080, 0.49), P(502, 1122, 0.52), P(432, 1196, 0.50), P(352, 1268, 0.48), P(368, 1338, 0.47), P(392, 1402, 0.47)], P(452, 1452, 0.49)); c.limb([P(352, 1262, 0.48), P(332, 1252, 0.48)], [0.07, 0.045], 0.04)
    hind([P(318, 1048, 0.05), P(330, 1128, -0.06), P(345, 1172, -0.10), P(275, 1238, -0.13), P(203, 1302, -0.15), P(170, 1356, -0.16), P(150, 1398, -0.17)], P(138, 1440, -0.14)); c.limb([P(203, 1296, -0.15), P(184, 1284, -0.15)], [0.07, 0.045], 0.04)
    c.ball(P(398, 1055, 0.60), (0.24, 0.09, 0.17), 0.08); c.ball(P(330, 975, 0.44), (0.24, 0.16, 0.17), 0.10)
    hair(c, [line(0.22, (262, 1032), (222, 985), (165, 958), (112, 975), (103, 1030), (150, 1086), (152, 1140), (108, 1172)), line(0.26, (262, 1034), (230, 992), (180, 980), (138, 1005), (150, 1060), (180, 1110), (160, 1160), (128, 1200)), line(0.18, (262, 1032), (215, 975), (150, 950), (96, 985), (98, 1045), (120, 1110), (96, 1150), (62, 1158))], 0.062, 11)

    # --- The other horse, right, head thrown back over the first one's neck. The photograph looks up from the ground, so the
    # head, which is further away, stands higher than its pixels say.
    c.limb(line(B, (1005, 1042), (935, 985), (862, 926), (790, 852), (742, 806), (708, 798)), [0.475, 0.425, 0.465, 0.47, 0.43, 0.30], 0.10, 0.84, side)
    c.limb(line(B, (795, 775), (840, 670), (874, 572), (890, 480), (880, 408)), [0.44, 0.36, 0.295, 0.24, 0.19], 0.12, 0.60, side)
    c.limb(line(B, (892, 730), (926, 640), (940, 550), (930, 462), (900, 392)), [0.12, 0.09, 0.085, 0.08, 0.07], 0.10, 0.7, side)
    head(c, line(-0.22, (880, 400), (842, 386, -0.18), (795, 356, -0.13), (752, 322, -0.09), (728, 304, -0.07)), jowl=P(836, 430, -0.20), jaw=line(-0.15, (812, 432), (748, 394, -0.11), (705, 370, -0.08)), out=1, open_=True)
    for s in (-1, 1): c.limb([P(890, 390, B + 0.10 * s), P(906, 380, B + 0.17 * s), P(924, 378, B + 0.20 * s)], [0.045, 0.048, 0.008], 0.02, 0.6, side)
    mane(c, line(B, (896, 390), (930, 462), (942, 550), (930, 638), (902, 712)), 1.02, 0.56, 10, B, seed=5, curl=0.5)
    foreleg([P(745, 850, 0.00), P(690, 900, 0.02), P(660, 965, 0.04), P(640, 1022, 0.06), P(604, 1062, 0.07), P(574, 1090, 0.07)], P(538, 1132, 0.06)); foreleg([P(742, 820, -0.50), P(676, 832, -0.62), P(622, 785, -0.68), P(575, 742, -0.70), P(545, 788, -0.72), P(525, 826, -0.72)], P(492, 872, -0.70))
    hind([P(985, 1036, -0.08), P(918, 1034, 0.06), P(862, 1048, 0.12), P(868, 1128, 0.13), P(893, 1206, 0.13), P(838, 1200, 0.14), P(786, 1190, 0.14)], P(728, 1240, 0.14)); c.limb([P(893, 1206, 0.13), P(918, 1216, 0.13)], [0.07, 0.045], 0.04)
    hind([P(1012, 1058, -0.46), P(1032, 1118, -0.54), P(1004, 1162, -0.54), P(1062, 1240, -0.54), P(1118, 1318, -0.53), P(1118, 1396, -0.52), P(1106, 1462, -0.51)], P(1058, 1508, -0.47)); c.limb([P(1118, 1312, -0.53), P(1138, 1302, -0.53)], [0.07, 0.045], 0.04)
    c.ball(P(935, 1015, 0.08), (0.24, 0.09, 0.16), 0.08); c.ball(P(1020, 975, -0.08), (0.24, 0.16, 0.17), 0.10); c.ball(P(812, 742, 0.05), (0.18, 0.09, 0.24), 0.09)
    hair(c, [line(B, (1090, 1076), (1140, 1088), (1192, 1052), (1212, 975), (1202, 868)), line(B, (1090, 1078), (1150, 1096), (1218, 1078), (1262, 1020), (1300, 942)), line(B, (1090, 1074), (1136, 1072), (1160, 1012), (1120, 945), (1062, 920))], 0.062, 12, strands=4)

    # Folds where the skin gathers.
    for pts, r in ((line(0.62, (385, 985), (452, 1042), (497, 1096)), 0.030), (line(0.62, (605, 690), (590, 762), (640, 842)), 0.026), (line(0.60, (455, 872), (510, 960), (560, 1000)), 0.022), (line(0.13, (905, 965), (872, 1004), (858, 1020)), 0.028), (line(0.13, (830, 720), (852, 800), (820, 868)), 0.024), (line(0.52, (655, 655), (700, 668), (735, 700)), 0.022), (line(0.50, (640, 640), (690, 640), (730, 665)), 0.016), (line(0.62, (668, 742), (702, 800), (742, 822)), 0.018), (line(0.60, (735, 768), (782, 746), (828, 722)), 0.012), (line(0.60, (430, 1060), (452, 1108), (446, 1160)), 0.020), (line(0.62, (302, 1040), (352, 1100), (420, 1128)), 0.018), (line(0.60, (470, 1150), (420, 1205), (372, 1245)), 0.012), (line(0.60, (548, 905), (570, 950), (560, 985)), 0.014), (line(0.60, (520, 925), (540, 972), (528, 1005)), 0.014), (line(0.13, (985, 1080), (940, 1096), (890, 1092)), 0.018), (line(0.20, (850, 1090), (866, 1140), (884, 1180)), 0.011), (line(0.14, (930, 1000), (980, 1010), (1030, 1050)), 0.018), (line(0.12, (878, 905), (850, 940), (830, 985)), 0.014), (line(0.12, (905, 925), (884, 960), (872, 990)), 0.012)): c.limb(pts, [r * 0.4, r, r * 0.4], 0.05, away=True)

    # --- The rider, seated on the loins, one hand in the mane and the other braced behind him.
    man(c, pelvis=P(322, 838, 0.26), waist=P(310, 778, 0.27), ribs=P(326, 716, 0.28), neck=P(380, 640, 0.30), head_=P(400, 578, 0.31), wide=side,
        arms=[[P(410, 696, 0.44), P(496, 674, 0.44), P(556, 588, 0.38)], [P(340, 672, 0.10), P(286, 772, -0.02), P(258, 912, 0.02)]],
        legs=[[P(342, 852, 0.44), P(455, 838, 0.62), P(545, 824, 0.70), P(496, 880, 0.72), P(434, 928, 0.70), P(486, 984, 0.73)], [P(342, 852, 0.08), P(455, 838, -0.12), P(540, 826, -0.20), P(496, 880, -0.24), P(434, 928, -0.22), P(486, 984, -0.24)]])
    for i in range(4): c.limb([P(548 + i * 6, 578 + i * 5, 0.42), P(566 + i * 5, 568 + i * 6, 0.36)], [0.022, 0.018], 0.012)
    # --- The thrown rider, on his back behind them, an arm across his brow.
    man(c, pelvis=P(752, 1440, -0.86), waist=P(700, 1428, -0.82), ribs=P(636, 1412, -0.78), neck=P(560, 1392, -0.74), head_=P(512, 1376, -0.72), wide=(0.1, 0.8, 0.3),
        arms=[[P(588, 1392, -0.60), P(546, 1322, -0.56), P(496, 1352, -0.60)], [P(592, 1420, -0.98), P(650, 1450, -1.12), P(735, 1470, -1.10)]],
        legs=[[P(768, 1440, -0.76), P(855, 1392, -0.74), P(930, 1402, -0.72), P(985, 1460, -0.74), P(1030, 1500, -0.76), P(1052, 1490, -0.78)], [P(768, 1448, -0.96), P(860, 1462, -1.04), P(945, 1478, -1.08), P(1010, 1500, -1.08), P(1075, 1525, -1.06), P(1098, 1510, -1.06)]])
    # Oak sprig that carries the raised leg.
    c.limb(line(0.13, (812, 1480), (828, 1400), (820, 1310), (838, 1222)), [0.045, 0.036, 0.030, 0.026], 0.03)
    for i, (x, y, dx, dy) in enumerate(((820, 1440, -52, -18), (828, 1415, 40, -30), (824, 1372, -48, -34), (826, 1345, 50, -26), (822, 1312, -44, -30), (826, 1282, 48, -30), (832, 1256, -30, -34), (836, 1244, 44, -18))):
        a, b = np.array(P(x, y, 0.13)), np.array(P(x + dx, y + dy, 0.17 + 0.03 * (i % 2))); d = b - a; n = np.array([-d[2], 0, d[0]]); c.limb([a, (a + b) / 2, b], [0.012, 0.055, 0.02], 0.012, 0.32, side)
        for t in (0.35, 0.6, 0.82):
            for s in (-1, 1): c.limb([a + d * t, a + d * (t + 0.12) + n * s * 0.30 * (1 - t * 0.5)], [0.026, 0.020], 0.012, 0.36, side, steps=2)
    v, n, f = c.surface(); v[:, 1] *= -1; n[:, 1] *= -1
    return v, n, f[:, ::-1]


def head(c, line_, jowl, jaw, out=1, open_=False):
    """A stallion's head from poll to lips, with eye, brow, cheek and nostril."""
    side = (0, 1, 0); q = [np.array(p) for p in line_]
    c.limb(q, [0.165, 0.170, 0.125, 0.100, 0.070], 0.05, 0.72, side); c.ball(jowl, (0.155, 0.10, 0.155), 0.05); c.limb(jaw, [0.085, 0.066, 0.048], 0.03 if open_ else 0.045, 0.8, side)
    d = q[3] - q[1]; d /= np.linalg.norm(d); n = np.array([-d[2], 0, d[0]]); n = n if np.dot(n, q[1] - np.array(jowl)) > 0 else -n
    for s in (-1, 1):
        y = np.array([0, s, 0]); eye = q[1] + n * 0.062 - d * 0.02 + y * 0.108
        c.ball(eye + y * 0.012, 0.040, 0.025, True); c.ball(eye - y * 0.006, 0.034, 0.006); c.limb([eye + n * 0.036 - d * 0.045, eye + n * 0.045, eye + n * 0.030 + d * 0.05], [0.014, 0.022, 0.012], 0.016)
        c.limb([q[1] + d * 0.05 - n * 0.02 + y * 0.115, q[2] - n * 0.01 + y * 0.088, q[3] + y * 0.055], [0.022, 0.018, 0.010], 0.03)  # cheek bone
        nose = q[3] + (q[4] - q[3]) * 0.35 + n * 0.025 + y * 0.070; c.ball(nose, 0.042, 0.03); c.ball(nose + y * 0.026 + d * 0.012, (0.026, 0.018, 0.020), 0.012, True)
    if open_: c.limb([q[4] - n * 0.055 - d * 0.02, q[3] - n * 0.085, q[2] - n * 0.11], [0.034, 0.030, 0.012], 0.02, away=True)


def man(c, pelvis, waist, ribs, neck, head_, wide, arms, legs, scale=1.42):
    """A strong nude figure, seen mostly from the back."""
    s = scale; side = wide; a = [np.array(p) for p in (pelvis, waist, ribs, neck, head_)]
    c.limb(a[:4], [0.125 * s, 0.092 * s, 0.122 * s, 0.062 * s], 0.045, 1.28, side); c.limb([a[3], a[4]], [0.046 * s, 0.050 * s], 0.03)
    c.ball(a[4], (0.072 * s, 0.066 * s, 0.084 * s), 0.02); rng = np.random.default_rng(8)
    for i in range(46):  # curls
        z = 1 - 2 * (i + 0.5) / 46; r = math.sqrt(1 - z * z); t = i * 2.4; o = np.array([r * math.cos(t), r * math.sin(t), z]); back = a[3] - a[4]
        if np.dot(o, back) / np.linalg.norm(back) < 0.55: c.ball(a[4] + o * np.array([0.072, 0.066, 0.084]) * s * 0.97, 0.019 * s * rng.uniform(0.7, 1.2), 0.010)
    for shoulder, elbow, hand in arms:
        S, E, H = (np.array(p) for p in (shoulder, elbow, hand)); c.limb([a[2] + (S - a[2]) * 0.45, S], [0.085 * s, 0.062 * s], 0.05); c.limb([S, S + (E - S) * 0.45, E, E + (H - E) * 0.35, H], [0.060 * s, 0.052 * s, 0.036 * s, 0.042 * s, 0.026 * s], 0.03); c.ball(H, 0.036 * s, 0.02)
    for hip, thigh, knee, calf, ankle, toe in legs:
        q = [np.array(p) for p in (hip, thigh, knee, calf, ankle, toe)]; c.limb(q[:5], [0.108 * s, 0.092 * s, 0.056 * s, 0.056 * s, 0.031 * s], 0.035); c.limb([q[4] - (q[5] - q[4]) * 0.18, q[4] + (q[5] - q[4]) * 0.5, q[5]], [0.036 * s, 0.032 * s, 0.018 * s], 0.02, 0.85)
    spine = [a[0] + (a[1] - a[0]) * 0.2, a[1], a[2], a[2] + (a[3] - a[2]) * 0.7]; back = np.cross(a[2] - a[0], np.asarray(side, float)); back /= np.linalg.norm(back); front = np.mean([np.array(l[2]) for l in legs], 0) - a[0]
    if np.dot(back, front) > 0: back = -back
    c.limb([p + back * r * s for p, r in zip(spine, (0.122, 0.092, 0.120, 0.085))], [0.008, 0.014, 0.014, 0.008], 0.03, away=True)


def bobcat():
    """Low and stepping forward, head turned to its left, mouth open. From the photograph beside the History building."""
    c = Clay((-1.75, -0.62, -0.03), (1.62, 0.98, 1.42), 0.0105); side = (0, 1, 0)
    c.ball((0.55, 0.02, -0.02), (0.78, 0.42, 0.16), 0.05); c.ball((-0.35, 0.02, -0.04), (0.60, 0.40, 0.13), 0.05); c.rough(2, 0.010, 0.05, lambda u, v, w: np.clip((0.17 - w) * 14, 0, 1))
    c.limb([(-0.92, 0, 0.80), (-0.66, 0, 0.86), (-0.28, 0, 0.84), (0.12, 0, 0.80), (0.46, 0, 0.84), (0.66, 0.02, 0.88)], [0.17, 0.285, 0.27, 0.265, 0.285, 0.21], 0.07, 0.80, side)
    c.limb([(-0.96, 0, 0.84), (-1.18, 0.02, 0.70), (-1.40, 0.02, 0.66), (-1.60, 0.01, 0.76)], [0.095, 0.080, 0.078, 0.070], 0.04, grooves=(9, 0.006, 1.2))
    c.limb([(0.58, 0.02, 0.92), (0.80, 0.10, 0.98), (0.94, 0.20, 1.02)], [0.22, 0.21, 0.20], 0.07)
    H = np.array([1.00, 0.26, 1.05]); f = np.array([0.52, 0.80, -0.12]); f /= np.linalg.norm(f); l = np.cross((0, 0, 1), f); l /= np.linalg.norm(l); u = np.cross(f, l); at = lambda a, b, d: H + f * a + l * b + u * d
    c.ball(H, (0.215, 0.205, 0.195), 0.05); c.limb([at(0.08, 0, 0.0), at(0.20, 0, -0.02), at(0.275, 0, -0.035)], [0.135, 0.105, 0.065], 0.05)
    for s in (-1, 1):
        c.ball(at(0.225, 0.052 * s, -0.045), 0.068, 0.03); c.limb([at(0.02, 0.115 * s, 0.13), at(0.00, 0.155 * s, 0.23), at(-0.02, 0.180 * s, 0.35)], [0.085, 0.055, 0.006], 0.03, 0.5, tuple(f)); c.limb([at(0.055, 0.125 * s, 0.14), at(0.03, 0.155 * s, 0.25)], [0.035, 0.010], 0.02, away=True)
        eye = at(0.168, 0.086 * s, 0.052); c.ball(eye + f * 0.018, 0.034, 0.020, True); c.ball(eye, 0.026, 0.005); c.limb([at(0.205, 0.035 * s, 0.075), at(0.185, 0.090 * s, 0.098), at(0.120, 0.140 * s, 0.085)], [0.016, 0.022, 0.012], 0.02)
        for i in range(8):  # ruff
            t = i / 7; b = at(0.02 - 0.05 * t, (0.165 + 0.03 * math.sin(3 * t)) * s, 0.07 - 0.20 * t); c.limb([b, b + l * 0.05 * s - u * 0.08 - f * 0.02, b + l * 0.06 * s - u * (0.19 + 0.05 * (i % 3)) - f * 0.03], [0.055, 0.045, 0.004], 0.022, grooves=(7, 0.006, 1.0))
        c.limb([at(0.250, 0.036 * s, -0.095), at(0.262, 0.034 * s, -0.150)], [0.014, 0.002], 0.006)
    c.limb([at(0.285, 0, 0.012), at(0.300, 0, -0.012)], [0.034, 0.018], 0.015); c.limb([at(0.10, 0, -0.185), at(0.185, 0, -0.215), at(0.225, 0, -0.215)], [0.085, 0.062, 0.045], 0.03); c.limb([at(0.29, 0, -0.140), at(0.17, 0, -0.150), at(0.07, 0, -0.12)], [0.060, 0.058, 0.03], 0.02, 0.9, tuple(u), away=True)
    paw = lambda p, d: ([c.ball(np.array(p) + np.array([0.055 * d[0] - 0.0 + 0.045 * math.cos(a) * 0.4, (i - 1.5) * 0.042, -0.012]), (0.052, 0.026, 0.034), 0.012) for i, a in enumerate((-0.6, -0.2, 0.2, 0.6))], c.ball(p, (0.080, 0.080, 0.050), 0.03))
    for pts, toe in (([(0.50, -0.17, 0.80), (0.66, -0.20, 0.56), (0.86, -0.19, 0.32), (1.02, -0.17, 0.20)], (1.08, -0.17, 0.145)), ([(0.48, 0.19, 0.80), (0.50, 0.22, 0.52), (0.60, 0.22, 0.28), (0.70, 0.21, 0.18)], (0.77, 0.21, 0.135))): c.limb(pts, [0.185, 0.125, 0.092, 0.075], 0.05); paw(toe, (1,))
    for pts, toe in (([(-0.72, -0.17, 0.80), (-0.52, -0.21, 0.50), (-0.72, -0.20, 0.26), (-0.44, -0.19, 0.12)], (-0.28, -0.19, 0.100)), ([(-0.68, 0.18, 0.78), (-0.34, 0.21, 0.50), (-0.44, 0.20, 0.28), (-0.10, 0.19, 0.15)], (0.06, 0.19, 0.130))): c.limb(pts, [0.25, 0.155, 0.072, 0.066], 0.05); paw(toe, (1,))
    rng = np.random.default_rng(6)  # fur: thousands of short strokes would be noise, so comb it with stretched grain
    grain = ndimage.gaussian_filter(rng.standard_normal(c.shape).astype(np.float32), (3.4, 1.0, 1.0)); c.field += grain * 0.0042 / grain.std()
    v, n, f = c.surface(); v[:, 1] *= -1; n[:, 1] *= -1  # he looks to his right
    return v, n, f[:, ::-1]


def horse():
    """A tired riding horse at a tether, 1.62 at the withers, one hind hoof resting."""
    c = Clay((-1.45, -0.46, -0.02), (1.65, 0.46, 2.18), 0.0135); side = (0, 1, 0)
    c.limb([(-0.82, 0, 1.30), (-0.62, 0, 1.28), (-0.28, 0, 1.20), (0.08, 0, 1.15), (0.42, 0, 1.18), (0.62, 0, 1.20)], [0.22, 0.300, 0.300, 0.335, 0.325, 0.23], 0.07, 0.82, side); c.limb([(0.28, 0, 1.48), (0.42, 0, 1.50), (0.60, 0, 1.42)], [0.07, 0.085, 0.07], 0.08, 0.7, side)
    c.limb([(0.52, 0, 1.30), (0.76, 0, 1.46), (0.96, 0, 1.60), (1.08, 0, 1.69)], [0.275, 0.215, 0.165, 0.135], 0.08, 0.60, side)
    q = [np.array(p) for p in ((1.10, 0, 1.74), (1.21, 0, 1.64), (1.32, 0, 1.45), (1.38, 0, 1.31), (1.40, 0, 1.25))]; c.limb(q, [0.115, 0.118, 0.090, 0.072, 0.052], 0.035, 0.72, side); c.ball((1.12, 0, 1.60), (0.105, 0.070, 0.115), 0.035); c.limb([(1.17, 0, 1.52), (1.28, 0, 1.36), (1.35, 0, 1.25)], [0.055, 0.046, 0.034], 0.03, 0.8, side)
    for s in (-1, 1):
        c.limb([(1.06, 0.055 * s, 1.83), (1.05, 0.080 * s, 1.92), (1.07, 0.085 * s, 1.985)], [0.032, 0.034, 0.005], 0.014, 0.6, (1, 0, 0)); e = np.array([1.235, 0.078 * s, 1.685]); c.ball(e + (0, 0.010 * s, 0), 0.026, 0.016, True); c.ball(e - (0, 0.004 * s, 0), 0.022, 0.004); c.ball((1.40, 0.045 * s, 1.315), 0.026, 0.018); c.ball((1.415, 0.062 * s, 1.315), (0.014, 0.012, 0.018), 0.008, True)
        c.limb([(0.48, 0.10 * s, 1.36), (0.50, 0.165 * s, 1.12), (0.47, 0.165 * s, 0.94), (0.50, 0.150 * s, 0.74), (0.50, 0.145 * s, 0.56), (0.49, 0.145 * s, 0.34), (0.50, 0.145 * s, 0.175)], [0.16, 0.165, 0.115, 0.078, 0.062, 0.036, 0.046], 0.05); hoof(c, (0.50, 0.145 * s, 0.17), (0.555, 0.145 * s, 0.012), 0.044, False, 0.012)
        rest = 0.10 if s > 0 else 0.0
        c.limb([(-0.68, 0.10 * s, 1.36), (-0.70, 0.160 * s, 1.14), (-0.56, 0.175 * s, 0.94), (-0.72 + rest, 0.165 * s, 0.74), (-0.88 + rest, 0.155 * s, 0.56), (-0.84 + rest * 1.4, 0.150 * s, 0.36), (-0.82 + rest * 1.6, 0.150 * s, 0.18 + rest * 0.2)], [0.19, 0.22, 0.145, 0.088, 0.062, 0.040, 0.047], 0.05); c.limb([(-0.88 + rest, 0.155 * s, 0.57), (-0.93 + rest, 0.155 * s, 0.62)], [0.045, 0.028], 0.03); hoof(c, (-0.82 + rest * 1.6, 0.150 * s, 0.175 + rest * 0.2), (-0.76 + rest * 1.9, 0.150 * s, 0.012), 0.045, False, 0.012)
    body = c.surface()
    m = Clay((-1.45, -0.30, 0.25), (1.35, 0.30, 2.02), 0.0135)
    for i in range(15):
        t = i / 14; a = np.array([1.10 - 0.62 * t, 0.0, 1.84 - 0.33 * t + 0.05 * math.sin(3 * t)]); m.limb([a, a + (-0.02, 0.10, -0.02), a + (-0.05, 0.145, -0.16), a + (-0.05, 0.135, -0.30 - 0.05 * (i % 3))], [0.040, 0.040, 0.034, 0.004], 0.018, 0.6, (0, 1, 0), grooves=(6, 0.006, 1.5))
    for i in range(4): m.limb([(1.10, (i - 1.5) * 0.02, 1.86), (1.18, (i - 1.5) * 0.03, 1.80), (1.235, (i - 1.5) * 0.04, 1.66 - 0.03 * (i % 2))], [0.03, 0.028, 0.004], 0.015)
    rng = np.random.default_rng(3)
    for i in range(11): o = rng.normal(0, 0.035, 2); m.limb([(-0.98, 0, 1.40), (-1.10, o[1] * 0.5, 1.30), (-1.15 + o[0], o[1], 1.02), (-1.13 + o[0] * 1.4, o[1] * 1.4, 0.72), (-1.10 + o[0] * 1.6, o[1] * 1.6, 0.42 + 0.08 * rng.random())], [0.045, 0.050, 0.046, 0.036, 0.005], 0.02, grooves=(6, 0.006, 1.2))
    return {"horse": body, "mane": m.surface()}


def student():
    """The young man of 1927 in a suit, stepping forward with books under his arm. The face is invented."""
    c = Clay((-0.42, -0.46, -0.05), (0.62, 0.46, 2.06), 0.0085); side = (0, 1, 0); up = lambda z: c.low[2] + c.cell * np.arange(c.shape[2], dtype=np.float32)[None, None, :] - z
    # The jacket: square shoulders, a waist, skirts that hang clear of the trousers and end in a hem.
    c.limb([(0.0, 0, 0.70), (0.0, 0, 0.92), (0.005, 0, 1.12), (0.02, 0, 1.32), (0.01, 0, 1.45)], [0.132, 0.128, 0.114, 0.132, 0.095], 0.03, 1.34, side); c.limb([(0.0, -0.150, 1.462), (0.005, 0, 1.50), (0.0, 0.150, 1.462)], [0.062, 0.070, 0.062], 0.05)
    c.limb([(0.150, 0.012, 1.17), (0.142, 0.018, 0.98), (0.150, 0.040, 0.76)], [0.004, 0.007, 0.014], 0.010, away=True); c.limb([(-0.128, 0, 0.98), (-0.140, 0, 0.74)], [0.004, 0.010], 0.010, away=True)
    c.limb([(0.150, 0, 1.47), (0.165, 0, 1.34), (0.152, 0, 1.20)], [0.036, 0.022, 0.004], 0.012, 1.4, side, away=True)
    c.field = np.maximum(c.field, -up(0.775))  # the hem
    for s in (-1, 1):
        c.limb([(0.075, 0.075 * s, 1.515), (0.148, 0.062 * s, 1.38), (0.146, 0.016 * s, 1.19)], [0.016, 0.026, 0.010], 0.008, 0.42, (1, 0, 0)); c.limb([(0.112, 0.085 * s, 0.94), (0.088, 0.145 * s, 0.945)], [0.014, 0.014], 0.006, 0.5, (1, 0, 0))
    for z in (1.16, 1.06): c.ball((0.146, -0.018, z), 0.009, 0.003)
    c.limb([(0.118, 0, 1.50), (0.128, 0, 1.40), (0.130, 0, 1.24)], [0.034, 0.040, 0.030], 0.01, 1.2, side); c.ball((0.146, 0, 1.488), 0.016, 0.006); c.limb([(0.158, 0, 1.46), (0.166, 0, 1.36), (0.152, 0, 1.22)], [0.009, 0.018, 0.014], 0.006, 0.6, (1, 0, 0))
    # Trousers with a crease and one break above the shoe.
    for s, dx in ((-1, 0.17), (1, -0.11)):
        at = lambda z, o=0.0: (dx * (1 - z / 0.95) + o, 0.082 * s + 0.012 * s * (1 - z), z)
        c.limb([at(0.92), at(0.55), at(0.12)], [0.092, 0.076, 0.070], 0.025, 1.0); c.limb([at(0.72, 0.082), at(0.42, 0.076), at(0.14, 0.070)], [0.007, 0.009, 0.009], 0.014)
        for z, r in ((0.165, 0.011), (0.235, 0.007), (0.53, 0.006)): c.limb([at(z, 0.066), (at(z)[0] + 0.03, at(z)[1] + 0.068 * s, z + 0.03)], [r, 0.003], 0.012, away=True)
        c.limb([(dx - 0.065, 0.094 * s, 0.042), (dx + 0.07, 0.100 * s, 0.046), (dx + 0.185, 0.112 * s, 0.030)], [0.040, 0.043, 0.028], 0.012, 0.95); c.limb([(dx - 0.07, 0.094 * s, 0.012), (dx + 0.20, 0.113 * s, 0.012)], [0.044, 0.040], 0.004, 0.36, (0, 0, 1), steps=2)
    # One arm swings, the other holds two books against his side.
    c.limb([(0.005, -0.188, 1.455), (-0.035, -0.232, 1.20), (0.055, -0.238, 0.985)], [0.066, 0.056, 0.045], 0.025); c.limb([(0.058, -0.238, 0.975), (0.070, -0.236, 0.94)], [0.032, 0.028], 0.006); c.limb([(0.072, -0.236, 0.945), (0.092, -0.232, 0.885), (0.088, -0.222, 0.835)], [0.030, 0.034, 0.018], 0.012, 0.6, side); c.limb([(0.095, -0.222, 0.93), (0.118, -0.205, 0.88)], [0.014, 0.010], 0.01)
    c.limb([(0.005, 0.188, 1.455), (-0.040, 0.246, 1.22), (0.105, 0.262, 1.065)], [0.066, 0.056, 0.045], 0.025); c.limb([(0.110, 0.262, 1.060), (0.135, 0.258, 1.035)], [0.032, 0.028], 0.006)
    for x0, z0, z1, y, r in ((0.02, 0.93, 1.17, 0.176, 0.017), (0.035, 0.94, 1.15, 0.212, 0.014)): c.limb([(x0 + 0.08, y, z0), (x0 + 0.08, y, z1)], [r, r], 0.003, 6.0, (1, 0, 0), steps=2)
    c.ball((0.155, 0.246, 1.015), (0.044, 0.024, 0.036), 0.012)
    for i in range(4): c.limb([(0.165 - i * 0.022, 0.252, 1.005 - i * 0.004), (0.160 - i * 0.022, 0.222, 0.965 - i * 0.004)], [0.012, 0.009], 0.005)
    # Head: collar, jaw, brow, nose, ears and hair combed back.
    c.limb([(0.0, 0, 1.49), (0.018, 0, 1.63)], [0.058, 0.052], 0.02); c.limb([(0.012, 0, 1.515), (0.016, 0, 1.548)], [0.064, 0.060], 0.004)
    c.ball((0.018, 0, 1.765), (0.096, 0.076, 0.105), 0.02); c.limb([(0.040, 0, 1.70), (0.070, 0, 1.668), (0.086, 0, 1.652)], [0.060, 0.044, 0.024], 0.025, 1.05, side)
    c.limb([(0.108, 0, 1.778), (0.126, 0, 1.742), (0.132, 0, 1.728)], [0.010, 0.013, 0.015], 0.010); c.limb([(0.108, -0.020, 1.692), (0.116, 0, 1.694), (0.108, 0.020, 1.692)], [0.005, 0.009, 0.005], 0.006); c.limb([(0.114, -0.022, 1.703), (0.121, 0, 1.703), (0.114, 0.022, 1.703)], [0.003, 0.004, 0.003], 0.003, away=True)
    for s in (-1, 1):
        c.ball((0.112, 0.031 * s, 1.768), (0.012, 0.018, 0.011), 0.012, True); c.ball((0.096, 0.031 * s, 1.767), 0.0125, 0.004); c.limb([(0.112, 0.012 * s, 1.788), (0.108, 0.034 * s, 1.793), (0.086, 0.056 * s, 1.784)], [0.007, 0.009, 0.005], 0.008)
        c.ball((0.080, 0.046 * s, 1.732), (0.026, 0.018, 0.020), 0.02); c.limb([(0.006, 0.076 * s, 1.775), (-0.004, 0.084 * s, 1.752), (0.008, 0.074 * s, 1.722)], [0.010, 0.014, 0.008], 0.006)
    c.limb([(0.082, 0.018, 1.846), (0.020, 0.0, 1.868), (-0.052, 0, 1.828), (-0.074, 0, 1.745)], [0.034, 0.048, 0.056, 0.034], 0.016, 1.30, side, grooves=(13, 0.0035, 0.6))
    c.ball((0.02, 0, -0.03), (0.34, 0.27, 0.055), 0.01)
    return c.surface()


def preview(name, v, n, folder, views, scale):
    """Shades the raw surface with a sky and a sun, no GPU. `views` look along (x, y)."""
    from PIL import Image
    tiles = []
    for dx, dy in views:
        l = math.hypot(dx, dy); f = np.array([dx / l, dy / l, 0]); r = np.cross(f, (0, 0, 1)); keep = n @ f < 0.1; m, u, w, d = n[keep], v[keep] @ r, v[keep][:, 2], v[keep] @ f
        x, y = ((u - u.min()) * scale).astype(int) + 8, ((w.max() - w) * scale).astype(int) + 8; W, H = x.max() + 14, y.max() + 14; order = np.argsort(-d); sun = -f * 0.55 + r * -0.45 + np.array((0, 0, 0.7)); sun /= np.linalg.norm(sun)
        light = np.clip(0.10 + 0.26 * (m[:, 2] * 0.5 + 0.5) + 0.60 * np.clip(m @ sun, 0, 1) + 0.5 * np.clip(m @ sun, 0, 1) ** 24, 0, 1) * 0.85; im, k = np.full((H, W), 0.93), max(1, round(scale * 0.02))
        for i in range(k + 1):
            for j in range(k + 1): im[y[order] + i, x[order] + j] = light[order]
        tiles.append(Image.fromarray((im * 255).astype("uint8")))
    sheet = Image.new("L", (sum(t.width for t in tiles) + 10 * len(tiles), max(t.height for t in tiles)), 236); x = 0
    for t in tiles: sheet.paste(t, (x, sheet.height - t.height)); x += t.width + 10
    Path(folder).mkdir(parents=True, exist_ok=True); sheet.save(f"{folder}/{name}.png")


if __name__ == "__main__":
    args = sys.argv[1:]; folder = args[args.index("--preview") + 1] if "--preview" in args else None; names = [a for a in args if a in ("stallions", "bobcat", "horse", "student")] or ["stallions", "bobcat", "horse", "student"]
    RAW.mkdir(parents=True, exist_ok=True)
    for name in names:
        made = globals()[name](); made = made if isinstance(made, dict) else {name: made}
        for part, (v, n, f) in made.items():
            with open(RAW / f"{part}.raw", "wb") as out: out.write(np.array([len(v), len(f)], "<u4").tobytes()); out.write(v.tobytes()); out.write(n.tobytes()); out.write(f.tobytes())
            print(part, len(v), "points", len(f), "triangles", v.min(0).round(2), v.max(0).round(2))
        if folder: preview(name, np.concatenate([m[0] for m in made.values()]), np.concatenate([m[1] for m in made.values()]), folder, {"stallions": ((0, 1), (0.75, 0.75)), "bobcat": ((0, -1), (-0.75, -0.75)), "horse": ((0, 1), (-0.8, 0.6)), "student": ((-1, 0), (-0.7, 0.7), (0, 1))}[name], {"stallions": 165}.get(name, 330))
