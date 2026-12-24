"""East half of the block: the choir room on its steps with a gallery, percussion over the instrument store, and the recording studio."""
from base import *
import band
import front
import rooms as R
from rooms import sub

Z1, Z2 = U - 0.3, T - 0.3
IRON = {"top": OAKW, "bars": "paint#3a332c@0.1", "steel": True}
P("eb.s", (11.45, 0.3), (30.7, 0.3), G, U, 0, [gap(1.1, 1.7), D(4.4, wide=1.7), D(17.2, wide=1.1)], thick=0.2)
P("ec.w", (13.7, 0.4), (13.7, 17.0), G, U, 0, [D(4.2, wide=1.6), D(14.6)], thick=0.2); P("ec.n", (13.7, 17.0), (13.7, 31.5), G - 0.3, Z1, 1, [dict(at=12.4, wide=1.5, high=2.6, leaf=None)], thick=0.2)
P("ch.n", (13.8, 17.0), (30.7, 17.0), G, U, 1, [D(1.6)], thick=0.2)
P("eu.s", (13.7, 0.3), (30.7, 0.3), U, Z2, 2, [D(2.0, "shut")], thick=0.2); P("eu.n", (13.8, 17.0), (30.7, 17.0), U, Z2, 2, [], thick=0.2); P("eu.w", (13.7, 17.1), (13.7, 31.5), U, Z2, 2, [D(1.8, wide=1.1)], thick=0.2)

# ---- The choir room, 17 m wide and two storeys high. Six long steps rise to the east; the piano and the conductor stand at the bottom.
X0 = 19.4
for k in range(6):
    a, c, z = X0 + k * 1.55, X0 + (k + 1) * 1.55 if k < 5 else 30.7, G + 0.28 * (k + 1)
    for j in range(4):
        y0, y1 = 0.4 + j * 4.125, 0.4 + (j + 1) * 4.125; p = kit.slab(f"choir.{k}.{j}", a, y0, c, y1, z, z - G, "woodFloor", 0, BOARDS, None); b.floors.append((a, y0, c, y1, z, p)); m = p.mesh((0, 0, 0), True); m.quad((a, y0, z - 0.28), (a, y1, z - 0.28), (a, y1, z), (a, y0, z), WALNUT, (-1, 0, 0)); m.box((a - 0.004, y0, z - 0.03), (a + 0.05, y1, z + 0.004), BRASS, "z- x+")
    if k < 5:
        for i in range(16):
            y = 1.7 + i * 0.93
            if abs(y - 8.65) < 0.55 or (i * 7 + k * 3) % 17 == 0: continue
            b.chair(a + 0.95, y, z, -math.pi / 2, seat="paint#6b4a34@0.15")
            if (i * 5 + k * 7) % 9 == 0: m = prop(a + 0.93, y, z); m.box((-0.13, -0.1, 0.455), (0.09, 0.12, 0.475), ("paint#7a2b2a@0.2", "paint#2f4f5e@0.2", "paint#4f6b57@0.2")[k % 3])
R.solid(h, "choir.piano", 16.1, 5.6, G, 1.54, 2.76, 1.0, 1, lambda q: band.grand(q, 0.35), -0.5); band.piano_bench(prop(15.25, 3.95, G, -0.5)); b.tiled("choir.podium", [(17.2, 8.0, 18.4, 9.3)], G + 0.2, 0.2, "woodFloor", 1, "carpet#5a3436@0.2"); band.music_stand(prop(18.55, 8.65, G, math.pi / 2), 1.2, 2); R.stool(prop(17.6, 8.4, G + 0.2), 0.75)
R.board(prop(13.82, 11.4, G, math.pi / 2), 3.4, 1.3, 0.95, True, ("VOWELS FIRST", "BREATHE AT BAR 12"), 4)
for i in range(5):  # a five-line staff painted on the board wall above the writing
    m = wallmesh("ec.w", 11.0, 2.6); m.box((9.0, -0.115, 2.95 + i * 0.12), (12.9, -0.1, 2.965 + i * 0.12), DARK, "y+")
b.shelf("choir.books", 14.0, 0.45, 17.6, 0.8, G, 1.5, 1, WALNUT, face=(0, 1), seed=91); R.solid(h, "choir.folders", 16.6, 16.65, G, 3.0, 0.45, 1.3, 1, lambda q: R.rack(q, 3.0, 0.45, 1.3, 3, 8, lambda s_, w, d, room, k: [s_.box((-w / 2 + j * 0.1, -d / 2 + 0.03, 0), (-w / 2 + j * 0.1 + 0.09, d / 2 - 0.05, 0.33), "paint#23262b@0.2" if (j * 3 + k) % 7 else "paint#7a2b2a@0.2", "z- y+ x-") for j in range(int(w / 0.1)) if (j * 5 + k * 11) % 13]), 0)
for y in (3.0, 6.6, 10.2, 13.8):  # folded birch screens on the east wall, and cloth on the other two
    for tag, za, zb in (("ch", 2.9, 6.9),): m = b.on(30.5, y, G + 1.68); m.quad((30.69, y - 1.4, za), (30.35, y + 0.6, za), (30.35, y + 0.6, zb), (30.69, y - 1.4, zb), BIRCH, (-1, -0.2, 0)); m.quad((30.35, y + 0.6, za), (30.69, y + 1.2, za), (30.69, y + 1.2, zb), (30.35, y + 0.6, zb), OAKW, (-1, 0.6, 0))
for i, x in enumerate((15.6, 18.6, 21.6, 24.6, 27.6)):
    for y, f, pre, s_ in ((0.4, 1, "eu.s", x - 13.7), (16.9, -1, "eu.n", x - 13.8)): m = wallmesh(pre, s_, 6); yy = 0.1 * (1 if f > 0 else -1); m.box((s_ - 1.0, min(yy, yy + 0.06 * f), 4.9), (s_ + 1.0, max(yy, yy + 0.06 * f), 7.8), ("canvas#8d8468@0.2", "canvas#7a5a4c@0.2")[i % 2], "y+" if f < 0 else "y-")
for x in (16.5, 20.5, 24.5, 28.5):
    for y in (4.5, 12.8): m = b.above(x, y, 6); m.tube((x, y, 7.3), (x, y, Z2), 0.01, STEEL, 4, caps=False); m.lathe([(0.3, 6.95), (0.24, 7.2), (0.06, 7.35)], (x, y, 0), "paint#4d5f52@0.1", 12); m.lathe([(0.0, 6.97), (0.29, 6.96)], (x, y, 0), "paint#fff0d2@0!0.8", 12); lamp_light(x, y, 6.6, "choir", 1100, 9)
[b.on(13.6, y, U).box((13.66, y - 2.05, U - 0.06), (13.84, y + 2.05, U + 0.02), WALNUT, "z-") for y in (2.45, 6.55, 10.65, 14.75)]; b.rail("gal.rail", (13.72, 0.45), (13.72, 16.85), U, 2, 1.0, IRON); b.clock(13.82, 6.9, G, (1, 0), 2.7, 0.22); b.poster(24.4, 0.42, G + 1.4, (0, 1), ("CONCERT", "DRESS"), ("ALL BLACK",), low=0.9)

# ---- Corridor by the hall, the stair down to the store.
b.stairs("east.down", (12.58, 26.4, L), (12.58, 22.7, STAGE), 1.95, 0, CONC, "concrete#9f9788@0.4", under=CONC, stringer=CONC); b.rail("east.down.r", (11.5, 27.02), (13.6, 27.02), G, 1, 1.0, IRON)
for y in (4.6, 10.4, 16.0): b.lamp(12.6, y, Z1, 0.3, 1.2, "backstage", 620, 6.5)
b.lamp(12.6, 21.4, Z1, 0.3, 1.2, "backstage", 620, 6.5); b.lamp(12.6, 29.4, G - 0.3, 0.3, 1.2, "store", 620, 6); prop(11.47, 22.9, STAGE).box((0.0, -0.12, 2.05), (0.04, 0.12, 2.2), "paint#c2402c@0!0.6"); b.cork(13.59, 8.8, G, (-1, 0), 2.2, 1.1, 101); extinguisher(b, 13.59, 11.6, G, (-1, 0)); frames(b, [(11.47, 4.0, G, (1, 0)), (11.47, 8.0, G, (1, 0)), (11.47, 12.0, G, (1, 0)), (11.47, 5.0, U, (1, 0)), (11.47, 10.0, U, (1, 0)), (11.47, 15.0, U, (1, 0)), (11.47, 20.0, U, (1, 0)), (11.47, 25.0, U, (1, 0))], 9)

# ---- The instrument store: numbered steel racks with what a university owns, big things on the floor, the roll door to the loading yard.
def cases(seed):
    def load(q, w, d, room, k):
        r = Dice(seed * 10 + k); u = -w / 2
        while u < w / 2 - 0.3:
            c = min(r(0.3, 0.95), w / 2 - u); hh = min(room * 0.92, r(0.16, 0.5)); s_ = sub(q, u + c / 2, 0, 0); s_.box((-c / 2 + 0.02, -d / 2 + 0.03, 0), (c / 2 - 0.02, d / 2 - 0.04, hh), r.pick(("paint#1d1d20@0.3", "canvas#33261f@0.3", "paint#2b3a44@0.3", "canvas#5a2b28@0.3", "paint#1d1d20@0.3")), "z- y+"); s_.box((-0.07, -d / 2, hh * 0.45), (0.07, -d / 2 + 0.03, hh * 0.45 + 0.03), RUBBER); s_.quad((c / 2 - 0.14, -d / 2 + 0.028, hh * 0.6), (c / 2 - 0.06, -d / 2 + 0.028, hh * 0.6), (c / 2 - 0.06, -d / 2 + 0.028, hh * 0.6 + 0.05), (c / 2 - 0.14, -d / 2 + 0.028, hh * 0.6 + 0.05), PAPER, (0, -1, 0)); u += c
    return load
for i, x in enumerate((15.6, 17.9, 21.6, 23.9)):
    R.solid(h, f"store.rack{i}", x, 20.4, L, 4.6, 0.62, 2.45, 1, lambda q, i=i: (R.rack(q, 4.6, 0.62, 2.45, 4, 7, cases(i + 3)), q.quad((2.301, -0.12, 2.05), (2.301, 0.12, 2.05), (2.301, 0.12, 2.35), (2.301, -0.12, 2.35), CREAMY, (1, 0, 0)), q.text(str(i + 1), (2.302, 0, 2.12), 0.18, DARK, right=(0, 1, 0), fit=0.24)), -math.pi / 2 if i % 2 else math.pi / 2, build="metalSheet")
for i in range(5): band.case(prop(27.0 + 0.62 * i, 17.7, L, 0.1 * (i % 3 - 1)), 0.62 if i % 2 else 0.5, 0.42, 1.95 if i % 2 else 1.4, ("canvas#33261f@0.3", "paint#1d1d20@0.3", "paint#2b3a44@0.3")[i % 3], PAPER, True)
for i, (x, y, a) in enumerate(((27.6, 20.3, 0.3), (28.9, 20.9, -0.4), (30.0, 20.0, 0.1))): R.solid(h, f"store.timpani{i}", x, y, L, 0.7, 0.7, 0.86, 1, lambda q: band.kettledrum(q, 0.35 - 0.02 * i, True), a)
R.solid(h, "store.piano", 20.6, 30.7, L, 1.56, 0.66, 1.25, 1, lambda q: band.upright(q, "planks#5a3a24@0.35", False, False)); R.solid(h, "store.piano2", 18.4, 30.7, L, 1.56, 0.66, 1.25, 1, lambda q: band.upright(q, "paint#17171a@0.3", False, True)); R.solid(h, "store.bass", 23.4, 30.4, L, 0.6, 1.1, 1.1, 1, lambda q: band.drum(q, 0.52, 0.5, 0.04, "planks#8a5a2c@0.2", axis="x"), 0.2)
R.solid(h, "store.desk", 15.0, 27.6, L, 1.5, 0.72, 0.74, 1, lambda q: R.desk(q, seed=8, lamp=True), math.pi / 2); R.swivel(prop(15.8, 27.6, L, -math.pi / 2)); b.cork(13.87, 25.2, L, (1, 0), 1.6, 1.0, 111)
def dolly(q): q.box((-0.75, -0.45, 0.13), (0.75, 0.45, 0.18), "planks#8a6a44@0.4"); [q.tube((u - 0.03, v, 0.065), (u + 0.03, v, 0.065), 0.065, RUBBER, 8) for u in (-0.62, 0.62) for v in (-0.36, 0.36)]; [q.tube((0.72, v, 0.18), (0.76, v, 1.0), 0.016, STEEL, 6) for v in (-0.4, 0.4)]; q.tube((0.76, -0.4, 1.0), (0.76, 0.4, 1.0), 0.016, STEEL, 6)
dolly(prop(26.6, 24.0, L, 0.4)); crate(prop(26.5, 24.0, L, 0.35, 0, 0.18), 0.9, 0.6, 0.55); [crate(prop(29.9, 23.0 + i * 0.02, L, 0.1 * i, 0, i * 0.56), 1.1, 0.8, 0.55) for i in range(2)]; barrel(prop(29.6, 30.6, L))
for x, y in ((16.8, 20.4), (22.8, 20.4), (28.4, 20.4), (16.8, 28.6), (22.8, 28.6), (28.4, 27.6)): b.lamp(x, y, G - 0.3, 0.3, 1.5, "store", 800, 7)
pipes(b, [(14.2, 17.6, -0.15), (30.2, 17.6, -0.15)], 0.08, "paint#b7b1a2@0.4", True, G - 0.3); pipes(b, [(14.2, 24.0, -0.1), (30.2, 24.0, -0.1)], 0.05, "steel#9c5a38@0.3", True, G - 0.3)
extinguisher(b, 30.68, 24.6, L, (-1, 0))

# ---- Percussion, above the store: everything set out as for a rehearsal nobody came to.
R.solid(h, "perc.marimba", 17.2, 20.0, G, 2.3, 0.9, 0.93, 2, band.marimba, 0.2); R.solid(h, "perc.vibes", 20.4, 19.4, G, 1.6, 0.8, 0.9, 2, lambda q: band.marimba(q, 1.6), -0.1)
for i, (x, y, r_) in enumerate(((22.6, 20.4, 0.38), (23.5, 20.9, 0.35), (24.4, 20.9, 0.32), (25.3, 20.4, 0.29))): R.solid(h, f"perc.timp{i}", x, y, G, 2 * r_, 2 * r_, 0.85, 2, lambda q: band.kettledrum(q, r_), 0.5 * i)
R.stool(prop(23.95, 19.6, G), 0.75); band.kit_drums(prop(28.4, 20.2, G, 0.4), "paint#2f4f5e@0.05"); R.solid(h, "perc.bass", 28.9, 24.8, G, 0.6, 1.2, 1.3, 2, lambda q: (band.drum(q, 0.5, 0.45, 0.22, "planks#8a5a2c@0.1", axis="x"), [q.beam((s_, -0.35, 0.02), (s_, 0.35, 0.72), 0.04, 0.03, DARK) for s_ in (-0.27, 0.27)], [q.beam((s_, 0.35, 0.02), (s_, -0.35, 0.72), 0.04, 0.03, DARK) for s_ in (-0.27, 0.27)]), -0.2)
def gong(q): [q.tube((s_ * 0.62, 0, 0), (s_ * 0.62, 0, 1.75), 0.02, DARK, 7) for s_ in (-1, 1)]; q.tube((-0.62, 0, 1.75), (0.62, 0, 1.75), 0.02, DARK, 7); [q.beam((s_ * 0.62, -0.3, 0.02), (s_ * 0.62, 0.3, 0.02), 0.04, 0.03, DARK) for s_ in (-1, 1)]; q.m.tube(q.at((0, -0.03, 1.1)), q.at((0, 0.0, 1.1)), 0.45, "steel#8a6a34@0.2", 20); q.m.tube(q.at((0, -0.05, 1.1)), q.at((0, -0.03, 1.1)), 0.13, BRASS, 12); [q.tube((s_ * 0.2, -0.015, 1.5), (s_ * 0.24, 0, 1.75), 0.004, PAPER, 3) for s_ in (-1, 1)]
R.solid(h, "perc.gong", 26.6, 26.6, G, 1.3, 0.6, 1.8, 2, gong, -0.4)
def bells(q): [q.tube((s_ * 0.5, 0, 0), (s_ * 0.5, 0, 1.75), 0.02, STEEL, 7) for s_ in (-1, 1)]; [q.box((s_ * 0.5 - 0.03, -0.25, 0.0), (s_ * 0.5 + 0.03, 0.25, 0.05), DARK) for s_ in (-1, 1)]; q.box((-0.52, -0.05, 1.7), (0.52, 0.05, 1.76), DARK); [q.tube((-0.42 + i * 0.07, -0.02 if i % 7 not in (1, 3, 6) else 0.03, 1.68 - 0.0), (-0.42 + i * 0.07, -0.02 if i % 7 not in (1, 3, 6) else 0.03, 0.35 + i * 0.045), 0.018, BRASS, 8) for i in range(13)]
R.solid(h, "perc.bells", 24.0, 27.6, G, 1.1, 0.5, 1.76, 2, bells, 0.15); R.solid(h, "perc.table", 19.6, 23.6, G, 1.8, 0.7, 0.78, 2, lambda q: (q.box((-0.9, -0.35, 0.72), (0.9, 0.35, 0.78), "canvas#33403a@0.2"), R.legs(q, 1.8, 0.7, 0.72), [q.beam((-0.7 + i * 0.12, -0.22, 0.79), (-0.66 + i * 0.12, 0.16, 0.79), 0.014, 0.012, OAK) for i in range(8)], [q.lathe([(0.0, 0.0), (0.09, 0.01), (0.09, 0.05), (0.0, 0.05)], (OAK, BRASS, band.SKIN)[i % 3], (0.4 + (i % 2) * 0.22, -0.15 + (i // 2) * 0.22, 0.78), 9) for i in range(4)]))
R.solid(h, "perc.rack", 22.6, 31.1, G, 4.2, 0.5, 2.0, 2, lambda q: R.rack(q, 4.2, 0.5, 2.0, 3, 5, lambda s_, w, d, room, k: [band.drum(sub(s_, -w / 2 + 0.3 + j * 0.62, 0), 0.2 + 0.03 * ((j + k) % 3), 0.18 + 0.07 * ((j * 3 + k) % 4), 0.02, ("paint#7a2b2a@0.1", "planks#8a5a2c@0.1", STEEL, "paint#2f4f5e@0.1")[(j + k) % 4], lugs=0) for j in range(6) if (j * 3 + k * 5) % 7] if k < 3 else None), build="metalSheet")
for i in range(5): x, y = 18.0 + i * 1.5, 25.2 + 0.4 * (i % 2); band.music_stand(prop(x, y, G, math.pi + 0.1 * (i - 2)), 1.25, i % 3)
for x in (17.0, 21.5, 26.0, 29.8): q = prop(x, 17.12, G, math.pi); q.box((-1.0, -0.06, 0.9), (1.0, 0, 3.0), "canvas#7a5a4c@0.2" if x < 24 else "canvas#8d8468@0.2", "y+")
for x, y in ((17.4, 21), (22.4, 21), (27.6, 21), (17.4, 27.6), (22.4, 27.6), (27.6, 27.6)): b.lamp(x, y, Z1, 0.6, 1.2, "choir", 900, 7)
b.cork(13.82, 21.0, G, (1, 0), 2.0, 1.1, 121)

# ---- Upstairs: the gallery, then the studio with its two rooms and the window between them.
for y in (3.0, 9.0, 15.0, 20.6, 26.2): b.lamp(12.6, y, Z2, 0.3, 1.2, "upstairs", 620, 6.5)
for i, y in enumerate((4.0, 7.4, 13.4)): solid(f"gal.bench{i}", 11.85, y, U, 2.2, 0.5, 0.52, 3, front.bench_, turn=-math.pi / 2 + math.pi)
P("st.mid", (21.6, 17.1), (21.6, 31.5), U, Z2, 2, [D(1.6), dict(at=6.4, wide=3.0, high=2.2, leaf=None)], thick=0.3); q = kit.panel("st.sill", "partition", "drywall", (21.6, 23.5, U + 0.45), math.pi / 2, 0, (3.0, 0.9, 0.3), 2); m = q.mesh(None, True); m.box((-1.5, -0.15, -0.45), (1.5, 0.15, 0.45), WALNUT); q = kit.panel("st.glass", "window", "glass", (21.6, 23.5, U + 1.55), math.pi / 2, 0, (3.0, 1.3, 0.06), 2, supports="st.sill"); m = q.mesh(None, True); [m.quad((-1.5, 0.02 * o, -0.65), (1.5, 0.02 * o, -0.65), (1.5, 0.02 * o, 0.65), (-1.5, 0.02 * o, 0.65), "glass#a9bab9", (0, o, 0)) for o in (-1, 1)]
def console(q):
    q.face([(-1.4, -0.5, 0.78), (1.4, -0.5, 0.78), (1.4, 0.35, 0.95), (-1.4, 0.35, 0.95)], "paint#33363b@0.15", (0, -0.2, 1)); q.box((-1.45, 0.35, 0.1), (1.45, 0.5, 1.2), WALNUT); q.box((-1.45, -0.55, 0.66), (1.45, -0.5, 0.79), WALNUT); [q.box((u, -0.5, 0), (u + 0.08, 0.4, 0.78), WALNUT, "z-") for u in (-1.45, 1.37)]; q.quad((-1.4, -0.5, 0.66), (1.4, -0.5, 0.66), (1.4, 0.35, 0.66), (-1.4, 0.35, 0.66), DARK, (0, 0, -1))
    for i in range(30):
        u = -1.32 + i * 0.09; v = -0.42 + 0.03 * ((i * 7) % 6); z_ = 0.78 + (v + 0.5) * 0.2; q.box((u - 0.014, v, z_), (u + 0.014, v + 0.04, z_ + 0.022), "paint#d8d4c8@0.1" if i % 6 else "paint#a8322a@0.1", "z-"); [q.box((u - 0.01, -0.12 + j * 0.1, 0.856 + j * 0.02), (u + 0.01, -0.095 + j * 0.1, 0.878 + j * 0.02), ("paint#c9a24a@0.1", "paint#5f86a0@0.1", "paint#8fa06a@0.1")[j], "z-") for j in range(3)]
        q.quad((u - 0.02, 0.349, 1.0), (u + 0.02, 0.349, 1.0), (u + 0.02, 0.349, 1.0 + 0.05 + 0.1 * ((i * 5) % 7) / 7), (u - 0.02, 0.349, 1.0 + 0.05 + 0.1 * ((i * 5) % 7) / 7), "paint#8fc06a@0!0.4", (0, -1, 0))
R.solid(h, "studio.console", 22.9, 23.5, U, 2.9, 1.05, 1.2, 3, console, math.pi / 2); R.swivel(prop(24.1, 23.5, U, -math.pi / 2)); R.swivel(prop(24.3, 25.0, U, -2.2))
for y in (21.3, 25.7): R.solid(h, f"studio.speaker{y}", 22.3, y, U, 0.45, 0.4, 1.5, 3, lambda q: (q.box((-0.05, -0.05, 0), (0.05, 0.05, 0.9), DARK, "z-"), q.box((-0.22, -0.2, 0.9), (0.22, 0.2, 1.5), DARK), q.m.tube(q.at((0, -0.21, 1.08)), q.at((0, -0.2, 1.08)), 0.13, "paint#4a4c50@0.1", 14), q.m.tube(q.at((0, -0.21, 1.36)), q.at((0, -0.2, 1.36)), 0.05, "paint#4a4c50@0.1", 10)), math.pi / 2 + (0.35 if y < 23 else -0.35))
def tape(q):
    q.box((-0.3, -0.3, 0), (0.3, 0.3, 1.8), "paint#8b8f8d@0.2", "z-"); q.box((-0.27, -0.31, 0.9), (0.27, -0.3, 1.7), DARK, "y+"); [q.m.tube(q.at((u, -0.33, 1.45)), q.at((u, -0.31, 1.45)), 0.12, STEEL, 14) for u in (-0.135, 0.135)]; [q.m.tube(q.at((u, -0.335, 1.45)), q.at((u, -0.33, 1.45)), 0.05, DARK, 8) for u in (-0.135, 0.135)]; q.quad((-0.2, -0.312, 1.0), (0.2, -0.312, 1.0), (0.2, -0.312, 1.15), (-0.2, -0.312, 1.15), "paint#d9b46a@0!0.3", (0, -1, 0)); [q.box((-0.24 + i * 0.09, -0.32, 0.6), (-0.18 + i * 0.09, -0.3, 0.66), (STEEL, "paint#a8322a@0.1")[i % 5 == 0], "y+") for i in range(6)]
for i in range(3): R.solid(h, f"studio.tape{i}", 23.2 + i * 0.7, 17.6, U, 0.62, 0.62, 1.8, 3, tape, math.pi, build="metalSheet")
def synth(q):  # a wall of patch cords
    q.box((-1.1, -0.15, 0.7), (1.1, 0.25, 2.1), WALNUT); q.box((-1.1, -0.45, 0.62), (1.1, 0.25, 0.7), WALNUT); [q.box((u, -0.4, 0), (u + 0.06, 0.2, 0.62), WALNUT, "z-") for u in (-1.1, 1.04)]; d = Dice(9)
    for r_ in range(4):
        for i in range(9):
            u, z_ = -1.0 + i * 0.225, 0.78 + r_ * 0.33; q.quad((u, -0.152, z_), (u + 0.2, -0.152, z_), (u + 0.2, -0.152, z_ + 0.3), (u, -0.152, z_ + 0.3), d.pick(("paint#3a3d42@0.1", "paint#4a4c50@0.1", "paint#2c2e33@0.1")), (0, -1, 0)); [q.m.tube(q.at((u + 0.05 + 0.1 * (k % 2), -0.152, z_ + 0.21 - 0.1 * (k // 2))), q.at((u + 0.05 + 0.1 * (k % 2), -0.175, z_ + 0.21 - 0.1 * (k // 2))), 0.015, (PAPER, "paint#c9a24a@0.1")[k % 2], 4) for k in range(2)]
    for i in range(11):
        u, z_, u2, z2 = d(-0.95, 0.95), d(0.85, 1.95), d(-0.95, 0.95), d(0.85, 1.95); mid = ((u + u2) / 2, -0.26, min(z_, z2) - 0.12); c_ = d.pick(("paint#a8322a@0.1", "paint#c9a24a@0.1", "paint#5f86a0@0.1", "paint#8fa06a@0.1")); q.tube((u, -0.16, z_), mid, 0.006, c_, 3, caps=False); q.tube(mid, (u2, -0.16, z2), 0.006, c_, 3, caps=False)
    q.box((-0.6, -0.42, 0.7), (0.6, -0.2, 0.74), PAPER); [q.box((-0.59 + i * 0.034, -0.32, 0.74), (-0.572 + i * 0.034, -0.2, 0.752), DARK, "z-") for i in range(35) if i % 7 not in (2, 6)]
R.solid(h, "studio.synth", 27.8, 17.6, U, 2.3, 0.8, 2.1, 3, synth, math.pi); b.chair(27.8, 18.7, U, 0.2, seat=DARK); R.solid(h, "studio.shelf", 30.35, 21.5, U, 3.4, 0.5, 2.1, 3, lambda q: R.rack(q, 3.4, 0.5, 2.1, 5, 33, lambda s_, w, d, room, k: [s_.box((-w / 2 + j * 0.07, -d / 2 + 0.05, 0), (-w / 2 + j * 0.07 + 0.063, d / 2 - 0.1, 0.27), ("paint#c9c2b2@0.2", "paint#7a2b2a@0.2", "paint#4a5a60@0.2", "paint#b08a3e@0.2")[(j // 5 + k) % 4], "z- y+ x-") for j in range(int(w / 0.07)) if (j * 5 + k * 11) % 19] if k < 5 else None), -math.pi / 2, build="metalSheet")
R.office(h, "studio.office", 28.6, 28.4, U, -math.pi / 2, 3, 14); R.solid(h, "studio.sofa", 25.4, 30.9, U, 2.2, 0.84, 0.8, 3, lambda q: R.sofa(q, 2.2, "canvas#8a7d62@0.25")); frames(b, [(30.68, 25.8, U, (-1, 0)), (23.4, 31.48, U, (0, -1)), (30.68, 30.4, U, (-1, 0))], 12)
for k, (x, y, turn, wide) in enumerate(((17.8, 17.12, math.pi, 7.0), (17.8, 31.48, 0.0, 7.0), (13.82, 26.5, math.pi / 2, 8.6))): R.foam(prop(x, y, U, turn), wide, 2.0, 0.7, "paint#4a4550@0.2" if k else "paint#5a4038@0.2", 0.66)
band.microphone(prop(18.0, 23.4, U, 0.4), 1.7, 0.4); band.microphone(prop(16.6, 25.6, U, -0.4), 1.5, 0.3); b.chair(17.8, 24.6, U, 0.3); band.music_stand(prop(17.5, 23.6, U, math.pi), 1.1, 2); R.solid(h, "live.piano", 15.4, 30.4, U, 1.56, 0.66, 1.25, 3, lambda q: band.upright(q, "planks#5a3a24@0.1")); band.piano_bench(prop(15.4, 29.6, U)); band.amplifier(prop(20.6, 30.6, U, -0.3)); band.guitar(prop(19.6, 30.8, U, 0.1), "paint#2f4f5e@0.05"); q = prop(18, 24, U); [q.tube((a_, c_, 0.012), (e_, f_, 0.012), 0.008, RUBBER, 3, caps=False) for a_, c_, e_, f_ in ((0, -0.5, 1.4, 0.4), (1.4, 0.4, 3.4, 0.1), (-1.3, 1.5, 0.6, 1.9), (0.6, 1.9, 3.4, 0.3))]; q.quad((-1.8, -1.4, 0.006), (1.6, -1.4, 0.006), (1.6, 2.2, 0.006), (-1.8, 2.2, 0.006), "carpet#6d3a36@0.3", (0, 0, 1))
for x, y in ((17.6, 20.6), (17.6, 27.6), (25.0, 20.6), (25.0, 27.6), (28.8, 24.0)): b.lamp(x, y, Z2, 0.6, 1.2, "upstairs", 760, 7)
