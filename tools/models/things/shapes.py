"""All things there are: one file each in made/, with a function draw(t). Sizes, origins and which side is the front are those of the game's older
drawings (props.ts, supplies.ts, street.ts). Each is drawn once and built three times, for near, middle and far.
shapes.py    prints what each costs and how big it is"""
import importlib.util, sys
from pathlib import Path

here = Path(__file__).parent
sys.path.insert(0, str(here))
from kit import Thing

NAMES = sorted(p.stem for p in (here / 'made').glob('*.py'))


def module(name):
    spec = importlib.util.spec_from_file_location('made_' + name, here / 'made' / (name + '.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def make(name, level):
    t = Thing(level, seed=sum(ord(c) * (i + 3) for i, c in enumerate(name)))
    module(name).draw(t)
    return t.done()


if __name__ == '__main__':
    for name in sys.argv[1:] or NAMES:
        a = [make(name, k) for k in range(3)]
        print(name.ljust(8), [len(q['t']) for q in a], 'from', a[0]['p'].min(0).round(3), 'to', a[0]['p'].max(0).round(3))
