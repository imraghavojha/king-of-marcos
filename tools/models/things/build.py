"""Blender -b --factory-startup --python-exit-code 1 -P build.py -- <folder>: draws the sheet, builds every thing in three steps, leaves plain numbers for pack.mjs."""
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

import numpy as np  # noqa: E402

import kit  # noqa: E402
import models  # noqa: E402
import sheet  # noqa: E402

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(parents=True, exist_ok=True)
t0 = time.time()
if '--shapes' not in sys.argv:  # The two halves need nothing from each other: make.sh runs them side by side.
    colour, data = sheet.paint_all()
    colour.tofile(out / 'colour.rgb')
    data.tofile(out / 'data.rgb')
    print(f'BUILT the sheet in {time.time() - t0:.1f} s')
if '--sheet' in sys.argv:
    sys.exit()
index, blob = [], []
at = 0
only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else list(models.ALL)  # for a quick look at the numbers
for name, make in models.ALL.items():
    if name not in only:
        continue
    said = []
    for level in range(3):
        s = kit.Shape(level, name)
        got, wrong = kit.finish(s, **(make(s) or {}))
        n = len(got['pos'])
        flat = np.concatenate([got[k].astype('<f4').reshape(-1) for k in ('pos', 'normal', 'uv', 'colour', 'metal')])
        assert np.isfinite(flat).all(), (name, level)
        index.append(dict(name=name, level=level, corners=n, at=at))
        blob.append(flat)
        at += len(flat)
        said.append(f'{n // 3}{" INSIDE OUT " + str(wrong) if wrong else ""}')
        if level == 0:
            lo, hi = got['pos'].min(0), got['pos'].max(0)
    print('BUILT', name.ljust(8), ' / '.join(said), '| from', *(f'{v:.3f}' for v in lo), 'to', *(f'{v:.3f}' for v in hi))
np.concatenate(blob).tofile(out / 'shapes.f32')
(out / 'shapes.json').write_text(json.dumps(index))
print(f'BUILT all in {time.time() - t0:.1f} s')
