"""Blender: every thing at its three distances, with the shadow of its own corners, into one file the game reads.
Blender -b --factory-startup -P build.py -- <out folder> [thing ...]      things that are not named are left out, all by default"""
import gzip, hashlib, json, math, sys, tempfile
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from shapes import NAMES, make, module
from pack import steps

args = sys.argv[sys.argv.index('--') + 1:]
out, names = Path(args[0]), args[1:] or NAMES
FAR, RAYS = .24, 56
# Evenly over the half ball, more of them straight up.
rays = [(math.sqrt((i + .5) / RAYS), i * 2.399963) for i in range(RAYS)]
rays = np.array([(r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)) for r, a in rays])


def shade(m, level, flies):
    """How much light reaches each corner, 0 to 1. The ground counts as well."""
    low = m['p'][:, 1].min() - (5 if flies else 0)
    k = len(m['p'])
    # What did not change since the last time is not worked out again.
    kept = Path(tempfile.gettempdir(), 'kom-things-shade', hashlib.sha1(b''.join(m[q].tobytes() for q in 'pnto') + bytes([RAYS, level, 6 + flies])).hexdigest() + '.npy')
    if kept.exists():
        return np.load(kept), m['p'][:, 1] - low
    p = np.vstack([m['p'], [(-3, low, -3), (3, low, -3), (3, low, 3), (-3, low, 3)]])
    tree = BVHTree.FromPolygons([Vector(q) for q in p], m['t'].tolist() + [(k, k + 2, k + 1), (k, k + 3, k + 2)])
    # Measured a little inside the faces a corner belongs to: right at the corner two boards that touch see only each other, and a long board would be black from end to end.
    mid, many = np.zeros((k, 3)), np.zeros((k, 1))
    for j in range(3):
        np.add.at(mid, m['t'][:, j], m['p'][m['t']].mean(1)); np.add.at(many, m['t'][:, j], 1)
    # At three places, and the middle one counts: a single one may lie behind a latch, and the whole lid would be black for it.
    parts = []
    for share in ((.08, .15, .3), (.2, .4, .6), (.3, .5, .7))[level]:
        off = (mid / np.maximum(many, 1) - m['p']) * share
        # Along the skin and never below it, or a round body would stand in its own light.
        parts.append(measure(tree, m['p'] + off - m['n'] * np.minimum(0, (off * m['n']).sum(1, keepdims=True)), m['n']))
    light = np.maximum(np.median(parts, 0), m['o'])
    kept.parent.mkdir(exist_ok=True)
    np.save(kept, light)
    return light, m['p'][:, 1] - low


def measure(tree, spot, nor):
    seen, light = {}, np.empty(len(spot))
    for i in range(len(spot)):
        n = nor[i]
        key = tuple(np.round(spot[i], 4)) + tuple(np.round(n, 1))
        if key not in seen:
            x = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x)
            way = rays @ np.stack([x, np.cross(n, x), n])
            o, dark = Vector(spot[i] + n * .0025), 0.
            for d in way:
                hit = tree.ray_cast(o, Vector(d), FAR)
                if hit[0] is not None:
                    dark += 1 - hit[3] / FAR * .8
            seen[key] = 1 - dark / RAYS
        light[i] = seen[key]
    return light


files = {}
def add(a):
    global at
    raw = a.tobytes(); raw += b'\0' * (-len(raw) % 4)
    body.append(raw); at += len(raw)
    return at - len(raw)


for name in names:
    levels, kind = [], module(name)
    body, head = files.setdefault(getattr(kind, 'FILE', 'things'), ([], {}))
    at = sum(map(len, body))
    # What flies has no ground under it, and bones: (name, parent, x, y, z) of the pose it is drawn in.
    flies, bones = getattr(kind, 'FLIES', False), getattr(kind, 'BONES', None)
    for level in range(3):
        m = make(name, level)
        light, up = shade(m, level, flies)
        light = np.clip(light * 1.12, .06, 1)[:, None]
        dust = np.clip(1 - up / .05, 0, 1)[:, None] * .3
        # Dirt sits where light does not come, and it is brown.
        c = m['c'] * light ** np.array((1., 1.12, 1.26))
        c = c * (1 - dust) + np.array((.3, .24, .17)) * light * dust
        # Corners that are the same in everything are one. Shades in steps of three hundredths: nobody sees it and the file is a tenth smaller.
        q = np.hstack([np.round(m['p'] * 16384), np.round(m['n'] * 127), np.round((m['uv'] - (np.floor(m['uv'][:, :1].min()), 0)) * 16384), np.round(np.sqrt(np.clip(c / 2, 0, 1)) * 85) * 3, np.round(np.clip(m['f'] * (.5, 1, 1), 0, 1) * 255)])
        if bones:
            held = [sorted(w, key=lambda b: -b[1])[:2] for w in m['w']]
            q = np.hstack([q, [[h[0][0], h[1][0] if len(h) > 1 else 0, round(255 * h[0][1]), 255 - round(255 * h[0][1])] for h in held]])
        q, back = np.unique(q, axis=0, return_inverse=True)
        t = back.reshape(-1)[m['t']]
        t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        levels.append(dict(n=len(q), t=len(t), p=add(steps(q[:, :3].T)), r=add(q[:, 3:6].astype('i1')), uv=add(q[:, 6:8].astype('<u2')), c=add(q[:, 8:11].astype('u1')), f=add(q[:, 11:14].astype('u1')), i=add(steps(t))))
        if bones:
            levels[-1]['j'] = add(q[:, 14:18].astype('u1'))
    if bones:
        levels[0]['bones'] = bones
    head[name] = levels
    print('THING', name.ljust(8), 'triangles', [l['t'] for l in levels], 'corners', [l['n'] for l in levels])
out.mkdir(parents=True, exist_ok=True)
for file, (body, head) in files.items():
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    data = gzip.compress(len(text).to_bytes(4, 'little') + text + b''.join(body), 9, mtime=0)
    (out / (file + '.bin')).write_bytes(data)
    print('WROTE', out / (file + '.bin'), len(data))
