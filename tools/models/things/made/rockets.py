import math
import numpy as np
from kit import *


def draw(t):
    """What is left of a pallet from a stand on Highway 123: a slatted crate with a carton in it, and in that whatever nobody bought."""
    W, H, D = .87, .575, .63
    r = t.r
    for sx in (-1, 1):
        for sz in (-1, 1):
            t.box('pine', (sx * (W / 2 - .045), H / 2, sz * (D / 2 - .042)), (.05, H - .004, .05), OLD * .74, skip='-y', bevel=None)
    for i, y in enumerate((.075, .285, .495)):
        for s in (-1, 1):
            board(t, (r.uniform(-.003, .003), y + r.uniform(-.006, .006), s * (D / 2 - .008)), (W, .135, .016), skip='-z' if s > 0 else '+z', old=GREY ** .7)
            board(t, (s * (W / 2 - .01), y + r.uniform(-.006, .006), 0), (.016, .135, D - .034), skip='-x' if s > 0 else '+x', cuts=0, old=GREY ** .7)
            for sx in (-1, 1):
                for dy in (-.036, .034):
                    t.nail((sx * (W / 2 - .042 + r.uniform(-.008, .008)), y + dy + r.uniform(-.008, .008), s * (D / 2 + .0005)), turn(x=s * PI / 2))
    # The carton: its sides behind the gaps, torn flaps, and shredded paper on top of what lies in it.
    t.box('card', (0, .28, 0), (W - .06, .52, D - .06), (.8, .77, .72), bevel=None, skip='+y -y')
    for s in (-1, 1):
        for a in (-1, 1):
            t.box('card', (a * .2, .565, s * (D / 2 - .036)), (.36, .1, .005), (.86, .82, .78), turn(x=s * r.uniform(.1, .32), z=r.uniform(-.05, .05)), bevel=None)
    t.print('burnt', (0, .515, 0), (W - .062, D - .062), turn(x=-PI / 2), (1.5, 1.25, .9), (7, 4), lambda x, y: .022 * math.sin(x * 37 + 2 * math.sin(y * 31)) * math.cos(y * 43 + x * 11))
    # Fifteen places as before. Tubes stand as somebody dropped them back in.
    kinds = {(-2, -1): 'c', (-2, 0): 'm0', (-2, 1): 'box0', (-1, -1): 'm1', (-1, 0): 'm2', (-1, 1): None, (0, -1): 'c', (0, 0): 'sticks', (0, 1): 'm5', (1, -1): 'm3', (1, 0): 'm4', (1, 1): 'c', (2, -1): 'box1', (2, 0): None, (2, 1): 'm0'}
    for (i, j), kind in kinds.items():
        if not kind:
            continue
        x, z = i * .149 + r.uniform(-.01, .01), j * .167 + r.uniform(-.012, .012)
        lean = turn(r.uniform(-.09, .09), r.uniform(0, 6.3), r.uniform(-.09, .09))
        if kind.startswith('box'):
            x, z = (-.265, .14) if kind == 'box0' else (.27, -.135)
            q = turn(r.uniform(-.05, .05), .2 if kind == 'box0' else -.24, r.uniform(-.05, .05))
            with t.at((x, .485, z), q):
                w, h = .185, .243
                t.box('card', (0, h / 2, 0), (w - .002, h, w - .002), (.95, .9, .82), bevel=None, skip='-y')
                for k in range(4):
                    t.print(kind, (0, h / 2, 0), (w, h), turn(y=k * PI / 2) @ np.eye(3), n=(1, 1), bow=lambda x, y: w / 2 + .0006)
                t.rod('webbing', (.04, h, .03), (.075, h + .035, .055), .005, (.35, .75, .4), 4)
                t.box('card', (0, h + .001, 0), (w * .92, .003, w * .92), (.5, .2, .19), bevel=None, skip='-y')
            continue
        if kind == 'sticks':
            for k in range(7):
                a, b = r.uniform(0, 2 * PI), r.uniform(.01, .04)
                foot = np.array((x + b * math.cos(a), .47, z + b * math.sin(a))); top = foot + (.07 * math.cos(a) * r.uniform(.4, 1.3), r.uniform(.36, .5), .07 * math.sin(a) * r.uniform(.4, 1.3))
                t.rod('pine', foot, top, .0055, (1.25, 1.2, 1.1), 4, caps=False)
                up = (top - foot) / np.linalg.norm(top - foot); body = top - up * .085 + (.007, 0, .004)
                t.rod('cloth', body, body + up * .07, .016, [(.55, .12, .1), (.12, .2, .35), (.7, .52, .18)][k % 3], 6, gloss=.7)
                t.rod('cloth', body + up * .07, body + up * .094, .018, (.75, .68, .5), 6, caps=False, d2=.001)
            t.tube('webbing', [(x + .045 * math.cos(q), .62, z + .045 * math.sin(q)) for q in np.arange(6) * PI / 3], .005, (.6, .3, .25), 4, closed=True, steps=2)
            continue
        with t.at((x, .47, z), lean):
            tall, a = r.uniform(.33, .42), .0555
            name = 'wrap4' if kind == 'c' else 'wrap' + kind[1]
            low = tall - .243
            t.turned('card', [(a, 0), (a, low)], (.95, .9, .84), n=11)
            t.turned(None, [(a + .0008, low), (a + .0008, tall)], n=11, print_=name, metal=0.)
            if kind == 'c':
                # Roman candles: a twist of tissue over the mouth, tied, and the fuse out of it.
                crumple = lambda q, y: .16 * math.sin(q * 5 + 1) * min(1, max(0, (y - tall) / .03)) if y > tall else 0
                t.turned(None, [(a, tall), (a * .86, tall + .013), (.014, tall + .034), (.013, tall + .042), (.034, tall + .074), (.031, tall + .079)], n=12, print_='tissue', metal=0., dent=crumple, tint=(1.1, .95, .9))
                t.rod('webbing', (.004, tall + .05, 0), (.02, tall + .11, .012), .0045, (.3, .62, .34), 4, caps=False)
            else:
                t.turned('card', [(a, tall), (a * .84, tall), (a * .84, tall - .1), (0, tall - .1)], (.8, .74, .66), n=12, tints=[1, .9, .22, .12])
                if kind in ('m1', 'm3'):
                    t.tube('webbing', [(.01, tall - .08, 0), (a * .7, tall - .01, .01), (a * 1.02, tall + .012, .014), (a * 1.35, tall - .035, .02), (a * 1.28, tall - .09, .03)], .0046, (.3, .62, .34), 4, steps=2)
    # The label of the freight, and the sign of the day.
    t.print('label', (-.13, .29, D / 2 + .0035), (.24, .15), turn(z=.03), n=(5, 3), bow=lambda x, y: .004 * (abs(x) > .09) * (y < -.03) + .0012 * math.sin(x * 60))
    t.print('label', (.1, .28, -D / 2 - .0035), (.24, .15), turn(y=PI, z=-.04), n=(5, 3), bow=lambda x, y: .0012 * math.sin(x * 60))
    t.print('sale', (.27, .37, D / 2 + .0045), (.12, .2), turn(z=-.07), n=(2, 4), bow=lambda x, y: .012 * max(0, -y - .04) / .06)
