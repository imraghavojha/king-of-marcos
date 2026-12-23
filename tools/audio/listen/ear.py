"""A stand-in for ears: does LAION CLAP pick the right description for a sound out of all the others?
python tools/audio/listen/ear.py [id ...]. Rank 1 is a clear hit; beyond 5 a person might not know it either."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from lib.bank import *
sys.path.insert(0, CACHE); import clapear as C
SAY = {'siren': 'an ambulance siren', 'alarm.car': 'a car alarm honking', 'steam': 'steam hissing', 'chain': 'a metal chain rattling', 'supper': 'cutlery and plates at a dinner table', 'shutter': 'a metal roller shutter slamming down', 'chairs': 'chairs scraping on the floor',
 'shelf.fall': 'a heavy wooden shelf crashing down', 'spark': 'electric sparks and arcing', 'cart.pass': 'a wooden cart rolling past', 'floodlight': 'a heavy electrical switch clunk with a humming light', 'coins': 'coins dropping', 'fuse': 'a burning fuse sizzling', 'knock': 'a knock on wood',
 'falcon.call': 'a whistle and a hawk screech', 'quill': 'a pen writing on paper', 'pen.drop': 'a small object dropping and rolling on a table', 'chair.roll': 'a squeaky office chair rolling', 'cough': 'a man coughing', 'pick': 'a pickaxe hitting stone', 'cloth.snap': 'a flag flapping in the wind',
 'gun.pistol.close': 'a pistol shot', 'gun.pumpShotgun.close': 'a shotgun blast', 'gun.carbine.far': 'a distant gunshot', 'horse.gallop.road': 'a horse galloping', 'imp.plate': 'a bullet hitting metal armor', 'blade.clash': 'swords clashing', 'crossbow.wind': 'a crossbow being cranked', 'bow.draw': 'a bow creaking as it is drawn',
 'warn.siphoneer': 'a squeaky hand pump pumping air', 'warn.hornblower': 'a man taking a deep breath', 'warn.netter': 'a rope whirling through the air', 'warn.falconer': 'a hawk screech', 'warn.hookman': 'a metal hook dragging on concrete', 'warn.porter': 'heavy footsteps', 'warn.censer': 'a small chain swinging and jingling', 'warn.lantern': 'quiet breathing and rustling cloth',
 'crowd.fight.large': 'a large crowd of men fighting and shouting', 'collapse.fall': 'a building collapsing', 'thunder.close': 'a loud thunder clap', 'dam.break': 'a huge wave of rushing water', 'drum.boar': 'war drums', 'horn.orsola': 'a hunting horn', 'rain.street': 'rain falling', 'foot.concrete': 'a footstep'}
c = json.load(open(WORK + '/catalog.json')); ids = [i for i in SAY if i in c]; T = C.text([SAY[i] for i in ids]); X = []
for i in ids: x = mono(load(f"{SFX}/{c[i]['files'][0][0]}")); X.append(np.tile(x, max(1, int(3 * SR / len(x))))[:8 * SR] if len(x) > SR else np.concatenate([np.pad(x, (0, SR // 2))] * 3))
M = C.audio(X) @ T.T
rows = sorted([(int((M[k] > M[k, k]).sum()) + 1, i, SAY[ids[int(M[k].argmax())]]) for k, i in enumerate(ids)])
print(len(ids), 'sounds;', sum(r[0] == 1 for r in rows), 'heard first,', sum(r[0] <= 5 for r in rows), 'in the first five')
for r, i, best in rows:
    if r > 1 and (len(sys.argv) < 2 or i in sys.argv[1:]): print(f'{r:3} {i:22} sounded more like: {best}')
