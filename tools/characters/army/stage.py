"""Mission 8: what soldiers wear who play the storm, the wood and the crowd in his theatre. Boards, leaves and two stuffed friends.

Everything hangs on the back like a pack, so that shield and spear still work: when the play goes wrong they fight in it. One sees
from the stalls what each of them is: a wave as wide as a door, a flat tree, three heads on one man.
"""
from kitlib import *
from kit_gear import BACK, on, strap_across

PARTS = {}
Z = 0.27  # clear of cloak, mail and quilt


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def board(xs, low, high, z, slot, rows=5, mat="paint", bulge=0.0):
    """A painted board with a sawn edge, as thick as a finger."""
    x = np.asarray(xs, float); lo, hi = np.asarray(low, float), np.asarray(high, float); P = np.array([np.stack([x, lerp(lo, hi, t), z + bulge * (x / np.abs(x).max()) ** 2], 1) for t in np.linspace(0, 1, rows)]); return thick(outward(grid(P, mat=mat, slot=slot, sharp=40), (0, P[..., 1].mean(), z - 1)), 0.014)


def batten(p, *rows):
    """Laths behind the board and straps over both shoulders. Nobody is to see them, so everybody does."""
    on(p, [box((w, 0.034, 0.016), 0.003, mat="wood", slot="wood").move((0, y, Z + 0.018)) for y, w in rows] + [box((0.036, 0.62, 0.05), 0.004, mat="wood", slot="wood").move((s * 0.10, 1.24, Z - 0.032)) for s in (-1, 1)], "chest"); strap_across(p)


@part
def pack_stageWave(p):
    """The sea: two boards behind each other, a big wave that breaks to the left and a small one that breaks to the right."""
    def crest(x, n, lean, high, ph):
        t = (x * n + ph) % 1; return high * np.where(t < 0.72, (t / 0.72) ** 1.7, ((1 - t) / 0.28) ** 0.8) if lean > 0 else high * np.where(t > 0.28, ((1 - t) / 0.72) ** 1.7, (t / 0.28) ** 0.8)
    for z, base, lean, n, high, half, slot, ph in ((Z + 0.045, 1.62, 1, 1.9, 0.36, 0.62, "dark", 0.18), (Z, 1.40, -1, 2.3, 0.26, 0.54, "metal", 0.45)):
        x = np.linspace(-half, half, 97); fall = 0.42 * (np.abs(x) / half) ** 2.4; top = base + crest(x, n, lean, high, ph) - fall * 0.6; low = 0.98 + fall * 0.55 + 0.03 * np.sin(x * 11); on(p, [board(x, low, top, z, slot)], "chest")
        # Foam: cotton wool glued along the edge, more of it where the wave breaks, and two painted lines below.
        g = np.random.default_rng(int(n * 10)); y = crest(x, n, lean, 1.0, ph); puff = tube(np.stack([x, top + 0.004, np.full(97, z)], 1)[::2], 0.016 + 0.022 * y[::2] + g.uniform(0, 0.006, 49), 7, mat="fur", slot="white", sharp=80); lines = [tube(np.stack([x[8:-8:3], top[8:-8:3] - d - 0.03 * np.sin(x[8:-8:3] * 9), np.full(len(x[8:-8:3]), z + s * 0.009)], 1), 0.009, 5, squash=0.35, mat="paint", slot="white", sharp=80) for d in (0.13, 0.24) for s in (-1, 1)]; on(p, [puff] + lines, "chest")
    batten(p, (1.12, 0.62), (1.42, 0.86))


@part
def pack_stageWood(p):
    """A tree: a trunk and a crown of painted board, with real twigs nailed on in front of it so that it rustles."""
    a = np.linspace(-1, 1, 73); half = 0.52; x = a * half; lobes = 0.05 * np.abs(np.sin(a * np.pi * 2.6 + 0.6)); top = 1.72 + 0.42 * np.sqrt(np.clip(1 - np.abs(a) ** 2.6, 0, 1)) + lobes; low = 1.70 - 0.40 * np.sqrt(np.clip(1 - np.abs(a) ** 2.4, 0, 1)) - 0.6 * lobes; on(p, [board(x, low, top, Z + 0.03, "green", 7)], "chest")
    t = np.linspace(-0.11, 0.11, 7); on(p, [board(t, 0.72 + 0.03 * np.abs(np.sin(t * 60)), np.full(7, 1.45), Z + 0.048, "wood", 6, "wood")], "chest")
    g = np.random.default_rng(11); groups = {"green": ([], []), "leather": ([], []), "signYellow": ([], [])}
    def leaf(q, d, out, size):
        v, f = groups[g.choice(list(groups), p=(0.74, 0.17, 0.09))]; side = unit(np.cross(d, out)); i = len(v); v += [q, q + d * size * 0.42 + out * size * 0.1, q + d * size, q + d * size * 0.4 + side * size * 0.25 + out * size * 0.19, q + d * size * 0.4 - side * size * 0.25 + out * size * 0.19]; f += [[i, i + 1, i + 3], [i + 1, i + 2, i + 3], [i, i + 4, i + 1], [i + 1, i + 4, i + 2]]
    for s in (-1, 1):  # leaves on both sides of the board, thickest along its edge
        for _ in range(230):
            u = g.uniform(-0.98, 0.98); hi, lo = np.interp(u, a, top), np.interp(u, a, low); y = lerp(lo, hi, g.choice([g.uniform(0, 1), g.uniform(0.82, 1.0), g.uniform(0, 0.15)])); q = np.array([u * half, y, Z + 0.03 + s * 0.010]); d = unit(np.array([u * 0.8 + g.normal(0, 0.4), g.normal(-0.5, 0.45), 0])); leaf(q, unit(d + [0, 0, s * g.uniform(0.1, 0.5)]), np.array([0, 0, float(s)]), g.uniform(0.07, 0.12))
    twigs = []
    for x0, x1, y1, z1 in ((-0.12, -0.40, 1.60, 0.10), (0.12, 0.42, 1.57, 0.08), (-0.10, -0.30, 1.90, 0.12), (0.10, 0.27, 1.93, 0.14)):
        A, B = np.array([x0, 1.42, Z]), np.array([x1, y1, z1]); m = lerp(A, B, 0.5) + [0, 0.05, 0.02]; path = np.array([A, lerp(A, m, 0.5), m, lerp(m, B, 0.5), B]); twigs.append(tube(path, [0.012, 0.010, 0.009, 0.006, 0.003], 6, mat="wood", slot="wood", sharp=80))
        for k in np.linspace(0.35, 1, 10):
            q = np.array([np.interp(k * 4, range(5), path[:, i]) for i in range(3)]); d = unit(g.normal(0, 1, 3) + [np.sign(x1), 0.3, 0.2]); leaf(q, d, unit(np.cross(d, g.normal(0, 1, 3))), g.uniform(0.07, 0.11))
    on(p, twigs, "chest"); on(p, [Chunk(np.array(v), f, np.array(v)[:, :2], "paint", s, "none", None, 40, two_sided=True) for s, (v, f) in groups.items()], "chest"); batten(p, (1.36, 0.5))


@part
def pack_stageCrowd(p):
    """The people: two stuffed fellows on a pole across his shoulders. They nod when he does. One has a hat."""
    def fellow(s, hat, tilt):
        c = np.array([s * 0.50, 1.62, 0.21]); a = np.linspace(0, 2 * np.pi, 22, endpoint=False); rows = []
        for t in np.linspace(0, 1, 12):  # a flour sack with straw in it, tied at the neck
            y = np.interp(t, [0, 0.12, 0.5, 0.85, 1], [-0.135, -0.10, 0.0, 0.10, 0.125]); r = np.interp(t, [0, 0.10, 0.28, 0.55, 0.85, 1], [0.040, 0.044, 0.090, 0.100, 0.060, 0.006]); f = 1 + 0.05 * np.sin(a * 7 + t * 3) * smooth(0.5, 0.1, t); rows.append(np.stack([np.sin(a) * r * f, np.full(22, y), -np.cos(a) * r * f * 1.08], 1))
        head = [outward(grid(np.array(rows), close=True, mat="linen", slot="white", sharp=80), (0, 0, 0)), tube([(np.sin(q) * 0.046, -0.112, -np.cos(q) * 0.048) for q in a[::2]], 0.007, 5, closed=True, mat="rope", slot="rope")]
        # Two dots and a line: from the stalls that is a face.
        head += [revolve([(0.013, 0), (0.010, 0.003), (0.0004, 0.004)], 8, mat="paint", slot="dark").move(rot=frame(unit(np.array([x * 0.42, 0.12, -1])))).move((x * 0.036, 0.020, -0.1035)) for x in (-1, 1)] + [tube([(-0.034, -0.030, -0.098), (0, -0.044 if hat else -0.030, -0.104), (0.034, -0.030, -0.098)], 0.005, 5, mat="paint", slot="signRed")]
        if hat:
            head += [thick(outward(grid(np.array([np.stack([np.sin(a) * r, np.full(22, y), -np.cos(a) * r], 1) for r, y in ((0.168, 0.052), (0.104, 0.060), (0.092, 0.110), (0.070, 0.158), (0.004, 0.166))]), close=True, mat="wool", slot="coat", sharp=50), (0, 0.06, 0)), 0.005)]
        else:
            head += [tube([(np.sin(q) * 0.094, 0.052 + 0.012 * np.cos(q), -np.cos(q) * 0.100) for q in a], 0.016, 6, closed=True, squash=0.8, mat="linen", slot="signRed", sharp=80)]
        out = [q.move(rot=rot((0, 0, 1), tilt)).move(c) for q in head]
        # A coat with nobody in it, on a stick for shoulders.
        S = []
        for t in np.linspace(0, 1, 13):
            y = 1.505 - 0.64 * t; w = np.interp(t, [0, 0.05, 0.14, 0.5, 1], [0.05, 0.10, 0.165, 0.155, 0.20]); d = np.interp(t, [0, 0.1, 0.4, 1], [0.05, 0.075, 0.085, 0.115]); k = 1 + 0.10 * np.sin(a * 5 + s) * smooth(0.2, 0.9, t); S.append(np.stack([c[0] + np.sin(a) * w * k, np.full(22, y) - 0.02 * np.abs(np.sin(a)) * (1 - t), c[2] - np.cos(a) * d * k], 1))
        coat = outward(grid(np.array(S), close=True, mat="wool", slot="coat" if hat else "cloth", sharp=80), (c[0], 1.2, c[2])); coat.two_sided = True; out.append(coat); out.append(tube([(c[0] - 0.02, 1.51, c[2] - 0.060), (c[0], 1.44, c[2] - 0.088), (c[0] + 0.02, 1.51, c[2] - 0.060)], 0.012, 6, mat="linen", slot="signYellow" if hat else "white", sharp=80)); return out
    pole_ = tube([(-0.64, 1.478, 0.22), (0, 1.50, 0.205), (0.64, 1.478, 0.22)], 0.014, 8, mat="wood", slot="wood"); on(p, [pole_] + fellow(-1, True, 9) + fellow(1, False, -7) + [box((0.036, 0.42, 0.03), 0.004, mat="wood", slot="wood").move((0, 1.30, 0.20))], "chest"); strap_across(p)
