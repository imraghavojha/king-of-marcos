"""A phone at someone's ear: a real narrow codec, Opus at 8 kHz and 7 kbit/s, then a speaker the size of a fingernail."""
import os, subprocess, tempfile
from lib.bank import *
T = os.path.join(WORK, 'call')
def narrow(x):
    # A folder of its own for every call: several lines are on the phone at once.
    os.makedirs(T, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=T) as d:
        a, b, c = (f'{d}/{e}' for e in ('in.wav', 'line.ogg', 'out.wav')); save(a, x / np.abs(x).max() * .8)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-ar', '8000', '-ac', '1', '-c:a', 'libopus', '-application', 'voip', '-b:a', '7k', b], check=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', b, '-ar', str(SR), c], check=True)
        y = load(c, mono=True)[:len(x)]
    y = np.pad(y, (0, len(x) - len(y))); y = sat(hp(lp(y, 3300, 2), 480, 3), 1.7); return y + .55 * bp(y, 1500, 2600, 2)
def phoned(x, seed=7):
    """A friend in a dark kitchen, mouth close to the phone. The line opens a moment before they speak and stays open a moment after: a call has a floor, silence between words has not."""
    r = np.random.default_rng(seed + len(x)); a, b = int(.16 * SR), int(.3 * SR); v = level_to(comp(hp(x, 160), -24, 4), -12, .3); v = np.concatenate([np.zeros(a), v, np.zeros(b)]); n = len(v)
    room = level_to(lp(r.standard_normal(n), 900, 2) + .5 * np.sin(2 * np.pi * 120 * np.arange(n) / SR), -40, .4); y = narrow(v + room)
    hiss = level_to(bp(r.standard_normal(n), 700, 3000, 1), -50, .4); y = level_to(y, -12, .3) + hiss; return fade(y, .03, .18)
