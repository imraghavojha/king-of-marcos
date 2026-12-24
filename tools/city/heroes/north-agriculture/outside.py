"""Doors and steps, the street side with its trial beds, the roofs, and what the army brings."""
from base import *
from heraldry import hang, standard
from north import airbox, rooftop, sandbags, sill, vent
import pavilion
import yard

PAVE, OLD = "concrete#b5ab9a@0.5", "concrete#a49b8b@0.6"
f = walls.facades
# ---- Thresholds: at every outer door the floor goes on through the wall.
for run, at, w, z in (("w", 19.69, 1.95, G), ("hw", 14.3, 1.15, G), ("y", 5.37, 1.95, G), ("y", 34.01, 1.15, G), ("ks", 2.85, 2.25, G), ("m", 5.6, 4.45, G), ("m", 12.4, 4.05, G), ("m", 17.9, 1.15, G), ("me", 25.07, 1.15, G), ("k2", 2.05, 1.75, -3.75), ("ln", 5.35, 2.05, G3)): sill(walls, run, at, w, z)
def lip(name, x, y, z, w, d=0.3): p = kit.slab(name, x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, 0.2, "slab", 0, "steel#6f6a60@0.4", None, inside=False); b.floors.append((x - w / 2, y - d / 2, x + w / 2, y + d / 2, z, p))
for i, (x, y, w, d) in enumerate(((6.95, 9.43, 0.5, 2.1), (6.95, -19.2, 0.5, 1.3), (9.55, 14.52, 2.4, 0.55), (26.8, 17.5, 4.7, 0.6), (20.0, 17.5, 4.3, 0.6), (14.5, 17.5, 1.3, 0.6))): p = kit.slab(f"step.{i}", x - w / 2, y - d / 2, x + w / 2, y + d / 2, G, 0.15, "slab", 0, PAVE, None, edge=PAVE, inside=False)  # a low step at every door to the yard
lip("gh.lip", 0.4, YE + 0.0, G3, 1.34, 0.4)

# ---- The stair house in the link.
b.stairs("link.stair", (-18.6, 17.55, -3.75), (-13.2, 17.55, G), 1.75, 0, "concrete#8f887b@0.5", steps=25, open_sides=(-1,)); b.rail("link.rail", (-13.25, 15.25), (-13.25, 16.65), G, 0, 1.0)
F.palm(Prop(b.on(-14.6, 15.8, -3.75), -14.6, 15.8, -3.75), 3.6, 10, 5, 0.6); m = b.above(-16.5, 16.8, 1.0); m.tube((-16.5, 16.8, 1.6), (-16.5, 16.8, 3.5), 0.012, DARK, 4, caps=False); m.lathe([(0.0, 0.85), (0.32, 1.02), (0.36, 1.3), (0.2, 1.55), (0.04, 1.6)], (-16.5, 16.8, 0), "paint#fff0d2@0!0.7", 12); lamp_light(-16.5, 16.8, 0.7, "hall", 900, 8)
m = b.on(-16.5, 15.3, -3.75); m.text("AGRICULTURE", (-16.4, 15.24, -0.6), 0.55, "steel#8f6c34@0.3", 0.02, right=(-1, 0, 0), fit=4.6)

pit = Looks(PLASTER, DADO, "paint#5d5344@0.15", "paint#5d5344@0.15", None, "paint#3b372f@0.25")
for n_, a, c in (("s", (NX + 0.4, N0 + 0.46), (-13.2, N0 + 0.46)), ("n", (-13.2, N1 - 0.46), (NX + 0.4, N1 - 0.46)), ("e", (-13.14, N0 + 0.4), (-13.14, N1 - 0.4))): P(f"pit.{n_}", a, c, -3.75, G if n_ != "e" else G - 0.4, 0, [], thick=0.12, looks=pit)

# ---- The street side: the long wing stands on a plinth, trial beds on the slope below it.
gw = lambda x, y: ground(x, y) + 0.02
g0 = gw(-15.6, -15.6); s.pad(-13.6, -17.1, W, -14.1, G, 0.9, PAVE); s.steps((-15.85, -15.6, g0), (-13.6, -15.6, G), 2.8, max(3, round((G - g0) / 0.155)), PAVE, cheeks=CONC); s.pad(-18.6, -17.0, -15.85, -14.2, g0, 0.5, PAVE)
for y in (-17.0, -14.2): s.pipe_rail((-13.6, y, G), (-12.1, y, G), 1.4)
s.pad(HW - 2.0, -38.3, HW, -35.9, G, 0.5, PAVE); gk = gw(-22.4, 16.9); s.pad(-22.6, 15.3, NX, 18.5, -3.77, 0.6, PAVE); s.steps((-23.9, 16.9, gw(-23.9, 16.9)), (-22.6, 16.9, -3.77), 3.0, 3, PAVE) if gk < -3.95 else None
totem(s, -19.8, -13.0, ground(-19.8, -13.0), math.pi / 2, "AGRICULTURE", ("CLASSROOMS", "GREENHOUSES", "SALE PAVILION")); notice(s, -14.6, -12.6, ground(-14.6, -12.6), math.pi / 2, "FIELD DAYS", 9); rack(s, -15.2, -20.2, gw(-15.2, -20.2), math.pi / 2, 5, (0, 2, 3), 8); s.pad(-16.0, -22.6, -14.4, -17.8, gw(-15.2, -20.2), 0.4, OLD); s.bench(-14.0, -10.6, gw(-14.0, -10.6), -math.pi / 2); s.bin(-14.2, -18.4 + 0.9, gw(-14.2, -17.5))
for x, y in ((-19.2, -18.0), (-16.6, 13.0), (-21.6, 14.4), (10.9, -30.0), (13.4, 58.4)): s.lamp(x, y, ground(x, y), circuit="walk")
for i, (y, crop) in enumerate(((-32.2, "cabbage"), (-27.6, "onion"), (-6.0, "lettuce"), (-1.6, "chard"), (2.8, "cabbage"), (7.2, "onion"))):
    x = -15.6; z = ground(x, y); p = kit.panel(f"trial.{i}", "parapet", "woodPost", (x, y, z + 0.1), math.pi / 2, 0.0, (3.8, 0.7, 1.5), 0); q = Prop(p.mesh(None), 0, 0, -0.1); F.bed(R.sub(q, 0, 0, -0.1), 3.8, 1.5, 0.38, crop, i + 40); q.box((-1.98, 0.6, 0.0), (-1.94, 0.64, 1.0), PINE, "z-"); q.box((-2.1, 0.58, 0.85), (-1.8, 0.6, 1.1), "paint#e3dcc6@0.3"); q.text(f"PLOT {i + 1}", (-1.95, 0.577, 0.95), 0.07, "paint#3b3a34@0.2", 0.002, fit=0.26)
for x, y in ((-12.2, 26.0), (-8.05, 36.0), (-4.85, 47.0)):  # rain barrels under the glass
    z = ground(x - 0.3, y); s.block(x - 0.35, y - 0.35, x + 0.35, y + 0.35, z - 0.05, z + 0.95, DARK, build="woodPost", name=f"rain.{y:.0f}", draw=lambda m, w, d, hh: (barrel(Prop(m, 0, 0, -hh / 2), 0.33, 1.0), m.tube((0.2, 0, hh / 2 - 0.05), (0.32, 0, hh / 2 + 0.6), 0.03, GALV, 5)))
def frame(q):  # cold frame: a box with a sloping lid of glass
    q.face([(-0.9, -0.5, 0), (0.9, -0.5, 0), (0.9, -0.5, 0.25), (-0.9, -0.5, 0.25)], TIMBER, (0, -1, 0)); q.face([(-0.9, 0.5, 0), (0.9, 0.5, 0), (0.9, 0.5, 0.5), (-0.9, 0.5, 0.5)], TIMBER, (0, 1, 0)); [q.face([(o, -0.5, 0), (o, 0.5, 0), (o, 0.5, 0.5), (o, -0.5, 0.25)], TIMBER, (o, 0, 0)) for o in (-0.9, 0.9)]; q.quad((-0.88, -0.48, 0.12), (0.88, -0.48, 0.12), (0.88, 0.48, 0.12), (-0.88, 0.48, 0.12), F.SOIL, (0, 0, 1)); F.tufts(q, 1.7, 0.9, 3, 0.14, seed=4, z=0.12)
    for u in (-0.45, 0.45): q.quad((u - 0.44, -0.52, 0.26), (u + 0.44, -0.52, 0.26), (u + 0.44, 0.5, 0.51), (u - 0.44, 0.5, 0.51), "glass#a9bbb4", (0, -0.24, 1)); [q.beam((u + o, -0.52, 0.27), (u + o, 0.5, 0.52), 0.05, 0.03, F.FRAME_) for o in (-0.43, 0.43)]
for i, y in enumerate((32.4, 34.7)): x = -9.2; z = ground(x, y); p = kit.panel(f"coldframe.{i}", "parapet", "woodPost", (x, y, z + 0.25), -math.pi / 2, 0, (1.8, 0.5, 1.0), 0); frame(Prop(p.mesh(None), 0, 0, -0.25))

# From the last glasshouse and from the lower lobby down to the grass.
gn = gw(0.4, 55.9); s.pad(-0.8, YE + 0.04, 1.6, 52.3, G3, 1.9, CONC); s.steps((0.4, 55.9, gn), (0.4, 52.3, G3), 1.7, 14, CONC, cheeks=CONC); [s.pipe_rail((x, 52.2, G3), (x, YE + 0.15, G3), 1.2) for x in (-0.75, 1.55)]
# The hall's side door and the machines behind it.
s.pad(X1, 18.4, X1 + 1.9, 21.1, G, 0.6, PAVE); [condenser(s, 33.4, y, ground(33.4, y) + 0.08, size=(1.2, 1.2, 1.4)) for y in (35.6, 37.4)]; skip(s, 34.2, 24.6, ground(34.2, 24.6), math.pi / 2, seed=6); s.bin(33.0, 22.2, ground(33.0, 22.2))
meters(walls.on("me", 21.2, 1.0), 19.6, ground(33, 24), "power"); meters(walls.on("w", 46.6, 0.0), 46.2, ground(-12.3, 11), "gas")
walls.on("m", 9.0, 4.4).text("MACHINE HALL", (9.0, 0.02, 4.42), 0.42, "paint#d8cfb4@0.35", 0.02, right=(-1, 0, 0), fit=3.6); walls.on("w", 19.69, 3.3).text("AGRICULTURE", (19.69, 0.02, 3.55), 0.42, "steel#8f6c34@0.3", 0.03, right=(-1, 0, 0), fit=3.4); m = walls.on("w", 19.69, 3.2); m.box((18.0, 0, 3.22), (21.4, 1.5, 3.36), TRIM); goose("w", 19.69, 3.1, "front", 700, 7); goose("hw", 14.3, 3.0, "front", 500, 6); goose("k2", 2.05, -0.75, "front", 700, 7); goose("ln", 5.35, 0.2, "front", 500, 6)

# ---- Roofs.
rooftop(kit, "head.plant", -3.4, -44.0, 5.3, 3.4, 2.2, 1.2, 3, lambda q: airbox(q, 3.4, 2.2, 1.2)); rooftop(kit, "head.plant2", 2.6, -47.2, 5.3, 1.8, 1.6, 1.0, 3, lambda q: airbox(q, 1.8, 1.6, 1.0)); [rooftop(kit, f"head.vent{i}", x, y, 5.3, 0.4, 0.4, 0.7, 3, vent) for i, (x, y) in enumerate(((-10, -40), (-9, -48), (4.6, -39.6)))]; rooftop(kit, "link.vent", 1.0, 17.0, 3.8, 0.4, 0.4, 0.7, 2, vent)

# ---- The army: the garden is guarded, the yard has the engine.
for run, at, z, w, t in (("w", 16.1, 3.95, 1.3, 2.9), ("w", 23.3, 3.95, 1.3, 2.9), ("w", 41.2, 3.95, 1.3, 2.9), ("y", 7.7, 5.9, 1.4, 3.0), ("m", 15.9, 6.6, 1.5, 2.6)): c = f[run].point(at, 0.12, z - t / 2); hang(kit, f"ban.{run}.{at:.0f}", c, w, t, f[run].yaw + math.pi, walls.nearest(run, at, z - t / 2).name, seed=int(at))
for x, y, t, l in ((-18.3, -13.6, math.pi / 2, 2.4), (-18.3, -18.4, math.pi / 2, 2.4), (24.6, 15.6, 0.15, 3.2)): sandbags(s, x, y, YARD if x > 0 else ground(x, y), t, l, 4)
standard(kit, s, (-20.4, -17.6, ground(-20.4, -17.6)), 4.4, "occupied", ground=True); standard(kit, s, (7.2, -22.8, YARD + 0.1), 4.4, "occupied", ground=True)
