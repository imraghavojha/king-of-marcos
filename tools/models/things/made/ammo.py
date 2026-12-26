import math
import numpy as np
from kit import *


def draw(t):
    """A steel can for two hundred rounds, issued before anybody here was born, and nine that did not go in again."""
    green = np.array((.115, .122, .068)) / .6
    W, H, D = .405, .252, .21
    t.box('paint', (0, H / 2, 0), (W, H, D), green, bevel=.011, wear=.3, gloss=1.25, skip='-y')
    t.box('paint', (0, .006, 0), (W + .006, .012, D + .006), green * .8, bevel=.003, gloss=1.3)
    # The lid with its turned-down edge, a rubber lip under it.
    t.box('vinyl', (0, H + .001, 0), (W - .004, .008, D - .004), BLACK, bevel=None, skip='+y -y')
    # From afar its corners would be measured under the plate on top of it.
    t.open = .8 if t.level else 0.
    t.box('paint', (0, H + .0155, 0), (.424, .027, .232), green * 1.07, bevel=.007, wear=.4, gloss=1.2)
    t.box('paint', (0, H + .0305, 0), (.34, .005, .15), green * 1.05, bevel=.0045, wear=.3, gloss=1.2, skip='-y')
    t.open = 0.
    for s in (-1, 1):
        t.print('ammo', (0, .127, s * (D / 2 + .0008)), (.372, .2), turn(y=0 if s > 0 else PI), gloss=1.15)
        for x in (-1, 1):
            t.box('paint', (x * (W / 2 - .008), .127, s * (D / 2 + .001)), (.012, .215, .005), green * .95, bevel=.002, wear=.45, gloss=1.2)
        t.box('paint', (0, .234, s * (D / 2 + .001)), (W - .01, .01, .006), green * .95, bevel=.002, wear=.4, gloss=1.2)
    # The latch on one end, the hinge on the other.
    x = W / 2
    t.box('paint', (x + .004, .2, 0), (.007, .085, .062), green * .85, bevel=.002, wear=.5, gloss=1.1)
    t.box('paint', (x + .0055, .248, 0), (.009, .04, .044), green * .8, bevel=.002, wear=.5, gloss=1.1)
    t.tube('steel', [(x + .003, .218, -.026), (x + .009, .262, -.026), (x + .006, .279, -.02), (x + .006, .279, .02), (x + .009, .262, .026), (x + .003, .218, .026)], .005, IRON * 1.7, 6, steps=2)
    t.rod('steel', (-x - .004, .262, -.05), (-x - .004, .262, .05), .009, IRON * 1.6, 7)
    # The handle lies on the lid.
    for s in (-1, 1):
        t.box('paint', (s * .083, H + .035, 0), (.012, .013, .03), green * .8, bevel=.002, wear=.5)
    t.tube('steel', [(-.083, H + .037, 0), (-.077, H + .05, .012), (-.05, H + .0515, .03), (.05, H + .0515, .03), (.077, H + .05, .012), (.083, H + .037, 0)], .0075, IRON * 1.5, 7, steps=2)
    if t.level == 2:
        t.box('steel', (0, .0095, .167), (.235, .015, .088), BRASS * .85, bevel=None, skip='-y')
    for i in range(9 if t.level < 2 else 0):
        k = i - 4
        with t.at((k * .0265 + t.r.uniform(-.003, .003), .0112, .206 + t.r.uniform(-.004, .006)), turn(x=-PI / 2, y=t.r.uniform(-.13, .13)) @ turn(y=t.r.uniform(0, 6))):
            # From the rim of the case to the tip of the bullet.
            t.turned('steel', [(0, 0), (.0095, 0), (.0095, .002), (.0082, .003), (.0098, .005), (.0092, .046), (.0066, .054), (.0064, .062)], BRASS, n=9, metal=.95, gloss=.75, tints=[.8, 1, 1, .5, 1, 1, .95, .9])
            t.turned('steel', [(.0062, .062), (.0058, .071), (.0036, .081), (0, .087)], (1.05, .55, .3), n=9, metal=.95, gloss=.8)
