import math
import numpy as np
from kit import *


def draw(t):
    """A packing case of five-quarter pine with battens and a strap that has rusted on to it."""
    W, H, D = .86, .48, .59
    r = t.r
    for s in (-1, 1):
        for i in range(3):
            board(t, (0, .079 + i * .151, s * (D / 2 - .022)), (W - .026, .147, .02), skip='-z' if s > 0 else '+z', old=GREY, tone=.92 if i == 1 else None)
            board(t, (s * (W / 2 - .024), .079 + i * .151, 0), (.02, .147, D - .066), skip='-x' if s > 0 else '+x', cuts=0, old=GREY)
        for sx in (-1, 1):
            board(t, (sx * (W / 2 - .05), (H - .024) / 2, s * (D / 2 - .003)), (.078, H - .026, .019), cuts=0, old=GREY)
            board(t, (s * (W / 2 - .004), (H - .024) / 2, sx * (D / 2 - .068)), (.019, H - .026, .07), cuts=0, old=GREY)
            for i in range(3):
                for k in (-1, 1):
                    t.nail((sx * (W / 2 - .05) + k * .02 + r.uniform(-.004, .004), .079 + i * .151 + r.uniform(-.04, .04), s * (D / 2 + .0068)), turn(x=s * PI / 2))
                    t.nail((s * (W / 2 + .0058), .079 + i * .151 + k * .03, sx * (D / 2 - .068) + r.uniform(-.015, .015)), turn(z=-s * PI / 2))
    for i in range(5):
        board(t, (r.uniform(-.004, .004), H - .0115, (i - 2) * .1185), (W, .021, .1155), cuts=2, bow=.0015, old=GREY)
        for sx in (-1, 1):
            for k in (-1, 1):
                t.nail((sx * (W / 2 - .035), H - .0004, (i - 2) * .1185 + k * .03 + r.uniform(-.006, .006)))
    t.box('pine', (0, .012, 0), (W - .05, .02, D - .06), OLD * .5, bevel=None, skip='+y')
    # Hoop iron, once round, its ends lapped on the lid and nailed.
    for x in (-.2, .21):
        for s in (-1, 1):
            rusty(t, (x, H / 2 + .001, s * (D / 2 - .0095)), (.028, H, .0022), grain='y', cuts=4, bevel=None, skip='-z' if s > 0 else '+z')
            for y in (.08, .38):
                t.nail((x + r.uniform(-.004, .004), y + r.uniform(-.01, .01), s * (D / 2 - .0084)), turn(x=s * PI / 2), .008, (.3, .17, .1))
        rusty(t, (x, H + .0006, 0), (.028, .0022, D - .017), grain='z', cuts=5, bevel=None, skip='-y')
        rusty(t, (x + .001, H + .0022, .17), (.0275, .0022, .09), turn(y=.02), grain='z', bevel=None, cuts=2, skip='-y')
        for z in (-.2, .145, .195):
            t.nail((x + r.uniform(-.004, .004), H + (.0033 if z > .1 else .0017), z), None, .008, (.3, .17, .1))
    # Stencilled in the depot, both long sides.
    for s in (-1, 1):
        t.print('stencil', (.005, .23, s * (D / 2 - .0092)), (.372, .097), turn(y=0 if s > 0 else PI), tint=OLD * GREY * (.6, .575, .53))
    # Rope beckets to carry it by.
    for s in (-1, 1):
        x = s * (W / 2 - .008)
        t.tube('webbing', [(x, .3, -.085), (x + s * .014, .296, -.075), (x + s * .017, .262, -.035), (x + s * .017, .262, .035), (x + s * .014, .296, .075), (x, .3, .085)], .015, (.72, .6, .42), 6, steps=2)
