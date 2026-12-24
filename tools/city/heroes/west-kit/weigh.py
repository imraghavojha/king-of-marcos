"""Where a model's triangles go: python3 tools/city/heroes/west-kit/weigh.py <slug> [names|materials]"""
import collections, json, re, struct, sys
from pathlib import Path
b = (Path(__file__).resolve().parents[1] / sys.argv[1] / "model.glb").read_bytes(); n = struct.unpack_from("<I", b, 12)[0]; g = json.loads(b[20:20 + n]); by = sys.argv[2] if len(sys.argv) > 2 else "names"
for inside in (False, True):
    c = collections.Counter(); k = collections.Counter()
    for node in g["nodes"]:
        if "mesh" not in node or bool(node.get("extras", {}).get("inside")) != inside: continue
        for p in g["meshes"][node["mesh"]]["primitives"]:
            t = g["accessors"][p["indices"]]["count"] // 3; name = g["materials"][p["material"]]["name"] if by == "materials" else re.sub(r"[\d.:-]+", "*", node["name"]); c[name] += t; k[name] += 1
    print("inside" if inside else "outside", sum(c.values())); [print(f"  {v:7d} {k[a]:5d}  {a}") for a, v in c.most_common(28)]
