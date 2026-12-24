"""Which function of a model draws how many triangles: python3 tools/city/heroes/west-kit/cost.py <slug>"""
import collections, runpy, sys
from pathlib import Path
here = Path(__file__).resolve().parents[1]; [sys.path.insert(0, str(here / k)) for k in ("science-kit", "west-kit", "quad-kit")]
import kit
SKIP, c, n = {"face", "quad", "box", "tube", "beam", "lathe", "upright", "text", "grid", "sweep", "pierced", "reveal", "band", "<listcomp>", "<lambda>", "draw", "wrap", "q", "solid", "on", "above"}, collections.Counter(), collections.Counter()
def wrap(real, size):
    def go(self, *a, **k):
        f = sys._getframe(1)
        while f and f.f_code.co_name in SKIP: f = f.f_back
        before = self.triangles if size == "text" else 0; out = real(self, *a, **k); key = ("text in " if size == "text" else "") + f.f_code.co_name + (f" line {f.f_lineno} {Path(f.f_code.co_filename).name}" if f.f_code.co_name == "<module>" else ""); c[key] += self.triangles - before if size == "text" else max(0, len(a[0]) - 2); return out
    return go
kit.Mesh.face = wrap(kit.Mesh.face, "face"); kit.Mesh.text = wrap(kit.Mesh.text, "text"); sys.argv = [str(here / sys.argv[1] / "model.py")]; runpy.run_path(sys.argv[0], run_name="__main__")
print(sum(c.values())); [print(f"{v:7d}  {k}") for k, v in c.most_common(45)]
