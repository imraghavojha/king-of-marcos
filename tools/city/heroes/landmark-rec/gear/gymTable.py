from gym import *
TOP = np.array((.27, .14, .1))


def draw(t):
    """A round table of the lobby: dark top with a black edge, iron column, four cast arms. .96 across, .76 high."""
    with floor(t):
        t.turned('pine', [(.462, .7595), (.3, .7602), (0, .76)], TOP, (0, 0, 0), None, 30, gloss=.55); t.turned('vinyl', [(0, .725), (.44, .725), (.474, .727), (.48, .734), (.48, .75), (.474, .758), (.462, .7595)], (.07, .065, .06), (0, 0, 0), None, 30, gloss=.9)
        t.turned('steel', [(0, .70), (.16, .702), (.16, .722), (0, .724)], CAST, (0, 0, 0), None, 14); t.turned('steel', [(.03, .05), (.03, .66), (.055, .7)], CAST, (0, 0, 0), None, 12, gloss=.9)
        t.turned('steel', [(.075, .035), (.07, .075), (.045, .1), (.034, .12)], CAST, (0, 0, 0), None, 12)
        for k in range(4):
            a = PI / 4 + k * PI / 2; c, s = math.cos(a), math.sin(a); beam(t, (c * .04, .062, s * .04), (c * .29, .03, s * .29), .055, .035, CAST, 1., .5, 'steel'); t.turned('vinyl', [(.028, 0), (.028, .014), (.014, .016)], (.06, .06, .06), (c * .285, 0, s * .285), None, 9)
