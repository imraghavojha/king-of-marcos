"""Cut the audition of combat efforts from the local Freesound archive (FSD50K).
Only the three CC0 recordings named below are read. Each clip is one whole
performance, pitch and timing intact. Nothing goes into assets/built.
"""
import json
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

FSD = Path.home() / '.cache/kingofmarcos-audio/fsd'
OUT = Path.home() / '.t3/king-of-marcos-assets/sound/directors/fight'
CLIPS = {
    '218894': [(0, .73), (2.24, 2.96), (4, 4.68), (6.03, 6.94), (8, 8.46),
               (9.12, 9.65), (10.48, 11.45), (12.76, 13.22)],
    '218895': [(0, .7), (1.14, 1.82), (2.57, 3.12), (4.08, 4.8), (5.71, 6.41), (6.86, 7.52),
               (8.24, 8.89), (9.68, 10.27), (11.07, 11.6), (12.44, 12.98), (13.65, 14.35)],
    '256603': [(.22, 1.1), (3.58, 4.4), (6.91, 7.79)],
}


def trim(x, rate):
    x = sosfilt(butter(2, 92, 'highpass', fs=rate, output='sos'), x)
    # The game level for a wordless pain is -15.5 dB in the strongest 300 ms.
    n = round(.3 * rate)
    integral = np.cumsum(np.r_[0, x*x])
    rms = np.sqrt(max(integral[n:] - integral[:-n]) / n)
    x *= min(.92 / np.abs(x).max(), 10**(-15.5/20) / rms)
    i, j = round(.004 * rate), round(.055 * rate)
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def prepare():
    folder = OUT / 'efforts'
    folder.mkdir(exist_ok=True, parents=True)
    rows = []
    for source, cuts in CLIPS.items():
        evidence = json.loads((OUT / 'licences' / (source + '.json')).read_text())
        assert evidence['license'].endswith('/publicdomain/zero/1.0/')
        sound, sr = sf.read(FSD / 'clips' / (source + '.wav'))
        assert sound.ndim == 1
        for number, (start, stop) in enumerate(cuts):
            key = f'v:any.pain.{source}g{number}'
            path = folder / (key.replace(':', '_') + '.wav')
            x = trim(sound[round(sr*start):round(sr*stop)], sr)
            sf.write(path, x, sr, subtype='PCM_24')
            rows.append(dict(key=key, text='', file=str(path.relative_to(OUT)), source=source,
                             start=start, stop=stop, rate=sr, credit=evidence['uploader'], licence='CC0 1.0',
                             url=evidence['url'], accessed=evidence['accessed'], seconds=len(x)/sr))
    (OUT / 'efforts.json').write_text(json.dumps(rows, indent=2) + '\n')


if __name__ == '__main__':
    prepare()
