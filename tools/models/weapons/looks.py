"""Finish settings for each weapon: where it is touched, checkered, lettered and worn. Object space, metres."""

PISTOL_GRIP = [(-.0278, .0385), (-.0300, .0240), (-.0350, .0040), (-.0390, -.0140), (-.0408, -.0300), (-.0412, -.0420), (.0030, -.0420), (.0062, -.0260), (.0094, -.0080), (.0104, .0060), (.0100, .0160), (.0020, .0240), (-.0100, .0360)]

LOOKS = dict(
    pistol=dict(
        wear=.42, dust=.22, dents=.5, prints=30,
        touch=[((.013, -.018, .070), .016, .35), ((-.013, -.018, .070), .016, .35), ((0, .045, .025), .012, .9), ((-.018, .005, .026), .008, .4), ((-.016, 0, .0525), .009, .4), ((0, -.042, .072), .008, .9),
               ((0, .153, .083), .012, .9), ((0, .152, .055), .018, .8), ((0, .137, .088), .006, .9), ((0, -.022, .088), .012, .6), ((.013, .10, .07), .03, .25), ((-.013, .10, .07), .03, .25)],
        soot=[((0, .156, .069), .010, .55), ((.008, .040, .074), .012, .35)],
        panels=[dict(kind='stipple', on='polymer', poly=PISTOL_GRIP, minx=.010, pitch=.0011, depth=.00022),
                dict(kind='squares', on='anodised', box=(-.002, .030, -.044, .004), pitch=.0011, depth=.0002)],
        marks=[dict(text='9 mm PARA', face='left', at=(-.0128, .098, .0668), size=.0036, on='parkerised'), dict(text='SERVICE PISTOL', face='left', at=(-.0128, .098, .0720), size=.0026, on='parkerised'),
               dict(text='CAL 9x19', face='right', at=(.0128, .118, .0668), size=.0030, on='parkerised'), dict(text='9x19', face='right', at=(.008, .068, .0740), size=.0024, on='stainless')]),
)
BUTT = lambda y, z: ((0, y, z), .05, .5)
LOOKS['pistol']['panels'][0].update(pitch=.00075, depth=.00013)
LOOKS.update(
    pumpShotgun=dict(
        wear=.52, dust=.22, dents=.8, grain=.10, board=(.40, .235), figure=.62, prints=30, rust=.10, blued_rough=.25,
        touch=[((0, 0, .005), .045, .8), ((0, .378, .03), .07, .8), ((0, .07, .0), .02, .8), ((.013, .150, .060), .035, .5), ((0, .753, .064), .02, .9), ((0, .670, .035), .018, .9), ((0, .145, .02), .04, .6), ((0, -.09, .034), .04, .6), ((0, -.29, 0), .05, .5),
               ((0, .235, .036), .02, .7), ((.013, .22, .045), .03, .5), ((-.013, .22, .045), .03, .5)],
        soot=[((0, .753, .064), .014, .5), ((.012, .160, .066), .03, .3)],
        panels=[dict(kind='checker', on='walnut', poly=[(-.004, .016), (-.014, .024), (-.036, .0215), (-.052, .0205), (-.050, -.004), (-.040, -.020), (-.026, -.019), (-.012, -.008)], minx=.004, pitch=.0016, depth=.00030, angle=28)],
        marks=[dict(text='12 GA  2-3/4 IN. OR 3 IN. SHELLS', face='left', at=(-.0119, .335, .0665), size=.0026, on='blued'), dict(text='PUMP ACTION  12 GAUGE', face='left', at=(-.0133, .150, .0520), size=.0040, on='blued', font='din', depth=.00016, ink=(40, 40, 42), ink_rough=.6)]),
    huntingRifle=dict(
        wear=.42, dust=.20, dents=.4, grain=.10, board=(.10, .74), figure=.55, prints=34, rust=.04, blued_rough=.22, varnish=.27,
        touch=[((0, 0, .005), .045, .7), ((0, .320, .03), .08, .6), ((0, .07, 0), .02, .7), ((.047, .045, .020), .02, .9), ((0, .750, .062), .02, .8), ((0, -.09, .034), .04, .5), ((0, -.29, 0), .05, .5), ((0, .17, .02), .05, .6)],
        soot=[((0, .750, .062), .012, .45)],
        panels=[dict(kind='checker', on='walnut', poly=[(.004, .028), (-.020, .0225), (-.044, .0195), (-.058, .0215), (-.052, .002), (-.046, -.018), (-.030, -.022), (-.014, -.010), (-.002, .006)], minx=.004, pitch=.00135, depth=.00026, angle=28),
                dict(kind='checker', on='walnut', poly=[(.250, .046), (.262, .052), (.410, .051), (.425, .046), (.410, .034), (.395, .026), (.275, .024), (.262, .032)], pitch=.00135, depth=.00026, angle=28)],
        marks=[dict(text='.308 WIN.', face='left', at=(-.0125, .300, .0665), size=.0032, on='blued', font='serif'), dict(text='3-9x40', face='left', at=(-.0125, .118, .1025), size=.0040, on='anodised', ink=(196, 196, 190), depth=0),
               *[dict(text=t, face='top', at=(x, -.0305 + .0205, .1220), size=.0026, on='anodised', ink=(205, 205, 200), depth=0, turn=-90) for t, x in (('3', -.006), ('6', 0), ('9', .006))]]),
    knife=dict(wear=.45, dust=.0, dents=.35, prints=16, grime=.25, eps=5e-5, seed=9, touch=[((0, .2, -.01), .05, .4), ((0, -.02, 0), .05, .5)],
               marks=[dict(text='HIGH CARBON', face='left', at=(-.0011, .078, .0030), size=.0030, on='polished', ink=(92, 92, 94), depth=.00002, ink_rough=.45), dict(text='STAINLESS STEEL', face='left', at=(-.0011, .078, -.0015), size=.0024, on='polished', ink=(92, 92, 94), depth=.00002, ink_rough=.45)]),
)

LOOKS.update(
    leverAction=dict(
        wear=.72, dust=.20, dents=.9, grain=.10, board=(.55, .43), figure=.62, stain=(.135, .050, .024), prints=30, rust=.16, blued=(86, 86, 88), blued_rough=.32,
        touch=[((0, -.02, .02), .045, .8), ((0, .295, .03), .07, .8), ((0, .110, .040), .05, .8), ((0, -.02, -.035), .05, .8), ((0, .06, -.015), .03, .7), ((.0, .035, .078), .012, .9), ((0, .667, .052), .02, .9), ((0, .62, .04), .015, .8), ((0, -.10, .045), .04, .6), ((0, -.29, -.02), .06, .6)],
        soot=[((0, .667, .052), .012, .5), ((0, .11, .066), .03, .3)],
        marks=[dict(text='.30-30 WIN.', face='left', at=(-.0110, .235, .0600), size=.0030, on='blued', font='serif'), dict(text='30-30', face='top', at=(0, .192, .0632), size=.0032, on='blued', font='serif')]),
    revolver=dict(
        wear=.45, dust=.12, dents=.6, prints=36, grime=.6,
        touch=[((0, -.02, -.01), .05, .7), ((0, -.004, .095), .012, .7), ((0, .243, .075), .015, .5), ((-.012, .017, .066), .01, .6)],
        soot=[((0, .243, .075), .012, .6), ((0, .088, .075), .010, .7), ((0, .084, .064), .014, .45)],
        panels=[dict(kind='stipple', on='rubber', poly=[(-.022, .030), (.004, .030), (.004, .010), (-.003, -.010), (-.007, -.030), (-.010, -.046), (-.044, -.046), (-.038, -.022), (-.028, .004)], minx=.009, pitch=.0010, depth=.00018)],
        marks=[dict(text='.357 MAGNUM', face='right', at=(.0104, .175, .0762), size=.0046, on='stainless', depth=.00014, ink=(70, 68, 66), ink_rough=.5), dict(text='CAL .357', face='left', at=(-.0104, .185, .0762), size=.0040, on='stainless', depth=.00014, ink=(70, 68, 66), ink_rough=.5)]),
    carbine=dict(
        wear=.50, dust=.30, dents=.6, prints=26,
        touch=[((0, -.015, -.01), .05, .7), ((0, .29, .045), .06, .5), ((0, .09, .012), .02, .7), ((0, .165, .012), .02, .7), ((0, -.024, .084), .02, .8), ((.0, .018, .040), .02, .6), ((0, -.20, .06), .07, .4), ((0, .13, -.09), .05, .5), ((0, .58, .068), .02, .7), ((0, .27, .0985), .10, .5)],
        soot=[((0, .580, .068), .020, .6), ((.013, .108, .068), .03, .4)],
        panels=[dict(kind='squares', on='polymer', poly=[(-.024, .016), (.006, .012), (-.002, -.018), (-.016, -.058), (-.048, -.058), (-.038, -.026)], minx=.0085, pitch=.0016, depth=.00022)],
        marks=[dict(text='CAL 5.56 MM', face='left', at=(-.0144, .130, .0330), size=.0036, on='anodised', ink=(120, 120, 122), depth=.00012), dict(text='SAFE', face='left', at=(-.0118, .004, .0400), size=.0024, on='anodised', ink=(190, 190, 186)), dict(text='SEMI', face='left', at=(-.0118, .0180, .0480), size=.0024, on='anodised', ink=(190, 190, 186)),
               *[dict(text=f'{2 * i + 2}', face='left', at=(-.0282, .204 + i * .0200, .0685), size=.0022, on='anodised', ink=(170, 170, 168)) for i in range(8)]]),
)


def rocket_wrap(s, C, R, M, f):
    """Printed paper: spiral stripes, a blue field with stars near the nose."""
    np, F = f['np'], f['F']
    i = np.flatnonzero(s.is_('paper'))
    y, a = s.P[i, 1], np.arctan2(s.P[i, 0], s.P[i, 2])
    r = .0294
    stripe = f['sm'](-.03, .03, np.sin(a * 3 + y * 105))[:, None]
    c = f['rgb'](196, 34, 28) * stripe + f['rgb'](226, 218, 198) * (1 - stripe)
    blue = f['sm'](.0850, .0854, y)[:, None]
    c = c * (1 - blue) + f['rgb'](26, 40, 104) * blue
    u, v = a * r, y - .0960
    row = np.floor(v / .0185)
    u = (u + (row % 2) * .0092 + 1) % .01848 - .00924
    v = v % .0185 - .00925
    q, h = np.hypot(u, v), np.arctan2(u, v)
    k = np.abs((h * 5 / (2 * np.pi)) % 1 - .5) * 2
    star = (1 - f['sm'](-.0001, .0001, q - (.0026 + .0036 * k ** 1.3)))[:, None] * blue
    c = c * (1 - star) + f['rgb'](236, 206, 96) * star
    seam = 1 - .5 * np.exp(-((a - 2.6) * r / .0004) ** 2)
    C[i] = c * (C[i] / f['rgb'](176, 132, 84)).mean(1, keepdims=True) * seam[:, None]
    R[i] = .42


def tank_label(s, C, R, M, f):
    """Warning label round the front, and rust where paint has chipped off the foot and the seam."""
    np = f['np']
    x, y, z = s.P[:, 0], s.P[:, 1] + .1, s.P[:, 2]
    a = np.arctan2(x, -y) * .152
    d = np.maximum(np.abs(a) - .062, np.abs(z + .225) - .040)
    i = np.flatnonzero(s.is_('white') & (d < .002) & (np.hypot(x, y) > .14))
    m, edge = 1 - f['sm'](0, .0006, d[i]), f['sm'](-.0040, -.0034, d[i]) * (1 - f['sm'](-.0024, -.0018, d[i]))
    head = f['sm'](-.2085, -.2080, z[i])
    base = f['rgb'](228, 224, 210) * (1 - head[:, None]) + f['rgb'](176, 30, 26) * head[:, None]
    base = base * (1 - edge[:, None]) + f['rgb'](40, 38, 36) * edge[:, None]
    for text, size, w, h, col in (('PROPANE', .0150, 0, -.1975, (236, 232, 222)), ('FLAMMABLE GAS', .0090, 0, -.2200, (30, 30, 30)), ('KEEP AWAY FROM HEAT AND FLAME', .0044, 0, -.2350, (30, 30, 30)), ('USE OUTDOORS ONLY   CLOSE VALVE AFTER USE', .0032, 0, -.2440, (30, 30, 30)), ('20 LB  9.1 KG', .0050, 0, -.2540, (30, 30, 30))):
        im = f['stamp']('text', text, size, 'din')
        px = f['PX']
        v = f['ndimage'].map_coordinates(im, [im.shape[0] / 2 - (z[i] - h) * px, im.shape[1] / 2 + (a[i] - w) * px], order=1, mode='constant')[:, None]
        base = base * (1 - v) + f['rgb'](*col) * v
    fade = .82 + .18 * f['noise'](s.P[i], 120, 4)
    m = m * (1 - .9 * f['sm'](.66, .72, f['fbm'](s.P[i], 60, 6, 3)))
    C[i] = C[i] * (1 - m[:, None]) + base * fade[:, None] * m[:, None]
    R[i] = R[i] * (1 - m) + .38 * m
    low = f['sm'](-.46, -.525, z) * .5 + .32 * np.exp(-((z + .2760) / .012) ** 2) + .25 * f['sm'](-.01, .0, z)
    k = f['sm'](.665, .735, f['fbm'](s.P, 34, 2, 5) + low * .34) * s.is_('white')
    rust = f['rgb'](112, 62, 36) * (.6 + .8 * f['noise'](s.P, 300, 3))[:, None]
    C[:] = C * (1 - k[:, None]) + rust * k[:, None]
    R[:] = R * (1 - k) + .85 * k


ROT = -90
LOOKS.update(
    doubleBarrel=dict(
        wear=.60, dust=.16, dents=.8, grain=.10, board=(.30, .66), figure=.60, stain=(.165, .070, .032), prints=32, rust=.10, blued_rough=.24, contrast=2.0,
        touch=[((0, -.02, .01), .045, .8), ((0, .25, .03), .08, .7), ((0, .05, .066), .02, .8), ((0, .07, 0), .03, .6), ((0, .801, .054), .02, .8), ((0, .12, .02), .04, .5), ((0, -.10, .042), .04, .6), ((0, -.29, -.02), .06, .5)],
        soot=[((-.011, .801, .054), .014, .5), ((.011, .801, .054), .014, .5), ((0, .098, .054), .016, .35)],
        panels=[dict(kind='checker', on='walnut', poly=[(-.006, .034), (-.030, .0300), (-.054, .0270), (-.066, .0200), (-.060, -.004), (-.048, -.016), (-.032, -.013), (-.014, -.002)], minx=.004, pitch=.0013, depth=.00026, angle=28),
                dict(kind='checker', on='walnut', poly=[(.185, .042), (.200, .046), (.310, .046), (.300, .038), (.260, .030), (.200, .024), (.188, .028)], pitch=.0013, depth=.00026, angle=28)],
        marks=[dict(text='12 GAUGE  2-3/4 IN.', face='left', at=(-.0262, .260, .0560), size=.0030, on='blued', font='serif')]),
    battleRifle=dict(
        wear=.62, dust=.26, dents=.9, grain=.0, board=(.70, .30), figure=.60, stain=(.190, .082, .038), prints=28, varnish=.42,
        touch=[((0, -.02, -.01), .05, .7), ((0, .34, .05), .09, .6), ((0, .12, .02), .04, .5), ((-.04, .165, .08), .02, .9), ((0, .702, .074), .02, .7), ((0, -.23, .08), .05, .5), ((0, .13, -.08), .04, .6)],
        soot=[((0, .702, .074), .020, .6), ((.016, .118, .084), .03, .35), ((0, .49, .10), .02, .4)],
        marks=[dict(text='7.62 x 51', face='left', at=(-.0160, .130, .0560), size=.0034, on='parkerised', ink=(130, 130, 126), depth=.00012)]),
    autoShotgun=dict(
        wear=.50, dust=.28, dents=.6, prints=24,
        touch=[((0, -.015, -.01), .05, .7), ((0, .33, .03), .08, .5), ((0, .13, .03), .05, .4), ((.03, .12, .075), .02, .8), ((0, .768, .07), .02, .7), ((0, .71, .036), .02, .8), ((0, -.27, 0), .06, .5)],
        soot=[((0, .768, .070), .016, .55), ((.016, .135, .070), .03, .4), ((0, .41, .056), .02, .5)],
        panels=[dict(kind='stipple', on='polymer', box=(-.045, .020, -.055, .022), minx=.012, pitch=.0010, depth=.00016)],
        marks=[dict(text='12 GA  3 IN.', face='left', at=(-.0165, .130, .0520), size=.0036, on='anodised', ink=(130, 130, 130))]),
    grenadeLauncher=dict(
        wear=.62, dust=.24, dents=.9, grain=-.12, board=(.62, .30), figure=.66, stain=(.170, .066, .034), prints=28, blued_rough=.30, varnish=.40,
        touch=[((0, -.03, .01), .05, .8), ((0, .25, .03), .08, .6), ((0, .03, .09), .03, .7), ((0, .460, .067), .03, .7), ((0, -.2, .08), .05, .5), ((0, .12, .07), .05, .3)],
        soot=[((0, .460, .067), .030, .55)],
        marks=[dict(text='CAL 40 MM', face='left', at=(-.0208, .056, .0600), size=.0040, on='parkerised', ink=(130, 130, 126))]),
    fiftyCal=dict(
        wear=.50, dust=.34, dents=.7, prints=24, parkerised=(70, 70, 68),
        touch=[((0, -.02, -.01), .05, .7), ((0, .39, .05), .07, .5), ((.05, .112, .085), .03, .9), ((0, .16, -.07), .06, .5), ((-.044, .325, .09), .05, .6), ((0, 1.02, .085), .05, .6), ((0, -.18, .118), .06, .4)],
        soot=[((0, 1.010, .085), .055, .65), ((.027, .160, .085), .04, .35)],
        panels=[dict(kind='squares', on='polymer', poly=[(-.024, .012), (.004, .008), (-.004, -.024), (-.018, -.058), (-.050, -.058), (-.038, -.026)], minx=.009, pitch=.0018, depth=.00022)],
        marks=[dict(text='CAL .50', face='left', at=(-.0265, .150, .0850), size=.0080, on='parkerised', ink=(136, 136, 132))]),
    beltFed=dict(
        wear=.62, dust=.36, dents=.8, prints=20,
        touch=[((0, -.02, -.01), .05, .7), ((0, .41, .05), .08, .5), ((.05, .16, .08), .03, .9), ((.016, .38, .15), .06, .6), ((0, .10, .124), .06, .5), ((0, .86, .088), .03, .7), ((0, -.25, .05), .06, .5)],
        soot=[((0, .860, .088), .030, .65), ((.023, .10, .057), .035, .5), ((0, .57, .06), .03, .5)],
        marks=[dict(text='7.62 MM', face='left', at=(-.0230, .240, .0850), size=.0050, on='parkerised', ink=(130, 130, 126)), dict(text='100 CTG', face='left', at=(-.0580, .1950, -.0560), size=.0100, on='olive', ink=(196, 186, 60), depth=0), dict(text='7.62 MM LINKED', face='left', at=(-.0580, .1700, -.0720), size=.0070, on='olive', ink=(196, 186, 60), depth=0)]),
    crossbow=dict(
        wear=.62, dust=.26, dents=1.0, prints=20, rust=.22, haft_stain=(.215, .115, .052), leather=(.55, .5, .5), cord=(158, 138, 100), varnish=.5, eps=1.1e-4,
        touch=[((0, -.02, .03), .06, .8), ((0, .29, .05), .08, .7), ((0, -.1, -.01), .06, .7), ((0, .15, .08), .03, .6), ((0, -.29, .02), .05, .5)]),
    poleaxe=dict(
        wear=.70, dust=.22, dents=1.0, prints=16, rust=.24, haft_stain=(.200, .105, .050), leather=(.6, .5, .45), varnish=.5, eps=1.4e-4,
        touch=[((0, 0, 0), .16, .8), ((0, .536, 0), .14, .7), ((0, 1.17, .19), .05, .4)]),
    grenade=dict(wear=.45, dust=.22, dents=.6, prints=10, brass=1, touch=[((0, -.036, 0), .02, .5), ((0, 0, -.032), .02, .5)],
                 marks=[dict(text='GRENADE HAND FRAG', face='right', facing=.4, at=(.0310, .0030, .0070), size=.0027, on='olive', ink=(206, 180, 44), depth=0), dict(text='COMP B', face='right', facing=.4, at=(.0310, .0030, -.0065), size=.0027, on='olive', ink=(206, 180, 44), depth=0)]),
    dynamite=dict(wear=.40, dust=.20, dents=.3, prints=8, cardboard=(138, 44, 36), cord=(176, 164, 132), tape=(40, 40, 42), touch=[((0, 0, .01), .05, .4)],
                  marks=[dict(text='DANGER  EXPLOSIVES', face='right', at=(.0326, -.004, -.0040), size=.0056, on='cardboard', ink=(28, 24, 22), depth=0), dict(text='DANGER  EXPLOSIVES', face='left', at=(-.0326, -.004, -.0040), size=.0056, on='cardboard', ink=(28, 24, 22), depth=0), dict(text='DANGER  EXPLOSIVES', face='top', at=(.0, -.004, .0386), size=.0056, on='cardboard', ink=(28, 24, 22), depth=0)]),
    propane=dict(wear=.55, dust=.30, dents=.6, prints=8, eps=2e-4, over=tank_label, touch=[((0, 0, 0), .06, .6), ((0, -.2, 0), .06, .6)]),
    firework=dict(wear=.30, dust=.08, dents=.2, prints=8, haft_stain=(.52, .36, .20), tape=(196, 176, 132), over=rocket_wrap, touch=[]),
    rounds=dict(wear=.35, dust=.05, dents=.6, prints=14, eps=4e-5, grime=.4, touch=[]),
)
LOOKS['leverActionTaped'] = dict(LOOKS['leverAction'], wear=.95, dents=1.6, dust=.32, rust=.34, tape=(38, 38, 40), seed=11)
LOOKS['revolverOld'] = dict(LOOKS['revolver'], wear=.90, dents=1.2, rust=.22, blued=(82, 82, 86), blued_rough=.34, stain=(.105, .044, .024), grain=-1.25, board=(.30, .30), seed=12,
    panels=[dict(kind='checker', on='walnut', poly=[(-.024, .026), (-.002, .026), (-.010, -.004), (-.016, -.034), (-.038, -.034), (-.031, -.004)], minx=.008, pitch=.0012, depth=.00018, angle=32)], marks=[dict(LOOKS['revolver']['marks'][1], on='blued')])
LOOKS['huntingRifleSling'] = dict(LOOKS['huntingRifle'], wear=.62, dents=1.0, dust=.30, seed=13)
