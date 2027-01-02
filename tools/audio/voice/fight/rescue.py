"""Try the clean performances buried under long, hallucinated tails in the pack.
Times refer to the Chatterbox originals in the read-only game cache, before finish.py.
Outputs are dry mono auditions. No time stretching and no changes to the words.
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf

from sheet import DEST

ENDS = {
    'boar.heard.20': 1.12, 'boar.wait.00': 1.70, 'boar.wait.30': 1.20,
    'boar.charge.40': 1.43, 'boar.flee.40': 1.58, 'boar.spot.10': 2.13,
    'boar.taunt.20': 1.13, 'guild.calm.40': 1.45, 'guild.charge.40': 1.68,
    'guild.spot.10': 1.91, 'guild.taunt.20': 1.57, 'guild.work.10': 2.12,
    'guild.work.30': 1.60, 'household.calm.10': 1.04, 'household.heard.20': 1.68,
    'household.flee.10': 2.22, 'household.flee.20': 1.27, 'household.spot.10': 1.75,
    'household.spot.30': 1.87, 'orsola.calm.20': 1.48, 'orsola.calm.30': 1.31,
    'orsola.heard.10': .94, 'orsola.wait.10': 1.56, 'orsola.charge.20': 1.75,
    'orsola.order.10': 2.32, 'orsola.order.20': 1.41, 'orsola.rally.10': 2.42,
    'orsola.spot.30': 1.94, 'pilgrims.calm.10': 1.88, 'pilgrims.calm.30': 1.94,
    'pilgrims.pray.30': 2.53, 'pilgrims.charge.20': 2.44, 'pilgrims.flee.10': 2.20,
    'pilgrims.spot.20': 1.84,
}
RAW = Path.home() / '.cache/kingofmarcos-audio/voice/raw'


def main():
    sheet = json.loads((DEST / 'sheet.json').read_text())
    rows = {r['key'].split(':', 1)[1]: r for r in sheet if r['key'].startswith(('v:', 'calm:'))}
    out = DEST / 'rescue'
    out.mkdir(exist_ok=True)
    takes = []
    for key, end in ENDS.items():
        r = rows[key]
        x, sr = sf.read(RAW / (key + '.wav'))
        x = x[:round(end*sr)].copy()
        x -= x.mean()
        x *= .88 / np.abs(x).max()
        fade = round(.06*sr)
        x[-fade:] *= np.linspace(1, 0, fade)
        x[:round(.003*sr)] *= np.linspace(0, 1, round(.003*sr))
        sf.write(out / (key + '.wav'), x, sr, subtype='PCM_24')
        takes.append(dict(row=r, file=key + '.wav', seconds=len(x)/sr, sample_rate=sr, take=1,
                          model='Existing Chatterbox Multilingual with Kokoro references, generate.py',
                          edit='Raw mono, remove DC, peak 0.88, 3 ms in and 60 ms out. Stop at listed duration.'))
    (out / 'manifest.json').write_text(json.dumps(dict(takes=takes), indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
