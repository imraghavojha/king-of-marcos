"""Tennis hall, changing rooms and eight courts. python3 tools/city/heroes/river-tennis/model.py

The hall stands square to the axes: x to the road, y north to the car park, origin on its floor, -35.63 m in the world. Courts and
changing rooms lie askew to it, each with a frame of its own (CF, KZ). NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403

PLUM, PLUMD, SAND, LEAF, LINE = "paint#6d4a78@0.25", "paint#4b2f55@0.25", "concrete#c9b794@0.35", "canvas#1f3f30@0.35", "paint#eeece2@0.15"
h = begin(HERE, Looks("paint#d9d6ca@0.2", None, None, "paint#3a3634@0.2", OAK, "paint#4b2f55@0.2")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); CUT = []
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind in ("wall", "partition") and q.name.startswith(names) and q.props["size"][1] > 1]
X, Y, G, U, EV, RD = 20.0, 17.6, 0.12, 3.4, 5.67, 11.4  # half outline, floor, upper floor, eaves, ridge
BX = -13.4  # east face of the two-storey part
BASE, SHEET, INNER, PLAST = "block#b9a688@0.35", "seamMetal#dbd6cc@0.3", "corrugated#cfccc0@0.25", "paint#d9d6ca@0.2"
OLDC, CONC = "concreteWorn#a39b8b@0.55", "concrete#9c9486@0.5"
DOOR = dict(frame=CHAR, solid="paint#4b2f55@0.3")

# ==== The hall: block below, sheet metal above, a band of milky panes; five bays of steel frames; two courts and a two-storey strip.
milk = lambda at, w: win(at, w, 1.35, 3.75, max(2, round(w / 1.1)), 1, frame="paint#e2dfd4@0.2")
BAYS = [-17.45 + i * 6.98 for i in range(6)]; mid = [(p + q) / 2 for p, q in zip(BAYS, BAYS[1:])]
TH = Walls(h, "th", [("north", (-X, Y)), ("east", (X, Y)), ("south", (X, -Y)), ("west", (-X, -Y))], {
    "north": [way(2.6, G, 2.0, 2.4, **DOOR), roll(23.35, G, 3.4, 3.0, solid="paint#7d7484@0.3"), way(37.6, G, 1.2, 2.3, **DOOR), milk(30.4, 5.6), win(3.4, 3.6, 1.4, U + 0.9 - 0.35, 3, 1, frame=CHAR)],
    "east": [*[milk(Y - m_, 5.6) for m_ in mid], way(Y - 13.0, G, 1.4, 2.3, **DOOR), way(Y + 13.0, G, 1.4, 2.3, **DOOR)],
    "south": [way(1.6, G, 1.2, 2.3, **DOOR), roll(16.65, G, 3.4, 3.0, solid="paint#7d7484@0.3"), milk(8.4, 5.6), way(36.6, G, 1.2, 2.3, **DOOR), win(36.6, 3.6, 1.4, U + 0.55, 3, 1, frame=CHAR)],
    "west": [way(Y + 9.3, G, 2.2, 2.4, **DOOR), win(Y + 3.0, 2.2, 1.6, 1.0, 2, 1, frame=CHAR), win(Y + 0.2, 2.2, 1.6, 1.0, 2, 1, frame=CHAR), win(Y - 6.8, 2.6, 0.7, 2.0, 3, 1, frame=CHAR), way(Y - 14.4, G, 1.2, 2.3, **DOOR), roll(Y + 13.6, G, 2.6, 2.7, solid="paint#7d7484@0.3"), *[win(Y + y, 3.4, 1.3, U + 0.75, 3, 1, frame=CHAR) for y in (-14.0, -8.4, -2.8, 2.8, 8.4, 14.0)]]},
    [(-0.6, 3.2, 0), (3.2, EV, 1)], [(-0.6, 0.35, CONC, 0.05), (0.35, 2.4, BASE, 0.02), (2.4, 2.56, PLUMD, 0.06), (2.56, EV, SHEET, 0.0)], [(G, 2.4, "block#cfc6b2@0.2"), (2.4, EV, INNER)], 0.26, "metalSheet", None, 3.7)
for t, a, c in (("n", (X, Y), (-X, Y)), ("s", (-X, -Y), (X, -Y))): gable(h, f"th.g{t}", a, c, EV, RD + 0.05, 2, 0.24, SHEET, INNER, at=0.5, za=EV + 0.06, zc=EV + 0.06)
plate(h, "th.f", [(-X, -Y, BX, Y)], G, 0.3, "slab", 0, "tileFloor#a59c8c@0.3", None, step=5.6); 
# The two indoor courts are laid out like the ones outdoors: panels follow the lines.
def court_floor(name, F, us, vs, z, courts, deep, storey=0, build="concrete", lines=True, out=SAND, play=PLUM, plain=()):
    """Paving in panels with courts painted on it. `courts` are (u, v, along) with along "v" or "u"."""
    made = []
    rects = []
    for cu, cv, al in courts:
        W2, S2, L2, V2, t = 5.485, 4.115, 11.885, 6.4, 0.05; q = [(-W2, -L2, -W2 + t, L2), (W2 - t, -L2, W2, L2), (-S2, -L2, -S2 + t, L2), (S2 - t, -L2, S2, L2), (-W2, -L2, W2, -L2 + 0.08), (-W2, L2 - 0.08, W2, L2), (-S2, -V2, S2, -V2 + t), (-S2, V2 - t, S2, V2), (-t / 2, -V2, t / 2, V2), (-t / 2, -L2, t / 2, -L2 + 0.2), (-t / 2, L2 - 0.2, t / 2, L2)]
        rects += [(cu + a, cv + b_, cu + c, cv + d) if al == "v" else (cu + b_, cv + a, cu + d, cv + c) for a, b_, c, d in q]
    inside_ = lambda u, v: any(abs((u - cu) if al == "v" else (v - cv)) < 5.4 and abs((v - cv) if al == "v" else (u - cu)) < 11.8 for cu, cv, al in courts)
    for i, (u0, u1) in enumerate(zip(us, us[1:])):
        for j, (v0, v1) in enumerate(zip(vs, vs[1:])):
            cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
            if any(a <= cu <= c and b_ <= cv <= d for a, b_, c, d in plain): continue
            p = kit.panel(f"{name}.{i}.{j}", "floor", build, (*F(cu, cv), z - deep / 2), F.angle, 0, (u1 - u0, v1 - v0, deep), storey); m = p.mesh((*F(cu, cv), z)); w, d = (u1 - u0) / 2, (v1 - v0) / 2
            m.box((-w, -d, -deep), (w, d, 0), CONC, "z- z+"); m.face([(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0)], play if inside_(cu, cv) else out, (0, 0, 1))
            for a, b_, c, e in rects:
                a, b_, c, e = max(a, u0), max(b_, v0), min(c, u1), min(e, v1)
                if c - a > 0.005 and e - b_ > 0.005: m.face([(a - cu, b_ - cv, 0.004), (c - cu, b_ - cv, 0.004), (c - cu, e - cv, 0.004), (a - cu, e - cv, 0.004)], LINE, (0, 0, 1))
            made.append(p)
    return made
CA, CB, MX = -4.7, 11.4, 3.35  # middles of the indoor courts, the middle strip
court_floor("th.c", N, [BX, -10.185, -4.7, 0.785, 5.915, 11.4, 16.885, X], [-Y, -11.885, -5.94, 0, 5.94, 11.885, Y], G, [(CA, 0, "v"), (CB, 0, "v")], 0.3, build="slab", out="paint#4d6a5b@0.25")
PITCH = (RD - EV) / X; zr_ = lambda x: RD - abs(x) * PITCH  # the underside of the roof
for i, y in enumerate(BAYS):
    for t, x in (("w", -X + 0.35), ("e", X - 0.35)): post(h, f"fr.{t}{i}", x, y, G, zr_(x) - 0.3, 0, 0.16, "steel#b7b2a6@0.3")
    post(h, f"fr.m{i}", BX, y, G, zr_(BX) - 0.35, 0, 0.13, "steel#b7b2a6@0.3")
    for a, c in ((-X + 0.3, 0.0), (X - 0.3, 0.0)): m = b.above((a + c) / 2, y, 5); m.beam((a, y, zr_(a) - 0.28), (c, y, zr_(c) - 0.28), 0.24, 0.36, "steel#b7b2a6@0.3"); k = -1 if a < 0 else 1; m.beam((a, y, zr_(a) - 1.5), (a - k * 1.7, y, zr_(a - k * 1.7) - 0.3), 0.18, 0.2, "steel#b7b2a6@0.3")
for i, x in enumerate((-16.5, -11.5, -6.5, -1.5, 1.5, 6.5, 11.5, 16.5)):
    for y0, y1 in zip(BAYS, BAYS[1:]): m = b.above(x, (y0 + y1) / 2, 6); m.beam((x, y0, zr_(x) - 0.08), (x, y1, zr_(x) - 0.08), 0.08, 0.16, "steel#a9a498@0.3", caps=False)
for t, x in (("w", -X - 0.5), ("e", X + 0.5)):
    k = zr_(x) + 0.17; r_ = kit.slope(f"th.r{t}", [(x, -Y - 0.45, k), (x, Y + 0.45, k), (0, Y + 0.45, RD + 0.17), (0, -Y - 0.45, RD + 0.17)], "trussMetal", 2, "seamMetal#e2ded3@0.25", step=(6.2, 5.2), thickness=0.15, back="insulation#d6d2c4@0.2")
rest(pieces(h, "th.rw"), lambda p: nearest(cols_("fr.w", "fr.m"), p, 4), 0.55); rest(pieces(h, "th.re"), lambda p: nearest(cols_("fr.e"), p, 2) + pieces(h, "th.rw", x0=-7, y0=p.center[1] - 3.3, y1=p.center[1] + 3.3)[:1], 0.5)
h.lids += [([(-X - 0.5, -Y - 0.45), (0, -Y - 0.45), (0, Y + 0.45), (-X - 0.5, Y + 0.45)], EV + 2.9, "seamMetal#e2ded3@0.25"), ([(0, -Y - 0.45), (X + 0.5, -Y - 0.45), (X + 0.5, Y + 0.45), (0, Y + 0.45)], EV + 2.9, "seamMetal#e2ded3@0.25")]

for name in ("hall", "changing", "courts", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
if not (HERE / "army.py").exists(): save_info(kit, open=daylight(h), cuts=CUT)
h.finish()
