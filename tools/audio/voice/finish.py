"""Turn accepted takes into game sounds: trimmed, cleaned, pushed like a man shouting outdoors, and levelled. Run after check.py."""
import os, sys, json, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib.bank import *
from lines import ARMY, SPECIAL, PLAYER, shorts
import script
from lib.phone import phoned
RAW = CACHE + '/voice/raw/'; OUT_ = WORK + '/voice'; os.makedirs(OUT_, exist_ok=True); os.makedirs(RAW, exist_ok=True); bad = set(json.load(open(RAW + '../bad.json'))) if os.path.exists(RAW + '../bad.json') else set(); said = script.lines(); called = script.called(); short = shorts(); cat = {}
SHOUT = {'taunt', 'spot', 'charge', 'flee', 'order', 'rally', 'pain', 'work', 'challenge', 'gun', 'call', 'beg'}
raw = {os.path.basename(f)[:-4]: f for f in glob.glob(RAW + '*.wav')}; files = {os.path.basename(f)[:-4]: f for f in glob.glob(RAW + '../plain/*.wav')} | {b: f for b, f in raw.items() if b not in bad}
def one(t):
    b, f = t
    p = b.split('.')
    x = mono(load(f)).astype(float); x = hp(x, 95, 2); e = follow(x, .004, .06); on = np.nonzero(e > e.max() * .035)[0]; 
    # A click or a breath long after the last word would hold back whoever speaks next.
    cut = np.nonzero(np.diff(on) > .55 * SR)[0]
    if len(cut) and on[-1] - on[cut[-1] + 1] < .3 * SR and e[on[cut[-1] + 1]:].max() < .3 * e.max(): on = on[:cut[-1] + 1]
    x = x[max(0, on[0] - int(.02 * SR)):on[-1] + int(.12 * SR)]
    if p[0] == 'line':
        if b not in said: return None
        id, group, text, L = b, 'line', said[b][1], -19
        if p[1] == 'phone': x, L = phoned(x), -21
        # Out of a grille in the ceiling, into a hall of books: no chest, no air, and the hall answers.
        elif p[1] == 'ceiling': x = bp(np.tanh(1.9 * x / np.abs(x).max()), 340, 4300, 1); y = np.concatenate([x, np.zeros(int(.9 * SR))]); x = y + .3 * np.abs(y).max() * mono(conv(y, space_ir('library')))[:len(y)] / (np.abs(conv(y, space_ir('library'))).max() + 1e-9); L = -17
        elif p[1] in ('flagman', 'usher'): x = np.tanh(hp(x / np.abs(x).max(), 170, 1) * 1.9) + .5 * bp(x / np.abs(x).max(), 1100, 4200, 1); L = -17  # over a square
        elif b in called: x = np.tanh(x / np.abs(x).max() * 1.5) + .2 * bp(x / np.abs(x).max(), 2200, 5200, 1); L = -17  # across a street, over a fight
        else: x = x + .25 * bp(x, 2200, 5200, 1)
    elif p[0] == 'player': id, group, text, L = f'player:{p[1]}.{p[2]}.{p[3]}', f'player.{p[1]}.{p[2]}', PLAYER[p[2]][int(p[3])], -17; x = np.tanh(x / np.abs(x).max() * 1.6)
    else:
        text = short[b[:-1] + '0'][1] if b[:-1] + '0' in short else ARMY[p[0]][1][p[1]][1] if p[0] in ARMY else SPECIAL[f'{p[0]}.{p[1]}'][2]; id, group = f"{'calm' if p[1] in ('calm', 'pray', 'wait', 'heard', 'argue') else 'v'}:{b}", f'{p[0]}.{p[1]}'; loud = p[1] in SHOUT; L = -15 if loud else -24 if p[1] == 'calm' else -22 if p[1] == 'argue' else -20 if p[1] in ('wait', 'heard') else -21
        # A shout has more edge between 1 and 4 kHz and less chest than speech at the same level.
        if loud: x = x / np.abs(x).max(); x = np.tanh(hp(x, 170, 1) * 2.4) + .7 * bp(x, 1100, 4200, 1)
    x = fade(level_to(x, L, .3), .004, .08); x = soft(x, .93); save(f'{OUT_}/{id}.wav', x, subtype='FLOAT'); return id, dict(group=group, text=text, lang='')
# A line does not know of any other, so several at a time. Threads, as in pack.py: forking is not safe on a Mac.
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(int(os.environ.get('JOBS', 3))) as pool: cat.update(r for r in pool.map(one, sorted(files.items())) if r)
import shutil
for f in sorted(glob.glob(WORK + '/cries/*.wav')):  # real voices, made by sfx/takes.py
    b = os.path.basename(f)[:-4]; id = f'v:any.{b}'; shutil.copy(f, f'{OUT_}/{id}.wav'); cat[id] = dict(group=f'any.{b.split(".")[0]}', text='', lang='')
json.dump(cat, open(WORK + '/voices.json', 'w')); g = {}; [g.setdefault(v['group'], []).append(k) for k, v in cat.items()]; print(len(cat), 'voices,', len(g), 'groups'); print({k: len(v) for k, v in g.items() if k != 'line'})
