# The end of every hall's model.py: furniture, named places, then the file. What shows through open glass goes outside, panes get blinds or nothing.
exec(compile((JOANN / "things.py").read_text(), "things.py", "exec")); exec(compile((HALLS / "furnish.py").read_text(), "furnish.py", "exec"))
for part in ("dress.py", "places.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
for name in json.loads((HERE / "seen.json").read_text()) if (HERE / "seen.json").exists() and "--all-inside" not in sys.argv else []:
    p = next((p for p in kit.panels if p.name == name), None)
    if not p: print(f"  seen.json names {name}, which is gone: run seen.py"); continue
    p.meshes = {(at_, False, f"{tag}{'seen' if inside else ''}"): m for (at_, inside, tag), m in p.meshes.items()}
h.finish()
exec(compile((JOANN / "panes.py").read_text(), "panes.py", "exec")); print(f"  {office_panes(HERE / 'model.glb')} panes with blinds or nothing")
if "--count" in sys.argv:
    from collections import Counter
    import re
    n = Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles
    print(n.most_common(46)); print(Counter(p.kind for p in kit.panels)); print("left out", len(globals().get("dropped", [])), globals().get("dropped", [])[:20])
# Where seen.py looks from: before every outer door that stands open.
eyes, shut_ = [], {p.name for p in kit.panels if p.kind == "door"}
for p in kit.panels:
    o_ = p.props.get("opening"); q = p.name.split(".")
    if p.kind != "wall" or q[0] not in WALLS or not o_ or f"{p.name}d" in shut_ or f"{p.name}w" in {w_.name for w_ in kit.panels if w_.kind == "window"}: continue
    f_ = lab.Frame(p.center[0], p.center[1], p.yaw); zd = p.center[2] + (o_[1] + o_[3]) / 2
    for far_ in (17.0, 28.0):
        for a_ in (-0.5, 0.0, 0.5): e_ = f_(far_ * math.sin(a_), far_ * math.cos(a_)); z_ = max(land(*e_) + 1.7, zd - 6); eyes.append(f"{e_[0]:.1f},{e_[1]:.1f},{z_:.1f}>{p.center[0]:.1f},{p.center[1]:.1f},{zd:.1f}")
Path(f"/tmp/{HERE.name}-eyes.json").write_text(json.dumps(eyes))
