"""Triangles outside and inside, for the base building and for each set: python3 tools/city/heroes/west-kit/sets.py <slug>"""
import collections, runpy, sys
from pathlib import Path
here = Path(__file__).resolve().parents[1]; [sys.path.insert(0, str(here / k)) for k in ("science-kit", "west-kit", "quad-kit")]
import kit
c = collections.Counter(); put = kit.Kit.write
def go(self):
    for p in self.panels:
        for (at, inside, tag), m in p.meshes.items(): c[p.props.get("set") or "base", "in" if inside else "out"] += sum(len(q[2]) // (3 if q[2] and not hasattr(q[2][0], "__len__") else 1) for q in m.parts.values())
    put(self)
kit.Kit.write = go; sys.argv = [str(here / sys.argv[1] / "model.py")]; runpy.run_path(sys.argv[0], run_name="__main__"); print(dict(c))
