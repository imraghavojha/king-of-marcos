# Freeman: the water tower and its stair, the posts and beams of the three houses. Run by model.py.
RT_ = {"top": YELLOW, "bars": "steel#6b6e70@0.2", "steel": True}
lab.switchback(h, "tow", W_, 2.8, -8.35, G, ROOF, 0, turn=-1, wide=1.3, landing=1.5, slope=36.0, rail=RT_)
SW = (3.4, 1.42, 8.35, 4.18)
plate(h, "tf", [(3.23, -0.3, 9.4, 5.9)], ROOF, 0.2, "slab", 1, SLAB, "concrete#b4ada0@0.3", [SW], step=3.2)
rest(pieces(h, "tf."), lambda p: nearest([q for q in pieces(h, "t") if q.kind == "wall" and q.name[:3] in ("ts.", "te.", "tn.")] + [q for q in pieces(h, "mw.0") if q.kind == "wall" and q.center[1] > -1], p, 3), 0.4)
for q, a, c in (("a", (3.45, 1.4), (8.35, 1.4)), ("b", (3.45, 4.2), (8.35, 4.2)), ("c", (8.37, 2.86), (8.37, 4.2))): fence(h, f"tf.r{q}", (*a, ROOF), (*c, ROOF), 1, material=YELLOW)
DECK = 7.35; tw = lambda e, s_: T.at(e, s_, 7)[1].name
stair_to(h, "deckstair", (8.0, 5.12, ROOF), (5.1, 5.12, DECK), 1.1, 1, rails=(1,))
grate(h, "deck.n", 3.4, 4.45, 5.1, 5.75, DECK, 1, f"{tw('w', 5.2)},{tw('n', 5.0)}"); grate(h, "deck.w", 3.4, 1.3, 4.22, 4.45, DECK, 1, f"{tw('w', 3.2)},{tw('w', 5.2)}"); grate(h, "deck.e", 7.05, 1.3, 9.28, 4.3, DECK, 1, f"{tw('e', 3.2)},{tw('e', 1.2)}"); grate(h, "deck.s", 3.4, -0.15, 9.28, 1.3, DECK, 1, f"{tw('s', 3.2)},{tw('s', 5.5)},{tw('w', 1.0)}")
for q, a, c in (("a", (7.05, 4.27), (9.25, 4.27)), ("b", (4.25, 4.48), (5.1, 4.48))): fence(h, f"deck.r{q}", (*a, DECK), (*c, DECK), 1, material=YELLOW)
kit.slab("tow.sill", 3.05, 2.5, 3.45, 3.75, U, 0.1, "steelDeck", 1, "steel#5c5f61@0.35", supports="tow.land")
for x in (4.6, 6.6): post(h, f"tank.p{x}", x, 1.36, ROOF, 6.95, 1, 0.08); post(h, f"tank.q{x}", x, 4.24, ROOF, 6.95, 1, 0.08)
stand_ = kit.panel("tank.bed", "floor", "steelDeck", (5.62, 2.8, 7.02), 0, 0, (2.6, 3.1, 0.16), 1, supports="tank.p4.6,tank.p6.6,tank.q4.6,tank.q6.6", need=0.7); stand_.mesh(None, True).box((-1.3, -1.55, -0.08), (1.3, 1.55, 0.08), CHAR)
hd = kit.panel("headtank", "parapet", "metalSheet", (5.62, 2.8, 8.3), 0, 0, (2.1, 2.3, 2.3), 1, supports="tank.bed"); m = hd.mesh((5.62, 2.8, 7.1), True); m.lathe([(1.24, 0), (1.24, 2.2), (0.0, 2.55)], (0, 0, 0), "paint#cfd2c9@0.35", 22); [m.lathe([(1.24, z_), (1.28, z_ + 0.02), (1.28, z_ + 0.1), (1.24, z_ + 0.12)], (0, 0, 0), "paint#b9bcb2@0.4", 22) for z_ in (0.05, 1.05, 2.05)]
m = b.on(5, 1, ROOF); pipe(m, [(5.4, 1.75, 6.94), (5.4, 1.75, 5.9), (3.55, 1.75, 5.9), (3.55, 1.75, 5.25)], 0.11, PIPE["raw"]); pipe(m, [(6.1, 3.7, 6.94), (6.1, 3.7, 5.7), (6.1, 5.62, 5.7), (6.1, 5.62, 5.2)], 0.09, PIPE["cold"]); wheel(m, (5.4, 1.75, 6.4), (0, -1, 0))
made = plate(h, "troof", [(3.08, -0.43, 9.53, 6.03)], HIGH - 0.3, 0.22, "steelDeck", 2, ROOFING, "corrugated#8d9088@0.3", kind="roof", shown=True, step=3.3); h.lids.append(([(3.08, -0.43), (9.53, -0.43), (9.53, 6.03), (3.08, 6.03)], HIGH - 0.28, ROOFING))
highbay(h, 8.2, 2.8, HIGH - 0.52, "tower", 1100, 10, drop=0.3); b.lamp(8.6, 1.0, ROOF - 0.2, 0.5, 0.5, "tower", 600, 7)

# ---- Wet hall: four posts in a row carry its roof, beams across.
WX_, WY = (-14.6, -9.9, -5.2, -0.6), -4.5
for i, x in enumerate(WX_): post(h, f"wetpost{i}", x, WY, L, ROOF - 0.8, 0, 0.12, "paint#5f7269@0.35")
for a, c in zip((-22.0, *WX_), (*WX_, 3.05)): girder(b.above((a + c) / 2, WY, 4), (a, WY, ROOF - 0.27), (c, WY, ROOF - 0.27), 0.5, "paint#5f7269@0.3")
for x in (-17.0, *WX_): lo = -11.2 if x < -16 else -14.18; [girder(b.above(x, (y0 + y1) / 2, 4), (x, y0, ROOF - 0.27), (x, y1, ROOF - 0.27), 0.42, "paint#5f7269@0.3") for y0, y1 in ((lo, WY), (WY, 5.5))]
walls_ = lambda *names: [q for q in kit.panels if q.kind == "wall" and q.name.startswith(names) and q.props["size"][1] > 1]
rest(pieces(h, "roofm."), lambda p: nearest(pieces(h, "wetpost"), p, 2) + nearest(walls_("o.south.1", "o.north.1", "o.diag.1", "o.slant.1", "mw.0", "ww.0"), p, 2), 0.6)

# ---- Hatching hall: old timber.
TIM, BEAM = "planks#6d5238@0.4", "planks#7d6144@0.4"
HX_, HY = (-35.2, -30.8, -26.4), 4.2
for i, x in enumerate(HX_): column(h, f"hallpost{i}", x, HY, G, ROOF - 0.62, 0, 0.13, TIM, square=True, build="woodPost"); m = b.on(x, HY, G); [m.beam((x + o * 0.1, HY, ROOF - 1.5), (x + o * 0.85, HY, ROOF - 0.62), 0.12, 0.12, TIM) for o in (1, -1)]
for a, c in zip((-38.65, *HX_), (*HX_, -22.25)): b.above((a + c) / 2, HY, 4).beam((a, HY, ROOF - 0.44), (c, HY, ROOF - 0.44), 0.2, 0.34, TIM, caps=False)
for i in range(19): x = -38.2 + i * 0.875; [b.above(x, (y0 + y1) / 2, 4).beam((x, y0, ROOF - 0.33), (x, y1, ROOF - 0.33), 0.08, 0.15, BEAM, caps=False) for y0, y1 in ((-5.5, HY), (HY, 13.9))]
rest([p for p in pieces(h, "roof.", -40, -7, -22, 15)], lambda p: nearest(pieces(h, "hallpost"), p, 2) + nearest(walls_("o.west.1", "o.wsouth.1", "o.wnorth.1", "ww.0"), p, 2), 0.6)

# ---- Laboratories: concrete posts on both sides of the corridor.
EX_ = (12.6, 17.0, 23.4, 30.6)
for i, x in enumerate(EX_): [column(h, f"labpost{i}{t}", x, y, G, ROOF - 0.25, 0, 0.17, "concrete#c2bcae@0.25", square=True) for t, y in (("s", -2.7), ("n", -0.3))]
rest([p for p in pieces(h, "roof.", 3, -15, 39, 15)], lambda p: nearest(pieces(h, "labpost"), p, 4) + nearest(walls_("o.east.1", "o.south.1", "o.front.1", "o.notch.1", "mw.0", "te.0", "ts.0", "tn.0"), p, 1), 0.55)
