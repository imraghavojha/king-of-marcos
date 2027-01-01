"""Make listening copies only. Peak matching alone would favour compressed old takes.
These copies have the game target for the loudest 300 ms. Phone processing is the
game's own effect. All temporary files stay with the director.
"""
import json
import os
import sys
from pathlib import Path
from math import gcd

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

from sheet import DEST

RATE = 48000


def copy(key, path):
    x, sr = sf.read(DEST / path)
    g = gcd(sr, RATE)
    x = resample_poly(x, RATE // g, sr // g)
    x = sosfilt(butter(2, 95, 'highpass', fs=RATE, output='sos'), x)
    target = -17
    if key.startswith('line.phone.'):
        sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
        os.environ['KOM_AUDIO_CACHE'] = str(DEST)
        from lib.phone import phoned
        x, target = phoned(x), -21
    elif key.startswith('v:'):
        target = -15
    elif key.startswith('calm:'):
        target = -24 if '.calm.' in key else -20
    if key.startswith('player:'):
        x = np.tanh(x / np.max(np.abs(x)) * 1.6)
    w = round(RATE*.3)
    power = np.cumsum(np.r_[0, x*x, np.zeros(w)])
    x *= 10**(target/20) / np.sqrt(np.max(power[w:] - power[:-w])/w)
    x = np.where(abs(x) <= .65, x, np.sign(x) * (.65 + .28*np.tanh((abs(x)-.65)/.28)))
    name = DEST / 'mix' / Path(path).name
    name.parent.mkdir(exist_ok=True)
    sf.write(name, x, RATE, subtype='PCM_24')
    return str(name)


if __name__ == '__main__':
    rows = json.loads((DEST / sys.argv[1]).read_text())
    for r in rows:
        if r.get('file'):
            r['file'] = copy(r['key'], r['file'])
    (DEST / sys.argv[2]).write_text(json.dumps(rows, indent=2) + '\n')
