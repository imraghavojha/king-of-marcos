from gym import *


def draw(t):
    """A squat rack: four uprights full of holes, numbers beside them, a loaded bar in its hooks, safety arms, spare plates behind, a bench. 1.6 x 1.4 x 2.35."""
    with floor(t):
        for s in (-1, 1):
            for z in (-.6, .6):
                beam(t, (s * .6, .03, z), (s * .6, 2.33, z), .076, .076, GUN, worn=.7)
                if t.level < 2:
                    for i in range(17 if t.level == 0 else 6):
                        y = .42 + i * (.1 if t.level == 0 else .29)
                        t.box('vinyl', (s * .6, y, z + .0385), (.026, .026, .002), (.02, .02, .02), bevel=None, skip='-z -y +y -x +x')
                        if t.level == 0 and i % 2:
                            t.box('card', (s * .6 + .027, y, z + .0386), (.011, .016, .001), WHITE, bevel=None, skip='-z -y +y -x +x')
            beam(t, (s * .6, .04, -.68), (s * .6, .04, .69), .08, .07, GUN)
            beam(t, (s * .6, 2.3, -.6), (s * .6, 2.3, .6), .07, .07, GUN)
            t.rod('steel', (s * .6, .78, -.55), (s * .6, .78, .64), .045, CHROME * .7, 10); t.box('vinyl', (s * .6, .805, .02), (.05, .012, 1.05), (.08, .02, .02), bevel=.003)
            # The hook the bar lies in.
            t.box('steel', (s * .6, 1.4, .66), (.06, .16, .012), IRON * 1.6, bevel=.003); t.box('vinyl', (s * .6, 1.345, .7), (.05, .02, .08), (.08, .02, .02), bevel=.004); t.box('steel', (s * .6, 1.375, .742), (.05, .07, .012), IRON * 1.6, bevel=.003)
            # Pegs with spare plates.
            for y, r in ((.62, .225), (1.15, .18), (1.62, .14)):
                bright(t, (s * .63, y, -.6), (s * .8, y, -.6), .048, 10)
                for i in range((3, 1, 2)[s % 3 if y < 1 else (1 if y < 1.3 else 2)]):
                    disc(t, (s * (.665 + i * .036), y, -.6), r=r, n=22)
        beam(t, (-.6, 2.3, -.6), (.6, 2.3, -.6), .07, .07, GUN); beam(t, (-.6, .06, -.6), (.6, .06, -.6), .07, .06, GUN); beam(t, (-.6, 1.86, -.6), (.6, 1.86, -.6), .1, .02, GUN)
        oval(t, [(-.6, 2.33, .6), (-.35, 2.33, .6), (-.2, 2.38, .64), (.2, 2.38, .64), (.35, 2.33, .6), (.6, 2.33, .6)], .034, CHROME * .3, 8, flat=1.)
        # The bar: knurled where the hands are.
        bar = (0, 1.372, .7)
        t.rod('steel', (-.66, *bar[1:]), (.66, *bar[1:]), .0285, CHROME * .85, 9, caps=False, gloss=.8)
        for s in (-1, 1):
            t.rod('zinc', (s * .13, *bar[1:]), (s * .5, *bar[1:]), .0292, (.55, .55, .56), 9, caps=False, gloss=1.5)
            t.turned('steel', [(0, 0), (.036, 0), (.038, .014), (.026, .018), (.0255, .4), (0, .404)], CHROME * .9, (s * .655, *bar[1:]), along((0, 0, 0), (s, 0, 0)), 11)
            for i in range(2):
                disc(t, (s * (.695 + i * .037), *bar[1:]))
            t.turned('steel', [(.026, 0), (.04, .004), (.04, .022), (.026, .026)], CHROME, (s * .752, *bar[1:]), along((0, 0, 0), (s, 0, 0)), 10)
        number(t, (.2, 2.3, -.56), '3', .05)
        feet(t, [(s * .6, z) for s in (-1, 1) for z in (-.62, .62)], (.12, .012, .14))
        pad(t, (0, .435, -.05), (.29, .065, 1.16)); beam(t, (0, .33, -.55), (0, .33, .45), .06, .08, GUN)
        for z in (-.52, .42):
            beam(t, (0, .33, z), (0, .04, z), .06, .06, GUN); beam(t, (-.21, .03, z), (.21, .03, z), .05, .05, GUN)
