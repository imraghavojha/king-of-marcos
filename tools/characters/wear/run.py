"""blender -b --factory-startup --python run.py -- [names]. ARMY_CACHE is the soldiers' cache, WEAR_CACHE (data/wear) takes the result."""
import json
import os
import sys
import time
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import bpy  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
import numpy as np  # noqa: E402

import kit  # noqa: E402
from piece import Piece  # noqa: E402

out = Path(os.environ.get("WEAR_CACHE", HERE.parents[2] / "data/wear")); out.mkdir(parents=True, exist_ok=True); failed = 0
for name in sys.argv[sys.argv.index("--") + 1:] or list(kit.PARTS):
    t = time.time()
    try:
        p = Piece(name); kit.PARTS[name](p); d = p.pack(); np.savez(out / f"{name}.npz", **d); (out / f"{name}.json").write_text(json.dumps({"hides": p.hides, "sways": p.sways, "cover": p.cover, "sleeves": p.sleeves, "margin": p.margin, "head": p.head})); print(f"PART {name} {len(d['p'])} verts {len(d['tri']) // 3} tris TIME {time.time() - t:.1f}")
    except Exception:
        failed = 1; print("FAILED", name); traceback.print_exc()
sys.stdout.flush(); os._exit(failed)
