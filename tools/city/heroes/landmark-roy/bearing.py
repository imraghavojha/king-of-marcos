"""What each slab rests on. Slabs take columns, outer walls and concrete cores, never the light walls between rooms: one wall
can go, a row of columns cannot. Runs inside model.py, after everything that carries has been made."""


NEED_ON, NEED_HANG = 0.5, 0.67


def bearing():
    """Slabs over a column or a wall name it; the rest hang from their neighbours, ring by ring, so nothing goes in circles."""
    carries = [p for p in kit.panels if p.kind in ("column", "wall") and p.props.get("set") is None or p.kind == "partition" and p.props["build"] in ("tiltUp", "concrete")]
    tops = []
    for p in carries:
        w, hh = p.props["size"][0] / 2, p.props["size"][1] / 2; c, s_ = math.cos(p.yaw), math.sin(p.yaw); o = p.props.get("outline")
        if o: continue
        tops.append((p.name, p.center[2] + hh, p.props["storey"], [(p.center[0] + c * w * t, p.center[1] + s_ * w * t) for t in (-0.96, -0.5, 0, 0.5, 0.96)]))
    levels = {}
    for p in kit.panels:
        if p.kind in ("floor", "roof") and p.props["storey"] > 0 and "supports" not in p.props and abs(p.tilt) < 0.01 and p.yaw == 0: levels.setdefault(round(p.center[2] + p.props["size"][2] / 2, 2), []).append(p)
    box_ = lambda p, r=0.0: (p.center[0] - p.props["size"][0] / 2 - r, p.center[1] - p.props["size"][1] / 2 - r, p.center[0] + p.props["size"][0] / 2 + r, p.center[1] + p.props["size"][1] / 2 + r)
    for z, slabs in levels.items():
        held, first = {}, []
        for p in slabs:
            x0, y0, x1, y1 = box_(p, 0.32); under = z - p.props["size"][2]
            on = [n for n, top, st, pts in tops if -0.45 < top - under < 0.75 and any(x0 < x < x1 and y0 < y < y1 for x, y in pts)]
            if on: held[p.name] = on; first.append(p)
        touch = lambda p, q: p is not q and (lambda a, c: a[0] < c[2] and c[0] < a[2] and a[1] < c[3] and c[1] < a[3] and min(a[2], c[2]) - max(a[0], c[0]) + min(a[3], c[3]) - max(a[1], c[1]) > 0.7)(box_(p, 0.05), box_(q, 0.05))
        strong = [p for p in first if len(held[p.name]) > 1]
        for p in first:
            if len(held[p.name]) == 1: held[p.name] = held[p.name] + [q.name for q in strong if touch(p, q)][:2]
        done, wait = list(first), [p for p in slabs if p.name not in held]
        while wait:
            ring_ = [(p, [q.name for q in done if touch(p, q)]) for p in wait]; ring_ = [(p, n) for p, n in ring_ if n]
            if not ring_: break  # the compiler will say what floats
            for p, n in ring_: held[p.name] = n; done.append(p)
            wait = [p for p in wait if p.name not in held]
        for p in slabs:
            if p.name in held: p.props["supports"] = ",".join(held[p.name]); p.props["need"] = NEED_ON if p in first else NEED_HANG


bearing()
