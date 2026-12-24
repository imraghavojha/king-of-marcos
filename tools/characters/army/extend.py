"""Adds the clips of one module to a finished motion.bin and motion.json, without the motion captures. Same name: replaced.
   python extend.py <module> <folder with motion.bin and motion.json> <output folder>"""
import json
import os
import sys
import tempfile
from pathlib import Path

import numpy as np

name, src, out = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
if "ARMY_CACHE" not in os.environ:  # The finished pack knows where the joints are.
    os.environ["ARMY_CACHE"] = tempfile.mkdtemp(); m = json.load(open(src / "motion.json"))
    knuckles = {k + S: v for S in "LR" for k, v in (("index", m["fist"][S]), ("pinky", [0, 0, 0]))}
    json.dump({**dict(zip(m["names"], m["rest"])), **knuckles}, open(Path(os.environ["ARMY_CACHE"]) / "joints.json", "w"))
    np.savez(Path(os.environ["ARMY_CACHE"]) / "human.npz", thumbs=np.array([[[0, 0, 0], [0, 0, 0], [0, 1, 0]]] * 2, float))
    import rig
    # How far a thumb closes round a handle: read from a man who holds something in both hands.
    grab = next(c for c in m["clips"] if c["name"] == "grab_onehand"); f = np.fromfile(src / "motion.bin", np.int16).reshape(-1, 128)[grab["start"] + grab["count"] - 1]
    for S in "LR":
        rig.THUMB[S] = f[m["bones"].index("thumb" + S) * 4:][:4] / 32767
import motion as M  # noqa: E402

__import__(name).clips(M.keyed, M.GUARD)
meta = json.load(open(src / "motion.json")); data = (src / "motion.bin").read_bytes(); start = len(data) // 256
new = {c["name"] for c in M.CLIPS}; meta["clips"] = [c for c in meta["clips"] if c["name"] not in new]; parts = [data]
for c in M.CLIPS:
    poses, prev, quats, roots = (c["poses"] if c["poses"] is not None else M.bake(c.pop("job"))), None, [], []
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
