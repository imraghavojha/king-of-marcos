"""Publish a map-only staging build without undoing a concurrent site grading pass."""
from pathlib import Path
import numpy as np
import os,shutil
src=Path(os.environ.get('GROUND_OUT','refs/shots/terrain/v4/built'))
dst=Path('assets/built/city/ground')
for p in sorted(src.iterdir(),key=lambda f:f.name=='height.bin'):
    target=dst/p.name
    temp=dst/(p.name+'.part')
    shutil.copyfile(p,temp)
    if p.name=='height.bin' and target.exists():
        h=np.fromfile(p,'<i4',16)
        current=np.fromfile(target,'<i4',16)
        assert np.array_equal(current[2:12],h[2:12])
        # This run changes cover, walk edges and props only. Preserve
        # the in-use fine survey, which includes below-grade hero cuts.
        cells=int(h[4]*h[5])
        with temp.open('r+b') as f:
            f.seek(64)
            np.fromfile(target,'<i2',cells,offset=64).tofile(f)
    os.replace(temp,target)
