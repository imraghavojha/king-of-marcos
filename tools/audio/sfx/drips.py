"""A drop strikes shallow water in a metal channel. No samples. Python 3 and ffmpeg.
python3 tools/audio/sfx/drips.py DIR creates a small, standalone patch for an existing audio bank.
"""
import array
import json
import math
from pathlib import Path
import random
import subprocess
import sys

RATE = 48000

def drip(seed):
    rng = random.Random(1749 + seed)
    y = [0.0] * int(RATE * .32)
    # A broken splash, a few grains of spray. Each tiny cavity rings for only a few cycles.
    for i in range(rng.randrange(5, 12)):
        offset = 0 if i == 0 else int(RATE * .108 * rng.random() ** 2)
        level = 1 if i == 0 else rng.uniform(.08, .35)
        freq = rng.uniform(710, 1570) if i == 0 else rng.uniform(1900, 5600)
        tone = rng.uniform(.003, .009)
        phase = slow = fast = 0
        for k in range(int(.07 * RATE)):
            t = k / RATE
            phase += math.tau * freq / RATE * (1 + .14 * min(1, t / .009))
            n = rng.uniform(-1, 1)
            slow += .14 * (n - slow)
            fast += .68 * (n - fast)
            y[offset + k] += level * min(1, t / .0006) * (math.sin(phase) * .19 * math.exp(-t / tone)
                + (fast - slow) * math.exp(-t / .011))
    # A little resonance in the sheet metal, with no second pitched whistle.
    for freq, level in [(345, .11), (677, .064), (1283, .025)]:
        f = freq * rng.uniform(.91, 1.1)
        for k in range(len(y)):
            t = k / RATE
            y[k] += math.sin(math.tau * f * t) * level * min(1, t / .002) * math.exp(-t / .029)
    gain = 10 ** (-28 / 20) / math.sqrt(sum(x*x for x in y[:2400]) / 2400)
    return array.array('f', (x * gain for x in y))

def make(folder):
    folder.mkdir(parents=True, exist_ok=True)
    parts = bytearray()
    reads = []
    for i in range(9):
        samples = drip(i)
        data = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(RATE),
            '-i', '-', '-c:a', 'libopus', '-b:a', '72k', '-fflags', '+bitexact', '-f', 'ogg', '-'], input=samples.tobytes())
        reads.append([len(parts), len(data), len(samples) / RATE])
        parts.extend(data)
    (folder / 'sfx.bin').write_bytes(parts)
    (folder / 'parts.json').write_text(json.dumps({'drop.gutter': {'loop': 0, 'v': reads}}, separators=(',', ':')))

if __name__ == '__main__':
    make(Path(sys.argv[1]))
