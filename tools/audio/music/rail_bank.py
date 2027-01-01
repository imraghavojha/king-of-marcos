"""Developer check of the production Opus writer. Only the team folder is writable."""
import io
import json
import os
from pathlib import Path
import sys

import numpy as np
import soundfile as sf

from rail import OUT, TEMPO, SR, frames

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib import bank

# pack.py creates output directories at import time. Redirect both destinations first.
dest = OUT/'proof'/'audio'
bank.BUILT = str(dest)
bank.WORK = str(OUT)
os.environ['JOBS'] = '2'
import pack
from music import cues


def run(names):
    assert Path(pack.OUT) == dest and Path(pack.OPUS) == OUT/'opus'
    cues.CUES = {k:v for k,v in cues.CUES.items() if k in names}
    assert set(names) == set(cues.CUES)
    result = pack.music()
    assert set(result) == set(names)
    index = dest/'sounds.json'
    data = json.loads(index.read_text()) if index.exists() else dict(music={},sfx={})
    data['music'].update(result)
    index.write_text(json.dumps(data,indent=2))
    for cue,sections in result.items():
        assert len(sections) == len(TEMPO[cue])
        for tier,folder,layers in [('low','low',2),('full','medium-high',4)]:
            blob = (dest/folder/f'{cue}.bin').read_bytes()
            joined = []
            for i,section in enumerate(sections):
                n = frames(1920/TEMPO[cue][i])
                assert frames(section['len']) == n and len(section[tier]) == layers
                mix = np.zeros((n,2),np.float32)
                for offset,length in section[tier].values():
                    opus = blob[offset:offset+length]
                    assert opus[:4] == b'OggS'
                    x,r = sf.read(io.BytesIO(opus),dtype='float32')
                    assert x.shape == mix.shape and r == SR
                    mix += x
                assert np.max(abs(mix)) < 1
                joined.append(mix)
            jump = max(np.max(abs(x[-1]-y[0])) for x in joined for y in joined)
            print(cue,tier,'largest boundary step',float(jump),flush=True)
            assert jump < .001
            segments = [np.concatenate((x[-frames(3):],x[:frames(3)])) for x in joined]
            sf.write(dest/f'{cue}.{tier}.wav',np.concatenate(segments),SR)


if __name__=='__main__':
    run(sys.argv[1:] or list(TEMPO))
