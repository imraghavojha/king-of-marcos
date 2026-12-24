"""What hangs out of broken windows and down from ceilings after the stone has hit."""
from kit import *
from soft import BLACK, CHROME

PIECES = {}


def curtain_out(k, seed, tone):
    """A curtain blown out through a broken window. The opening is 1.0 x 1.54 m, its lower edge at z = 0, outdoors is +y."""
    r = random.Random(seed)
    n, m, verts, faces = 9, 15, [], []
    for j in range(m + 1):
        t = j / m
        y = 0.95 * math.sin(min(1, t * 1.5) * 1.35) * (0.75 + 0.1 * seed) - 0.02
        z = 1.48 - 0.35 * t - 1.05 * t * t
        for i in range(n + 1):
            u = 2 * i / n - 1
            wave = 0.07 * t * math.sin(u * 6 + seed) + 0.09 * t * math.sin(t * 7 + u * 2.2 + seed)
            verts.append((-0.12 + u * (0.33 + 0.08 * t) + 0.10 * t * math.sin(t * 4 + seed), y + wave, z + 0.05 * math.sin(u * 7 + t * 4)))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    k.sharp = 80
    k.raw(verts, faces + [f[::-1] for f in faces], tone)


PIECES["curtain_out_0"] = lambda k: curtain_out(k, 0, "poplin#6b4a40")
PIECES["curtain_out_1"] = lambda k: curtain_out(k, 1, "poplin#8d9597")
PIECES["curtain_out_2"] = lambda k: curtain_out(k, 2, "poplin#a08a5c")


def lamp_hanging(k):
    """A ceiling lamp that has come off at one end and swings on its cable. Ceiling at z = 0, its lowest point 0.95 m below."""
    m = at(-0.55, 0, -0.03, ry=46)
    k.box((0, -0.15, -0.05), (1.2, 0.15, 0.0), "enamel#cfcdc4", 0.006, 1, m)
    k.box((0.03, -0.12, -0.058), (1.17, 0.12, -0.05), "enamel#b9b7ae", 0.002, 1, m)
    k.tube([(0.32, 0.03, 0), (0.42, 0.08, -0.25), (0.36, 0.05, -0.55), (0.27, 0.0, -0.86)], 0.007, "flat#d9d4c4", 6, 4)
    k.tube([(0.40, -0.05, 0), (0.55, -0.1, -0.35), (0.50, -0.06, -0.62)], 0.005, "flat#22252a", 6, 4)
    k.raw([(0.24, -0.16, -0.002), (0.52, -0.14, -0.002), (0.50, 0.15, -0.002), (0.22, 0.12, -0.002)], [(0, 1, 2, 3)], "flat#0c0c0c")


PIECES["lamp_hanging"] = lamp_hanging
