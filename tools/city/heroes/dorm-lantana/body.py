# The body of the three halls: how windows, outer walls, columns and beams are made. Runs in a model.py after shared.py.
# The model gives the colours, `CORR` bands, and OUT, the thickness of its outer walls, comes from here.
OUT = 0.34; SHELL, ROOMDOOR = globals().get("SHELL", "block"), globals().get("ROOMDOOR", TURQ)
b.__class__ = Dorm; b.looks = LOOK = Looks(BLOCKW, None, None, "paint#8c8f8c@0.1", ROOMDOOR, None); LOOK.base = None; halls.WHITEWALL = BLOCKW; lab.FRAME = halls.FRAME = FRAME = ALU
CORR = {k: Looks(BLOCKW, c, "paint#e9e5da@0.1", "paint#8c8f8c@0.1", ROOMDOOR, None, 1.1) for k, c in BANDS.items()}
for q in CORR.values(): q.base = None
FIRE = Looks(BLOCKW, None, None, FIREDOOR, FIREDOOR, None); FIRE.base = None

# ---- Openings.
ROOM = dict(w=2.4, h=1.45, sill=0.95, cols=3, rows=1, frame=ALU, pane=GLASS, deep=0.14, shelf=CREAM)
HIGH = dict(w=1.6, h=0.55, sill=1.85, cols=2, rows=1, frame=ALU, pane=GLASS, deep=0.14, shelf=CREAM)
STAIRW = dict(w=1.4, h=1.9, sill=0.55, cols=1, rows=2, frame=ALU, pane=GLASS, deep=0.14)
TALL = dict(w=2.7, h=2.05, sill=0.45, cols=3, rows=1, frame=ALU, pane=GLASS, deep=0.2)
def turq(w=1.9, **more): return dict(w=w, h=2.25, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=TURQ, solid=TURQ, deep=0.2, build="metalDoor", **more)
def open_(w=1.9): return turq(w, open="leaf")
LOOKS = {"x": ROOM, "P": ROOM, "B": HIGH, "L": TALL, "S": STAIRW, "H": STAIRW, "D": open_(1.7), "W": HIGH, "-": None}
sh = Shell(h, L, TOP, TAN, OUT, SHELL); WALLS = {}
def bays(wing, a, z, more={}):
    """The windows of a wing on one outer wall. Where the hill stands higher than a sill there is none."""
    def pick(k, n):
        row_ = []
        for s0, s1, c, num, j in wing.cells(k, a, z):
            if c == ".": continue
            o = LOOKS[c]; p = tuple(a[i] + (z[i] - a[i]) * (s0 + s1) / 2 / n for i in (0, 1)); d = ((z[0] - a[0]) / n, (z[1] - a[1]) / n); g = land(p[0] - d[1] * 1.0, p[1] + d[0] * 1.0)
            if o and not o.get("door") and g > L[k] + o["sill"] - 0.12: o = None
            row_.append((s0, s1, o))
        mine = more.get(k, []); row_ = [q for q in row_ if not any(q[0] < e[1] - 0.01 and q[1] > e[0] + 0.01 for e in mine)]
        return rowof(n, row_ + mine)
    return pick
def wall(name, a, z, ks, pick, foot=None, mitre=(0, 0)): WALLS[name] = sh.run(name, a, z, ks, pick, foot=foot, mitre=mitre)
def at(c, o, side=0.45): return (c - o["w"] / 2 - side, c + o["w"] / 2 + side, o)
def plain(*rows): return lambda k, n: rowof(n, [at(*q) for q in (rows[k] if k < len(rows) else [])])

# ---- Columns and beams.
def post(x, y, k, r=0.2, mat="plaster#efece2@0.08"):
    hi = LV[k + 1] - 0.3; p = kit.panel(f"col.{k}.{x:.1f}.{y:.1f}", "column", "concrete", (x, y, (L[k] + hi) / 2), 0, 0, (2 * r, hi - L[k], 2 * r), k); m = p.mesh((x, y, L[k]), True); m.tube((0, 0, 0), (0, 0, hi - L[k]), r, mat, 12, caps=False); m.tube((0, 0, 0), (0, 0, 0.12), r + 0.02, BLACK, 12, caps=False)
def beam(a, z, k, deep=0.32, wide=0.3):
    hi = LV[k + 1] - 0.3; n = math.dist(a, z); p = kit.panel(s.name(f"beam.{k}"), "wall", "concrete", ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, hi - deep / 2), math.atan2(z[1] - a[1], z[0] - a[0]), 0, (n, deep, wide), k); p.mesh(None, True).box((-n / 2, -wide / 2, -deep / 2), (n / 2, wide / 2, deep / 2), CEIL, "z+ x- x+")
