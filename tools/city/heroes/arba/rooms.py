"""Furniture and flats. Every piece is drawn with its back at y = 0, facing +y, standing on z = 0."""
import math
import random

from lib import M, text

PITCH, CLEAR, COR = 3.25, 2.85, 10.9
OAK, WALNUT, BLACK = "lumber#a37d56@0.2", "lumber#5d4433@0.2", "paint#222224@0.2"
STEEL, CHROME, WHITE = "steel#a9aaa8@0.2", "steel#d0d0ce@0.1", "paint#e9e7e0@0.15"
GREY, TEAL, NAVY, MUSTARD = "canvas#55575a@0.3", "canvas#2d7f86@0.2", "canvas#2f3d58@0.2", "canvas#c79a3c@0.2"
SCREEN, MAROON, CREAM = "paint#5aa7e8!0.045", "canvas#6e2430@0.2", "canvas#d9d0bd@0.2"


def words(m, s, size, x, y, z, mat, flip=False):
    """Flat lettering on a wall, read from +y."""
    for poly in text(s, size):
        pts = [(x + p[0], y, z + p[2]) for p in poly]
        if len(pts) > 2:
            m.poly(pts, mat)


# Pieces
def bed(m, cover=TEAL, frame=OAK, made=True, w=1.05, seed=0, pillow="canvas#e6e2d8"):
    L, r = 2.02, random.Random(seed)
    m.box((-w / 2, 0, 0.0), (w / 2, 0.05, 0.95), frame, skip="b")
    for x in (-w / 2 + 0.05, w / 2 - 0.05):
        for y in (0.1, L - 0.05):
            m.box((x - 0.035, y - 0.035, 0), (x + 0.035, y + 0.035, 0.3), frame, skip="tb")
    m.box((-w / 2, 0.05, 0.24), (w / 2, L, 0.36), frame)
    m.rbox((-w / 2 + 0.02, 0.06, 0.36), (w / 2 - 0.02, L - 0.02, 0.58), 0.05, "canvas#e2ded4")
    if made:
        m.rbox((-w / 2 - 0.02, 0.62, 0.40), (w / 2 + 0.02, L + 0.01, 0.635), 0.05, cover)
        m.rbox((-w / 2 - 0.025, 0.55, 0.52), (w / 2 + 0.025, 0.8, 0.66), 0.04, "canvas#d8d4ca")
    else:
        for i in range(7):
            x, y = r.uniform(-w / 2 + 0.2, w / 2 - 0.15), r.uniform(0.8, L - 0.3)
            m.rbox((x - r.uniform(.2, .36), y - r.uniform(.2, .34), 0.5), (x + r.uniform(.2, .34), y + r.uniform(.2, .3), 0.62 + r.uniform(0, 0.12)), 0.07, cover)
        m.rbox((w / 2 - 0.05, 0.9, 0.12), (w / 2 + 0.07, 1.6, 0.6), 0.05, cover)
    for x in ((-0.24, 0.24) if w > 1.2 else (0.02,)):
        m.rbox((x - 0.27, 0.1, 0.57), (x + 0.27, 0.48, 0.72), 0.07, pillow)
    m.rbox((-0.16, 0.3, 0.66), (0.2, 0.5, 0.84), 0.06, cover)


def monitor(m, x, y, z, w=0.6, h=0.35, tilt=0.0, art=0):
    c, s = math.cos(tilt), math.sin(tilt)
    at = lambda a, b, d: (x + a * c - b * s, y + a * s + b * c, z + d)
    lo = 0.14
    for (a0, a1, b0, b1, d0, d1, mat) in ((-w / 2, w / 2, -0.035, 0, lo, lo + h, BLACK), (-0.02, 0.02, -0.06, -0.03, 0.01, lo + 0.1, BLACK), (-0.12, 0.12, -0.13, 0.05, 0, 0.012, BLACK)):
        pts = [at(a, b, d) for a in (a0, a1) for b in (b0, b1) for d in (d0, d1)]
        m.solid(pts, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], mat)
    e = 0.012

    def pane(a0, a1, d0, d1, mat, b=0.002):
        m.poly([at(a1, b, lo + d0), at(a0, b, lo + d0), at(a0, b, lo + d1), at(a1, b, lo + d1)], mat)
    pane(-w / 2 + e, w / 2 - e, e, h - e, ["paint#16324a!0.035", "paint#20242c!0.02", "paint#2a1838!0.035", "paint#0f3a33!0.03"][art % 4])
    if art % 4 == 0:  # A game: ground, hill, health bar
        pane(-w / 2 + e, w / 2 - e, e, h * 0.36, "paint#3f8a4e!0.04", 0.003)
        pane(-0.05, 0.03, h * 0.3, h * 0.55, "paint#e2653a!0.06", 0.004)
        pane(-w / 2 + 0.03, -w / 2 + 0.2, h - 0.05, h - 0.035, "paint#e8453a!0.08", 0.004)
        pane(w / 2 - 0.12, w / 2 - 0.03, 0.03, 0.09, "paint#f0d878!0.05", 0.004)
    elif art % 4 == 1:  # Code
        r = random.Random(int(x * 91 + z * 7))
        for i in range(11):
            a = -w / 2 + 0.03 + r.choice((0, 0.03, 0.06))
            pane(a, a + r.uniform(0.08, w * 0.6), h - 0.045 - i * 0.026, h - 0.035 - i * 0.026, r.choice(("paint#7fd0ff!0.06", "paint#f2a65a!0.06", "paint#a8e08a!0.06", "paint#d8d8e0!0.05")), 0.003)
    elif art % 4 == 2:  # Chat
        for i in range(6):
            s2 = 1 if i % 2 else -1
            pane(s2 * 0.1 - 0.14, s2 * 0.1 + 0.12, h - 0.075 - i * 0.045, h - 0.045 - i * 0.045, "paint#8a6ad8!0.06" if i % 2 else "paint#5b5f70!0.05", 0.003)
    else:  # Lecture slide
        pane(-w / 2 + 0.05, w / 2 - 0.05, h - 0.08, h - 0.05, "paint#e8f0ea!0.07", 0.003)
        for i in range(5):
            pane(-w / 2 + 0.07 + i * 0.085, -w / 2 + 0.12 + i * 0.085, 0.05, 0.08 + 0.03 * ((i * 3) % 5), "paint#f0b84a!0.07", 0.003)


def chair(m, colour="paint#d23b36", gaming=True, turn=0.0):
    for i in range(5):
        a = math.tau * i / 5
        m.rod((0, 0, 0.09), (math.cos(a) * 0.29, math.sin(a) * 0.29, 0.06), 0.022, BLACK, 5)
        m.ball((math.cos(a) * 0.3, math.sin(a) * 0.3, 0.035), 0.035, BLACK, 5)
    m.rod((0, 0, 0.08), (0, 0, 0.44), 0.03, CHROME, 7)
    m.rbox((-0.25, -0.25, 0.43), (0.25, 0.25, 0.53), 0.05, BLACK)
    if gaming:
        m.rbox((-0.24, 0.2, 0.52), (0.24, 0.31, 1.2), 0.05, BLACK)
        for s in (-1, 1):
            m.rbox((s * 0.2, 0.16, 0.6), (s * 0.27, 0.3, 1.08), 0.03, colour)
            m.rbox((s * 0.27, -0.16, 0.68), (s * 0.33, 0.14, 0.72), 0.015, BLACK)
            m.rod((s * 0.3, 0.02, 0.5), (s * 0.3, 0.02, 0.68), 0.02, BLACK, 5)
        m.rbox((-0.13, 0.17, 1.03), (0.13, 0.23, 1.15), 0.03, colour)
    else:
        m.rbox((-0.21, 0.2, 0.62), (0.21, 0.26, 1.0), 0.03, colour)
        m.rod((0, 0.24, 0.45), (0, 0.26, 0.7), 0.02, BLACK, 5)


def desk(m, w=1.3, top=OAK, screens=2, art=0, tower=True, glow="paint#d84cff!0.1", seed=0):
    r = random.Random(seed)
    m.box((-w / 2, 0.0, 0.71), (w / 2, 0.64, 0.745), top)
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        for y in (0.05, 0.6):
            m.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, 0.71), BLACK, skip="tb")
        m.box((x - 0.015, 0.05, 0.08), (x + 0.015, 0.6, 0.11), BLACK)
    z = 0.745
    if screens == 1:
        monitor(m, 0, 0.18, z, 0.68, 0.39, 0, art)
    elif screens == 2:
        monitor(m, -0.3, 0.2, z, 0.58, 0.34, -0.12, art)
        monitor(m, 0.31, 0.2, z, 0.58, 0.34, 0.16, art + 1)
    elif screens == 3:
        monitor(m, 0, 0.16, z, 0.6, 0.35, 0, art)
        monitor(m, -0.56, 0.24, z, 0.54, 0.33, -0.42, art + 1)
        monitor(m, 0.56, 0.24, z, 0.54, 0.33, 0.42, art + 2)
    m.box((-0.42, 0.3, z), (0.42, 0.6, z + 0.004), "canvas#26272c")
    m.box((-0.22, 0.4, z + 0.004), (0.2, 0.53, z + 0.025), "paint#2a2b30")
    for i in range(4):
        m.box((-0.21, 0.41 + i * 0.029, z + 0.025), (0.19, 0.431 + i * 0.029, z + 0.032), ["paint#ff4d6a!0.03", "paint#ffb84d!0.03", "paint#5dff9a!0.03", "paint#4db8ff!0.03"][i])
    m.rbox((0.27, 0.43, z), (0.33, 0.54, z + 0.035), 0.012, BLACK)
    if tower:
        x = w / 2 - 0.3
        m.box((x - 0.11, 0.1, 0.02), (x + 0.11, 0.54, 0.5), "paint#1b1c20")
        m.poly([(x + 0.09, 0.542, 0.06), (x - 0.09, 0.542, 0.06), (x - 0.09, 0.542, 0.46), (x + 0.09, 0.542, 0.46)], "paint#0d0e12")
        for h in (0.13, 0.26, 0.39):
            m.rod((x, 0.543, h), (x, 0.548, h), 0.055, glow, 12)
            m.rod((x, 0.548, h), (x, 0.55, h), 0.03, "paint#121216", 8)
    # Clutter
    mug(m, -w / 2 + 0.12, 0.48, z, r.choice(("paint#7a2f2a", "paint#2f5a7a", "paint#d6cfbf")))
    ramen(m, w / 2 - 0.13, 0.46, z, seed)
    x = -w / 2 + 0.16
    for i in range(3):
        m.box((x - 0.1 + i * 0.008, 0.08, z + i * 0.03), (x + 0.1, 0.32 - i * 0.02, z + 0.028 + i * 0.03), r.choice(("paint#8c2f35", "paint#2d5c54", "paint#d8a63c", "paint#345083")))
    m.box((0.36, 0.33, z), (0.52, 0.55, z + 0.003), "paint#efece2")


def mug(m, x, y, z, mat="paint#7a2f2a"):
    m.rod((x, y, z), (x, y, z + 0.1), 0.04, mat, 9)
    m.rod((x, y, z + 0.1), (x, y, z + 0.101), 0.034, "paint#2b1a10", 9)
    m.box((x + 0.038, y - 0.008, z + 0.025), (x + 0.065, y + 0.008, z + 0.08), mat)


def ramen(m, x, y, z, k=0):
    """MARUCHEN and NISSEN, never the real words."""
    a, b = [("paint#d8362b", "paint#f0c33c"), ("paint#e8772e", "paint#f3ead2"), ("paint#2f7a4c", "paint#f0e2b0")][k % 3]
    m.rod((x, y, z), (x, y, z + 0.1), 0.038, a, 10, 0.05)
    m.rod((x, y, z + 0.035), (x, y, z + 0.06), 0.0445, b, 10, 0.0475)
    m.rod((x, y, z + 0.1), (x, y, z + 0.102), 0.047, "paint#d9c087", 10)
    if k % 2:
        m.rod((x - 0.06, y, z + 0.105), (x + 0.11, y + 0.02, z + 0.12), 0.004, OAK, 4)
        m.rod((x - 0.06, y + 0.012, z + 0.105), (x + 0.11, y + 0.035, z + 0.12), 0.004, OAK, 4)


def can(m, x, y, z, k=0, fallen=False):
    mat = ("paint#2e8a5a", "paint#c5302c", "paint#2c4fa8", "steel#b9bcbd")[k % 4]
    if fallen:
        m.rod((x, y, z + 0.033), (x + 0.11, y + 0.04, z + 0.033), 0.033, mat, 8)
    else:
        m.rod((x, y, z), (x, y, z + 0.12), 0.032, mat, 8)
        m.rod((x, y, z + 0.12), (x, y, z + 0.124), 0.027, CHROME, 8)


def couch(m, w=2.1, cloth=GREY, seed=0, d=0.9):
    m.rbox((-w / 2, 0, 0.1), (w / 2, d, 0.4), 0.05, cloth)
    m.rbox((-w / 2, 0, 0.3), (w / 2, 0.24, 0.86), 0.09, cloth)
    n = 2 if w < 2 else 3
    inner = w - 0.36
    for s in (-1, 1):
        m.rbox((s * (w / 2 - 0.09) - 0.1, 0.02, 0.15), (s * (w / 2 - 0.09) + 0.1, d, 0.63), 0.07, cloth)
    for i in range(n):
        a, b = -inner / 2 + inner * i / n, -inner / 2 + inner * (i + 1) / n
        m.rbox((a + 0.01, 0.2, 0.38), (b - 0.01, d + 0.02, 0.52), 0.05, cloth)
        m.rbox((a + 0.02, 0.18, 0.5), (b - 0.02, 0.36, 0.92), 0.08, cloth)
    for x in (-w / 2 + 0.1, w / 2 - 0.1):
        for y in (0.08, d - 0.08):
            m.rod((x, y, 0), (x, y, 0.12), 0.025, BLACK, 5)
    r = random.Random(seed)
    m.rbox((-w / 2 + 0.22, 0.32, 0.52), (-w / 2 + 0.62, 0.46, 0.9), 0.07, r.choice((MUSTARD, TEAL, MAROON)))
    m.rbox((w / 2 - 0.65, 0.33, 0.52), (w / 2 - 0.25, 0.47, 0.88), 0.07, r.choice((MUSTARD, CREAM, NAVY)))


def throw(m, w=0.8, mat=MUSTARD):
    m.rbox((-w / 2, 0.02, 0.86), (w / 2, 0.3, 0.96), 0.04, mat)
    m.rbox((-w / 2, 0.24, 0.5), (w / 2 - 0.05, 0.4, 0.95), 0.03, mat)


def coffee(m, w=1.1, d=0.55):
    m.box((-w / 2, 0, 0.38), (w / 2, d, 0.42), WALNUT)
    m.box((-w / 2 + 0.05, 0.04, 0.14), (w / 2 - 0.05, d - 0.04, 0.16), WALNUT)
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        for y in (0.03, d - 0.03):
            m.box((x - 0.025, y - 0.025, 0), (x + 0.025, y + 0.025, 0.38), BLACK, skip="tb")
    z = 0.42
    m.box((-0.5, 0.1, z), (-0.1, 0.46, z + 0.045), "paint#c9a77a")  # pizza box, lid up
    m.box((-0.47, 0.13, z + 0.045), (-0.13, 0.43, z + 0.05), "paint#e3c68c")
    m.solid([(-0.3, 0.28, z + 0.05), (-0.18, 0.38, z + 0.05), (-0.16, 0.24, z + 0.05), (-0.3, 0.28, z + 0.065), (-0.18, 0.38, z + 0.065), (-0.16, 0.24, z + 0.065)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 5, 3)], "paint#d8792e")
    for i, (x, y) in enumerate(((0.08, 0.14), (0.17, 0.4), (0.42, 0.18))):
        can(m, x, y, z, i, i == 1)
    ramen(m, 0.35, 0.42, z, 1)
    for x in (0.22, 0.28):  # controllers
        m.rbox((x - 0.07, 0.22 + (x - 0.2) * 2, z), (x + 0.07, 0.31 + (x - 0.2) * 2, z + 0.04), 0.02, BLACK if x < 0.25 else WHITE)
    m.box((-0.4, 0.08, 0.16), (0.1, 0.4, 0.2), "paint#7c8b93")


def tv(m, w=1.35, on=True):
    m.box((-0.95, 0, 0.12), (0.95, 0.42, 0.5), WALNUT)
    for x in (-0.48, 0.0, 0.48):
        m.box((x - 0.008, 0.42, 0.15), (x + 0.008, 0.425, 0.47), BLACK)
    for x in (-0.85, 0.85):
        m.box((x - 0.03, 0.05, 0), (x + 0.03, 0.38, 0.12), BLACK, skip="t")
    h, z = w * 9 / 16, 0.62
    m.box((-0.3, 0.12, 0.5), (0.3, 0.32, 0.52), BLACK)
    m.box((-0.04, 0.18, 0.52), (0.04, 0.22, 0.7), BLACK)
    m.box((-w / 2, 0.16, z), (w / 2, 0.215, z + h), BLACK)
    y = 0.217

    def pane(x0, z0, x1, z1, mat, k=0):
        m.poly([(x1, y + k * 0.001, z + z0), (x0, y + k * 0.001, z + z0), (x0, y + k * 0.001, z + z1), (x1, y + k * 0.001, z + z1)], mat)
    if on:  # Paused game: sunset over hills, a menu down the left
        W = w / 2 - 0.015
        for i, c in enumerate(("paint#1c2a5a!0.03", "paint#4a3a78!0.04", "paint#b0566a!0.05", "paint#f08a4a!0.06")):
            pane(-W, h * (0.86 - i * 0.16), W, h * (1.02 - i * 0.16) - 0.015, c)
        pane(-W, 0.015, W, h * 0.38, "paint#22303a!0.03", 0)
        for i, x in enumerate((-0.45, -0.1, 0.25, 0.5)):
            t = 0.12 + 0.05 * (i % 3)
            m.poly([(x + 0.3, y + 0.002, z + h * 0.36), (x - 0.25, y + 0.002, z + h * 0.36), (x, y + 0.002, z + h * 0.36 + t)], "paint#2a3a48!0.03")
        for i in range(4):
            pane(0.32, h * 0.62 - i * 0.075, 0.32 + (0.26 if i else 0.3), h * 0.67 - i * 0.075, "paint#ffe9b0!0.09" if i == 0 else "paint#c8d4e0!0.04", 3)
    m.rbox((-0.85, 0.1, 0.5), (-0.55, 0.36, 0.56), 0.02, BLACK)
    m.rod((-0.7, 0.365, 0.53), (-0.7, 0.367, 0.53), 0.008, "paint#4dff9a!0.2", 6)
    m.box((0.5, 0.12, 0.5), (0.58, 0.34, 0.8), "paint#e8e8ec")
    m.box((0.66, 0.1, 0.5), (0.9, 0.3, 0.53), "paint#7a2f2a")
    m.box((0.67, 0.11, 0.53), (0.88, 0.3, 0.56), "paint#2f5a7a")


def table(m, w=0.9):
    m.box((-w / 2, -w / 2, 0.71), (w / 2, w / 2, 0.75), OAK)
    for x in (-1, 1):
        for y in (-1, 1):
            m.box((x * (w / 2 - 0.05) - 0.025, y * (w / 2 - 0.05) - 0.025, 0), (x * (w / 2 - 0.05) + 0.025, y * (w / 2 - 0.05) + 0.025, 0.71), OAK, skip="tb")


def stool(m, mat=OAK, back=True):
    for x in (-0.18, 0.18):
        for y in (0.04, 0.4):
            m.rod((x, y, 0), (x * 0.95, y, 0.45), 0.016, BLACK, 5)
    m.rbox((-0.2, 0.0, 0.44), (0.2, 0.42, 0.48), 0.015, mat)
    if back:
        for x in (-0.18, 0.18):
            m.rod((x, 0.02, 0.45), (x, -0.03, 0.88), 0.014, BLACK, 5)
        m.rbox((-0.2, -0.05, 0.68), (0.2, -0.02, 0.9), 0.012, mat)


def counter(m, w, sink=None, stove=None, uppers=(), d=0.62, top="granite#5c5a57", front="paint#5a4638"):
    m.box((-w / 2, 0, 0.0), (w / 2, d - 0.06, 0.1), BLACK, skip="tb")
    gaps = [(-w / 2, w / 2)] if stove is None else [(-w / 2, stove - 0.38), (stove + 0.38, w / 2)]
    for a, b in gaps:
        if b - a < 0.05:
            continue
        m.box((a, 0, 0.1), (b, d - 0.02, 0.88), front, skip="t")
        m.box((a - 0.005, 0, 0.88), (b + 0.005, d + 0.02, 0.92), top)
        n = max(1, round((b - a) / 0.5))
        for i in range(n):
            x0, x1 = a + (b - a) * i / n + 0.015, a + (b - a) * (i + 1) / n - 0.015
            m.box((x0, d - 0.02, 0.13), (x1, d, 0.68), front, skip="s")
            m.box((x0, d - 0.02, 0.71), (x1, d, 0.86), front, skip="s")
            m.box((x1 - 0.06, d, 0.5), (x1 - 0.045, d + 0.02, 0.64), CHROME)
            m.box(((x0 + x1) / 2 - 0.06, d, 0.78), ((x0 + x1) / 2 + 0.06, d + 0.02, 0.795), CHROME)
    if sink is not None:
        m.box((sink - 0.36, 0.12, 0.9), (sink + 0.36, d - 0.08, 0.925), CHROME)
        for s in (-1, 1):
            m.box((sink + s * 0.18 - 0.155, 0.15, 0.926), (sink + s * 0.18 + 0.155, d - 0.12, 0.928), "steel#6b6d6e")
        m.rod((sink, 0.1, 0.92), (sink, 0.1, 1.2), 0.015, CHROME, 7)
        m.rod((sink, 0.1, 1.2), (sink, 0.28, 1.16), 0.013, CHROME, 7)
        for i in range(5):
            m.rod((sink - 0.2 + i * 0.012, 0.3, 0.93 + i * 0.018), (sink - 0.2 + i * 0.012, 0.3, 0.945 + i * 0.018), 0.1, "paint#dcd8cc", 10, 0.115)
        m.rod((sink + 0.2, 0.32, 0.93), (sink + 0.2, 0.32, 1.05), 0.09, "steel#80807e", 10)
        m.rod((sink + 0.28, 0.32, 1.03), (sink + 0.52, 0.36, 1.05), 0.012, BLACK, 5)
        m.rod((sink + 0.44, 0.1, 0.92), (sink + 0.44, 0.1, 1.08), 0.03, "paint#3f8fbf", 8)
    if stove is not None:
        x = stove
        m.box((x - 0.375, 0, 0.02), (x + 0.375, d + 0.02, 0.91), STEEL)
        m.box((x - 0.32, d + 0.02, 0.28), (x + 0.32, d + 0.025, 0.68), "paint#101113")
        m.rod((x - 0.3, d + 0.05, 0.74), (x + 0.3, d + 0.05, 0.74), 0.012, CHROME, 6)
        m.box((x - 0.375, 0, 0.91), (x + 0.375, 0.07, 1.06), STEEL)
        m.box((x - 0.06, 0.071, 0.96), (x + 0.06, 0.073, 1.02), "paint#5dffb0!0.12")
        m.box((x - 0.36, 0.08, 0.91), (x + 0.36, d, 0.916), "paint#17181a")
        for a in (-0.18, 0.18):
            for b in (0.2, 0.46):
                m.rod((x + a, b, 0.916), (x + a, b, 0.922), 0.095, "paint#2c2c2f", 12)
        m.rod((x - 0.18, 0.46, 0.922), (x - 0.18, 0.46, 1.06), 0.115, "steel#8f8c86", 12)
        m.rod((x - 0.18, 0.46, 1.06), (x - 0.18, 0.46, 1.075), 0.118, "steel#a5a29b", 12)
        m.rod((x + 0.18, 0.2, 0.925), (x + 0.18, 0.2, 0.96), 0.1, "paint#29292b", 12, 0.125)
        m.rod((x + 0.18, 0.3, 0.95), (x + 0.2, 0.55, 0.97), 0.013, BLACK, 5)
        m.box((x - 0.375, 0, 1.5), (x + 0.375, 0.4, 1.92), STEEL)
        m.box((x - 0.35, 0.4, 1.54), (x + 0.14, 0.405, 1.88), "paint#0f1012")
        m.box((x + 0.2, 0.401, 1.78), (x + 0.33, 0.406, 1.84), "paint#5dffb0!0.12")
    for a, b in uppers:
        m.box((a, 0, 1.5), (b, 0.34, 2.3), front)
        n = max(1, round((b - a) / 0.45))
        for i in range(n):
            x0, x1 = a + (b - a) * i / n + 0.012, a + (b - a) * (i + 1) / n - 0.012
            m.box((x0, 0.34, 1.52), (x1, 0.358, 2.28), front, skip="s")
            m.box((x1 - 0.05, 0.358, 1.56), (x1 - 0.036, 0.375, 1.7), CHROME)


def groceries(m, w=1.2, z=0.92, seed=0):
    r = random.Random(seed)
    m.rbox((-w / 2, 0.1, z), (-w / 2 + 0.3, 0.3, z + 0.2), 0.03, CHROME)  # toaster
    m.rod((-w / 2 + 0.45, 0.2, z), (-w / 2 + 0.45, 0.2, z + 0.22), 0.13, "paint#e8e6e0", 12)  # rice cooker
    m.ball((-w / 2 + 0.45, 0.2, z + 0.22), 0.13, "paint#d6d4ce", 10, (1, 1, 0.4))
    for i in range(6):
        x = -w / 2 + 0.68 + (i % 3) * 0.11
        ramen(m, x, 0.14 + (i // 3) * 0.12, z, i)
    x = w / 2 - 0.25
    m.box((x - 0.09, 0.05, z), (x + 0.09, 0.12, z + 0.28), "paint#c88b2a")
    m.box((x + 0.1, 0.06, z), (x + 0.2, 0.13, z + 0.24), "paint#9c3a2f")
    for i in range(3):
        m.rod((x - 0.2 + i * 0.07, 0.28, z), (x - 0.2 + i * 0.07, 0.28, z + r.uniform(0.12, 0.2)), 0.027, r.choice(("paint#7a2a18", "paint#c9962e", "paint#355c2e")), 7)


def fridge(m, opened=False):
    m.box((-0.42, 0, 0.03), (0.42, 0.62, 1.78), STEEL)
    if not opened:
        m.box((-0.415, 0.62, 0.05), (0.415, 0.69, 1.14), STEEL)
    m.box((-0.415, 0.62, 1.16), (0.415, 0.69, 1.77), STEEL)
    m.rod((-0.34, 0.73, 1.22), (-0.34, 0.73, 1.6), 0.013, CHROME, 6)
    if opened:
        m.box((-0.38, 0.621, 0.12), (0.38, 0.623, 1.1), "paint#f4f7f5!0.12")
        for i, z in enumerate((0.38, 0.66, 0.9)):
            m.box((-0.38, 0.3, z), (0.38, 0.66, z + 0.01), "paint#cfd6d6!0.03")
            for k in range(5):
                can(m, -0.28 + k * 0.13, 0.65, z + 0.01, i + k)
        m.box((-0.43, 0.63, 0.05), (-0.37, 1.32, 1.14), STEEL)
        for z in (0.2, 0.55, 0.85):
            m.box((-0.37, 0.7, z), (-0.27, 1.26, z + 0.09), "paint#e4e7e6")
            for k in range(4):
                m.rod((-0.32, 0.78 + k * 0.13, z + 0.02), (-0.32, 0.78 + k * 0.13, z + 0.24), 0.035, ("paint#b8452e", "paint#e8d9a0", "paint#3f7a4a", "paint#d8d8d8")[k], 7)
    else:
        m.rod((-0.34, 0.73, 0.55), (-0.34, 0.73, 1.08), 0.013, CHROME, 6)
    for i, (x, z, c) in enumerate(((0.05, 1.5, "paint#f0ead6"), (0.22, 1.38, "paint#f5d25a"), (-0.1, 1.33, "paint#8ad0e0"), (0.2, 1.62, "paint#e8745a"))):
        m.box((x - 0.05, 0.69, z - 0.05), (x + 0.06, 0.693, z + 0.06), c)
    m.box((-0.3, 0.1, 1.78), (0.1, 0.4, 2.0), "paint#b08a58")
    m.box((0.14, 0.12, 1.78), (0.38, 0.38, 1.92), "paint#c5302c")


def toilet(m):
    m.rbox((-0.2, 0, 0.38), (0.2, 0.2, 0.78), 0.03, WHITE)
    m.rbox((-0.21, -0.005, 0.78), (0.21, 0.21, 0.82), 0.015, WHITE)
    m.rod((0, 0.42, 0), (0, 0.42, 0.36), 0.13, WHITE, 12, 0.19)
    m.ball((0, 0.44, 0.4), 0.2, WHITE, 12, (0.95, 1.2, 0.22))
    m.rod((0.3, 0.1, 0), (0.3, 0.1, 0.5), 0.01, CHROME, 5)
    m.rod((0.3, 0.1, 0.5), (0.3, 0.1, 0.61), 0.055, "paint#efeee8", 10)


def vanity(m, w=0.8):
    m.box((-w / 2, 0, 0), (w / 2, 0.5, 0.8), "paint#4c3b30", skip="b")
    m.box((-w / 2 - 0.01, 0, 0.8), (w / 2 + 0.01, 0.53, 0.84), "granite#c9c2b4")
    m.rod((0, 0.28, 0.841), (0, 0.28, 0.845), 0.18, WHITE, 14)
    m.rod((0, 0.28, 0.846), (0, 0.28, 0.848), 0.14, "paint#c9c8c2", 14)
    m.rod((0, 0.07, 0.84), (0, 0.07, 0.97), 0.014, CHROME, 6)
    m.rod((0, 0.07, 0.97), (0, 0.18, 0.95), 0.012, CHROME, 6)
    m.box((-w / 2, 0.0, 1.0), (w / 2, 0.015, 1.9), "steel#c9d0d2@0")
    m.box((-0.25, 0.0, 1.98), (0.25, 0.1, 2.06), "paint#f4efe2")
    for i, c in enumerate(("paint#3f8fbf", "paint#e8e6e0", "paint#c5302c")):
        m.rod((w / 2 - 0.08 - i * 0.07, 0.12, 0.84), (w / 2 - 0.08 - i * 0.07, 0.12, 0.94 + i * 0.03), 0.024, c, 7)


def tub(m, w=1.5):
    m.box((-w / 2, 0, 0), (w / 2, 0.72, 0.42), WHITE, skip="bt")
    m.ring(-w / 2, 0, w / 2, 0.1, 0, 0, 0, WHITE)
    for a, b, c, d in ((-w / 2, 0, w / 2, 0.07), (-w / 2, 0.64, w / 2, 0.72), (-w / 2, 0.07, -w / 2 + 0.08, 0.64), (w / 2 - 0.08, 0.07, w / 2, 0.64)):
        m.box((a, b, 0.4), (c, d, 0.45), WHITE)
    m.poly([(-w / 2 + 0.08, 0.07, 0.16), (w / 2 - 0.08, 0.07, 0.16), (w / 2 - 0.08, 0.64, 0.16), (-w / 2 + 0.08, 0.64, 0.16)], "paint#dedcd5")
    m.box((-w / 2, 0.0, 0.45), (w / 2, 0.012, 2.1), "tileFloor#d9d8d2")
    m.rod((-w / 2, 0.7, 2.0), (w / 2, 0.7, 2.0), 0.012, CHROME, 6)
    for i in range(9):  # curtain in folds, pushed to one side
        x = -w / 2 + 0.04 + i * 0.075
        m.poly([(x, 0.69, 0.3), (x + 0.038, 0.74, 0.3), (x + 0.038, 0.74, 1.98), (x, 0.69, 1.98)], TEAL)
        m.poly([(x + 0.038, 0.74, 0.3), (x + 0.075, 0.69, 0.3), (x + 0.075, 0.69, 1.98), (x + 0.038, 0.74, 1.98)], TEAL)
        m.poly([(x + 0.038, 0.735, 0.3), (x, 0.685, 0.3), (x, 0.685, 1.98), (x + 0.038, 0.735, 1.98)], TEAL)
        m.poly([(x + 0.075, 0.685, 0.3), (x + 0.038, 0.735, 0.3), (x + 0.038, 0.735, 1.98), (x + 0.075, 0.685, 1.98)], TEAL)
    m.rod((w / 2 - 0.05, 0.36, 1.95), (w / 2 - 0.2, 0.36, 1.9), 0.012, CHROME, 6)
    m.rod((w / 2 - 0.2, 0.36, 1.9), (w / 2 - 0.24, 0.36, 1.85), 0.05, CHROME, 10)


def dresser(m, w=0.85, h=0.95, seed=0):
    m.box((-w / 2, 0, 0.05), (w / 2, 0.45, h), OAK)
    n = 4
    for i in range(n):
        a, b = 0.08 + (h - 0.12) * i / n, 0.06 + (h - 0.12) * (i + 1) / n
        pull = 0.12 if (i + seed) % 5 == 2 else 0
        m.box((-w / 2 + 0.02, 0.45, a), (w / 2 - 0.02, 0.465 + pull, b), OAK, skip="s")
        for x in (-0.18, 0.18):
            m.box((x - 0.04, 0.465 + pull, (a + b) / 2 - 0.008), (x + 0.04, 0.485 + pull, (a + b) / 2 + 0.008), BLACK)
        if pull:
            m.rbox((-0.25, 0.4, b - 0.02), (0.1, 0.62, b + 0.05), 0.03, MAROON)


def shelf(m, w=0.8, h=1.8, seed=0):
    r = random.Random(seed)
    for x in (-w / 2, w / 2 - 0.02):
        m.box((x, 0, 0), (x + 0.02, 0.3, h), WALNUT, skip="b")
    n = 5
    colours = ("paint#7a2f2a", "paint#2d5c54", "paint#d8a63c", "paint#345083", "paint#d6cfbf", "paint#5d4a72", "paint#2a2b30")
    for i in range(n + 1):
        z = 0.06 + (h - 0.08) * i / n
        m.box((-w / 2 + 0.02, 0, z - 0.02), (w / 2 - 0.02, 0.29, z), WALNUT)
        if i == n:
            break
        x = -w / 2 + 0.04
        while x < w / 2 - 0.16:
            if r.random() < 0.18:
                x += r.uniform(0.05, 0.14)
                continue
            t, q = r.uniform(0.018, 0.045), r.uniform(0.17, 0.25)
            m.box((x, 0.05, z), (x + t, 0.05 + r.uniform(0.15, 0.2), z + q), r.choice(colours), skip="bs")
            x += t + 0.002


def laundry(m, seed=0, n=9, r0=0.42):
    """A heap that never made it to the basket."""
    r = random.Random(seed)
    cols = (GREY, NAVY, MAROON, CREAM, TEAL, "canvas#7c8f6a", "canvas#c9c4ba", "canvas#1f2023")
    for i in range(n):
        a, d = r.uniform(0, math.tau), r.uniform(0, r0)
        x, y, z = math.cos(a) * d, math.sin(a) * d, 0.02 + (r0 - d) * 0.5 * r.random()
        m.ball((x, y, z + 0.05), r.uniform(0.14, 0.22), r.choice(cols), 8, (1.2, 0.9, 0.42), 0.5, seed + i)


def basket(m, seed=0):
    m.rod((0, 0, 0), (0, 0, 0.5), 0.2, "paint#e6e4de", 12, 0.25)
    m.rod((0, 0, 0.38), (0, 0, 0.42), 0.248, "paint#4c8fa0", 12, 0.252)
    q = M()
    laundry(q, seed, 6, 0.15)
    m.v += [m.at @ v + (m.at @ _v(0, 0, 0.46) - m.at @ _v(0, 0, 0)) for v in q.v]
    n = len(m.v) - len(q.v)
    m.f += [tuple(i + n for i in f) for f in q.f]
    m.m += q.m
    m.s += q.s


def _v(*p):
    from lib import Vector
    return Vector(p)


def shoes(m, pairs=5, seed=0):
    r = random.Random(seed)
    cols = ("paint#e6e4de", "paint#26272b", "paint#a33a34", "paint#3a5c8c", "lumber#6b4a30", "paint#c9b27a")
    for i in range(pairs):
        x, c, y = i * 0.27, cols[(i + seed) % 6], r.uniform(0, 0.1)
        for s in (0, 1):
            dx, dy = x + s * 0.11, y + r.uniform(-0.03, 0.06)
            m.rbox((dx - 0.045, dy, 0), (dx + 0.045, dy + 0.27, 0.035), 0.02, "paint#dcd8ce")
            m.rbox((dx - 0.042, dy + 0.02, 0.03), (dx + 0.042, dy + 0.15, 0.11), 0.03, c)
            m.rbox((dx - 0.042, dy + 0.12, 0.03), (dx + 0.042, dy + 0.265, 0.075), 0.025, c)


def bat(m):
    """A cricket bat leaning on the wall, the ball at its foot."""
    p = lambda t, o=0.0: (0.0, 0.26 - 0.22 * t + o, 0.02 + 0.92 * t)
    for a, b, w, d, mat in ((0.0, 0.62, 0.054, 0.022, "lumber#d6b98a"), (0.62, 0.68, 0.03, 0.017, "lumber#d6b98a"), (0.68, 1.0, 0.017, 0.017, "paint#2456a8")):
        q, k = p(a), p(b)
        m.solid([(-w, q[1] - d, q[2]), (w, q[1] - d, q[2]), (-w, q[1] + d, q[2]), (w, q[1] + d, q[2]), (-w, k[1] - d, k[2]), (w, k[1] - d, k[2]), (-w, k[1] + d, k[2]), (w, k[1] + d, k[2])],
                [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], mat)
    q, k = p(0.4), p(0.56)
    m.poly([(0.045, q[1] + 0.024, q[2]), (-0.045, q[1] + 0.024, q[2]), (-0.045, k[1] + 0.024, k[2]), (0.045, k[1] + 0.024, k[2])], "paint#c5302c")
    m.ball((0.17, 0.22, 0.037), 0.037, "paint#8e1f1f", 10)


def poster(m, k=0, w=0.6, h=0.86, z=1.05):
    """Invented prints made of plain shapes."""
    x0, x1, y = -w / 2, w / 2, 0.006

    def tile(a0, b0, a1, b1, c, d=1):
        m.poly([(x0 + w * a1, y + d * 0.0012, z + h * b0), (x0 + w * a0, y + d * 0.0012, z + h * b0), (x0 + w * a0, y + d * 0.0012, z + h * b1), (x0 + w * a1, y + d * 0.0012, z + h * b1)], c)

    def disc(a, b, r, c, d=2, n=20):
        m.poly([(x0 + w * a - math.cos(math.tau * i / n) * r, y + d * 0.0012, z + h * b + math.sin(math.tau * i / n) * r) for i in range(n)], c)

    def tri(pts, c, d=2):
        q = [(x0 + w * a, y + d * 0.0012, z + h * b) for a, b in pts]
        area = sum(p[0] * r[2] - r[0] * p[2] for p, r in zip(q, q[1:] + q[:1]))
        m.poly(q if area < 0 else q[::-1], c)
    k %= 7
    if k == 0:  # Night cricket
        tile(0, 0, 1, 1, "paint#152542")
        disc(0.72, 0.8, 0.075, "paint#f2e6b8")
        tile(0, 0, 1, 0.3, "paint#2f6b3d", 2)
        for i in range(3):
            tile(0.42 + i * 0.06, 0.2, 0.445 + i * 0.06, 0.5, "paint#e8cfa0", 3)
        disc(0.3, 0.55, 0.05, "paint#b3262a", 3)
        words(m, "SIX!", 0.17, 0, y + 0.006, z + h * 0.11, "paint#f0c33c")
    elif k == 1:  # Band that does not exist
        tile(0, 0, 1, 1, "paint#d8492e")
        for i in range(6):
            disc(0.5, 0.58, 0.23 - i * 0.037, "paint#f3dfb4" if i % 2 == 0 else "paint#1f3440", 2 + i, 24)
        words(m, "GULF STATIC", 0.075, 0, y + 0.01, z + h * 0.13, "paint#f3dfb4")
        words(m, "WINTER TOUR", 0.045, 0, y + 0.01, z + h * 0.06, "paint#1f3440")
    elif k == 2:  # Desert road
        tile(0, 0, 1, 1, "paint#f0b25a")
        disc(0.5, 0.52, 0.16, "paint#e85a3a")
        tri(((0, 0.3), (0.3, 0.62), (0.55, 0.3)), "paint#7a3a52", 3)
        tri(((0.45, 0.3), (0.78, 0.56), (1, 0.3)), "paint#5a2d48", 4)
        tile(0, 0, 1, 0.3, "paint#33222f", 5)
        tri(((0.3, 0), (0.48, 0.3), (0.52, 0.3), (0.7, 0)), "paint#8a7a72", 6)
    elif k == 3:  # Rocket
        tile(0, 0, 1, 1, "paint#101a30")
        for i in range(14):
            disc((i * 37 % 97) / 97, (i * 53 % 89) / 89, 0.006, "paint#e8ecf4", 2, 5)
        tile(0.42, 0.3, 0.58, 0.7, "paint#e6e4de", 3)
        tri(((0.42, 0.7), (0.5, 0.86), (0.58, 0.7)), "paint#d23b36", 3)
        tri(((0.32, 0.28), (0.42, 0.42), (0.42, 0.3)), "paint#d23b36", 3)
        tri(((0.58, 0.3), (0.58, 0.42), (0.68, 0.28)), "paint#d23b36", 3)
        tri(((0.44, 0.3), (0.5, 0.1), (0.56, 0.3)), "paint#f5b03a", 3)
    elif k == 4:  # Mountain print
        tile(0, 0, 1, 1, "paint#cfe0e0")
        tri(((-0.0, 0.2), (0.35, 0.75), (0.7, 0.2)), "paint#4a7078", 2)
        tri(((0.35, 0.2), (0.7, 0.62), (1.0, 0.2)), "paint#2f4c58", 3)
        tri(((0.26, 0.61), (0.35, 0.75), (0.44, 0.61)), "paint#f4f4f0", 3)
        tile(0, 0, 1, 0.2, "paint#1f3338", 4)
        disc(0.8, 0.8, 0.05, "paint#e8745a", 3)
    elif k == 5:  # Chess knight blocks
        tile(0, 0, 1, 1, "paint#efe8d8")
        for i in range(4):
            for j in range(5):
                if (i + j) % 2:
                    tile(0.1 + i * 0.2, 0.12 + j * 0.16, 0.3 + i * 0.2, 0.28 + j * 0.16, ("paint#2d5c54", "paint#c5302c", "paint#d8a63c")[(i * 2 + j) % 3], 2)
    else:  # Film night
        tile(0, 0, 1, 1, "paint#241a2e")
        tri(((0.2, 0.1), (0.42, 0.78), (0.58, 0.78), (0.8, 0.1)), "paint#f0d878", 2)
        disc(0.5, 0.8, 0.07, "paint#e6e4de", 3)
        words(m, "LAST BUS HOME", 0.058, 0, y + 0.01, z + h * 0.05, "paint#e8745a")


def whiteboard(m, w=1.2, h=0.8, z=1.05):
    m.box((-w / 2 - 0.02, 0, z - 0.02), (w / 2 + 0.02, 0.018, z + h + 0.02), "steel#a9aaa8")
    m.box((-w / 2, 0.018, z), (w / 2, 0.02, z + h), "paint#f1f2ef@0")
    m.box((-0.3, 0.018, z - 0.04), (0.3, 0.07, z - 0.025), "steel#a9aaa8")
    for i, c in enumerate(("paint#2447a8", "paint#c5302c", "paint#2e7a44")):
        m.rod((-0.2 + i * 0.14, 0.045, z - 0.017), (-0.09 + i * 0.14, 0.045, z - 0.017), 0.008, c, 6)
    y = 0.022
    blue, red, green = "paint#2447a8", "paint#c5302c", "paint#2e7a44"
    for i, s in enumerate(("CALC II  HW 9", "\u222b x e\u02e3 dx = x e\u02e3 \u2212 e\u02e3 + C", "u = x   dv = e\u02e3 dx", "ans: e\u00b2 + 1  ??")):
        words(m, s, 0.075 if i else 0.085, 0.24, y, z + h - 0.09 - i * 0.12, blue if i else red)
    words(m, "RENT  1st", 0.07, -0.4, y, z + h - 0.1, green)
    words(m, "DISHES!!", 0.09, -0.4, y, z + h - 0.24, red)
    words(m, "FINALS DONE", 0.055, -0.4, y, z + h - 0.38, blue)
    for i in range(5):  # Graph
        a = -0.55 + i * 0.07
        m.poly([(a + 0.07, y, z + 0.1 + (i + 1) ** 2 * 0.007), (a, y, z + 0.1 + i ** 2 * 0.007), (a, y, z + 0.108 + i ** 2 * 0.007), (a + 0.07, y, z + 0.108 + (i + 1) ** 2 * 0.007)], green)
    m.box((-0.56, y, z + 0.08), (-0.16, y + 0.001, z + 0.086), blue)
    m.box((-0.56, y, z + 0.08), (-0.553, y + 0.001, z + 0.32), blue)


def string_lights(m, pts, sag=0.12, gap=0.16):
    """Warm bulbs on a wire through a list of points."""
    k = 0
    for p, q in zip(pts, pts[1:]):
        L = math.dist(p, q)
        n = max(2, round(L / gap))
        at = lambda t: tuple(p[i] + (q[i] - p[i]) * t - (4 * sag * t * (1 - t) if i == 2 else 0) for i in range(3))
        for i in range(n):
            a, b = at(i / n), at((i + 1) / n)
            m.rod(a, b, 0.0035, "paint#2b3a2b", 3, caps=False)
            c = ("paint#ffc46a!0.5", "paint#ffb050!0.5", "paint#ffd48a!0.5", "paint#ff7a5a!0.4")[k % 4]
            m.ball((b[0], b[1], b[2] - 0.025), 0.016, c, 5, (1, 1, 1.5))
            k += 1


def lamp(m, h=1.5):
    m.rod((0, 0.2, 0), (0, 0.2, 0.02), 0.14, BLACK, 12)
    m.rod((0, 0.2, 0.02), (0, 0.2, h), 0.012, BLACK, 6)
    m.rod((0, 0.2, h - 0.05), (0, 0.2, h + 0.22), 0.17, "canvas#e9dcc0", 12, 0.12)


def plant(m, seed=0, s=1.0):
    m.rod((0, 0.2, 0), (0, 0.2, 0.3 * s), 0.13 * s, "paint#d8d2c4", 10, 0.17 * s)
    r = random.Random(seed)
    for i in range(9):
        a, t = i * 2.4, r.uniform(0.35, 0.8) * s
        c, d = math.cos(a), math.sin(a)
        b = (c * 0.3 * s, 0.2 + d * 0.3 * s, 0.3 * s + t)
        w = 0.07 * s
        m.rod((0, 0.2, 0.28 * s), (b[0] * 0.6, 0.2 + (b[1] - 0.2) * 0.6, 0.3 * s + t * 0.7), 0.008 * s, "paint#4a6b34", 4, caps=False)
        mid = (b[0] * 0.75, 0.2 + (b[1] - 0.2) * 0.75, b[2] - 0.02)
        for f in (1, -1):
            pts = [(b[0] * 0.45, 0.2 + (b[1] - 0.2) * 0.45, b[2] - 0.15 * s), (mid[0] - d * w, mid[1] + c * w, mid[2]), (b[0] * 1.2, 0.2 + (b[1] - 0.2) * 1.2, b[2] + 0.02), (mid[0] + d * w, mid[1] - c * w, mid[2])]
            m.poly(pts[::f], "paint#3f6e38@0.1")


def rug(m, w, d, a=TEAL, b=CREAM):
    m.box((-w / 2, 0, 0), (w / 2, d, 0.012), a, skip="b")
    for i in range(1, 6):
        y = d * i / 6
        m.box((-w / 2 + 0.08, y - 0.03, 0.012), (w / 2 - 0.08, y + 0.03, 0.014), b, skip="b")


def boxes(m, seed=0):
    m.box((-0.28, 0.05, 0), (0.28, 0.45, 0.34), "paint#b08a58")
    m.box((-0.035, 0.05, 0.34), (0.035, 0.45, 0.343), "paint#d6c29a")
    m.box((-0.2, 0.08, 0.343), (0.18, 0.4, 0.6), "paint#a67f4e")
    words(m, "AMAZEN", 0.07, 0, 0.452, 0.17, "paint#2a2b30")


def backpack(m, c=NAVY):
    m.rbox((-0.16, 0.02, 0), (0.16, 0.2, 0.44), 0.07, c)
    m.rbox((-0.12, 0.17, 0.05), (0.12, 0.26, 0.25), 0.04, c)
    for x in (-0.09, 0.09):
        m.rod((x, 0.02, 0.4), (x, 0.0, 0.1), 0.015, BLACK, 5)


def closet(m, w=1.1, seed=0):
    """Rail of hanging clothes over a shoe shelf."""
    r = random.Random(seed)
    m.rod((-w / 2, 0.25, 1.65), (w / 2, 0.25, 1.65), 0.013, CHROME, 6)
    m.box((-w / 2, 0, 1.75), (w / 2, 0.42, 1.78), WHITE)
    cols = (GREY, NAVY, MAROON, CREAM, TEAL, "canvas#7c8f6a", "canvas#1f2023", MUSTARD)
    x = -w / 2 + 0.05
    while x < w / 2 - 0.05:
        L = r.uniform(0.6, 0.85)
        m.rbox((x - 0.018, 0.04, 1.6 - L), (x + 0.018, 0.46, 1.6), 0.015, r.choice(cols))
        x += r.uniform(0.05, 0.1)
    for i in range(2):
        m.box((-w / 2 + 0.05 + i * 0.5, 0.02, 1.78), (-w / 2 + 0.45 + i * 0.5, 0.36, 2.02), ("paint#b08a58", "paint#5a7a8c")[i])


def curtain(m, w=1.4, h=1.7, z=0.72, mat=NAVY, share=0.3):
    m.rod((-w / 2 - 0.05, 0.05, z + h), (w / 2 + 0.05, 0.05, z + h), 0.011, BLACK, 6)
    for s in (-1, 1):
        n = 5
        for i in range(n):
            a, b = s * (w / 2 - w * share * i / n), s * (w / 2 - w * share * (i + 1) / n)
            p, q = (0.03, 0.075) if i % 2 else (0.075, 0.03)
            quad = [(a, p, z), (b, q, z), (b, q, z + h), (a, p, z + h)]
            m.poly(quad, mat)
            m.poly([(v[0], v[1] - 0.004, v[2]) for v in quad[::-1]], mat)


def door_leaf(m, w=1.0, h=2.08):
    """Hinged at x = 0, y = 0, running along +x."""
    m.box((0, 0, 0.01), (w, 0.04, h), "paint#e4e1d8")
    for y0, y1 in ((-0.004, 0), (0.04, 0.044)):
        for z0, z1 in ((0.2, 0.95), (1.1, 1.95)):
            m.box((0.15, y0, z0), (w - 0.15, y1, z1), "paint#d8d4ca")
    m.rod((w - 0.07, -0.05, 1.0), (w - 0.07, 0.09, 1.0), 0.014, STEEL, 6)
    m.box((w - 0.16, -0.06, 0.99), (w - 0.06, -0.045, 1.01), STEEL)
    m.box((w - 0.16, 0.085, 0.99), (w - 0.06, 0.1, 1.01), STEEL)


def ceiling_light(m, r=0.19, sides=14):
    m.rod((0, 0, -0.05), (0, 0, 0), r, "paint#f4efe2", sides, r + 0.02)


# Simple versions for flats off the route
def box_bed(m, cover=TEAL, made=True, w=1.05, seed=0, **_):
    m.box((-w / 2, 0, 0), (w / 2, 0.05, 0.9), OAK, skip="b")
    m.box((-w / 2, 0.05, 0), (w / 2, 2.0, 0.34), OAK, skip="bs")
    m.box((-w / 2 + 0.02, 0.05, 0.34), (w / 2 - 0.02, 1.98, 0.55), "canvas#e2ded4", skip="bs")
    m.box((-w / 2 - 0.02, 0.6 if made else 0.95, 0.38), (w / 2 + 0.02, 2.01, 0.61 if made else 0.68), cover, skip="b")
    m.rbox((-0.27, 0.1, 0.55), (0.27, 0.46, 0.7), 0.06, "canvas#e6e2d8")


def box_desk(m, w=1.25, screens=1, art=0, seed=0, **_):
    m.box((-w / 2, 0, 0.71), (w / 2, 0.62, 0.745), OAK)
    for x in (-w / 2, w / 2 - 0.04):
        m.box((x, 0.03, 0), (x + 0.04, 0.6, 0.71), OAK, skip="tb")
    for i in range(screens):
        x = 0 if screens == 1 else -0.3 + 0.6 * i
        m.box((x - 0.27, 0.16, 0.86), (x + 0.27, 0.19, 1.19), BLACK, skip="b")
        m.box((x - 0.03, 0.13, 0.745), (x + 0.03, 0.17, 0.9), BLACK, skip="tb")
        lit = (seed + i) % 3 == 0
        m.poly([(x + 0.255, 0.192, 0.875), (x - 0.255, 0.192, 0.875), (x - 0.255, 0.192, 1.175), (x + 0.255, 0.192, 1.175)], "paint#2f6a8a!0.05" if lit else "paint#14161a")
    m.box((-0.2, 0.38, 0.745), (0.2, 0.52, 0.765), BLACK, skip="b")
    m.box((w / 2 - 0.3, 0.1, 0.745), (w / 2 - 0.08, 0.36, 0.82), ("paint#8c2f35", "paint#2d5c54", "paint#d8a63c")[seed % 3], skip="b")


def box_chair(m, colour="canvas#55575a", **_):
    m.rod((0, 0, 0.03), (0, 0, 0.44), 0.03, BLACK, 4, 0.03, False)
    m.box((-0.26, -0.03, 0.02), (0.26, 0.03, 0.06), BLACK, skip="b")
    m.box((-0.03, -0.26, 0.02), (0.03, 0.26, 0.06), BLACK, skip="b")
    m.box((-0.23, -0.23, 0.44), (0.23, 0.23, 0.52), colour)
    m.box((-0.21, 0.2, 0.56), (0.21, 0.27, 1.0), colour)


def box_couch(m, w=1.9, cloth=GREY, seed=0, **_):
    m.box((-w / 2, 0, 0.06), (w / 2, 0.88, 0.4), cloth, skip="b")
    m.box((-w / 2, 0, 0.4), (w / 2, 0.24, 0.86), cloth, skip="b")
    for x in (-w / 2, w / 2 - 0.18):
        m.box((x, 0.24, 0.4), (x + 0.18, 0.88, 0.62), cloth, skip="b")
    m.rbox((-w / 2 + 0.2, 0.22, 0.4), (w / 2 - 0.2, 0.9, 0.52), 0.05, cloth)
    m.box((-w / 2 + 0.24, 0.26, 0.52), (-w / 2 + 0.62, 0.38, 0.86), (MUSTARD, TEAL, MAROON)[seed % 3], skip="b")


def box_coffee(m, **_):
    m.box((-0.5, 0, 0.36), (0.5, 0.5, 0.41), WALNUT)
    for x in (-0.48, 0.44):
        m.box((x, 0.03, 0), (x + 0.04, 0.47, 0.36), WALNUT, skip="tb")
    m.box((-0.3, 0.1, 0.41), (0.0, 0.38, 0.45), "paint#c9a77a", skip="b")


def box_kitchen(m, w=2.8, front="paint#5a4638", **_):
    a, b = 0.3, 1.05
    for x0, x1 in ((-w / 2, a), (b, w / 2)):
        m.box((x0, 0, 0.08), (x1, 0.6, 0.88), front, skip="tb")
        m.box((x0, 0, 0.88), (x1, 0.64, 0.92), "granite#5c5a57", skip="b")
        m.box((x0, 0, 1.5), (x1, 0.34, 2.3), front)
    for i in range(1, 4):
        x = -w / 2 + (a + w / 2) * i / 4
        m.poly([(x + 0.008, 0.602, 0.1), (x - 0.008, 0.602, 0.1), (x - 0.008, 0.602, 0.86), (x + 0.008, 0.602, 0.86)], BLACK)
        m.poly([(x + 0.008, 0.342, 1.52), (x - 0.008, 0.342, 1.52), (x - 0.008, 0.342, 2.28), (x + 0.008, 0.342, 2.28)], BLACK)
    m.box((a, 0, 0), (b, 0.64, 0.91), STEEL, skip="b")
    m.poly([(b - 0.07, 0.642, 0.25), (a + 0.07, 0.642, 0.25), (a + 0.07, 0.642, 0.66), (b - 0.07, 0.642, 0.66)], "paint#101113")
    m.box((a, 0, 1.5), (b, 0.38, 1.92), STEEL)
    m.box((-1.0, 0.14, 0.921), (-0.35, 0.52, 0.926), CHROME, skip="b")
    m.box((-0.2, 0.15, 0.92), (0.1, 0.35, 1.1), "paint#d8d4ca", skip="b")


def box_fridge(m, **_):
    m.box((-0.42, 0, 0), (0.42, 0.68, 1.75), STEEL, skip="b")
    m.box((-0.42, 0.68, 1.13), (0.42, 0.684, 1.15), BLACK, skip="b")
    m.box((0.33, 0.68, 0.6), (0.36, 0.73, 1.05), CHROME)


def simple_poster(m, k=0, **_):
    c = (("paint#152542", "paint#f0c33c"), ("paint#d8492e", "paint#f3dfb4"), ("paint#f0b25a", "paint#7a3a52"), ("paint#2f4c58", "paint#cfe0e0"))[k % 4]
    m.poly([(0.3, 0.006, 1.05), (-0.3, 0.006, 1.05), (-0.3, 0.006, 1.9), (0.3, 0.006, 1.9)], c[0])
    m.poly([(-math.cos(math.tau * i / 9) * 0.17, 0.008, 1.55 + math.sin(math.tau * i / 9) * 0.17) for i in range(9)], c[1])


def heap(m, seed=0, **_):
    r = random.Random(seed)
    for c in (NAVY, MAROON, CREAM):
        m.ball((r.uniform(-.2, .2), r.uniform(-.2, .2), 0.06), 0.2, c, 6, (1.2, 0.9, 0.42), 0.5, seed)


# Placing
def put(b, name, piece, x, y, floor, turn=0.0, solid=None, z=0.0, on=None, health=None, **kw):
    """Stands a piece on the floor of one floor. `solid` = (width, depth, height) stops people; low pieces can be vaulted."""
    base = floor * PITCH + z
    m = M().place(x, y, base, turn)
    piece(m, **kw)
    if solid:
        w, d, h = solid
        c, q = math.cos(turn), math.sin(turn)
        pts = [(x + a * c - e * q, y + a * q + e * c) for a in (-w / 2, w / 2) for e in (0, d)]
        lo, hi = (min(p[0] for p in pts), min(p[1] for p in pts)), (max(p[0] for p in pts), max(p[1] for p in pts))
        b.low(name, lo, hi, base, floor, h, m, supports=b.floor_at(x, y, floor), health=health)
    else:
        b.attach(name, m, on or b.floor_at(x, y, floor))


def hang(b, name, piece, x, y, s, turn, **kw):
    """Puts a piece on the nearest wall of that storey."""
    m = M().place(x, y, s * PITCH, turn)
    piece(m, **kw)
    best = min((n for n, p in b.panels.items() if p["storey"] == s and p["kind"] in ("wall", "partition") and p["size"][1] > 2),
               key=lambda n: _gap(b.panels[n], x, y))
    b.attach(name, m, best)


def _gap(p, x, y):
    q = p["inverse"] @ _v(x, y, p["centre"].z)
    return math.hypot(max(abs(q.x) - p["size"][0] / 2, 0), max(abs(q.y) - p["size"][2] / 2, 0))


def swing(b, name, x, y, s, turn, w=1.0, on=None):
    m = M().place(x, y, s * PITCH, turn)
    door_leaf(m, w)
    b.attach(name, m, on or b.floor_at(x, y, s))


def light(b, name, x, y, s, candela=900, colour=0xfff1dc, radius=5.2, grid=True, panel=True):
    z = s * PITCH + CLEAR
    over = next((r[5] for r in b.rects if r[0] == s + 1 and r[1] <= x <= r[3] and r[2] <= y <= r[4]), None) or b.floor_at(x, y, s)
    if panel:
        m = M().place(x, y, z, 0)
        ceiling_light(m, sides=14 if name.startswith(("next", "ceil", "hall", "Bed", "Bath")) else 8)
        b.attach(name, m, over)
    b.lamp(x, y, z - 0.1, candela, colour, radius, over, grid, direction=(0, 0, -1), angle=1.35, softness=0.35, **({"face": [0.19, 0.045]} if panel else {}))


R = {"up": 0.0, "down": math.pi, "right": -math.pi / 2, "left": math.pi / 2}  # which way a piece faces: +y, -y, +x, -x


def plain(b, s, sign, span, i):
    """An ordinary flat: living room by the corridor, bedrooms by the windows."""
    x0, x1 = span
    full = (s, sign, i) in b.rich
    BED, DESK, CHAIR, SOFA, LOW, KITCHEN, FRIDGE, POSTER, WASH = (bed, desk, chair, couch, coffee, counter, fridge, poster, laundry) if full else (
        box_bed, box_desk, box_chair, box_couch, box_coffee, box_kitchen, box_fridge, simple_poster, heap)
    key = f"u{s}.{'n' if sign < 0 else 'p'}{i}"
    r = random.Random(f"{b.info['slug']}{key}")
    z0, z1 = s * PITCH, s * PITCH + CLEAR
    edge = max(p[0] for p in b.ring) - 0.2, min(p[0] for p in b.ring) + 0.2
    X0, X1 = max(x0 + 0.09, edge[1]), min(x1 - 0.09, edge[0])
    near, far = "down" if sign > 0 else "up", "up" if sign > 0 else "down"  # towards the corridor, towards the windows
    mid = b.line(sign * (b.cor[sign] + 4.7), 1)
    W = X1 - X0
    split = X0 + W * (0.5 if W > 7 else 1)
    wing0, wing1 = X0 < -24.6, X1 > 24.6
    a, c = (X0, mid), (X1, mid)
    want = [W * 0.25, W * 0.75] if W > 7 else [W * 0.5]
    b.part(key + "m", a, c, z0, z1, s, [(b.door_spot(a, c, w, 1.05, 0.12), 1.05, 2.1) for w in want])
    out = lambda x: sign * (abs(b.face(x, 0, 1, sign)) - 0.14)
    if W > 7:
        b.part(key + "d", (split, mid + sign * 0.06), (split, sign * (min(abs(out(split - 0.06)), abs(out(split + 0.06))))), z0, z1, s)
    covers = (TEAL, NAVY, MAROON, MUSTARD, GREY, "canvas#7c8f6a")
    rooms_ = [(X0, split - 0.06), (split + 0.06, X1)] if W > 7 else [(X0, X1)]
    for j, (p, q) in enumerate(rooms_):
        k = f"{key}b{j}"
        c2 = (p + q) / 2
        side = p + 0.62 if r.random() < 0.5 else q - 0.62
        put(b, k + "bed", BED, side, mid + sign * 0.1, s, R[far], cover=r.choice(covers), made=r.random() < 0.6, seed=j)
        other = q - 0.8 if side < c2 else p + 0.8
        put(b, k + "desk", DESK, other, out(other) , s, R[near], screens=r.choice((1, 1, 2)), art=r.randrange(4), tower=False, seed=j + s)
        put(b, k + "chair", CHAIR, other, out(other) - sign * 0.95, s, R[far], gaming=r.random() < 0.5)
        if r.random() < 0.6:
            hang(b, k + "art", POSTER, p + 0.01, mid + sign * 2.4, s, R["right"], k=r.randrange(7))
        light(b, k + "l", c2, mid + sign * 2.3, s, 700)
        if r.random() < 0.5:
            put(b, k + "wash", WASH, c2, mid + sign * 1.6, s, seed=r.randrange(99), n=5, r0=0.3)
    # Living side
    lx0, lx1 = max(X0, -24.0) if wing0 else X0, min(X1, 24.0) if wing1 else X1
    c1 = sign * (b.cor[sign] + 0.09)
    door = b.doors.get((s, sign, span), (lx0 + 1, 0))[0]
    left = door < (lx0 + lx1) / 2
    kx = lx1 - 1.5 if left else lx0 + 1.5
    put(b, key + "kit", KITCHEN, kx, c1, s, R[far], sink=-0.7, stove=0.7, uppers=((-1.4, 0.3), (1.1, 1.4)), w=2.8, front=r.choice(("paint#5a4638", "paint#d9d5ca", "paint#6b5a48")))
    put(b, key + "fr", FRIDGE, kx + (-1.9 if left else 1.9), c1, s, R[far])
    sx = (lx0 + 0.02, "right") if left else (lx1 - 0.02, "left")
    put(b, key + "sofa", SOFA, sx[0], sign * (b.cor[sign] + 2.95), s, R[sx[1]], w=1.9, cloth=r.choice((GREY, NAVY, MAROON, "canvas#8a7a66")), seed=i)
    put(b, key + "ct", LOW, sx[0] + (1.25 if left else -1.25), sign * (b.cor[sign] + 2.95), s, R[sx[1]])
    light(b, key + "l0", (lx0 + lx1) / 2 - 1.6, sign * (b.cor[sign] + 2.3), s, 850)
    light(b, key + "l1", (lx0 + lx1) / 2 + 1.6, sign * (b.cor[sign] + 2.3), s, 850)
    b.mark("Flats", f"flat {'north' if sign < 0 else 'south'} {i + 1}, floor {s + 1}", (lx0 + lx1) / 2, sign * (b.cor[sign] + 2.0), z0)


def side(b, s, q, y0, y1, i):
    """Flats at the two ends, between the wings."""
    full = False
    BED, DESK, CHAIR, SOFA, LOW, KITCHEN, FRIDGE, POSTER, WASH = (bed, desk, chair, couch, coffee, counter, fridge, poster, laundry) if full else (
        box_bed, box_desk, box_chair, box_couch, box_coffee, box_kitchen, box_fridge, simple_poster, heap)
    key = f"v{s}.{'e' if q > 0 else 'w'}{i}"
    r = random.Random(f"{b.info['slug']}{key}")
    z0, z1 = s * PITCH, s * PITCH + CLEAR
    out = abs(b.face(0, 0.0, 0, q)) - 0.13
    x = b.line(q * 18.2, 0)
    a, c = (x, y0 + 0.08), (x, y1 - 0.08)
    b.part(key + "m", a, c, z0, z1, s, [(b.door_spot(a, c, w, 1.05, 0.12), 1.05, 2.1) for w in ((y1 - y0) * 0.5,)])
    face_in, face_out = ("left", "right") if q > 0 else ("right", "left")
    put(b, key + "bed", BED, x + q * 1.4, y0 + 0.1, s, R["up"], cover=r.choice((TEAL, NAVY, MAROON, GREY)), made=r.random() < 0.5, w=1.4, seed=i)
    put(b, key + "bed2", BED, x + q * 1.4, y1 - 0.1, s, R["down"], cover=r.choice((TEAL, NAVY, MUSTARD, GREY)), seed=i + 3)
    put(b, key + "desk", DESK, q * (out - 1.2), y1 - 0.1, s, R["down"], screens=2, art=i + s, seed=s)
    put(b, key + "chair", CHAIR, q * (out - 1.2), y1 - 1.05, s, R["up"])
    put(b, key + "sofa", SOFA, q * 15.4, y0 + 0.1, s, R["up"], cloth=r.choice((GREY, NAVY, MAROON)), seed=i)
    put(b, key + "ct", LOW, q * 15.4, y0 + 1.4, s, R["up"])
    put(b, key + "kit", KITCHEN, q * 15.6, y1 - 0.1, s, R["down"], sink=-0.7, stove=0.7, uppers=((-1.4, 0.3), (1.1, 1.4)), w=2.8)
    for k, px in enumerate((14.2, 16.9, 20.4)):
        light(b, f"{key}l{k}", q * px, (y0 + y1) / 2, s, 850)
    b.mark("Flats", f"flat {'east' if q > 0 else 'west'} {i + 1}, floor {s + 1}", q * 15.2, (y0 + y1) / 2, z0)


# The roommates' flat
HOME = dict(x0=-18.4, x1=-5.6, live=-13.5, bath0=-10.25, bath1=-8.65, hall0=-16.85, hall1=-14.95)


def home(b, s=2):
    H = HOME
    first = len(b.lights)
    z0, z1 = s * PITCH, s * PITCH + CLEAR
    L, A, B, E = H["live"], b.line(H["bath0"], 0), b.line(H["bath1"], 0), H["x1"]
    Y0, Y1, Y2, Y3 = -20.99, b.line(H["hall0"], 1), b.line(H["hall1"], 1), -b.cor[-1] + 0.08
    Y0b = -20.74
    D, P = 1.12, "drywall#e2e0d9@0"

    def wall(name, a, c, doors=(), mat=P, **k):
        spots = [(b.door_spot(a, c, w, d, 0.12, 0.6), d, 2.1) for w, d in doors]
        b.part("home." + name, a, c, z0, z1, s, spots, mat, **k)
        n = math.dist(a, c)
        return [(a[0] + (c[0] - a[0]) * w / n, a[1] + (c[1] - a[1]) * w / n) for w, _, _ in spots]
    ACCENT = "drywall#5a7f88@0"
    # Living side: from the window to the corridor, open where the hall meets it
    b.part("home.tv", (L, Y0 - 0.02), (L, Y1 + 0.06), z0, z1, s, (), ACCENT, P, 0.12, caps=True)
    b.part("home.kit", (L, Y2 - 0.06), (L, Y3), z0, z1, s, (), P, P, 0.12, caps=True)
    wall("ha", (L, Y1), (E - 0.09, Y1), ((0.8, D), (6.35, D)))
    wall("hb", (L, Y2), (E - 0.09, Y2), ((1.6, D), (6.35, D)))
    d1 = wall("ba", (A, Y0b - 0.2), (A, Y1), ((1.2, 1.08),))
    d2 = wall("bb", (B, Y0b), (B, Y1), ((3.15, 1.08),))
    d3 = wall("bc", (A, Y2), (A, Y3), ((1.0, 1.08),))
    d4 = wall("bd", (B, Y2), (B, Y3), ((3.1, 1.08),))
    wall("s1", (A, -18.66), (B, -18.66))
    wall("s2", (A, -13.1), (B, -13.1))
    rooms_ = {"Bedroom 1": (L, Y0, A, Y1), "Bedroom 2": (B, Y0b, E, Y1), "Bedroom 3": (L, Y2, A, Y3), "Bedroom 4": (B, Y2, E, Y3)}
    for n, (p, q, u, v) in rooms_.items():
        m = M()
        m.poly([(p + .06, q + .06, z0 + 0.008), (u - .06, q + .06, z0 + 0.008), (u - .06, v - .06, z0 + 0.008), (p + .06, v - .06, z0 + 0.008)], "carpet#8d877c@0.35")
        b.attach(n + " carpet", m, b.floor_at((p + u) / 2, (q + v) / 2, s))
        b.mark("Home", n, (p + u) / 2 + 0.1, (q + v) / 2 + 0.2, z0)
        light(b, n + " light", (p + u) / 2, (q + v) / 2, s, 950, radius=5.0)
    for n, y0, y1 in (("Bath 1", Y0b, -18.66), ("Bath 2", -18.66, Y1), ("Bath 3", Y2, -13.1), ("Bath 4", -13.1, Y3)):
        m = M()
        m.poly([(A + .06, y0 + .06, z0 + 0.008), (B - .06, y0 + .06, z0 + 0.008), (B - .06, y1 - .06, z0 + 0.008), (A + .06, y1 - .06, z0 + 0.008)], "tileFloor#c2bcae@0.3")
        b.attach(n + " tiles", m, b.floor_at((A + B) / 2, (y0 + y1) / 2, s))
        light(b, n + " light", (A + B) / 2, (y0 + y1) / 2, s, 500, radius=3.0)
        west = n in ("Bath 1", "Bath 3")  # door on the west wall
        low = n in ("Bath 1", "Bath 3")
        # Tub along the wall away from the door, sink and toilet beside it.
        ty, face = (y0 + 0.08, "up") if n in ("Bath 1",) else (y1 - 0.08, "down") if n in ("Bath 4", "Bath 2") else (y1 - 0.08, "down")
        put(b, n + " tub", tub, (A + B) / 2, ty, s, R[face], (1.44, 0.72, 0.45), w=1.44)
        wx, wf = (B - 0.07, "left") if west else (A + 0.07, "right")
        span = (ty + 0.8, y1) if face == "up" else (y0, ty - 0.8)
        put(b, n + " sink", vanity, wx, span[0] + 0.42, s, R[wf], w=0.6)
        put(b, n + " toilet", toilet, wx, span[1] - 0.3, s, R[wf])
    b.lamp((A + B) / 2, -19.6, z0 + 1.9, 25, 0xffe0b0, 2.0, b.floor_at(-9.5, -19.5, s), False)

    # Posts in the corners of the bay carry the floor above once the stone has taken the wall
    for i, x in enumerate((H["x0"] + 0.2, L - 0.16)):
        m = M()
        m.box((-0.09, -0.09, -CLEAR / 2), (0.09, 0.09, CLEAR / 2), P, skip="tb")
        b.panel(f"home.post{i}", m, (x, -21.34, z0 + CLEAR / 2), 0, "column", "steelColumn", s, [0.18, CLEAR, 0.18], inside=1)
    for name, p in b.panels.items():
        if name.startswith(f"f{s + 1}.n") and H["x0"] - 0.1 < p["centre"].x < L + 0.1 and p["centre"].y < -18:
            p["obj"]["need"] = 0.12
    # Living room
    cx = (H["x0"] + L) / 2
    lx = H["x0"] + 0.1
    put(b, "rug", rug, cx + 0.05, -20.6, s, 0, w=2.7, d=2.5)
    put(b, "couch", couch, lx, -19.1, s, R["right"], (2.5, 0.92, 0.6), health=1500, w=2.5, cloth="canvas#4a4c50@0.3", seed=2)
    put(b, "couch end", couch, lx + 1.72, -17.0, s, R["down"], (1.5, 0.92, 0.6), health=1500, w=1.5, cloth="canvas#4a4c50@0.3", seed=5)
    put(b, "throw", throw, lx + 1.9, -17.0, s, R["down"], w=0.6)
    put(b, "low table", coffee, cx - 0.1, -18.95, s, R["right"], (1.1, 0.55, 0.42))
    put(b, "tv", tv, L - 0.07, -19.0, s, R["left"], (1.9, 0.42, 0.55))
    b.lamp(L - 0.45, -19.0, z0 + 1.05, 34, 0x9fb4ff, 5.5, b.floor_at(L - 0.5, -19, s), False)
    hang(b, "whiteboard", whiteboard, H["x0"] + 0.095, -14.2, s, R["right"])
    hang(b, "poster cricket", poster, H["x0"] + 0.095, -19.75, s, R["right"], k=0, z=1.25)
    hang(b, "poster band", poster, H["x0"] + 0.095, -18.9, s, R["right"], k=1, z=1.3)
    hang(b, "poster road", poster, H["x0"] + 0.095, -18.05, s, R["right"], k=2, z=1.22)
    m = M()
    x0, x1 = H["x0"] + 0.12, L - 0.1
    string_lights(m, [(x1, -16.7, z0 + 2.5), (x1, -18.6, z0 + 2.55), (x1, -20.6, z0 + 2.62), (x1 - 0.3, -21.38, z0 + 2.6), (-15.9, -21.4, z0 + 2.58), (x0 + 0.2, -21.38, z0 + 2.6), (x0, -20.4, z0 + 2.6), (x0, -18.4, z0 + 2.5), (x0, -16.4, z0 + 2.55)])
    party = min((n for n in b.panels if n.startswith(f"p{s}.-1.-184.")), key=lambda n: abs(b.panels[n]["centre"].y + 14))
    b.attach("string lights", m, party)
    for x, y in ((x1 - 0.2, -18.6), (x1 - 0.3, -20.9), (x0 + 0.3, -20.9), (x0 + 0.2, -18.2)):
        b.lamp(x, y, z0 + 2.4, 17, 0xffb35c, 5.0, party, False)
    put(b, "floor lamp", lamp, lx + 0.25, -20.95, s, 0)
    b.lamp(lx + 0.25, -20.7, z0 + 1.6, 80, 0xffcf94, 5.0, b.floor_at(lx + .3, -20.7, s))
    put(b, "plant", plant, L - 0.35, -20.95, s, 0, seed=3, s=1.1)
    put(b, "table", table, lx + 0.55, -15.35, s, 0, None, w=0.85)
    b.low("table solid", (lx + 0.1, -15.8), (lx + 1.0, -14.9), z0, s, 0.75, supports=b.floor_at(lx + .5, -15.3, s))
    m = M().place(lx + 0.55, -15.35, z0 + 0.75, 0.2)
    m.box((-0.18, -0.13, 0), (0.18, 0.13, 0.015), "steel#8f9294")  # laptop
    m.box((-0.18, 0.12, 0.012), (0.18, 0.135, 0.24), "steel#8f9294")
    m.box((-0.165, 0.118, 0.03), (0.165, 0.12, 0.225), "paint#dfe8f0!0.05")
    for i in range(6):
        m.box((-0.36 + 0.01 * i, -0.3, 0.002 * i), (-0.12 + 0.01 * i, -0.02 - 0.01 * i, 0.002 * i + 0.002), "paint#f0ede2")
    ramen(m, 0.3, -0.2, 0, 1)
    ramen(m, 0.32, 0.1, 0, 2)
    mug(m, -0.3, 0.25, 0, "paint#2f5a7a")
    can(m, 0.1, -0.3, 0, 0)
    b.attach("homework", m, b.floor_at(lx + .5, -15.3, s))
    for i, (dx, dy, t) in enumerate(((1.12, 0.05, 1.75), (0.1, -0.98, 0.1), (0.05, 0.95, 3.0))):
        put(b, f"dining chair {i}", stool, lx + 0.5 + dx * (0.9 if i == 0 else 1), -15.35 + dy, s, t)

    # Kitchen
    put(b, "counter", counter, L - 0.07, -13.2, s, R["left"], (2.1, 0.62, 0.92), w=2.1, stove=-0.1, uppers=((-1.05, -0.48), (0.28, 1.05)))
    put(b, "worktop things", lambda m: groceries(m, 0.6, 0.92, 4), L - 0.07, -13.95, s, R["left"])
    put(b, "peninsula", counter, L - 1.16, -14.72, s, R["up"], (1.95, 0.64, 0.92), w=1.95, sink=0.1)
    put(b, "worktop food", lambda m: groceries(m, 1.7, 0.92, 9), L - 1.16, -14.72, s, R["up"])
    put(b, "fridge", fridge, L - 0.07, -11.62, s, R["left"], (0.84, 0.66, 1.78), opened=True)
    b.lamp(L - 0.95, -11.62, z0 + 0.95, 22, 0xe8f4ff, 3.6, b.floor_at(L - 1, -11.6, s), False)
    b.lamp(L - 0.55, -13.25, z0 + 1.42, 9, 0xffc98a, 4.2, b.floor_at(L - 1, -13, s), False, direction=(0, 0, -1), angle=1.35, softness=0.6)  # the hood light someone always leaves on
    put(b, "bin", lambda m: (m.rod((0, 0.2, 0), (0, 0.2, 0.62), 0.17, STEEL, 12, 0.19), m.ball((0, 0.2, 0.62), 0.2, "paint#e9e9e4", 8, (1, 1, 0.5), 0.5, 3)), L - 2.0, Y3 - 0.02, s, R["down"])
    put(b, "bottles", lambda m: [m.rod((i * 0.09, 0.1, 0), (i * 0.09, 0.1, 0.3), 0.035, ("paint#2e6a44", "paint#8fb8c8", "paint#6a3a1c")[i % 3], 7, 0.03) for i in range(5)], L - 1.7, Y3 - 0.02, s, R["down"])
    # Door side
    dx = b.doors[(s, -1, (H["x0"], E))][0]
    put(b, "mat", lambda m: m.box((-0.42, 0.1, 0), (0.42, 0.65, 0.012), "canvas#5b4a3a"), dx, Y3, s, R["down"])
    put(b, "shoes", shoes, dx + 0.75, Y3 - 0.32, s, 0, pairs=5, seed=1)
    put(b, "shoe rack", lambda m: [m.box((-0.55, 0, 0.1 + i * 0.2), (0.55, 0.28, 0.12 + i * 0.2), WALNUT) for i in range(2)] + [m.box((x - 0.012, 0, 0), (x + 0.012, 0.28, 0.42), WALNUT) for x in (-0.55, 0.55)], lx, -12.3, s, R["right"])
    m = M().place(lx + 0.02, -12.8, z0 + 0.12, 0)
    m.at = m.at @ _turn(-math.pi / 2)
    shoes(m, 4, 3)
    b.attach("shoes on rack", m, b.floor_at(lx, -12.3, s))
    put(b, "bat", bat, lx, -13.25, s, R["right"])
    put(b, "bag", backpack, lx, -11.55, s, R["right"])
    hang(b, "hooks", lambda m: (m.box((-0.4, 0, 1.62), (0.4, 0.02, 1.7), WALNUT), m.rbox((-0.36, 0.03, 0.95), (-0.06, 0.15, 1.62), 0.05, MAROON), m.rbox((0.02, 0.03, 1.0), (0.3, 0.13, 1.62), 0.05, "canvas#3c4a3a")), H["x0"] + 0.09, -12.3, s, R["right"])
    swing(b, "front door", dx - 0.53, Y3 - 0.06, s, -math.pi / 2 - 0.12)
    for x, y in ((cx, -19.2), (cx, -16.0), (cx - 0.6, -12.7), (L - 1.4, -12.7)):
        light(b, f"ceiling {y}{x:.0f}", x, y, s, 950, radius=5.5)
    hall_y = (Y1 + Y2) / 2
    for x in (-11.9, -7.6):
        light(b, f"hall {x}", x, hall_y, s, 600, radius=4.5)
    hang(b, "poster hall", poster, -9.5, Y1 + 0.065, s, R["up"], k=4)
    put(b, "hall wash", laundry, -6.15, hall_y - 0.1, s, seed=11, n=8, r0=0.32)

    # Bedroom 1: the streamer
    put(b, "bed 1", bed, A - 0.62, Y1 - 0.08, s, R["down"], (1.05, 2.0, 0.6), cover=NAVY, made=False, seed=1)
    put(b, "desk 1", desk, L + 0.07, -19.75, s, R["right"], (1.75, 0.64, 0.75), w=1.75, screens=3, art=0, top=BLACK, seed=1)
    put(b, "chair 1", chair, L + 1.15, -19.55, s, R["right"] + 0.4)
    b.lamp(L + 0.6, -19.75, z0 + 1.15, 30, 0x86a8ff, 4.2, b.floor_at(L + 1, -19.7, s), False)
    b.lamp(L + 0.75, -20.3, z0 + 0.35, 7, 0xd04cff, 2.6, b.floor_at(L + 1, -19.7, s), False)
    hang(b, "poster 1", poster, L + 0.065, -18.2, s, R["right"], k=3)
    hang(b, "poster 1b", poster, A - 0.065, -17.6, s, R["left"], k=6, z=1.2)
    hang(b, "curtain 1", curtain, -11.8, -21.0, s, R["up"], share=0.28)
    put(b, "wash 1", laundry, L + 1.7, -17.9, s, seed=2, n=10)
    put(b, "cans 1", lambda m: [can(m, 0.1 * i, 0.05 * (i % 3), 0, i, i == 2) for i in range(5)], L + 1.0, -20.75, s)
    put(b, "led 1", lambda m: m.box((-1.2, 0.0, 2.62), (1.2, 0.012, 2.64), "paint#8a4cff!0.25"), L + 0.062, -19.4, s, R["right"])
    # Bedroom 2: the engineer
    put(b, "bed 2", bed, E - 0.72, Y0b + 0.1, s, R["up"], (1.05, 2.0, 0.6), cover=MUSTARD, seed=2)
    put(b, "desk 2", desk, B + 0.07, -19.7, s, R["right"], (1.4, 0.64, 0.75), w=1.4, screens=2, art=1, glow="paint#4dd8ff!0.1", seed=2)
    put(b, "chair 2", chair, B + 1.05, -19.6, s, R["right"] - 0.5, colour="paint#3a6fd0")
    b.lamp(B + 0.6, -19.7, z0 + 1.1, 18, 0x9fc4ff, 3.8, b.floor_at(B + 1, -19.7, s), False)
    hang(b, "board 2", lambda m: whiteboard(m, 1.1, 0.7, 1.15), E - 0.1, -17.8, s, R["left"])
    put(b, "books 2", shelf, E - 0.55, Y1 - 0.08, s, R["down"], (0.8, 0.3, 1.8), seed=4)
    hang(b, "curtain 2", curtain, -7.1, Y0b + 0.0, s, R["up"], mat=GREY)
    put(b, "bag 2", backpack, B + 1.5, Y0b + 0.05, s, 0, c=MAROON)
    # Bedroom 3: the one who lifts
    put(b, "bed 3", bed, L + 0.65, Y3 - 0.05, s, R["down"], (1.05, 2.0, 0.6), cover=MAROON, made=False, seed=7)
    put(b, "desk 3", desk, A - 0.07, -11.8, s, R["left"], (1.2, 0.64, 0.75), w=1.2, screens=1, art=3, tower=False, seed=6)
    put(b, "chair 3", chair, A - 1.0, -11.9, s, R["left"] + 0.7, gaming=False, colour="canvas#3f5a6a")
    b.lamp(A - 0.6, -11.8, z0 + 1.1, 14, 0xcfe0ff, 3.6, b.floor_at(A - 1, -11.8, s), False)
    put(b, "wash 3", laundry, L + 1.9, -13.1, s, seed=5, n=14, r0=0.5)
    put(b, "basket 3", basket, L + 0.45, Y2 + 0.45, s, seed=6)
    put(b, "weights", lambda m: [(m.rod((i * 0.3, 0.1, 0.08), (i * 0.3, 0.36, 0.08), 0.015, CHROME, 6), m.rod((i * 0.3, 0.06, 0.08), (i * 0.3, 0.14, 0.08), 0.08, BLACK, 6), m.rod((i * 0.3, 0.32, 0.08), (i * 0.3, 0.4, 0.08), 0.08, BLACK, 6)) for i in range(3)], L + 0.2, -13.6, s, 0)
    hang(b, "poster 3", poster, L + 0.065, -14.2, s, R["right"], k=5)
    # Bedroom 4: plants and noodles
    put(b, "bed 4", bed, E - 0.72, Y3 - 0.05, s, R["down"], (1.05, 2.0, 0.6), cover="canvas#7c8f6a", seed=8)
    put(b, "desk 4", desk, B + 1.3, Y2 + 0.08 - 0.0, s, R["up"], None, w=1.1, screens=1, art=2, tower=False, seed=3) if False else None
    put(b, "desk 4", desk, E - 0.1, -14.2, s, R["left"], (1.15, 0.64, 0.75), w=1.15, screens=1, art=2, tower=False, seed=3)
    put(b, "chair 4", chair, E - 1.05, -14.3, s, R["left"] - 0.4, gaming=False, colour="canvas#6a5a3f")
    b.lamp(E - 0.6, -14.2, z0 + 1.1, 14, 0xb8a0ff, 3.6, b.floor_at(E - 1, -14.2, s), False)
    put(b, "crate", lambda m: (m.box((-0.3, 0, 0), (0.3, 0.4, 0.3), "paint#b08a58"), [ramen(m, -0.2 + (i % 4) * 0.13, 0.12 + (i // 4) * 0.14, 0.3, i) for i in range(8)]), B + 0.45, Y3 - 0.05, s, R["down"])
    put(b, "plants 4", plant, B + 1.3, Y3 - 0.05, s, R["down"], seed=8, s=0.8)
    hang(b, "poster 4", poster, E - 0.1, -12.5, s, R["left"], k=2, z=1.2)
    put(b, "boxes 4", boxes, B + 0.42, Y2 + 0.1, s, R["up"])
    for n, (x, y) in dict(d1=d1[0], d2=d2[0], d3=d3[0], d4=d4[0]).items():
        b.mark("Home", f"Bath {n[1]} door", x, y, z0)
    for spec in b.lights[first:]:
        spec["zone"] = "home"
    b.zones = {"home": [H["x0"], -21.6, E, Y3, z0 - 0.5, z1]}
    b.mark("Home", "Front door", dx, -b.cor[-1], z0, "1.14 m wide, no closed leaf in the opening")
    b.mark("Home", "Player start", cx - 0.1, -13.1, z0, "faces the balcony wall")
    b.mark("Home", "Living room", L - 0.95, -17.3, z0)
    b.mark("Home", "Wall: blast here", cx, -21.05, z0 + 1.25, "0.4 m inside the wall, radius 3.7")
    b.mark("Home", "Stone comes to rest", cx + 0.75, -17.6, z0, "beside the end of the couch")
    b.mark("Home", "Kitchen", L - 1.5, -12.6, z0)
    b.mark("Home", "Hall", -9.5, hall_y, z0)
    b.mark("Home", "Balcony", cx, -22.35, z0)


def _turn(a):
    from mini import Matrix
    return Matrix.Rotation(a, 4, "Z")


def neighbour(b, s=2, x0=-5.6, x1=3.4):
    """Next door: two bedrooms, half packed for the holidays."""
    z0, z1 = s * PITCH, s * PITCH + CLEAR
    X, Y1, Y3, Y0 = b.line(-0.6, 0), -16.2, -b.cor[-1] + 0.08, -20.74
    a, c = (X, Y0), (X, Y3)
    p = [(b.door_spot(a, c, w, 1.14, 0.12, 0.9), 1.14, 2.1) for w in (3.3, 7.0)]
    b.part("next.a", a, c, z0, z1, s, p, "drywall#e2ded4@0")
    b.part("next.b", (X + 0.06, Y1), (x1 - 0.09, Y1), z0, z1, s, (), "drywall#e2ded4@0")
    b.attach("next carpet", _flat([(X + .06, Y0, x1 - .1, Y1 - .06), (X + .06, Y1 + .06, x1 - .1, Y3)], z0 + 0.008, "carpet#8d877c@0.35"), b.floor_at(1.4, -18, s))
    put(b, "next couch", couch, x0 + 0.1, -18.4, s, R["right"], (2.1, 0.92, 0.6), w=2.1, cloth="canvas#7a6a56", seed=8)
    put(b, "next low table", coffee, x0 + 1.5, -18.4, s, R["right"], (1.1, 0.55, 0.42))
    put(b, "next tv", tv, X - 0.07, -19.2, s, R["left"], (1.9, 0.42, 0.55), on=False)
    put(b, "next kitchen", counter, x0 + 1.55, Y3, s, R["down"], (2.7, 0.62, 0.92), w=2.7, sink=-0.6, stove=0.6, uppers=((-1.35, 0.2), (1.0, 1.35)))
    put(b, "next fridge", fridge, x0 + 0.1, -12.4, s, R["right"], (0.84, 0.66, 1.78))
    put(b, "next table", table, x0 + 1.4, -14.6, s, 0, None, w=0.9)
    b.low("next table solid", (x0 + 0.95, -15.05), (x0 + 1.85, -14.15), z0, s, 0.75, supports=b.floor_at(x0 + 1.4, -14.6, s))
    for i, t in enumerate((0, 1.6, 3.1, 4.7)):
        put(b, f"next chair {i}", stool, x0 + 1.4 + math.sin(t) * 0.75, -14.6 - math.cos(t) * 0.75, s, t)
    put(b, "next boxes", boxes, X - 0.45, Y0 + 0.1, s, 0)
    put(b, "next bed 1", bed, x1 - 0.8, Y0 + 0.08, s, 0, (1.4, 2.0, 0.6), w=1.4, cover="canvas#b8a0a8", seed=4)
    put(b, "next bed 2", bed, x1 - 0.8, Y3 - 0.02, s, R["down"], (1.05, 2.0, 0.6), cover=TEAL, made=False, seed=9)
    put(b, "next drawers", dresser, X + 1.0, Y1 - 0.08, s, R["down"], (0.85, 0.47, 0.95), seed=2)
    put(b, "next desk", desk, x1 - 0.1, -15.3 + 0.0, s, R["left"], (1.2, 0.64, 0.75), w=1.2, screens=1, art=1, seed=12)
    put(b, "next case", lambda m: (m.rbox((-0.25, 0.05, 0.03), (0.25, 0.3, 0.7), 0.05, "paint#2d5c54"), m.rod((-0.12, 0.17, 0.7), (-0.12, 0.17, 0.95), 0.01, CHROME, 5), m.rod((0.12, 0.17, 0.7), (0.12, 0.17, 0.95), 0.01, CHROME, 5)), X - 1.0, Y3 - 0.3, s, R["down"])
    put(b, "next plant", plant, x0 + 0.4, Y0 + 0.05, s, 0, seed=1, s=1.2)
    put(b, "next rug", rug, x0 + 1.9, -19.7, s, 0, w=2.0, d=2.4, a=MAROON)
    hang(b, "next poster", poster, x0 + 0.095, -18.8, s, R["right"], k=4, z=1.2)
    hang(b, "next poster 2", poster, x0 + 0.095, -18.0, s, R["right"], k=5, z=1.2)
    for i, (x, y) in enumerate(((x0 + 2.4, -18.6), (x0 + 2.4, -13.4), (1.4, -18.5), (1.4, -13.5))):
        light(b, f"next light {i}", x, y, s, 1350, radius=5.5)
    d = b.doors[(s, -1, (x0, x1))]
    b.mark("Neighbour", "Neighbour's door", d[0], -b.cor[-1], z0, "opening without a leaf, for the stage's own door")
    b.mark("Neighbour", "Neighbour's living room", x0 + 2.7, -16.2, z0)
    b.mark("Neighbour", "Wall between the flats", x0, -18.0, z0 + 1.2, "drywall: a shot, a kick or a blast opens bedroom 2")
    b.mark("Neighbour", "Bedroom", 1.0, -18.0, z0)


def _flat(rects, z, mat):
    m = M()
    for a, b, c, d in rects:
        m.poly([(a, b, z), (c, b, z), (c, d, z), (a, d, z)], mat)
    return m
