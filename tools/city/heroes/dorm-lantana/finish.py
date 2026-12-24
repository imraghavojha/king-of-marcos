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
