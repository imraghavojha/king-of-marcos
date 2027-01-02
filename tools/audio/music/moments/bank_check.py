"""Round-trip the two bank formats without touching assets/built or the cache."""
import io
import json
import os
from pathlib import Path
import sys

import numpy as np
import soundfile as sf

from players import RATE, ROOT

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from lib import bank

# pack.py makes directories at import, so set both here first.
dest = ROOT/'check/audio'
bank.BUILT, bank.WORK = str(dest), str(ROOT)
os.environ['JOBS'] = '2'
import pack
from music import cues


def check(names):
    assert Path(pack.OUT) == dest and Path(pack.OPUS) == ROOT/'opus'
    cues.CUES = {n:cues.CUES[n] for n in names}
    manifest = pack.music()
    assert set(manifest) == set(names)
    for name, sections in manifest.items():
        assert len(sections) == 1
        row = sections[0]
        info = json.loads((ROOT/'music'/name/'0.json').read_text())
        assert abs(row['len'] - info['len']) < 1e-5
        assert set(row['full']) == set(info['stems'])
        result = {}
        for tier, folder in (('low','low'), ('full','medium-high')):
            blob = (dest/folder/(name+'.bin')).read_bytes()
            summed = None
            for offset, count in row[tier].values():
                data, sr = sf.read(io.BytesIO(blob[offset:offset+count]),dtype='float32')
                assert sr == RATE and data.shape == (round((row['len']+3.5)*RATE), 2)
                assert np.isfinite(data).all()
                summed = data if summed is None else summed + data
            result[tier] = dict(peak=round(float(abs(summed).max()),5),bytes=len(blob))
        print(name, result, flush=True)
        (dest/(name+'.json')).write_text(json.dumps(result,indent=2)+'\n')


if __name__=='__main__':
    check(sys.argv[1:] or sorted(p.name for p in (ROOT/'music').iterdir() if (p/'0.json').exists()))
