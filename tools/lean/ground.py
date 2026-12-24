# Packs the harvested ground pictures as WebP, one file a tile. src/client/lean/blocks.ts turns them into BC1 blocks when they arrive.
# python3 tools/lean/ground.py <folders with ground_*.jpg, separated by commas> <out, e.g. assets/built/lean/ground> [far]
import glob, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
out, far = sys.argv[2], 'far' in sys.argv[3:]
size, end = (256, '.far.webp') if far else (1024, '.webp')
fs = {tuple(map(int, re.findall(r'-?\d+', f.split('ground')[-1]))): f for d in sys.argv[1].split(',') for f in glob.glob(d + '/ground_*.jpg')}
def one(k):
    im = Image.open(fs[k]).convert('RGB')
    if im.size[0] != size: im = im.resize((size, size), Image.BOX)
    im.save(f'{out}/{k[0]}_{k[1]}{end}', 'WEBP', quality=78, method=6)
if __name__ == '__main__':
    os.makedirs(out, exist_ok=True)
    with ProcessPoolExecutor(3) as pool: list(pool.map(one, sorted(fs)))
    names = os.listdir(out); have = lambda e: sorted(f[:-len(e)] for f in names if f.endswith(e) and '.' not in f[:-len(e)])
    old = json.load(open(out + '/index.json')) if os.path.exists(out + '/index.json') else {}
    json.dump({**old, 'fine': {'size': 1024, 'levels': 9, 'tiles': have('.webp')}, 'far': {'size': 256, 'levels': 7, 'tiles': have('.far.webp')}, 'streets': have('.streets')}, open(out + '/index.json', 'w'))
    print(len(fs), 'tiles', round(sum(os.path.getsize(f'{out}/{f}') for f in names) / 1e6, 1), 'MB in all')
