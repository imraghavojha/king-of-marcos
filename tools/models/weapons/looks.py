"""Finish settings for each weapon: where it is touched, checkered, lettered and worn. Object space, metres."""

PISTOL_GRIP = [(-.0278, .0385), (-.0300, .0240), (-.0350, .0040), (-.0390, -.0140), (-.0408, -.0300), (-.0412, -.0420), (.0030, -.0420), (.0062, -.0260), (.0094, -.0080), (.0104, .0060), (.0100, .0160), (.0020, .0240), (-.0100, .0360)]

LOOKS = dict(
    pistol=dict(
        wear=.55, dust=.22, dents=.5, prints=30,
        touch=[((.013, -.018, .070), .016, .9), ((-.013, -.018, .070), .016, .9), ((0, .045, .025), .012, .9), ((-.018, .005, .026), .008, .9), ((-.016, 0, .0525), .009, .9), ((0, -.042, .072), .008, .9),
               ((0, .153, .083), .012, .9), ((0, .152, .055), .018, .8), ((0, .137, .088), .006, .9), ((0, -.022, .088), .012, .6), ((.013, .10, .07), .03, .25), ((-.013, .10, .07), .03, .25)],
        soot=[((0, .156, .069), .010, .55), ((.008, .040, .074), .012, .35)],
        panels=[dict(kind='stipple', on='polymer', poly=PISTOL_GRIP, minx=.010, pitch=.0011, depth=.00022),
                dict(kind='squares', on='anodised', box=(-.002, .030, -.044, .004), pitch=.0011, depth=.0002)],
        marks=[dict(text='9 mm PARA', face='left', at=(-.0128, .098, .0668), size=.0030, on='parkerised'), dict(text='SERVICE PISTOL', face='left', at=(-.0128, .098, .0720), size=.0026, on='parkerised'),
               dict(text='CAL 9x19', face='right', at=(.0128, .118, .0668), size=.0026, on='parkerised'), dict(text='9x19', face='right', at=(.008, .068, .0740), size=.0024, on='stainless')]),
)
BUTT = lambda y, z: ((0, y, z), .05, .5)
LOOKS['pistol']['panels'][0].update(pitch=.00075, depth=.00013)
LOOKS.update(
    pumpShotgun=dict(
        wear=.62, dust=.22, dents=.8, grain=.10, board=(.40, .235), figure=.62, prints=30, rust=.10, blued_rough=.25,
        touch=[((0, 0, .005), .045, .8), ((0, .378, .03), .07, .8), ((0, .07, .0), .02, .8), ((.013, .150, .060), .035, .5), ((0, .753, .064), .02, .9), ((0, .670, .035), .018, .9), ((0, .145, .02), .04, .6), ((0, -.09, .034), .04, .6), ((0, -.29, 0), .05, .5),
               ((0, .235, .036), .02, .7), ((.013, .22, .045), .03, .5), ((-.013, .22, .045), .03, .5)],
        soot=[((0, .753, .064), .014, .5), ((.012, .160, .066), .03, .3)],
        panels=[dict(kind='checker', on='walnut', poly=[(-.004, .016), (-.014, .024), (-.036, .0215), (-.052, .0205), (-.050, -.004), (-.040, -.020), (-.026, -.019), (-.012, -.008)], minx=.004, pitch=.0016, depth=.00030, angle=28)],
        marks=[dict(text='12 GA  2-3/4 IN. OR 3 IN. SHELLS', face='left', at=(-.0119, .335, .0665), size=.0026, on='blued'), dict(text='PUMP ACTION  MODEL 12', face='left', at=(-.0133, .150, .0520), size=.0040, on='blued', font='serif', depth=.00016)]),
    huntingRifle=dict(
        wear=.42, dust=.20, dents=.7, grain=.10, board=(.10, .74), figure=.55, prints=34, rust=.04, blued_rough=.22, varnish=.27,
        touch=[((0, 0, .005), .045, .7), ((0, .320, .03), .08, .6), ((0, .07, 0), .02, .7), ((.047, .045, .020), .02, .9), ((0, .750, .062), .02, .8), ((0, -.09, .034), .04, .5), ((0, -.29, 0), .05, .5), ((0, .17, .02), .05, .6)],
        soot=[((0, .750, .062), .012, .45)],
        panels=[dict(kind='checker', on='walnut', poly=[(.004, .028), (-.020, .0225), (-.044, .0195), (-.058, .0215), (-.052, .002), (-.046, -.018), (-.030, -.022), (-.014, -.010), (-.002, .006)], minx=.004, pitch=.00135, depth=.00026, angle=28),
                dict(kind='checker', on='walnut', poly=[(.250, .046), (.262, .052), (.410, .051), (.425, .046), (.410, .034), (.395, .026), (.275, .024), (.262, .032)], pitch=.00135, depth=.00026, angle=28)],
        marks=[dict(text='.308 WIN.', face='left', at=(-.0125, .300, .0665), size=.0032, on='blued', font='serif'), dict(text='3-9x40', face='left', at=(-.0125, .118, .1025), size=.0040, on='anodised', ink=(196, 196, 190), depth=0),
               *[dict(text=t, face='top', at=(x, -.0305 + .0205, .1220), size=.0026, on='anodised', ink=(205, 205, 200), depth=0, turn=-90) for t, x in (('3', -.006), ('6', 0), ('9', .006))]]),
    knife=dict(wear=.45, dust=.0, dents=.35, prints=16, grime=.25, eps=5e-5, seed=9, touch=[((0, .2, -.01), .05, .4), ((0, -.02, 0), .05, .5)],
               marks=[dict(text='HIGH CARBON', face='left', at=(-.0011, .078, .0030), size=.0030, on='polished', ink=(92, 92, 94), depth=.00002, ink_rough=.45), dict(text='STAINLESS STEEL', face='left', at=(-.0011, .078, -.0015), size=.0024, on='polished', ink=(92, 92, 94), depth=.00002, ink_rough=.45)]),
)
