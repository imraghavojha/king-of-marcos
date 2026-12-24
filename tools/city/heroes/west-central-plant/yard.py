# The ground round the plant. Runs inside model.py.
for x0, y0, x1, y1 in ((-18.4, -41.9, 18.4, -4.7), (-18.4, -4.7, 22.0, 28.4), (-19.3, 28.4, 22.0, 38.4), (-19.3, 38.4, 9.6, 41.2), (-16.2, 41.2, -7.5, 43.9)): W.cuts.append(cut_box(kit, x0, y0, x1, y1, P0 - 0.6))
for x0, y0, x1, y1 in CELLAR.values(): W.cuts.append(cut_box(kit, x0 - 0.2, y0, x1 + 0.2, y1, T - 0.35))
save_info(kit, cuts=W.cuts, clear=[])
