"""Adds the clips of one module to a finished motion.bin and motion.json, without the motion captures. Same name: replaced.
   python extend.py <module> <folder with motion.bin and motion.json> <output folder>"""
import json
import sys
from pathlib import Path

import motion as M
import numpy as np

name, src, out = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
__import__(name).clips(M.keyed, M.GUARD)
meta = json.load(open(src / "motion.json")); data = (src / "motion.bin").read_bytes(); start = len(data) // 256
new = {c["name"] for c in M.CLIPS}; meta["clips"] = [c for c in meta["clips"] if c["name"] not in new]; parts = [data]
for c in M.CLIPS:
    poses, prev, quats, roots = M.bake(c.pop("job")), None, [], []
    for p in poses:
        L = p.local(); q = np.array([M.quat(L[i]) for i in M.STORED])
        if prev is not None:
            q = np.where(((q * prev).sum(1) < 0)[:, None], -q, q)
        prev = q; quats.append(q); roots.append([*(p.root - M.REST[0]), 0])
    q16 = np.clip(np.round(np.array(quats, np.float32) * 32767), -32767, 32767).astype(np.int16)
    parts.append(np.concatenate([q16.reshape(len(poses), -1).view(np.uint8), np.array(roots, np.float32).view(np.uint8).reshape(len(poses), -1)], 1).tobytes())
    meta["clips"].append({**{k: v for k, v in c.items() if k != "poses"}, "start": start, "count": len(poses)}); start += len(poses)
out.mkdir(parents=True, exist_ok=True)
(out / "motion.bin").write_bytes(b"".join(parts)); json.dump(meta, open(out / "motion.json", "w"))
print(len(new), "clips,", start, "frames in all")
