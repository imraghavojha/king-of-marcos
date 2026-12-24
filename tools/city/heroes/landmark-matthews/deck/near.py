"""What stands near a point: python3 deck/near.py <slug> x y z [reach]. For when drive.ts says it knocked against something."""
import runpy, sys, math
from pathlib import Path
slug, x, y, z = sys.argv[1], *map(float, sys.argv[2:5]); reach = float(sys.argv[5]) if len(sys.argv) > 5 else 3.0
here = Path(__file__).resolve().parents[2] / slug; sys.path.insert(0, str(here)); G = runpy.run_path(str(here / "model.py"))["G"]
for p in G.kit.panels:
    if p.kind in ("floor", "stair", "roof"): continue
    w, h, t = p.props["size"]; a, b = p.center[2] - h / 2, p.center[2] + h / 2; c, s = math.cos(p.yaw), math.sin(p.yaw); u, v = x - p.center[0], y - p.center[1]; u, v = u * c + v * s, -u * s + v * c
    d = math.hypot(max(0, abs(u) - w / 2), max(0, abs(v) - t / 2))
    if d < reach and b > z + 0.1 and a < z + 2: print(f"{d:.2f} m  {p.name} {p.kind} {p.center[0]:.2f},{p.center[1]:.2f} from {a:.2f} to {b:.2f}")
