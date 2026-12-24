"""How many triangles each kind of piece takes, indoors, by caller two steps up: python3 tools/city/heroes/west-kit/share.py <slug> [in]   (`in`: only what is drawn inside)"""
import collections, runpy, sys
from pathlib import Path
here = Path(__file__).resolve().parents[1]; [sys.path.insert(0, str(here / k)) for k in ("science-kit", "west-kit", "quad-kit")]
import kit
LOW = {"face", "quad", "box", "tube", "beam", "lathe", "upright", "grid", "sweep", "pierced", "reveal", "band", "<listcomp>", "<lambda>", "sheet", "tile_", "go", "side", "put", "surround", "number"}; c = collections.Counter(); real = kit.Mesh.face
def go(self, points, *a, **k):
    f = sys._getframe(1)
    if ONLY and not getattr(self, "indoors", False): return real(self, points, *a, **k)
    while f and f.f_code.co_name in LOW: f = f.f_back
    g = f.f_back
    while g and g.f_code.co_name in LOW: g = g.f_back
    c[f"{f.f_code.co_name} < {g.f_code.co_name if g else ''}"] += len(points) - 2; return real(self, points, *a, **k)
ONLY = "in" in sys.argv[2:]; was = kit.Panel.mesh
def mark(self, origin=None, inside=False, tag=""): m = was(self, origin, inside, tag); m.indoors = bool(inside); return m
kit.Panel.mesh = mark; kit.Mesh.face = go; sys.argv = [str(here / sys.argv[1] / "model.py")]; runpy.run_path(sys.argv[0], run_name="__main__"); print(sum(c.values())); [print(f"{v:7d}  {k}") for k, v in c.most_common(40)]
