# The furniture of a biology building. Runs inside model.py, before dress.py. Every piece is drawn round a point on the floor:
# x along the wall behind it, y out into the room, z up. `solid` gives it a panel of its own (cover, breakable), `loose` draws
# it into the floor it stands on.
import random  # noqa: E402

rnd = random.Random(39992)
OAK, PINE, IRON, CHROME, WHITE = "planks#94683c@0.15", "planks#b08c5c@0.15", "paint#3a3d3f@0.2", "steel#a9adaf@0.1", "paint#dcdcd4@0.1"
CREAM, BONE, SLATE, BRASS = "paint#e8e0c8@0.1", "paint#d9cba8@0.35", "granite#2a2b2d@0.1", "paint#b48a3c@0.2"
COPPER, RUBBER, AMBER = "steel#b8693f@0.3", "paint#7a3526@0.2", "paint#a87a35@0.1"
DT = [q.dado_top for q in LOOKS]
BODY = ["paint#6f8a8c@0.2", "planks#a07a4c@0.15", "paint#c9cfbf@0.12", "paint#d4d6d0@0.12"]


class In(Mesh):
    """Lets a drawing made round a point on the floor land in a mesh with other axes."""
    def __init__(self, m, F, z): self.m, self.F, self.z = m, F, z
    def face(self, points, material, toward=None, normals=None): F, z = self.F, self.z; self.m.face([F(p[0], p[1], z + p[2]) for p in points], material, F.way(*toward) if toward else None, [F.way(*n) for n in normals] if normals else None)
    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), **more): return self.m.text(words, self.F(at[0], at[1], self.z + at[2]), height, material, depth, right=self.F.way(*right), **more)


def G_(F, u, v, turn=0.0): return lab.Frame(*F(u, v), F.angle + turn)
def solid(G, name, w, d, high, k, build="woodDoor", kind="parapet", z=0.0, set_=None, numbered=True, **more):
    zz = L[k] + z; p = kit.panel(s.name(name) if numbered else name, kind, build, (G.x, G.y, zz + high / 2), G.angle, 0, (w, high, d), k, set=set_, **more); return p.mesh((G.x, G.y, zz), True)
def loose(G, k, reach=0.3): return In(b.on(*G(0, reach), L[k]), G, L[k])
def over(G, k): return In(b.above(G.x, G.y, L[k]), G, L[k])
def pick(*of): return of[int(rnd.random() * len(of))]


# ---- Small things that lie on tops.
def bottle(m, x, y, z, big=1.0, back="z-"):
    if z > 1.6: back += " z+"
    r, hh = 0.045 * big, rnd.uniform(0.12, 0.2) * big; m.box((x - r, y - r, z), (x + r, y + r, z + hh), pick("paint#6b3d1c@0.1", "paint#dfe6e4@0.05", "paint#3d6f8f@0.1", "paint#c9bb95@0.1", "paint#5b7d58@0.1"), back); m.box((x - r * 0.5, y - r * 0.5, z + hh), (x + r * 0.5, y + r * 0.5, z + hh + 0.035), pick(WHITE, "paint#24282c@0.1", "paint#a3292b@0.1"), "z- x- x+ y-" if back != "z-" else "z- x- x+")
def flask(m, x, y, z, mat=None): m.lathe([(0.07, 0), (0.018, 0.18)], (x, y, z), mat or pick("paint#cfe0dd@0.05", "paint#8fb7a0@0.05", "paint#d2b36a@0.05"), 5)
def tubes(m, x, y, z):
    m.box((x - 0.13, y - 0.04, z), (x + 0.13, y + 0.04, z + 0.06), pick("paint#d46a2a@0.1", "paint#3b6f94@0.1", PINE), "z-"); [m.box((x - 0.11 + i * 0.075, y - 0.012, z + 0.06), (x - 0.075 + i * 0.075, y + 0.012, z + 0.11), pick("paint#a3292b@0.1", "paint#dfe6e4@0.05", "paint#6b8fb0@0.1"), "z- x- x+") for i in range(3)]
def papers(m, x, y, z): t = rnd.uniform(-0.4, 0.4); c, s_ = math.cos(t), math.sin(t); hh = rnd.choice((0.006, 0.006, 0.03, 0.05)); q = [(x + a * c - e_ * s_, y + a * s_ + e_ * c, z + hh) for a, e_ in ((-0.11, -0.15), (0.11, -0.15), (0.11, 0.15), (-0.11, 0.15))]; m.face(q, pick("paint#e9e6da@0.05", "paint#e2dcc2@0.1", "paint#c9d4cf@0.05"), (0, 0, 1)); [m.quad(a, e_, (*e_[:2], z), (*a[:2], z), "paint#cfc8b4@0.1", (a[0] + e_[0] - 2 * x, a[1] + e_[1] - 2 * y, 0)) for a, e_ in zip(q, q[1:] + q[:1])] if hh > 0.02 else None
def carton(m, x, y, z, back="z-"): w, d, hh = rnd.uniform(0.12, 0.2), rnd.uniform(0.09, 0.13), rnd.uniform(0.12, 0.24); m.box((x - w, y - d, z), (x + w, y + d, z + hh), pick("canvas#9c7b50@0.2", "canvas#a98a5e@0.2", "paint#d5d8d2@0.1", "paint#3d6f8f@0.15"), back); m.box((x - 0.03, y - d - 0.002, z), (x + 0.03, y + d + 0.002, z + hh + 0.002), "paint#c9b78c@0.1", "z- x- x+ y-") if rnd.random() < 0.35 else None
def scope(m, x, y, z, turn=0.0):
    """A microscope: foot, arm, stage, tube with two eyepieces."""
    q = In(m, lab.Frame(x, y, turn), z); D = "paint#e3e2da@0.1"; q.box((-0.08, -0.1, 0), (0.08, 0.12, 0.04), D, "z-"); q.box((-0.03, 0.05, 0.04), (0.03, 0.11, 0.3), D, "z-"); q.box((-0.07, -0.09, 0.12), (0.07, 0.05, 0.135), "paint#1d1f21@0.1"); q.box((-0.03, -0.08, 0.18), (0.03, 0.08, 0.31), D); q.beam((0, -0.02, 0.3), (0, -0.14, 0.38), 0.07, 0.03, "paint#1d1f21@0.1")
def covered(m, x, y, z, turn=0.0):
    """The same under its dust cover, tied at the foot."""
    q = In(m, lab.Frame(x, y, turn), z); C_ = pick("canvas#b9c0b4@0.15", "canvas#c6c2ae@0.15", "canvas#a7b2b0@0.15"); a, e_ = 0.13, 0.065; lo, hi = [(-a, -a), (a, -a), (a, a), (-a, a)], [(-e_, -0.03), (e_, -0.03), (e_, 0.09), (-e_, 0.09)]
    for i in range(4): j = (i + 1) % 4; q.quad((*lo[i], 0), (*lo[j], 0), (*hi[j], 0.38), (*hi[i], 0.38), C_, (lo[i][0] + lo[j][0], lo[i][1] + lo[j][1], 0.1))
    q.face([(*p, 0.38) for p in hi], C_, (0, 0, 1))
def clutter(m, x0, x1, y, z, n, kinds=(bottle, flask, tubes, papers, carton)):
    for i in range(n):
        if rnd.random() < 0.8: pick(*kinds)(m, x0 + (x1 - x0) * (i + 0.5 + rnd.uniform(-0.25, 0.25)) / n, y + rnd.uniform(-0.08, 0.08), z)
def gastap(m, x, y, z): m.tube((x, y, z), (x, y, z + 0.13), 0.014, BRASS, 3, caps=False); m.beam((x - 0.08, y, z + 0.12), (x + 0.08, y, z + 0.12), 0.022, 0.022, BRASS, caps=False) 
def tapsink(m, x, y, z, w=0.4, d=0.36): m.box((x - w / 2, y - d / 2, z + 0.001), (x + w / 2, y + d / 2, z + 0.004), "steel#6a6e70@0.15", "z- x- x+ y- y+"); m.tube((x, y + d / 2 + 0.04, z), (x, y + d / 2 + 0.04, z + 0.3), 0.013, CHROME, 3, caps=False); m.beam((x, y + d / 2 + 0.05, z + 0.3), (x, y - 0.03, z + 0.26), 0.022, 0.022, CHROME, caps=False)


# ---- Specimens.
def jar(m, x, y, z, r=0.055, hh=0.2, kind=0, plain=False):
    LIQ = ("paint#b59a52@0.1", "paint#c4b27a@0.1", "paint#9c8a4a@0.1", "paint#a9b08a@0.1")[kind % 4]; LID = ("paint#26282a@0.1", "paint#c9ccc6@0.1", "paint#7a2b22@0.1")[kind % 3]; ring = [(math.cos(a_), math.sin(a_)) for a_ in (-0.1, 1.03, 2.11, 3.24)]; q = lambda i, f_, zz: (x + ring[i][0] * f_, y + ring[i][1] * f_, z + zz)  # the front half: the back stands against a shelf
    for i in range(3): n = (ring[i][0] + ring[i + 1][0], ring[i][1] + ring[i + 1][1], 0); m.quad(q(i, r, 0), q(i + 1, r, 0), q(i + 1, r, hh * 0.84), q(i, r, hh * 0.84), LIQ, n); m.quad(q(i, r * 0.9, hh * 0.84), q(i + 1, r * 0.9, hh * 0.84), q(i + 1, r * 0.9, hh), q(i, r * 0.9, hh), LID, n)
    m.face([q(i, r * 0.9, hh) for i in range(4)], LID, (0, 0, 1))
    if plain: return
    f = r * 0.9; D = ("paint#6d6450@0.2", "paint#4d4a40@0.2", "paint#8b7a68@0.2")[kind % 3]
    if kind % 5 < 3: c_ = z + hh * 0.46; m.upright([(x - r * 0.18, c_ - hh * 0.3), (x + r * 0.25, c_ - hh * 0.12), (x + r * 0.3, c_ + hh * 0.18), (x, c_ + hh * 0.31), (x - r * 0.32, c_ + hh * 0.1)], y + f, D); m.face([(x - r * 0.18, y + f, c_ - hh * 0.28), (x + r * 0.28, y + f, c_ - hh * 0.4), (x - r * 0.4, y + f, c_ - hh * 0.4)], D, (0, 1, 0))
    m.upright([(x - r * 0.55, z + hh * 0.05), (x + r * 0.55, z + hh * 0.05), (x + r * 0.55, z + hh * 0.2), (x - r * 0.55, z + hh * 0.2)], y + f + 0.002, "paint#ece6d2@0.1")
def bird(m, x, y, z, size=0.3, turn=0.0, mats=("paint#6b5a42@0.2", "paint#d9cdb2@0.2"), legs=0.1, neck=0.0, perch=False):
    """A stuffed bird on its stand: body, breast, folded wings, tail, head with a bill."""
    q = In(m, lab.Frame(x, y, turn), z); a, e_ = mats; l = size; g = legs + (0.05 if perch else 0)
    if perch: q.box((-0.1 * l - 0.05, -0.07, 0), (0.1 * l + 0.05, 0.07, 0.04), OAK, "z-")
    for o in (-1, 1): q.tube((o * 0.07 * l, 0, 0.0), (o * 0.07 * l, 0, g + 0.05 * l), 0.008, "paint#b08a3a@0.2", 3, caps=False)
    body = [(-0.42 * l, 0.02, 0.05), (-0.2 * l, 0.17 * l, 0.12 * l), (0.12 * l, 0.2 * l, 0.26 * l), (0.3 * l, 0.1 * l, 0.44 * l)]  # along y: tail to neck; radius; height
    for (y0, r0, z0), (y1, r1, z1) in zip(body, body[1:]): q.tube((0, y0, g + z0 + 0.1 * l), (0, y1, g + z1 + 0.1 * l), r0, a, 5, r1, caps=False)
    q.face([(-0.09 * l, -0.4 * l, g + 0.12 * l), (0.09 * l, -0.4 * l, g + 0.12 * l), (0.12 * l, -0.8 * l, g - 0.02 * l), (-0.12 * l, -0.8 * l, g - 0.02 * l)], a, (0, 0, 1)); q.face([(-0.09 * l, -0.4 * l, g + 0.11 * l), (0.09 * l, -0.4 * l, g + 0.11 * l), (0.12 * l, -0.8 * l, g - 0.03 * l), (-0.12 * l, -0.8 * l, g - 0.03 * l)], e_, (0, 0, -1))
    hd = (0, 0.36 * l, g + 0.66 * l + neck); q.tube((0, 0.27 * l, g + 0.5 * l), hd, 0.1 * l, a if not neck else e_, 5, 0.07 * l if neck else 0.12 * l, caps=False); q.lathe([(0, -0.13 * l), (0.12 * l, -0.03 * l), (0.12 * l, 0.06 * l), (0, 0.14 * l)], hd, a, 5); q.tube((0, hd[1] + 0.09 * l, hd[2]), (0, hd[1] + (0.36 if neck else 0.24) * l, hd[2] - 0.05 * l), 0.04 * l, "paint#3a3226@0.1", 3, 0.004, caps=False)
    for o in (-1, 1): q.face([(o * 0.2 * l, 0.2 * l, g + 0.48 * l), (o * 0.23 * l, 0.02 * l, g + 0.2 * l), (o * 0.1 * l, -0.62 * l, g + 0.1 * l), (o * 0.17 * l, -0.1 * l, g + 0.4 * l)], e_ if size > 0.5 else a, (o, 0, 0.3)); q.box((o * 0.12 * l - 0.006, hd[1] + 0.03 * l, hd[2]), (o * 0.12 * l + 0.006, hd[1] + 0.06 * l, hd[2] + 0.03 * l), "paint#111111@0", "z- z+ y- y+")
def beast(m, x, y, z, size=0.8, turn=0.0, coat="canvas#7d6446@0.3", pale="canvas#b9a37c@0.3", ears=0.5, tail=0.4, legs=0.5, horns=0, snout=0.5):
    """A stuffed four-legged animal, `size` long, on a board."""
    q = In(m, lab.Frame(x, y, turn), z); l = size; hh = legs * l; r = 0.17 * l; q.box((-0.2 * l - 0.05, -0.55 * l, 0), (0.2 * l + 0.05, 0.6 * l, 0.05), OAK, "z-"); hh += 0.05
    for (y0, r0), (y1, r1) in zip(((-0.5, 0.35), (-0.4, 0.9), (0.0, 0.95), (0.32, 1.05)), ((-0.4, 0.9), (0.0, 0.95), (0.32, 1.05), (0.48, 0.6))): q.tube((0, y0 * l, hh + r * 0.75), (0, y1 * l, hh + r * (0.75 + 0.15 * y1)), r * r0, coat, 7, r * r1, caps=False)
    q.tube((0, 0.38 * l, hh + r * 1.0), (0, 0.6 * l, hh + r * 2.0), r * 0.75, coat, 6, r * 0.5, caps=False); hd = (0, 0.62 * l, hh + r * 2.2); q.lathe([(0, -r * 0.5), (r * 0.55, -r * 0.2), (r * 0.5, r * 0.3), (0, r * 0.5)], hd, coat, 7); q.tube((0, hd[1] + r * 0.3, hd[2] - r * 0.05), (0, hd[1] + r * (0.7 + snout), hd[2] - r * 0.25), r * 0.36, pale, 6, r * 0.18)
    for o in (-1, 1):
        for y_ in (-0.38, 0.3): q.beam((o * r * 0.6, y_ * l, hh + r * 0.4), (o * r * 0.55, y_ * l + 0.02, 0.05), r * 0.36, r * 0.4, coat, up=(0, 1, 0), caps=False)
        e_ = [(o * r * 0.3, hd[1] - r * 0.1, hd[2] + r * 0.3), (o * r * 0.62, hd[1] - r * 0.1, hd[2] + r * 0.2), (o * r * (0.6 + 0.2 * ears), hd[1] - r * 0.1, hd[2] + r * (0.4 + ears))]; [q.face(e_, coat if n_ < 0 else pale, (0, n_, 0)) for n_ in (1, -1)]; q.box((o * r * 0.5 - 0.008, hd[1] + r * 0.2, hd[2] + r * 0.05), (o * r * 0.5 + 0.008, hd[1] + r * 0.32, hd[2] + r * 0.17), "paint#0d0d0d@0", "z- z+")
        pts = [(o * r * 0.25, hd[1], hd[2] + r * 0.4)]
        for i in range(horns): a_ = pts[-1]; e_ = (a_[0] + o * r * (0.7 if i < 2 else 0.1), a_[1] + r * (0.1 - 0.2 * i), a_[2] + r * (0.7 if i else 0.5)); q.beam(a_, e_, 0.03 * l, 0.03 * l, BONE, caps=False); q.beam(e_, (e_[0] - o * r * 0.1, e_[1] + r * 0.3, e_[2] + r * 0.5), 0.022 * l, 0.022 * l, BONE, caps=False); pts.append(e_)
    q.tube((0, -0.48 * l, hh + r * 0.9), (0, -(0.5 + tail * 0.6) * l, hh + r * (0.9 - tail * 0.8)), r * 0.25, coat, 5, r * 0.1)
def shield(m, x, z, size=0.5, horns=3):
    """A deer's head on a board on the wall."""
    m.box((x - 0.2 * size * 1.4, 0, z - 0.4 * size), (x + 0.2 * size * 1.4, 0.03, z + 0.35 * size), "planks#5b3b22@0.1", "y-"); q = In(m, lab.Frame(x, 0.03, 0), z); r = 0.2 * size; C_ = "canvas#86694a@0.3"; q.tube((0, 0, -r), (0, 0.45 * size, r * 0.9), r * 1.1, C_, 7, r * 0.7, caps=False); hd = (0, 0.5 * size, r * 1.2); q.lathe([(0, -r * 0.8), (r * 0.7, -r * 0.3), (r * 0.62, r * 0.4), (0, r * 0.7)], hd, C_, 7); q.tube((0, hd[1] + r * 0.4, hd[2]), (0, hd[1] + r * 1.7, hd[2] - r * 0.55), r * 0.45, "canvas#b9a37c@0.3", 6, r * 0.25)
    for o in (-1, 1):
        q.face([(o * r * 0.5, hd[1], hd[2] + r * 0.3), (o * r * 1.4, hd[1] - r * 0.2, hd[2] + r * 0.8), (o * r * 0.6, hd[1], hd[2] + r * 0.7)], C_, (0, 1, 0)); a_ = (o * r * 0.3, hd[1], hd[2] + r * 0.6)
        for i in range(horns): e_ = (a_[0] + o * r * (1.0 if i < 2 else 0.1), a_[1] + r * 0.2, a_[2] + r * 0.9); q.beam(a_, e_, 0.035, 0.035, BONE, caps=False); q.beam(e_, (e_[0], e_[1] + r * 0.3, e_[2] + r * 0.7), 0.025, 0.025, BONE, caps=False); a_ = e_
def skull(m, x, y, z, l=0.3, turn=0.0, horns=0.0):
    q = In(m, lab.Frame(x, y, turn), z); q.tube((0, -0.4 * l, 0.22 * l), (0, 0.05 * l, 0.24 * l), 0.16 * l, BONE, 5, 0.21 * l, caps=False); q.tube((0, 0.05 * l, 0.24 * l), (0, 0.6 * l, 0.12 * l), 0.2 * l, BONE, 5, 0.09 * l)
    for o in (-1, 1):
        q.beam((o * 0.15 * l, -0.05 * l, 0.06 * l), (o * 0.05 * l, 0.56 * l, 0.03 * l), 0.03 * l, 0.07 * l, BONE, caps=False); q.box((o * 0.19 * l - 0.01, 0.06 * l, 0.22 * l), (o * 0.19 * l + 0.01, 0.16 * l, 0.32 * l), "paint#2a2118@0.2", "z- z+ y- y+")
        if horns: q.tube((o * 0.14 * l, -0.2 * l, 0.36 * l), (o * (0.3 + horns) * l, -0.25 * l, 0.5 * l), 0.07 * l, "paint#5b4a36@0.3", 4, 0.05 * l, caps=False); q.tube((o * (0.3 + horns) * l, -0.25 * l, 0.5 * l), (o * (0.45 + horns) * l, -0.15 * l, 0.95 * l), 0.05 * l, "paint#5b4a36@0.3", 4, 0.005, caps=False)
def fish(m, x, y, z, l=0.4, mat="paint#8a9490@0.2", fin="paint#5d6b66@0.2", way=1):
    """A mounted fish seen from the side, a little round."""
    for o in (1, -1): m.face([(x - way * l * 0.38, y, z), (x - way * l * 0.1, y + 0.05 * l * o, z + l * 0.13), (x + way * l * 0.3, y + 0.05 * l * o, z + l * 0.1), (x + way * l * 0.5, y, z), (x + way * l * 0.3, y + 0.05 * l * o, z - l * 0.1), (x - way * l * 0.1, y + 0.05 * l * o, z - l * 0.12)], mat, (0, o, 0)); m.face([(x - way * l * 0.36, y, z), (x - way * l * 0.56, y, z + l * 0.15), (x - way * l * 0.56, y, z - l * 0.15)], fin, (0, o, 0)); m.face([(x - way * l * 0.12, y, z + l * 0.12), (x + way * l * 0.1, y, z + l * 0.24), (x + way * l * 0.22, y, z + l * 0.1)], fin, (0, o, 0))
def shell_(m, x, y, z, r=0.08): m.lathe([(r, 0), (r * 0.7, r * 0.6), (0, r * 1.5)], (x, y, z), pick("paint#d8c6a6@0.2", "paint#b99a7c@0.2", "paint#e2d8c8@0.2"), 6)
def rock(m, x, y, z, r=0.1): C_ = pick("concrete#a99f8c@0.3", "concrete#7c7a78@0.3", "concrete#8f6f5a@0.3", "concrete#bdb8a4@0.3"); m.lathe([(r * 1.05, 0), (r * 0.8, r * 0.7), (0, r)], (x, y, z), C_, 5)


# ---- Furniture against a wall.
def counter(G, k, w=2.4, shelf=True, sink=False, set_=None, stuff=None):
    """Base cupboards under a black top, and two shelves of bottles on the wall over them."""
    m = solid(G_(G, 0, 0.31), "counter", w, 0.6, 0.92, k, set_=set_); m = In(m, lab.Frame(0, -0.31, 0), 0); m.box((-w / 2, 0.02, 0.86), (w / 2, 0.62, 0.92), SLATE, "y-"); m.box((-w / 2 + 0.01, 0.05, 0.08), (w / 2 - 0.01, 0.57, 0.86), BODY[k], "z- z+ y-"); n = max(1, round(w / 0.6))
    for i in range(n): x = -w / 2 + w * (i + 0.5) / n; m.upright([(x - 0.1, 0.72), (x + 0.1, 0.72), (x + 0.1, 0.745), (x - 0.1, 0.745)], 0.576, IRON); m.upright([(x + w / n / 2 - 0.006, 0.1), (x + w / n / 2 + 0.006, 0.1), (x + w / n / 2 + 0.006, 0.84), (x + w / n / 2 - 0.006, 0.84)], 0.573, "paint#2a2d2e@0.1") if i < n - 1 else None
    if sink: tapsink(m, w * 0.28, 0.3, 0.92)
    if shelf:
        for z in (1.42, 1.8):
            m.box((-w / 2 + 0.1, 0.02, z), (w / 2 - 0.1, 0.26, z + 0.025), OAK if k == 1 else WHITE, "y-")
            for i in range(int((w - 0.4) / 0.42)):
                if rnd.random() < 0.7: bottle(m, -w / 2 + 0.32 + i * 0.42 + rnd.uniform(-0.05, 0.05), 0.14, z + 0.025, rnd.uniform(1.0, 1.35), "z- y-")
        for x in (-w / 2 + 0.16, w / 2 - 0.16): m.box((x - 0.012, 0.02, 1.3), (x + 0.012, 0.05, 2.1), CHROME, "y- z- z+")
    if stuff: stuff(m, w)
    else: clutter(m, -w / 2 + 0.2, w * (0.05 if sink else 0.45), 0.3, 0.92, max(2, int(w / 0.8)))
def hood(G, k, w=1.8, lit=False, set_=None):
    """A fume hood: cupboard, glazed sash half down, side posts with taps, the duct up to the ceiling."""
    m = solid(G_(G, 0, 0.42), "hood", w, 0.8, 2.4, k, "metalSheet", set_=set_); m = In(m, lab.Frame(0, -0.4, 0), 0); W_ = ("paint#c3cac4@0.15", "paint#d9d2bd@0.12", "paint#d6dad2@0.12", "paint#dadcd8@0.12")[k]; H = w / 2
    m.box((-H, 0, 0.05), (H, 0.78, 0.86), BODY[k], "z- z+ y-"); m.box((-H, 0, 0.86), (H, 0.8, 0.92), SLATE, "y-"); m.box((-H, 0, 1.95), (H, 0.8, 2.4), W_, "y-"); m.box((-H + 0.1, 0.02, 0.92), (H - 0.1, 0.06, 1.95), "paint#a9b0aa@0.2", "z- z+ y- x- x+")
    for o in (-1, 1): m.box((o * H, 0, 0.92), (o * (H - 0.1), 0.8, 1.95), W_, "y- z- z+"); [m.box((o * (H - 0.05) - 0.02, 0.8, z), (o * (H - 0.05) + 0.02, 0.84, z + 0.04), c_, "y-") for z, c_ in ((1.1, "paint#d9b52a@0.1"), (1.25, "paint#3b6f94@0.1"), (1.4, "paint#4f8a52@0.1"))]
    for z in (1.42, 1.9): m.box((-H + 0.1, 0.72, z), (H - 0.1, 0.76, z + 0.04), CHROME, "x- x+")
    for x in (-H * 0.45, H * 0.3): m.face([(x, 0.745, 1.46), (x + 0.12, 0.745, 1.46), (x + 0.3, 0.745, 1.9), (x + 0.18, 0.745, 1.9)], "paint#c7d3d0@0.05", (0, 1, 0))
    m.upright([(-H + 0.12, 2.05), (H - 0.12, 2.05), (H - 0.12, 2.09), (-H + 0.12, 2.09)], 0.802, IRON); m.box((H - 0.32, 0.8, 2.16), (H - 0.16, 0.81, 2.28), "paint#7fd08a@0!0.35", "y-"); m.tube((0, 0.4, 2.4), (0, 0.4, LV[k + 1] - 0.3 - L[k]), 0.15, CHROME, 9, caps=False); clutter(m, -H + 0.3, H - 0.3, 0.38, 0.92, 3, (bottle, flask, flask))
    for x in (-H / 2, H / 2): m.upright([(x - 0.12, 0.76), (x + 0.12, 0.76), (x + 0.12, 0.785), (x - 0.12, 0.785)], 0.785, IRON)
def fridge(G, k, w=0.8, cold=False):
    """A tall lab refrigerator with a glass door and lit shelves; `cold` is the deep-freeze with its red number."""
    m = solid(G_(G, 0, 0.38), "fridge", w, 0.72, 1.95, k, "metalSheet"); m = In(m, lab.Frame(0, -0.36, 0), 0); H = w / 2; m.box((-H, 0, 0.08), (H, 0.7, 1.95), "paint#d3d6d3@0.15", "z- y-")
    if cold: m.upright([(-H + 0.03, 0.85), (H - 0.03, 0.85), (H - 0.03, 0.865), (-H + 0.03, 0.865)], 0.703, IRON); m.box((H - 0.12, 0.7, 0.95), (H - 0.07, 0.77, 1.4), CHROME, "y-"); m.box((-H + 0.1, 0.7, 1.68), (-H + 0.42, 0.712, 1.82), "paint#17191b@0.1", "y-"); [m.upright([(-H + 0.15 + i * 0.09, 1.71), (-H + 0.2 + i * 0.09, 1.71), (-H + 0.2 + i * 0.09, 1.79), (-H + 0.15 + i * 0.09, 1.79)], 0.714, "paint#ff4a30@0!0.8") for i in range(2)]; [m.upright([(x, z), (x + 0.12, z + 0.02), (x + 0.11, z + 0.17), (x - 0.01, z + 0.15)], 0.704, c_) for x, z, c_ in ((-0.2, 1.1, "paint#e9e6da@0.05"), (0.02, 1.25, "paint#d4c04a@0.05"), (-0.1, 0.5, "paint#7fa7bd@0.05"))]
    else:
        m.upright([(-H + 0.07, 0.25), (H - 0.07, 0.25), (H - 0.07, 1.8), (-H + 0.07, 1.8)], 0.704, "paint#cfe3ea@0!0.3")
        for i in range(4):
            z = 0.3 + i * 0.38; m.upright([(-H + 0.07, z - 0.03), (H - 0.07, z - 0.03), (H - 0.07, z), (-H + 0.07, z)], 0.706, CHROME); x = -H + 0.1
            while x < H - 0.2: q = rnd.uniform(0.06, 0.13); m.upright([(x, z), (x + q, z), (x + q, z + rnd.uniform(0.1, 0.26)), (x, z + rnd.uniform(0.1, 0.26))], 0.707, pick("paint#a3292b@0.1", "paint#e9e6da@0.05", "paint#d2a636@0.1", "paint#3d6f8f@0.1", "paint#6f8f5a@0.1")); x += q + 0.02
        m.box((H - 0.06, 0.7, 0.9), (H - 0.03, 0.75, 1.3), CHROME, "y-")
def cupboard(G, k, w=1.0, high=2.0, kind="doors", mat=None):
    """Tall steel or oak storage: `doors`, `drawers` with label cards (one pulled out), or `books`."""
    mat = mat or ("paint#5f7a78@0.3", OAK, "paint#a9b29c@0.2", "paint#8f9692@0.2")[k]; m = solid(G_(G, 0, 0.26), "cabinet", w, 0.48, high, k); m = In(m, lab.Frame(0, -0.24, 0), 0); H = w / 2; m.box((-H, 0, 0), (H, 0.46, high), mat, "z- y-")
    if kind == "doors": m.upright([(-0.005, 0.06), (0.005, 0.06), (0.005, high - 0.06), (-0.005, high - 0.06)], 0.462, IRON); [m.box((o * 0.06 - 0.012, 0.46, 0.95), (o * 0.06 + 0.012, 0.49, 1.12), CHROME, "y-") for o in (-1, 1)]; [m.upright([(o * H * 0.5 - 0.1, high - 0.25 + i * 0.05), (o * H * 0.5 + 0.1, high - 0.25 + i * 0.05), (o * H * 0.5 + 0.1, high - 0.235 + i * 0.05), (o * H * 0.5 - 0.1, high - 0.235 + i * 0.05)], 0.462, IRON) for o in (-1, 1) for i in range(3)]
    elif kind == "drawers":
        n = int(high / 0.24)
        for i in range(n): z = 0.06 + i * (high - 0.08) / n; m.upright([(-H + 0.02, z), (H - 0.02, z), (H - 0.02, z + 0.008), (-H + 0.02, z + 0.008)], 0.462, "paint#2a2622@0.2"); m.upright([(-0.06, z + 0.05), (0.06, z + 0.05), (0.06, z + 0.11), (-0.06, z + 0.11)], 0.464, "paint#ece6d2@0.1")
    else:
        rows = int(high / 0.36)
        for r in range(rows):
            z = 0.08 + r * (high - 0.1) / rows; m.upright([(-H + 0.04, z), (H - 0.04, z), (H - 0.04, z + 0.31), (-H + 0.04, z + 0.31)], 0.462, "paint#201a15@0.2"); x = -H + 0.05
            while x < H - 0.12: q = rnd.uniform(0.08, 0.24); hh = rnd.uniform(0.19, 0.29); m.upright([(x, z), (x + q, z), (x + q, z + hh), (x, z + hh)], 0.468, pick("canvas#6e2f30@0.2", "canvas#33506a@0.2", "canvas#4c6040@0.2", "canvas#b9a37c@0.2", "canvas#3b3a38@0.2", "canvas#8a5a2a@0.2")); x += q + (0.006 if rnd.random() < 0.8 else 0.1)
    if rnd.random() < 0.6: (carton if kind != "books" else papers)(m, rnd.uniform(-H + 0.3, H - 0.3), 0.24, high)
def rack(G, k, w=1.9, load="cartons", d=0.55, high=2.1, set_=None, light=None):
    """Open steel shelves. `load`: cartons, jars, cages, tanks, plants, bones, glass, boots."""
    m = solid(G_(G, 0, d / 2 + 0.03), "rack", w, d, high, k, "metalSheet", set_=set_); m = In(m, lab.Frame(0, -d / 2, 0), 0); H = w / 2; rows = {"cages": 5}.get(load, 4); step = (high - 0.12) / rows
    for x in (-H + 0.02, H - 0.02): [m.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, high), CHROME, "z- z+ y-" if y > 0.1 else "z- z+ y+") for y in (0.02, d - 0.02)]
    for r in range(rows):
        z = 0.12 + r * step; m.box((-H, 0, z), (H, d, z + 0.03), CHROME if load != "bones" else PINE, "y- x- x+" if load != "plants" else "y- x- x+"); z += 0.03
        if load == "cartons":
            x = -H + 0.24
            while x < H - 0.15: carton(m, x, d / 2, z, "z- y-") if rnd.random() < 0.8 else None; x += 0.52
        elif load == "jars": [jar(m, -H + 0.16 + i * 0.26, d - 0.14 - (i % 2) * 0.05, z, rnd.choice((0.08, 0.09, 0.105)), rnd.uniform(0.22, 0.38), i * 3 + r * 5, (i + r) % 3 > 0) for i in range(int((w - 0.15) / 0.26)) if rnd.random() < 0.9]
        elif load == "cages":
            for i in range(int(w / 0.36)): x = -H + 0.2 + i * 0.36; m.box((x - 0.15, 0.06, z), (x + 0.15, d - 0.02, z + 0.2), "paint#c9cfc4@0.1", "z- y- z+ x- x+"); m.box((x - 0.16, 0.05, z + 0.2), (x + 0.16, d - 0.01, z + 0.25), "paint#3b6f94@0.15" if (i + r) % 5 else "paint#a3292b@0.15", "z- y- x- x+"); m.upright([(x - 0.14, z), (x + 0.14, z), (x + 0.14, z + 0.06), (x - 0.14, z + 0.06)], d - 0.017, "canvas#c2a568@0.2"); m.upright([(x - 0.05, z + 0.1), (x + 0.05, z + 0.1), (x + 0.05, z + 0.17), (x - 0.05, z + 0.17)], d - 0.016, "paint#ece6d2@0.1")
        elif load == "tanks":
            for i in range(int(w / 0.3)): x = -H + 0.17 + i * 0.3; m.box((x - 0.13, 0.08, z), (x + 0.13, d - 0.02, z + 0.27), pick("paint#4c8f9a@0!0.12", "paint#5a9a8c@0!0.14", "paint#4a8494@0!0.1"), "z- y- z+ x- x+"); m.box((x - 0.135, 0.07, z + 0.27), (x + 0.135, d - 0.01, z + 0.3), "paint#22282b@0.1", "z- y- x- x+"); [m.upright([(x + a, z + b_), (x + a + 0.05, z + b_ - 0.01), (x + a + 0.05, z + b_ + 0.012)], d - 0.017, "paint#e4e0c4@0.05") for a, b_ in ((-0.09, 0.07), (0.01, 0.13), (-0.04, 0.2))]
        elif load == "plants":
            m.box((-H + 0.06, d / 2 - 0.04, z + step - 0.06), (H - 0.06, d / 2 + 0.04, z + step - 0.035), light or "paint#d46ae0@0!0.9", "z+") if r < rows - 1 or True else None
            for i in range(int(w / 0.3)): x = -H + 0.18 + i * 0.31; m.box((x - 0.05, d / 2 - 0.05, z), (x + 0.05, d / 2 + 0.05, z + 0.08), "paint#8a4a30@0.2", "z- z+ y-"); a = i * 1.3 + r; hh = rnd.uniform(0.12, 0.26); [m.face([(x + 0.02 * math.sin(a + j), d / 2 - 0.02 * math.cos(a + j), z + 0.08), (x + 0.07 * math.cos(a + j) + 0.03, d / 2 + 0.07 * math.sin(a + j), z + 0.1 + hh * 0.6), (x + 0.1 * math.cos(a + j), d / 2 + 0.1 * math.sin(a + j), z + 0.08 + hh)], "canvas#5a7f45@0.1", (0, o, 0.1)) for j in (0, 2.6) for o in (1, -1)]
        elif load == "bones": [pick(skull, rock, shell_)(m, -H + 0.25 + i * 0.42, d / 2, z, *(() if rnd.random() < 0.5 else (rnd.uniform(0.09, 0.12),))) for i in range(int(w / 0.5))]
        elif load == "glass": [flask(m, -H + 0.14 + i * 0.22, d / 2 + (i % 2) * 0.1, z, pick("paint#cfe0dd@0.05", "paint#bfd2d0@0.05", "paint#d9e2dc@0.05")) for i in range(int(w / 0.23)) if rnd.random() < 0.9]
        elif load == "boots": [(m.box((x - 0.05, d - 0.35, z), (x + 0.05, d - 0.05, z + 0.1), "paint#3f5238@0.3", "z-"), m.box((x - 0.05, d - 0.35, z + 0.1), (x + 0.05, d - 0.22, z + 0.36), "paint#3f5238@0.3", "z-")) for x in [-H + 0.12 + i * 0.13 + (i // 2) * 0.08 for i in range(int(w / 0.2))] if x < H - 0.08]
def case(G, k, w=1.8, show="jars", high=2.15):
    """A museum case: oak plinth, lit shelves behind glass, brass lock, a card on the front."""
    m = solid(G_(G, 0, 0.25), "case", w, 0.46, high, k); m = In(m, lab.Frame(0, -0.23, 0), 0); H, D = w / 2, 0.44; WOOD = (IRON, OAK, "planks#7a8a68@0.15", OAK)[k]; BACK = ("paint#b9c4c0@0.1", "paint#d8cfb4@0.1", "paint#cfd9cd@0.1", CREAM)[k]; z0 = 0.62 if show not in ("beast", "tall") else 0.42
    m.box((-H, 0, 0), (H, D, z0), WOOD, "z- y-"); m.box((-H, 0, high - 0.14), (H, D, high), WOOD, "y-"); m.upright([(-H + 0.05, z0), (H - 0.05, z0), (H - 0.05, high - 0.14), (-H + 0.05, high - 0.14)], 0.03, BACK)
    for o in (-1, 1): m.box((o * H, 0, z0), (o * (H - 0.05), D, high - 0.14), WOOD, "z- z+ y-")
    m.face([(-H + 0.07, 0.1, high - 0.142), (H - 0.07, 0.1, high - 0.142), (H - 0.07, 0.17, high - 0.142), (-H + 0.07, 0.17, high - 0.142)], "paint#fff2d6@0!0.9", (0, 0, -1)); m.upright([(-0.16, z0 - 0.16), (0.16, z0 - 0.16), (0.16, z0 - 0.06), (-0.16, z0 - 0.06)], D + 0.004, "paint#ece6d2@0.05"); m.upright([(-0.12, z0 - 0.12), (0.12, z0 - 0.12), (0.12, z0 - 0.105), (-0.12, z0 - 0.105)], D + 0.006, IRON); m.box((-0.012, D - 0.02, z0), (0.012, D, high - 0.14), WOOD, "z- z+") if w > 1.5 and show != "beast" else None
    tops = [z0] if show in ("beast", "tall") else [z0, z0 + (high - 0.14 - z0) / 2] if show in ("birds", "bones", "fish") else [z0 + i * (high - 0.14 - z0) / 3 for i in range(3)]
    for z in tops[1:]: m.box((-H + 0.05, 0.03, z - 0.02), (H - 0.05, D - 0.05, z), "paint#c6d2ce@0.05", "x- x+ y-")
    for r, z in enumerate(tops):
        if show == "jars": [jar(m, -H + 0.21 + i * 0.27, 0.2 + (i % 2) * 0.07, z, rnd.choice((0.07, 0.085, 0.1)), rnd.uniform(0.2, 0.36), i * 7 + r * 3) for i in range(int((w - 0.2) / 0.27)) if rnd.random() < 0.92]
        elif show == "birds": [bird(m, -H + 0.32 + i * 0.55, 0.2, z, rnd.uniform(0.24, 0.36), math.pi / 2 * pick(1, -1) + rnd.uniform(-0.4, 0.4), pick(("paint#6b5a42@0.2", "paint#d9cdb2@0.2"), ("paint#33506e@0.2", "paint#c9b8a0@0.2"), ("paint#8a2f28@0.2", "paint#a8564a@0.2"), ("paint#2b2b2e@0.2", "paint#4d4d55@0.2"), ("paint#7d7f55@0.2", "paint#c9b85a@0.2"))) for i in range(int((w - 0.2) / 0.56))]
        elif show == "bones": [skull(m, -H + 0.32 + i * 0.58, 0.18, z, rnd.uniform(0.2, 0.34), rnd.uniform(-0.6, 0.6), pick(0, 0, 0.5)) if (i + r) % 3 else (rock(m, -H + 0.32 + i * 0.5, 0.2, z, 0.1), shell_(m, -H + 0.5 + i * 0.5, 0.25, z, 0.06)) for i in range(int((w - 0.2) / 0.6))]
        elif show == "fish": [fish(m, -H + 0.45 + i * 0.72, 0.16, z + 0.32 + (i % 2) * 0.05, rnd.uniform(0.45, 0.62), *pick(("paint#8a9490@0.2", "paint#5d6b66@0.2"), ("paint#8a7a4a@0.2", "paint#5d5230@0.2"), ("paint#6f8a7c@0.2", "paint#a5563a@0.2")), way=pick(1, -1)) for i in range(int((w - 0.2) / 0.72))]; [m.box((-H + 0.44 + i * 0.72, 0.15, z), (-H + 0.46 + i * 0.72, 0.17, z + 0.28), BRASS, "z- z+") for i in range(int((w - 0.2) / 0.72))]
        elif show == "cones": [(shell_ if (i + r) % 3 else rock)(m, -H + 0.16 + i * 0.2, 0.16 + (i % 3) * 0.06, z, rnd.uniform(0.045, 0.08)) for i in range(int((w - 0.2) / 0.2))]
        elif show == "wings":  # butterflies in rows, pinned to the back
            for i in range(int((w - 0.2) / 0.19)):
                x, zz = -H + 0.18 + i * 0.19, z + 0.2; C_ = pick("paint#c9762a@0.1", "paint#3d6fa8@0.1", "paint#d9c24a@0.1", "paint#5b3b2a@0.1", "paint#8fa85a@0.1")
                for o in (-1, 1): m.face([(x, 0.05, zz), (x + o * 0.075, 0.06, zz + 0.07), (x + o * 0.08, 0.06, zz + 0.01)], C_, (0, 1, 0)); m.face([(x, 0.05, zz), (x + o * 0.055, 0.058, zz - 0.01), (x + o * 0.045, 0.058, zz - 0.065)], C_, (0, 1, 0))
                m.upright([(x - 0.04, zz - 0.12), (x + 0.04, zz - 0.12), (x + 0.04, zz - 0.1), (x - 0.04, zz - 0.1)], 0.034, "paint#ece6d2@0.1")
    if show == "beast": beast(m, 0, 0.2, z0, min(0.95, w * 0.5), math.pi / 2 * pick(1, -1), *pick(("canvas#8a7a5e@0.3", "canvas#c9b894@0.3", 0.8, 0.7, 0.45), ("canvas#6b6258@0.3", "canvas#9a8f80@0.3", 0.4, 0.3, 0.32), ("canvas#a87b48@0.3", "canvas#d5bd90@0.3", 0.7, 0.25, 0.5))); [m.beam((-H + 0.15 + i * 0.13, 0.08 + (i % 3) * 0.08, z0), (-H + 0.12 + i * 0.13, 0.08, z0 + rnd.uniform(0.15, 0.4)), 0.008, 0.008, "canvas#a4935f@0.2", caps=False) for i in range(int((w - 0.2) / 0.13))]
    if show == "tall": bird(m, 0, 0.2, z0, 0.62, math.pi / 2, ("paint#7d8c98@0.2", "paint#d9d6cc@0.2"), 0.55, 0.3)
def lockers(G, k, w=1.6):
    m = solid(G_(G, 0, 0.25), "locker", w, 0.44, 1.85, k, "metalSheet"); H = w / 2; m = In(m, lab.Frame(0, -0.22, 0), 0); m.box((-H, 0, 0), (H, 0.42, 1.85), "paint#3f6a70@0.3", "z- y-"); n = round(w / 0.4)
    for i in range(n): x = -H + w * i / n; m.upright([(x - 0.006, 0.05), (x + 0.006, 0.05), (x + 0.006, 1.8), (x - 0.006, 1.8)], 0.422, IRON) if i else None; [m.upright([(x + 0.08, 1.6 + j * 0.05), (x + 0.32, 1.6 + j * 0.05), (x + 0.32, 1.615 + j * 0.05), (x + 0.08, 1.615 + j * 0.05)], 0.422, IRON) for j in range(3)]; m.box((x + 0.31, 0.42, 0.95), (x + 0.34, 0.44, 1.05), CHROME, "y-")
def settle(G, k, w=1.8):
    """A bench along a corridor."""
    m = solid(G_(G, 0, 0.27), "bench", w, 0.42, 0.46, k); H = w / 2; [m.box((-H, y - 0.06, 0.41), (H, y + 0.06, 0.46), OAK) for y in (-0.14, 0, 0.14)]; [m.box((x - 0.04, -0.2, 0), (x + 0.04, 0.2, 0.41), IRON, "z- z+") for x in (-H + 0.25, H - 0.25)]
def terrarium(G, k, w=1.4, kind=0):
    """A long glass box on an oak stand: sand and a snake, or moss and frogs."""
    m = solid(G_(G, 0, 0.3), "terrarium", w, 0.55, 1.45, k, "glass"); H = w / 2; SOIL, B_ = (("canvas#c9ab74@0.2", "paint#d8c79a@0!0.12"), ("canvas#4c5f38@0.2", "paint#8fae84@0!0.12"))[kind % 2]; m.box((-H, -0.27, 0), (H, 0.27, 0.8), OAK if k == 1 else BODY[k], "z- y-"); m.box((-H + 0.02, -0.25, 0.8), (H - 0.02, 0.25, 0.9), SOIL, "z- y-"); m.upright([(-H + 0.02, 0.9), (H - 0.02, 0.9), (H - 0.02, 1.38), (-H + 0.02, 1.38)], -0.25, B_); m.box((-H, -0.27, 1.38), (H, 0.27, 1.45), IRON, "y-")
    for x in (-H + 0.015, H - 0.015): m.box((x - 0.015, 0.24, 0.8), (x + 0.015, 0.27, 1.38), IRON, "z- z+")
    rock(m, -H * 0.5, -0.05, 0.9, 0.14); m.beam((-H * 0.2, -0.1, 0.92), (H * 0.6, 0.05, 1.2), 0.05, 0.05, "lumber#6e5238@0.4")
    if kind % 2 == 0: pts = [(H * 0.1 + 0.3 * math.cos(t * 0.9) * (1 - t * 0.07), 0.12 * math.sin(t * 0.9), 0.92 + 0.004 * t) for t in range(9)]; [m.beam(a, e_, 0.045 - 0.003 * i, 0.04, ("paint#6b5a3a@0.2", "paint#c9b070@0.2")[i % 2], caps=False) for i, (a, e_) in enumerate(zip(pts, pts[1:]))]
    else: [m.lathe([(0.04, 0), (0.035, 0.03), (0, 0.05)], (x, y, 0.9), c_, 5) for x, y, c_ in ((H * 0.3, 0.1, "paint#4f8a3a@0.1"), (H * 0.65, 0.0, "paint#b5452a@0.1"), (-H * 0.1, 0.14, "paint#4f8a3a@0.1"))]


# ---- Aquarium.
def tank(G, k, w=2.2, high=1.15, foot=0.75, d=0.8, seed=0, back=True, sand="canvas#c9b483@0.2", glow=0.4, stock="fish"):
    """A tank on an iron stand. The tank is a pane of its own: shot, it goes in one piece, water and all."""
    q = G_(G, 0, d / 2 + (0.04 if back else 0)); st = s.name("stand"); m = solid(q, st, w, d, foot, k, "steelColumn", numbered=False); H, D = w / 2, d / 2
    for x in (-H + 0.05, H - 0.05): [m.box((x - 0.04, y - 0.04, 0), (x + 0.04, y + 0.04, foot - 0.08), IRON, "z- z+") for y in (-D + 0.05, D - 0.05)]
    m.box((-H, -D, foot - 0.08), (H, D, foot), IRON); m.tube((-H * 0.4, 0, 0.0), (-H * 0.4, 0, 0.5), 0.2, "paint#4a7f8c@0.3", 8); m.beam((-H * 0.4, 0, 0.5), (H * 0.6, 0, 0.55), 0.05, 0.05, "paint#c9c5b6@0.3")
    m = solid(q, "tank", w, d, high, k, "glass", kind="window", z=foot, supports=st); r_ = random.Random(seed * 13 + 5); hi = high - 0.1
    lows, mids, tops_ = f"paint#1f5a4c@0!{glow * 0.5:.2f}", f"paint#2f8f74@0!{glow:.2f}", f"paint#6fd0a4@0!{glow * 1.5:.2f}"; sides = [(-1, "y"), (1, "y")] if not back else [(1, "y")]
    for o, _ in ((1, 0), (-1, 0)):
        yb = -D + 0.05 if back else 0.0
        if back and o < 0: continue
        for a, e_, c_ in ((0.12, hi * 0.45, lows), (hi * 0.45, hi * 0.8, mids), (hi * 0.8, hi, tops_)): m.upright([(-H + 0.03, a), (H - 0.03, a), (H - 0.03, e_), (-H + 0.03, e_)], yb + 0.004 * o, c_, o)
    if back: [m.quad((o * (H - 0.02), -D + 0.05, 0.1), (o * (H - 0.02), D, 0.1), (o * (H - 0.02), D, hi), (o * (H - 0.02), -D + 0.05, hi), mids, (-o, 0, 0)) for o in (-1, 1)]; [m.quad((o * H, -D, 0), (o * H, D, 0), (o * H, D, hi), (o * H, -D, hi), mids, (o, 0, 0)) for o in (-1, 1)]
    m.box((-H + 0.01, -D + 0.02, 0), (H - 0.01, D - 0.01, 0.13), sand, "z-"); m.box((-H, -D, hi), (H, D, high), "paint#1d2224@0.1"); m.box((-H, -D, -0.0), (H, D, 0.03), "paint#1d2224@0.1", "z-")
    for x in (-H + 0.02, H - 0.02): [m.box((x - 0.02, y - 0.02, 0), (x + 0.02, y + 0.02, hi), "paint#1d2224@0.1", "z- z+") for y in ((D - 0.02,) if back else (D - 0.02, -D + 0.02))]
    for i in range(int(w * 1.6)): rock(m, r_.uniform(-H + 0.2, H - 0.2), r_.uniform(-D + 0.25, D - 0.2), 0.12, r_.uniform(0.07, 0.17))
    for i in range(int(w * 4)):  # weed
        x, y, l, t = r_.uniform(-H + 0.12, H - 0.12), r_.uniform(-D + 0.15, D - 0.15), r_.uniform(0.25, hi - 0.3), r_.uniform(-0.12, 0.12); C_ = ("paint#3f7a3a@0!0.1", "paint#6f9a3f@0!0.1", "paint#2f5f3a@0!0.08")[i % 3]
        for o in (1, -1): m.face([(x - 0.025, y, 0.12), (x + 0.025, y, 0.12), (x + 0.03 + t, y, 0.12 + l * 0.6), (x - 0.02 + t, y, 0.12 + l * 0.6)], C_, (0, o, 0)); m.face([(x - 0.02 + t, y, 0.12 + l * 0.6), (x + 0.03 + t, y, 0.12 + l * 0.6), (x + t * 0.3, y, 0.12 + l)], C_, (0, o, 0))
    if stock == "fish": [fish(m, r_.uniform(-H + 0.3, H - 0.3), r_.uniform(-D + 0.2, D - 0.15), r_.uniform(0.35, hi - 0.15), r_.uniform(0.14, 0.32), *(("paint#d9b04a@0.1", "paint#a8662a@0.1"), ("paint#8fa8b0@0.1", "paint#4d6a78@0.1"), ("paint#5f7a4a@0.1", "paint#c9b85a@0.1"))[i % 3], way=1 if i % 3 else -1) for i in range(int(w * 2.6))]
    elif stock == "leeches": [m.beam((x, y, z_), (x + r_.uniform(-0.05, 0.05), y, z_ + r_.uniform(0.07, 0.16)), 0.022, 0.014, "paint#1c1512@0.05") for x, y, z_ in [(r_.uniform(-H + 0.1, H - 0.1), r_.uniform(-D + 0.12, D - 0.05), r_.uniform(0.15, hi - 0.2)) for _ in range(26)]]
    for x in (-H * 0.55, H * 0.2): m.face([(x, D - 0.004, 0.2), (x + 0.05, D - 0.004, 0.2), (x + 0.3, D - 0.004, hi - 0.05), (x + 0.22, D - 0.004, hi - 0.05)], "paint#a9e0c8@0!0.5", (0, 1, 0))
    return m


# ---- In the middle of a room.
def stool(m, x, y):
    C_ = pick("planks#8b6a4c@0.15", "paint#26272a@0.1"); ring = [(x + 0.18 * math.cos(a), y + 0.18 * math.sin(a)) for a in (0, 1.257, 2.513, 3.77, 5.027)]; m.face([(*p, 0.67) for p in ring], C_, (0, 0, 1)); m.tube((x, y, 0), (x, y, 0.62), 0.025, CHROME, 3, caps=False); m.face([(x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), 0.03) for a in (0, 1.57, 3.14, 4.71)], IRON, (0, 0, 1))
    for a, c_ in zip(ring, ring[1:] + ring[:1]): m.quad((*a, 0.61), (*c_, 0.61), (*c_, 0.67), (*a, 0.67), C_, (a[0] + c_[0] - 2 * x, a[1] + c_[1] - 2 * y, 0))
def island(G, k, w, top="scopes", d=1.3, stools=True, sink=True, set_=None, gas=True):
    """A black-topped bench for two sides: gas taps down the middle, a sink at one end, work left on it."""
    m = solid(G, "labbench", w, d, 0.92, k, set_=set_); H, D = w / 2, d / 2; m.box((-H, -D, 0.86), (H, D, 0.92), SLATE); m.box((-H + 0.05, -D + 0.12, 0.08), (H - 0.05, D - 0.12, 0.86), BODY[k], "z- z+"); n = max(1, round(w / 0.7))
    for o in (1, -1):
        for i in range(n): x = -H + w * (i + 0.5) / n; m.upright([(x - 0.09, 0.72), (x + 0.09, 0.72), (x + 0.09, 0.745), (x - 0.09, 0.745)], (D - 0.114) * o, IRON, o); m.upright([(x + w / n / 2 - 0.006, 0.1), (x + w / n / 2 + 0.006, 0.1), (x + w / n / 2 + 0.006, 0.84), (x + w / n / 2 - 0.006, 0.84)], (D - 0.117) * o, "paint#2a2d2e@0.1", o) if i < n - 1 else None
    end = H - (0.55 if sink else 0.1)
    if sink: tapsink(m, H - 0.32, -0.05, 0.92)
    if gas: [gastap(m, -H + 0.45 + i * 1.1, 0, 0.92) for i in range(int((w - 0.7) / 1.1) + 1)]
    for o in (1, -1):
        for i in range(max(1, int((w - 0.5) / 0.75))):
            x = -H + 0.4 + i * 0.75; y = o * D * 0.5
            if x > end or rnd.random() < 0.12: continue
            if top == "scopes": (covered if rnd.random() < 0.85 else scope)(m, x, y, 0.92, (0 if o < 0 else math.pi) + rnd.uniform(-0.25, 0.25)) if rnd.random() < 0.9 else papers(m, x, y, 0.92)
            elif top == "wet": pick(flask, tubes, bottle, flask, papers)(m, x, y, 0.92); pick(flask, bottle)(m, x + 0.25, y * 0.9, 0.92) if rnd.random() < 0.6 else None
            elif top == "bones": pick(skull, skull, rock, papers)(m, x, y, 0.92)
            elif top == "trays": m.box((x - 0.2, y - 0.14, 0.92), (x + 0.2, y + 0.14, 0.95), "steel#8d9193@0.15", "z-"); m.box((x - 0.17, y - 0.11, 0.95), (x + 0.17, y + 0.11, 0.955), "paint#2c2a26@0.1", "z- x- x+ y- y+"); m.lathe([(0.05, 0), (0, 0.045)], (x, y, 0.955), pick("paint#8a7a5a@0.2", "paint#6f7a4f@0.2", "paint#a8867a@0.2"), 5)
    if stools:
        q = loose(G, k, 0.0)
        for o in (1, -1):
            for i in range(max(1, int((w - 0.4) / 0.9))):
                if rnd.random() < 0.5: stool(q, -H + 0.5 + i * 0.95 + rnd.uniform(-0.12, 0.12), o * (D + 0.3 + rnd.uniform(-0.05, 0.12)))
def rolling(G, k, n, w=0.95, deep=2.6, high=2.35, gap_at=2, gap=1.15):
    """Herbarium cabinets on rails, pushed together but for one aisle. x is the way they roll. Each is a panel of its own."""
    q = loose(G, k, 0.0); total = n * w + gap; x0 = -total / 2
    for y in (-deep / 2 + 0.35, deep / 2 - 0.35): q.box((x0 - 0.1, y - 0.03, 0.001), (x0 + total + 0.1, y + 0.03, 0.02), "steel#6d7173@0.2", "z- x- x+")
    for i in range(n):
        x = x0 + w * (i + 0.5) + (gap if i >= gap_at else 0); m = solid(G_(G, x, 0), "herbarium cabinet", w - 0.02, deep, high, k, "metalSheet"); H, D = w / 2 - 0.02, deep / 2; m.box((-H, -D, 0.06), (H, D, high), "paint#8da28c@0.2", "z-"); m.box((-H + 0.04, -D - 0.01, 0.12), (H - 0.04, D + 0.01, high - 0.1), "paint#a3b59f@0.2", "x- x+ z- z+")
        for o in (1, -1):
            if o < 0: continue
            c_ = (0, o * (D + 0.06), 1.15); ring = [(c_[0] + 0.17 * math.cos(a * math.pi / 5), c_[1], c_[2] + 0.17 * math.sin(a * math.pi / 5)) for a in range(10)]; [m.beam(a, e_, 0.025, 0.025, IRON, up=(0, 1, 0), caps=False) for a, e_ in zip(ring, ring[1:] + ring[:1])]; [m.beam(ring[a], ring[a + 5], 0.02, 0.02, IRON, up=(0, 1, 0), caps=False) for a in (0, 2, 4)] if o > 0 else m.beam(ring[1], ring[6], 0.02, 0.02, IRON, up=(0, 1, 0), caps=False)
            m.upright([(-0.16, 1.62), (0.16, 1.62), (0.16, 1.8), (-0.16, 1.8)], o * (D + 0.014), "paint#ece6d2@0.1", o); [m.upright([(-0.12, 1.66 + j * 0.05), (0.02 + 0.03 * ((i + j) % 4), 1.66 + j * 0.05), (0.02 + 0.03 * ((i + j) % 4), 1.675 + j * 0.05), (-0.12, 1.675 + j * 0.05)], o * (D + 0.016), IRON, o) for j in range(2)]
        if i in (gap_at - 1, gap_at):  # pigeonholes with folders on the side of the open aisle
            o = 1 if i == gap_at - 1 else -1
            for c in range(4):
                for r in range(7):
                    y, z = -D + 0.12 + c * (deep - 0.2) / 4, 0.2 + r * 0.29; m.quad((o * (H + 0.004), y, z), (o * (H + 0.004), y + 0.54, z), (o * (H + 0.004), y + 0.54, z + 0.25), (o * (H + 0.004), y, z + 0.25), "paint#2f362d@0.2", (o, 0, 0)); hh = rnd.uniform(0.06, 0.2); m.quad((o * (H + 0.007), y + 0.03, z), (o * (H + 0.007), y + 0.5, z), (o * (H + 0.007), y + 0.5, z + hh), (o * (H + 0.007), y + 0.03, z + hh), pick("canvas#c9b78c@0.15", "canvas#d8cba6@0.15", "canvas#b79f70@0.15"), (o, 0, 0))
def desk(G, k, w=1.6):
    """A desk with drawers, a screen, papers, and the chair pushed back. It looks toward +y."""
    m = solid(G, "desk", w, 0.75, 0.74, k); H = w / 2; m.box((-H, -0.37, 0.7), (H, 0.37, 0.74), OAK if k != 0 else TOPS); m.box((H - 0.45, -0.33, 0.04), (H - 0.03, 0.33, 0.7), BODY[k], "z- z+"); m.box((-H + 0.03, -0.33, 0), (-H + 0.07, 0.33, 0.7), BODY[k], "z- z+"); m.box((-H + 0.07, 0.28, 0.25), (H - 0.45, 0.31, 0.7), BODY[k], "z- z+ x- x+"); monitor(lab.Frame(), m, -0.15, 0.05, 0.74, 0, on=rnd.random() < 0.12); m.box((-0.38, -0.28, 0.74), (0.06, -0.14, 0.76), "paint#26282a@0.1", "z-"); papers(m, H - 0.28, -0.05, 0.74); papers(m, -H + 0.2, 0.05, 0.74); m.lathe([(0.04, 0), (0.04, 0.1)], (H - 0.55, 0.12, 0.74), pick("paint#a3292b@0.1", "paint#33506a@0.1", CREAM), 6)
    q = loose(G, k, -0.8); chair(lab.Frame(), q, rnd.uniform(-0.3, 0.1), -0.85, 0, rnd.uniform(-0.6, 0.6) + math.pi, "paint#2b2d30@0.1", "canvas#3b4448@0.1")
def roundtable(G, k, r=0.6, seats=4):
    m = loose(G, k, 0); top = OAK if k == 1 else "planks#a58a5c@0.1"; ring = [(r * math.cos(i * math.pi / 6), r * math.sin(i * math.pi / 6)) for i in range(12)]; m.face([(*p, 0.74) for p in ring], top, (0, 0, 1)); [m.quad((*p, 0.7), (*q, 0.7), (*q, 0.74), (*p, 0.74), IRON, (p[0] + q[0], p[1] + q[1], 0)) for p, q in zip(ring, ring[1:] + ring[:1])]; m.tube((0, 0, 0), (0, 0, 0.7), 0.05, IRON, 5, caps=False); m.face([(0.3 * p[0] / r, 0.3 * p[1] / r, 0.02) for p in ring[::2]], IRON, (0, 0, 1))
    for i in range(seats): t = 2 * math.pi * i / seats + 0.3; chair(lab.Frame(), m, (r + 0.25) * math.cos(t), (r + 0.25) * math.sin(t), 0, t - math.pi / 2 + (i * 7 % 3 - 1) * 0.2)
def chair(F, m, u, v, z, turn=0.0, shell="paint#50565c@0.1", pad="canvas#77694a@0.2"):
    """The kit's stacking chair with sledge legs: a third fewer triangles, and there are a hundred."""
    q = In(m, G_(F, u, v, turn), z); q.box((-0.22, -0.2, 0.42), (0.22, 0.22, 0.46), pad, "z-"); [q.face([(-0.21, 0.2, 0.5), (0.21, 0.2, 0.5), (0.19, 0.29, 0.86), (-0.19, 0.29, 0.86)], shell, (0, -o, 0.2 * o)) for o in (1, -1)]
    for x in (-0.2, 0.2): [q.quad((x, a - 0.014, 0.42), (x, a + 0.014, 0.42), (x, e_ + 0.014, 0), (x, e_ - 0.014, 0), GREY, (1 if x > 0 else -1, 0, 0)) for a, e_ in ((-0.2, -0.24), (0.2, 0.27))]
def couch(G, k, w=1.9, mat="canvas#5f6f5a@0.1"): m = solid(G_(G, 0, 0.45), "sofa", w, 0.85, 0.8, k, "woodPost"); m.box((-w / 2, -0.42, 0.12), (w / 2, 0.42, 0.44), mat, "z-"); m.box((-w / 2, -0.42, 0.44), (w / 2, -0.2, 0.8), mat, "z-"); [m.box((o * w / 2, -0.2, 0.44), (o * (w / 2 - 0.12), 0.42, 0.6), mat, "z-") for o in (-1, 1)]
def pot(G, k, r=0.24, high=1.4):
    m = solid(G_(G, 0, 0.35), "plant", 0.5, 0.5, high, k, "woodPost"); m.lathe([(r * 0.75, 0), (r, 0.4), (r * 0.85, 0.4), (r * 0.8, 0.34), (0, 0.34)], (0, 0, 0), "paint#8a4a30@0.2", 8)
    for i in range(9): a, e_ = i * 2.4, 0.5 + (i * 5 % 7) * 0.13; t_ = (0.5 * math.cos(a) * math.cos(e_), 0.5 * math.sin(a) * math.cos(e_), 0.4 + (high - 0.4) * math.sin(e_)); w_ = (-0.05 * math.sin(a), 0.05 * math.cos(a)); mid_ = (t_[0] * 0.55, t_[1] * 0.55, 0.36 + (t_[2] - 0.36) * 0.75); [(m.face([(0, 0, 0.36), (mid_[0] - w_[0], mid_[1] - w_[1], mid_[2]), t_, (mid_[0] + w_[0], mid_[1] + w_[1], mid_[2])], pick("canvas#4c6b40@0.1", "canvas#5d7a48@0.1"), (o * math.cos(a), o * math.sin(a), 0.4 * o))) for o in (1, -1)]


# ---- Flat things on walls. They land in the floor's mesh, so a wall takes a hit without them; all look toward +y.
def sheet(m, x0, x1, z0, z1, mat, y=0.012): m.upright([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y, mat)
def cork(G, k, w=1.6, high=1.05):
    m = loose(G, k); m.z += DT[k] - 0.92; H = w / 2; m.box((-H, 0.0, 1.0), (H, 0.03, 1.0 + high), OAK, "y-"); sheet(m, -H + 0.04, H - 0.04, 1.04, 0.96 + high, "canvas#a98557@0.3", 0.033); x = -H + 0.09
    while x < H - 0.25:
        z = 0.9 + high
        while z > 1.3:
            a, e_ = rnd.uniform(0.15, 0.24), rnd.uniform(0.18, 0.3); t = rnd.uniform(-0.015, 0.015)
            if rnd.random() < 0.8 and z - e_ > 1.05: m.upright([(x, z - e_ + t), (x + a, z - e_ - t), (x + a, z - t), (x, z + t)], 0.037 + rnd.random() * 0.004, pick("paint#ece6d6@0.1", "paint#dcd6c4@0.12", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12", "paint#a9c29a@0.1")); sheet(m, x + 0.025, x + a * 0.7, z - 0.07, z - 0.055, "paint#4a4642@0.1", 0.044)
            z -= e_ + 0.05
        x += 0.29
def chart(G, k, kind=0, w=0.95, high=1.25):
    """A printed wall chart without words: leaf, cell, tree of life, strata, table of elements, food web, life cycle."""
    m = loose(G, k); H = w / 2; kind %= 7; z0 = DT[k] + 0.1; sheet(m, -H, H, z0, z0 + high, ("paint#e9e2cc@0.12", "paint#dfe6e0@0.1", "paint#1f3a3d@0.1", "paint#e6dfcc@0.12", "paint#e4e6e6@0.08", "paint#20303f@0.1", "paint#ece4cf@0.12")[kind]); [m.box((-H - 0.03, 0, z), (H + 0.03, 0.025, z + 0.03), IRON, "y- x- x+") for z in (z0 - 0.02, z0 + high - 0.01)]; c = z0 + high * 0.52; y = 0.016; INK = "paint#3a4a38@0.1"
    line = lambda a, e_, t=0.012, mat=INK, d=y: (lambda n: m.upright([(a[0] - n[0], a[1] - n[1]), (e_[0] - n[0], e_[1] - n[1]), (e_[0] + n[0], e_[1] + n[1]), (a[0] + n[0], a[1] + n[1])], d, mat))((-(e_[1] - a[1]) * t / 2 / math.dist(a, e_), (e_[0] - a[0]) * t / 2 / math.dist(a, e_)))
    ring = lambda x, z, r, n=10, sx=1.0: [(x + sx * r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    if kind == 0:
        leaf = [(0, c - 0.42), (0.16, c - 0.2), (0.3, c - 0.12), (0.2, c + 0.05), (0.27, c + 0.2), (0.1, c + 0.26), (0, c + 0.46), (-0.1, c + 0.26), (-0.27, c + 0.2), (-0.2, c + 0.05), (-0.3, c - 0.12), (-0.16, c - 0.2)]; [m.upright([(0, c), a, e_], y, "paint#5f7d45@0.1") for a, e_ in zip(leaf, leaf[1:] + leaf[:1])]; line((0, c - 0.5), (0, c + 0.42), 0.014, "paint#e0dcb0@0.1", 0.02); [line((0, c - 0.25 + i * 0.13), (o * 0.17, c - 0.13 + i * 0.13), 0.008, "paint#e0dcb0@0.1", 0.02) for i in range(4) for o in (-1, 1)]
    elif kind == 1: m.upright(ring(0, c, 0.36, 14), y, "paint#9cc0b0@0.1"); m.upright(ring(0, c, 0.33, 14), y + 0.003, "paint#c9ddd0@0.1"); m.upright(ring(0.06, c + 0.05, 0.13), y + 0.006, "paint#8a5f8f@0.1"); m.upright(ring(0.06, c + 0.05, 0.05), y + 0.009, "paint#4d2f58@0.1"); [m.upright(ring(x, z, 0.055, 7, 1.7), y + 0.006, c_) for x, z, c_ in ((-0.2, c - 0.1, "paint#c9703a@0.1"), (-0.1, c + 0.2, "paint#c9703a@0.1"), (0.18, c - 0.2, "paint#c9703a@0.1"), (-0.05, c - 0.22, "paint#d9b04a@0.1"))]
    elif kind == 2:
        def grow(x, z, way, l, n):
            e_ = (x + l * math.sin(way), z + l * math.cos(way)); line((x, z), e_, 0.006 + 0.005 * n, ("paint#d9c27a@0.1", "paint#a9c98a@0.1", "paint#7fb0a0@0.1", "paint#e4dcc0@0.1")[n])
            if n: [grow(*e_, way + o, l * 0.78, n - 1) for o in (-0.52, 0.5)]
        grow(0, z0 + 0.12, 0, 0.3, 3)
    elif kind == 3: [m.upright([(-H + 0.08, a), (H - 0.08, a + 0.04), (H - 0.08, e_ + 0.02), (-H + 0.08, e_)], y, c_) for a, e_, c_ in ((c - 0.45, c - 0.3, "paint#6d5a4c@0.1"), (c - 0.29, c - 0.1, "paint#b08a5a@0.1"), (c - 0.09, c + 0.05, "paint#8f8f84@0.1"), (c + 0.06, c + 0.22, "paint#c9a878@0.1"), (c + 0.23, c + 0.3, "paint#5f7d45@0.1"))]; [m.upright(ring(x, z, 0.035, 6), y + 0.004, BONE) for x, z in ((-0.2, c - 0.2), (0.12, c - 0.22), (0.25, c - 0.02))]
    elif kind == 4:
        for r in range(7):
            for a, e_, c_ in ((0, 1 if r == 0 else 2, "paint#c96a4a@0.1"), (2 if r > 2 else 12, 12, "paint#d9b04a@0.1"), (12 if r else 17, 15 if r else 17, "paint#7fa7bd@0.1"), (15, 17 if r else 15, "paint#8fb07a@0.1"), (17, 18, "paint#b39ac0@0.1")):
                if e_ > a: sheet(m, H - 0.06 - e_ * 0.046, H - 0.06 - a * 0.046, c + 0.32 - r * 0.1, c + 0.41 - r * 0.1, c_, y)
        for i in range(1, 18): x = H - 0.06 - i * 0.046; sheet(m, x - 0.003, x + 0.003, c - 0.3, c + (0.41 if i in (1, 17) else 0.31 if i in (2, 12, 13, 14, 15, 16) else 0.11), "paint#e4e6e6@0.08", y + 0.003)
    elif kind == 5: pts = [(-0.3, c - 0.35), (0.0, c - 0.4), (0.3, c - 0.33), (-0.18, c), (0.2, c - 0.02), (0.02, c + 0.35)]; [line(pts[a], pts[e_], 0.01, "paint#8fb0c0@0.1") for a, e_ in ((0, 3), (1, 3), (1, 4), (2, 4), (3, 5), (4, 5))]; [m.upright(ring(x, z, 0.075, 9), y + 0.004, c_) for (x, z), c_ in zip(pts, ("paint#7fae5a@0.1", "paint#7fae5a@0.1", "paint#7fae5a@0.1", "paint#d9b04a@0.1", "paint#d9b04a@0.1", "paint#c95a3a@0.1"))]
    else: pts = ring(0, c, 0.3, 6); [line(a, e_, 0.012, "paint#8a6a4a@0.1") for a, e_ in zip(pts, pts[1:] + pts[:1])]; [m.upright(ring(x, z, 0.04 + i * 0.011, 7, 1.3), y + 0.004, ("paint#c9b04a@0.1", "paint#a8b05a@0.1", "paint#6f9a4a@0.1", "paint#5f7d6a@0.1", "paint#8a5a3a@0.1", "paint#c9703a@0.1")[i]) for i, (x, z) in enumerate(pts)]
    sheet(m, -H * 0.6, H * 0.6, z0 + high - 0.14, z0 + high - 0.08, INK if kind not in (2, 5) else "paint#e4dcc0@0.1", y); sheet(m, -H * 0.45, H * 0.3, z0 + 0.06, z0 + 0.085, INK if kind not in (2, 5) else "paint#e4dcc0@0.1", y)
def frames(G, k, n=3):
    m = loose(G, k); m.z += DT[k] - 1.0
    for i in range(n): x = (i - (n - 1) / 2) * 0.55; w, hh = rnd.uniform(0.18, 0.23), rnd.uniform(0.24, 0.3); m.box((x - w, 0, 1.5 - hh), (x + w, 0.025, 1.5 + hh), pick(OAK, IRON, BRASS), "y- z- x- x+"); sheet(m, x - w + 0.03, x + w - 0.03, 1.53 - hh, 1.47 + hh, CREAM, 0.027); C_ = pick("paint#5f7d45@0.1", "paint#8a6a4a@0.1", "paint#a3503a@0.1", "paint#4d6a78@0.1"); sheet(m, x - 0.005, x + 0.005, 1.36, 1.58, C_, 0.03); [m.upright([(x, z), (x + o * 0.1, z + 0.05), (x + o * 0.03, z + 0.08)], 0.031, C_) for z in (1.38, 1.46, 1.54) for o in (-1, 1)]
def board(G, k, w=3.0, notes=True):
    m = loose(G_(G, 0, 0.055), k); H = w / 2; m.box((-H, -0.055, 0.9), (H, 0.025, 2.15), CHROME, "y-"); sheet(m, -H + 0.03, H - 0.03, 0.93, 2.12, "paint#eef0ee@0.05" if k else "paint#26382f@0.25", 0.028); m.box((-H, 0.025, 0.88), (H, 0.09, 0.9), CHROME, "y-")
    if notes:
        for j in range(3): x = -H + 0.25 + j * (w - 0.3) / 3; C_ = pick("paint#2a4a8a@0.05", "paint#1d1f22@0.05", "paint#a3292b@0.05") if k else "paint#d9dcd0@0.1"; [sheet(m, x, x + rnd.uniform(0.25, 0.7), 1.95 - i * 0.12, 1.965 - i * 0.12, C_, 0.03) for i in range(int(rnd.uniform(2, 7)))]
def extinguisher(G, k): m = loose(G, k); m.box((-0.16, 0, 0.75), (0.16, 0.056, 1.55), "paint#a3292b@0.15", "y-"); m.lathe([(0.075, 0.82), (0.075, 1.22), (0, 1.36)], (0, 0.1, 0), "paint#b3201c@0.1", 5); m.box((-0.03, 0.07, 1.3), (0.03, 0.17, 1.36), "paint#17181a@0.1", "z- y-")
def bins(G, k): m = loose(G, k); [(m.box((x - 0.2, 0.03, 0), (x + 0.2, 0.42, 0.78), c_, "z- y-"), m.box((x - 0.21, 0.02, 0.78), (x + 0.21, 0.43, 0.86), IRON, "z- y-"), sheet(m, x - 0.1, x + 0.1, 0.5, 0.62, WHITE, 0.424)) for x, c_ in ((-0.23, "paint#5b6165@0.2"), (0.23, "paint#2f5f86@0.2"))]
def eyewash(G, k): m = loose(G, k); m.tube((0, 0.1, 0.0), (0, 0.1, 2.2), 0.02, "paint#d9b52a@0.15", 4, caps=False); m.beam((0, 0.1, 2.18), (0, 0.42, 2.18), 0.035, 0.035, "paint#d9b52a@0.15", caps=False); m.lathe([(0.04, 0.05), (0.14, 0)], (0, 0.42, 2.12), "paint#d9b52a@0.15", 5); m.lathe([(0.05, 0), (0.17, 0.09), (0, 0.04)], (0, 0.28, 0.95), "paint#4f8a52@0.15", 5); m.beam((0, 0.1, 0.98), (0, 0.25, 0.98), 0.03, 0.03, "paint#d9b52a@0.15", caps=False); sheet(m, -0.15, 0.15, 1.45, 1.75, "paint#2f8a52@0.1"); sheet(m, -0.03, 0.03, 1.5, 1.7, WHITE, 0.014); sheet(m, -0.1, 0.1, 1.57, 1.63, WHITE, 0.014)
def coats(G, k):
    m = loose(G, k); m.box((-0.6, 0, 1.72), (0.6, 0.03, 1.8), OAK, "y-")
    for i in range(5):
        x = -0.48 + i * 0.24; m.box((x - 0.01, 0.03, 1.74), (x + 0.01, 0.09, 1.76), BRASS, "y-")
        if rnd.random() < 0.75: C_ = pick("canvas#dcdcd4@0.15", "canvas#dcdcd4@0.15", "canvas#d4d6cc@0.15", "canvas#5d6f86@0.2"); lo, hi = [(x - 0.17, 0.02), (x - 0.1, 0.14), (x + 0.1, 0.15), (x + 0.17, 0.02)], [(x - 0.08, 0.02), (x - 0.05, 0.08), (x + 0.05, 0.08), (x + 0.08, 0.02)]; [m.quad((*lo[j], 0.72), (*lo[j + 1], 0.72), (*hi[j + 1], 1.72), (*hi[j], 1.72), C_, ((j - 1) * 1.0, 1 if j == 1 else 0.4, 0)) for j in range(3)]
def digits(m, x, z, text, high, mat, y):
    """Plain figures from bars, for the room numbers. Whoever reads a wall sees its x run to the left."""
    SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg"}; w, t = high * 0.5, high * 0.15; hh = high / 2; x -= (len(text) * (w + t) - t) / 2
    for c_ in text:
        for g_ in SEG[c_]: a0, a1, e0, e1 = {"a": (0, w, high - t, high), "g": (0, w, hh - t / 2, hh + t / 2), "d": (0, w, 0, t), "b": (w - t, w, hh, high), "c": (w - t, w, 0, hh), "f": (0, t, hh, high), "e": (0, t, 0, hh)}[g_]; m.upright([(-x - a0, z + e0), (-x - a1, z + e0), (-x - a1, z + e1), (-x - a0, z + e1)], y, mat)
        x += w + t
def plate(G, k, number): m = loose(G, k); sheet(m, -0.13, 0.13, 1.45, 1.66, ("paint#22383b@0.1", "paint#5b3a1e@0.1", "paint#33502f@0.1", "paint#33383a@0.1")[k], 0.012); digits(m, 0, 1.54, number, 0.075, CREAM, 0.015)
