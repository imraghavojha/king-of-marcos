# Harver's balcony sign, roof deck and the saloon's side wall, after the city's photograph. Runs inside model.py.
m = M(); y = y1 + .02; cx, cz = l.x1 - 3.0, z + .5
ring_ = lambda r, d, mat: m.poly([(cx + r * F.math.cos(-i * pi / 14), y + d, cz + r * .86 * F.math.sin(-i * pi / 14)) for i in range(28)], mat)
m.arch(cx, cz, .86, .1, y - .08, y + .05, "paint#c9a45a@0.2", 20, 0, 2 * pi, rise=.86); ring_(.88, .03, "paint#4a1a1c@0.2"); m.box((cx - 1.85, y, cz - .29), (cx + 1.85, y + .09, cz + .29), "paint#c9a45a@0.2").box((cx - 1.79, y + .09, cz - .23), (cx + 1.79, y + .1, cz + .23), "paint#161414@0.1", "y")
g.text(m, "78666", cx, y + .034, cz + .52, .24, "paint#efe3c4", "sans"); g.text(m, "HARVER'S", cx, y + .104, cz, .32, "paint#e6c98a", "west", width=3.3); g.text(m, "ON THE SQUARE", cx, y + .034, cz - .48, .16, "paint#efe3c4", "sans", width=1.2); g.add(m, "roundsign", g.objects["balconyrail2"])
m = M()                                                      # gilt and black courses under the balcony
for i, c in enumerate(("paint#161414@0.2", "paint#b8954a@0.25", "paint#161414@0.2", "paint#b8954a@0.25")):
    m.box((x0 - .02, y1 - .01, z - .2 - .075 * (i + 1)), (x1 + .02, y1 + .05 - .01 * i, z - .2 - .075 * i), c, "")
g.add(m, "courses", deck[-1])
T1 = l.top + l.par
g.sign(l, 4.85, l.top - .22, 3.3, .42, [("HARVER'S HALL", .66, .5, "paint#e6c98a", "west")], "paint#3a2a1c@0.3", frame="paint#b8954a@0.25", s=1, out=.04); g.sign(l, 4.85, l.top + .34, 1.0, .34, [("1873", .95, .5, "paint#2f2622", "serif")], None, s=1, out=0, depth=.02)
g.band(l, l.top + .12, [(0, 0), (.05, 0), (.05, .1), (0, .1)], "brickRed#8f4e30@0.4", 1); g.band(l, T1 - .16, [(0, 0), (.08, 0), (.08, .16), (-.36, .16)], "brickRed#8f4e30@0.4", 1)
DZ, dx0, dx1, dy0, dy1 = T1 + .12, l.x0 + .1, l.x1 + .42, 4.6, l.yf + .75; rz = l.top; BL = "paint#1d1e1f@0.3"
for x in (l.x0 + .5, .05, l.x1 - .5):
    for y in (5.2, 9.4, 13.4, 17.4):
        g.put("deckpost", lambda m: m.box((-.07, -.07, 0), (.07, .07, DZ - rz - .16), BL, "zZ"), x, y, rz, 0, (.16, .16, DZ - rz - .16), 3, "steelColumn", "column", inside=False)
boards = g.floors("deck", dx0, dy0, dx1, dy1, DZ, "woodFloor", "planks#6f5a45@0.5", storey=4, under="planks#4a3b2e@0.4", thickness=.16, edge=BL, step=(3.4, 3.8))
m = M()
for y in (dy1 - .06, 13.4, 9.4):
    m.box((dx0, y - .07, DZ - .42), (dx1 + .02, y + .07, DZ - .16), BL, "")
m.box((dx1 - .1, dy0, DZ - .4), (dx1 + .04, dy1, DZ - .16), BL, ""); g.add(m, "joists", boards[0])
g.stairs("deckstep", .05, 3.2, 0, 1.6, rz, DZ, 3, run=1.4, tread="planks#6f5a45@0.5", side=BL, build="woodFloor", solid=True)


def edge_(name, a, b, n):
    for i in range(n):
        p = [(a[k] + (b[k] - a[k]) * i / n, a[k] + (b[k] - a[k]) * (i + 1) / n) for k in (0, 1)]; g.rail(f"{name}{i}", (p[0][0], p[1][0]), (p[0][1], p[1][1]), DZ, 4, mat=BL, step=.13)


edge_("deckfront", (dx1 - .06, dy1 - .06), (dx0 + .06, dy1 - .06), 3); edge_("deckleft", (dx1 - .06, dy0 + .1), (dx1 - .06, dy1 - .1), 4); edge_("deckright", (dx0 + .06, dy1 - .1), (dx0 + .06, dy0 + .1), 4); edge_("deckbackA", (dx0 + .1, dy0 + .06), (-.85, dy0 + .06), 1); edge_("deckbackB", (.95, dy0 + .06), (dx1 - .1, dy0 + .06), 1)
TANC = "canvas#b39a5c@0.35"
for k, (cx, cy, w, d) in enumerate(((2.9, 16.2, 3.6, 4.4), (-2.6, 15.4, 3.2, 3.8), (.4, 9.2, 4.6, 4.0))):
    hs = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            o = g.put("shadepost", lambda m: m.box((-.04, -.04, 0), (.04, .04, 2.45), BL, "zZ"), cx + sx * (w / 2 - .1), cy + sy * (d / 2 - .1), DZ, 0, (.09, .09, 2.45), 4, "steelColumn", "column", inside=False); hs.append(o.name)
    a = [(cx - w / 2 - .1, cy - d / 2 - .1, DZ + 2.5), (cx + w / 2 + .1, cy - d / 2 - .1, DZ + 2.5), (cx + w / 2 + .1, cy + d / 2 + .1, DZ + 2.5), (cx - w / 2 - .1, cy + d / 2 + .1, DZ + 2.5)]; top = [(cx + (p[0] - cx) * .72, cy + (p[1] - cy) * .72, DZ + 2.95) for p in a]; m = M()
    for i in range(4):
        q = [a[i], a[(i + 1) % 4], top[(i + 1) % 4], top[i]]; m.poly(q, TANC).poly(q[::-1], TANC); v = [(*a[i][:2], DZ + 2.26), (*a[(i + 1) % 4][:2], DZ + 2.26), a[(i + 1) % 4], a[i]]; m.poly(v, TANC).poly(v[::-1], TANC)
    m.poly(top, TANC).poly(top[::-1], TANC); g.slope(f"shade{k}", a, "drywall", mesh=m, storey=5, thickness=.08, supports=",".join(hs), health=60)
    for px, py in ((cx - .7, cy - .6), (cx + .8, cy + .7)):
        g.put("roofseat", F.round_table, px, py, DZ, 0, (.8, .8, .75), 4, inside=False, top="planks#6b4c33")
        for t in (.4, 2.5, 4.6):
            if F.rng.random() < .8:
                g.put("roofchair", F.chair, px + .72 * F.math.cos(t), py + .72 * F.math.sin(t), DZ, t + pi / 2, inside=False, mat=BL)
g.put("roofcounter", F.counter, dx0 + .9, 9.0, DZ, -pi / 2, (3.6, .65, 1.1), 4, "woodDoor", inside=False, w=3.6, h=1.1, rail=True)
for a, b in (((dx1, dy1, DZ + 1.05), (dx0, dy1, DZ + 1.05)), ((dx1, dy1, DZ + 1.05), (dx1, dy0, DZ + 1.05)), ((dx0 + .3, 15.4, DZ + 2.4), (dx1 - .3, 16.2, DZ + 2.4))):
    g.string(a, b, .06)
g.place("Harver's roof deck", -.4, 12.6, DZ, "roof"); g.place("Harver's balcony", 0, l.yf + 1.4, l.z1, "roof")
# The saloon's rubble side wall shows above the low roof, with its old arched lights boarded up.
o = [q for n, q in g.objects.items() if n.startswith("party_A_0_A_1_") and "glass" not in n]
for q in o[2:9:2]:
    m = M(); m.at = g.matrix(q); k = q["size"][2] / 2
    y = -k - .02; m.poly([(p[0], y, p[1]) for p in [(-.42, -.7), (.42, -.7)] + [(.42 * F.math.cos(i * pi / 8), .35 + .42 * F.math.sin(i * pi / 8)) for i in range(9)]], "paint#d8cda6@0.4"); m.at = m.at @ Matrix.Rotation(pi, 4, "Z"); m.arch(0, .35, .42, .2, k, k + .06, "ashlar#c3b79f@0.5", 9); m.at = None; g.add(m, "blindarch", q)
