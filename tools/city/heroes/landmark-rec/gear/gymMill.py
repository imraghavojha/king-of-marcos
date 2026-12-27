from gym import *


def draw(t):
    """A treadmill: worn belt, side rails, hood, console with its dead screen, bottle holders. .86 x 1.95 x 1.45. One stands on it looking to -z."""
    with floor(t):
        def hood(p, half):
            p = p.copy(); p[1] *= 1 - .45 * max(0, -p[2] / half[2]); return p
        t.box('paint', (0, .11, .16), (.74, .1, 1.56), GUN, bevel=.012, gloss=.85); t.box('vinyl', (0, .17, .16), (.5, .012, 1.5), (.055, .055, .058), bevel=None, gloss=1.15, skip='-y')
        for s in (-1, 1):
            t.box('zinc', (s * .31, .175, .16), (.12, .03, 1.52), (.42, .42, .43), bevel=.006)
            for i in range(16 if t.level == 0 else 0):
                t.box('zinc', (s * .31, .1915, -.52 + i * .092), (.1, .004, .02), (.3, .3, .31), bevel=None, skip='-y')
            oval(t, [(s * .4, .1, -.5), (s * .4, .5, -.58), (s * .385, .95, -.68), (s * .36, 1.18, -.72)], .085); oval(t, [(s * .385, 1., -.66), (s * .385, 1.03, -.5), (s * .385, 1.02, -.2), (s * .385, .95, -.06)], .044, GUN, 8, flat=1.); grip(t, (s * .385, 1.035, -.46), (s * .385, .99, -.12), .05)
        t.rod('vinyl', (-.25, .125, .94), (.25, .125, .94), .085, (.06, .06, .06), 10); t.sack('paint', (0, .19, -.74), (.78, .3, .42), GUN * 1.3, n=(6, 4, 4), square=7., shape=hood, gloss=.8)
        t.sack('paint', (0, 1.2, -.72), (.86, .24, .14), np.array((.7, .71, .73)), turn(x=-.5), n=(8, 3, 2), square=7., gloss=.75)
        with t.at((0, 1.25, -.655), turn(x=-.5)):
            t.box('vinyl', (0, .03, .012), (.36, .16, .01), (.03, .034, .045), bevel=.003, gloss=.25)
            for s in (-1, 1):
                t.turned('vinyl', [(.045, -.03), (.052, .012), (.044, .014), (.04, -.03), (0, -.032)], (.06, .06, .06), (s * .3, .0, .02), turn(x=PI / 2), 12)
            t.box('paint', (0, -.09, .016), (.05, .03, .02), (1.1, .05, .04), bevel=.006)
            for i in range(8 if t.level == 0 else 0):
                t.box('card', (-.12 + (i % 4) * .08, -.075 - (i // 4) * .026, .011), (.026, .012, .004), WHITE * .7 if i % 3 else (.2, .8, .3), bevel=None, skip='-z') if abs(-.12 + (i % 4) * .08) > .03 else None
        beam(t, (-.36, 1.05, -.69), (.36, 1.05, -.69), .06, .04, GUN); grip(t, (-.18, 1.09, -.6), (.18, 1.09, -.6), .032); number(t, (0, .235, -.52), '41', R=turn(x=-.35)); feet(t, [(-.33, .85), (.33, .85), (-.33, -.8), (.33, -.8)], (.08, .06, .08))
