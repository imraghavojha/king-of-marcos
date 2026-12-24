"""What it is like to hit, kick, drag, throw and be dragged. Hits last past the shot that made them, so the ear gets the answer the eye gets.
Runs after combat.py and takes.py. python sfx/touch.py [hits drops kick things rope car body]"""
from kitbag import *
from moments import G, g_ev, seq
from mass import takes_of, cries, unit
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR
def hits():
    fl, mail, sh, bone_ = takes_of('imp.flesh'), takes_of('imp.mail'), takes_of('shield.hit'), takes_of('bone'); cl = [unit(rustle(int((.2 * i) * 10), .2)) for i in range(10)]; spl = [unit(x[:int(.3 * SR)]) for x in g_ev(204026, 4, 90) + g_ev(36362, 6, 90)]
    # It went in: a dull slap, cloth, something wet a moment later. No ring at all.
    save_('hit.flesh', [lay((fl[i % len(fl)], 0), (thump(150, 68, .16, .04), 1), (cl[i % 10], -8, .008), (spl[i % len(spl)], -9, .05)) for i in range(16)], -15, bank='hit', bal=(-13, -4, -4, -8, -14))
    save_('hit.head', [lay((fl[(i + 3) % len(fl)], -2), (bone_[i % len(bone_)], 0), (thump(210, 110, .1, .025), -1), (spl[(i + 2) % len(spl)], -6, .035)) for i in range(8)], -14, bank='hit', bal=(-18, -7, -4, -5, -9))
    # It did not: a bell of steel that rings for a third of a second.
    def clang(i): r = R(i); f = r.uniform(.88, 1.16) * np.array([742, 1187, 1893, 2741, 3966, 5480]); return lay((nz(.02, .0016, 1500, 12000, i), 0), (modal(f, [.22, .19, .15, .11, .07, .045], [.7, 1, .9, .7, .5, .3], .7, i), 0), (nz(.05, .009, 400, 2600, i), -7), (thump(230, 140, .07, .018), -8))
    save_('hit.clang', [clang(i) for i in range(12)], -14, bank='hit', bal=(-34, -17, -6, -2.6, -7))
    # Through the plate: a short hard punch, the ring choked at once, then flesh.
    def punch(i): r = R(i + 40); f = r.uniform(.9, 1.1) * np.array([610, 1010, 1720, 2600]); return lay((nz(.018, .0018, 1200, 9000, i), 0), (modal(f, [.03, .025, .02, .014], [1, .9, .6, .4], .16, i), 1), (thump(190, 85, .13, .034), 0), (fl[i % len(fl)], -3, .012))
    save_('hit.punch', [punch(i) for i in range(10)], -14, bank='hit', bal=(-16, -6, -4.5, -5.5, -10))
    save_('hit.mail', [lay((mail[i % len(mail)], 0), (fl[(i + 5) % len(fl)], -3, .004), (modal(np.array([3150, 4420, 6100]) * R(i).uniform(.9, 1.1), [.05, .04, .025], [1, .7, .5], .18, i), -13)) for i in range(12)], -15, bank='hit', bal=(-17, -7, -5, -4.5, -8))
    br = takes_of('break.wood'); save_('hit.shield', [lay((sh[i % len(sh)], 0), (thump(165, 88, .16, .045), 0), (modal(np.array([264, 431, 708]) * R(i).uniform(.9, 1.12), [.05, .035, .02], [1, .7, .4], .2, i), -3), (br[i % len(br)][:int(.35 * SR)], -11, .02)) for i in range(12)], -14, bank='hit', bal=(-14, -5, -4, -6.5, -12))
def drops():
    # Steel, wood and men reaching the ground, each when it does.
    pf, sc, mm = takes_of('plate.fall'), takes_of('shield.clack'), takes_of('mail.move'); con = takes_of('foot.concrete')
    def helmet(i): r = R(i); b = [0, .16, .27, .345, .4, .44]; f = r.uniform(.9, 1.15) * np.array([890, 1460, 2230, 3420]); return seq([(lay((modal(f * (1 + .01 * n), [.12, .1, .07, .04], [1, .8, .6, .4], .32, i + n), 0), (nz(.015, .002, 900, 8000, i + n), -4)), t * r.uniform(.9, 1.1), -4.5 * n) for n, t in enumerate(b)], .95)
    save_('drop.helmet', [helmet(i) for i in range(6)], -20, bank='hit', bal=(-36, -18, -6, -3, -7)); save_('drop.shield', [lay((pitch(sc[i % len(sc)], -5), 0), (thump(140, 75, .2, .05), 0), (pitch(sc[(i + 4) % len(sc)], -4), -7, .13), (pitch(sc[(i + 7) % len(sc)], -4), -13, .21)) for i in range(6)], -19, bank='hit')
    save_('drop.weapon', [lay((pitch(pf[i % len(pf)][:int(.5 * SR)], 3), -3), (modal(np.array([1840, 2980, 4710]) * R(i).uniform(.85, 1.2), [.16, .1, .06], [1, .7, .5], .4, i), -4), (modal(np.array([1790, 2900]) * R(i).uniform(.85, 1.2), [.1, .06], [1, .6], .25, i), -11, .12)) for i in range(6)], -21, bank='hit', bal=(-34, -16, -6, -3.2, -6))
    bf = takes_of('body.fall'); save_('body.slam', [lay((bf[i % len(bf)], 0), (thump(92, 40, .4, .09), 1), (takes_of('crush')[i % 4], -7), (mm[i % len(mm)], -8, .05), (con[i], -8, .11)) for i in range(5)], -14, bank='hit', bal=(-8, -4, -5, -8, -14))
def kick():
    bf, mm, fl = takes_of('body.fall'), takes_of('mail.move'), takes_of('imp.flesh'); w = takes_of('shove')
    save_('kick', [lay((w[i % len(w)], -9), (thump(135, 55, .24, .055), 1, .035), (fl[(i * 3) % len(fl)], -3, .035), (pitch(bf[i % len(bf)], 2)[:int(.3 * SR)], -3, .04), (mm[i % len(mm)], -7, .06)) for i in range(7)], -14, bank='hit', bal=(-10, -4, -4.5, -7.5, -13))
    p = cries('pain'); long = [x for x in p if len(x) > 1.2 * SR]
    # Over the edge: the cry goes away from you, down.
    def fall(i): x = long[i % len(long)][:int(2.0 * SR)]; t = np.arange(len(x)) / SR; y = pitch(x, 1); t = np.arange(len(y)) / SR; pos = np.cumsum(1 - .10 * np.minimum(1, t / 1.8)); y = np.interp(pos, np.arange(len(y)), y); g = 10 ** (-t * 9 / 20); wet = mono(conv(y * g, space_ir('street')))[:len(y)]; return fade(lp(y, 5200, 1) * g + unit(wet) * .25, .005, .5)
    save_('kick.fall', [fall(i) for i in range(6)], -16, bank='hit', win=.3)
    st_ = [x for x in cries('cry') if len(x) > .5 * SR]; save_('strike.shout', [fade(pitch(x, q)[:int(.62 * SR)], .001, .22) for i, x in enumerate(st_[:11]) for q in ((-1, 1.5)[i % 2],)], -13, bank='hit', win=.15, bal=(-30, -11, -4, -4, -9))
def things():
    gl = [unit(x) for x in g_ev(378285, 3, 200) + g_ev(378321, 3, 200)]; con = takes_of('imp.concrete'); bk = [unit(x[:int(.5 * SR)]) for x in g_ev(426204, 5, 80)]
    ring = lambda i, d=.5, fs=(2210, 3890, 5320): modal(np.array(fs) * R(i).uniform(.96, 1.05), [.14, .09, .05], [1, .6, .35], d, i)
    save_('throw.bottle', [lay((gl[i % len(gl)][:int(1.1 * SR)], 0), (ring(i, .3, (1900, 3300, 5100)), -7), (nz(.05, .006, 1800, 12000, i), -3)) for i in range(5)], -13, bank='hit', bal=(-40, -22, -9, -2.4, -4.5)); save_('throw.brick', [lay((bk[i % len(bk)], 0), (thump(170, 88, .14, .03), 0), (pitch(bk[(i + 1) % len(bk)], 2), -8, .13), (pitch(bk[(i + 2) % len(bk)], 3), -14, .22)) for i in range(5)], -15, bank='hit')
    save_('pocket.bottle', [lay((ring(i, .35), 0), (rustle(int((.3 * i) * 10), .25), -9, .03)) for i in range(3)], -25, bank='hit'); save_('pocket.brick', [lay((bp(noise(int(.2 * SR), i), 600, 4200, 1) * np.sin(np.pi * k(.2) / .2) ** 1.5, 0), (pitch(bk[i % len(bk)][:int(.12 * SR)], 3), -6, .02)) for i in range(3)], -26, bank='hit')
    key = lambda f, d=.09: np.sin(2 * np.pi * f * k(d)) * np.minimum(1, k(d) / .004) * np.minimum(1, (d - k(d)) / .02); save_('pocket.phone', [lay((nz(.02, .003, 1200, 7000, i), 0), (rustle(int((.4 * i + .1) * 10), .3), -8, .02), (bp(key(1318), 900, 5000, 1), -14, .12), (bp(key(1760), 900, 5000, 1), -14, .2)) for i in range(2)], -26, bank='hit')
    # The plainest ring there is: two notes that chase each other, out of a small speaker lying on asphalt. Five seconds, and it hurries at the end.
    def tone(i):
        y = np.zeros(int(5.05 * SR)); t = 0; n = 0
        while t < 4.85:
            on = max(.26, .72 - .16 * n); q = k(on); f = np.where((q * 24).astype(int) % 2, 1568.0, 1245.0); w = np.sin(2 * np.pi * np.cumsum(f) / SR); w = np.tanh(3 * w) * np.minimum(1, q / .006) * np.minimum(1, (on - q) / .02); add(y, w, t * SR, 1); add(y, bp(np.sign(np.sin(2 * np.pi * 168 * q)), 140, 1600, 1) * np.minimum(1, (on - q) / .03), t * SR, .25); t += on + max(.05, .38 - .09 * n); n += 1
        return sat(bp(y, 800, 7000, 1), 1.5)
    save_('phone.ring', [tone(0)], -15, bank='hit', win=.5, bal=(-60, -26, -9, -1.5, -7))
def rope():
    ch, hb, fl = takes_of('chain'), takes_of('hook.bite'), takes_of('imp.flesh'); cr = F(35501, 200); rip = [unit(x[:int(.6 * SR)]) for x in (G(172625, 120), G(261393, 120), G(378297, 120))]; pn = cries('pain')
    save_('hook.caught', [lay((hb[i % len(hb)], 0), (fl[i], -2, .01), (ch[i % len(ch)][:int(.6 * SR)], -5, .06), (rustle(int((.3 * i) * 10), .5), -7, .08)) for i in range(3)], -13, bank='hit')
    # dragged on the ground: cloth, grit, the rope taking the strain
    def drag(i, grit): t = 7; r = R(i); y = lp(noise(int(t * SR), i), 2600, 1); y = bp(y, 220, 3200, 1) * (.35 + .65 * unit(lp(np.abs(noise(int(t * SR), i + 5)), 2.2, 2))); [add(y, rustle(int(r.integers(40)), .5), float(r.uniform(0, t - .6)) * SR, .10) for _ in range(12)]; return y / np.abs(y).max() + grit * scatter_(takes_of('foot.gravel'), t, 9, i)
    def scatter_(src, d, rate, seed): r = R(seed); y = np.zeros(int(d * SR)); [add(y, pitch(src[r.integers(len(src))][:int(.12 * SR)], r.uniform(-2, 5)), float(r.uniform(0, d - .3)) * SR, db(r.uniform(-14, -4))) for _ in range(int(rate * d))]; return y
    save_('drag.loop', [make_loop(drag(1, .5), 6, .6)], -25, loop=True, bank='hit', bal=(-24, -9, -4.5, -5, -9)); y = np.zeros(int(7 * SR)); [add(y, pitch(cr[int(a * SR):int((a + .8) * SR)], q), t * SR, db(-3)) for a, t, q in ((.2, .1, 2), (2.6, 1.3, 4), (5.1, 2.7, 1), (.9, 3.9, 5), (3.4, 5.2, 3))]; save_('rope.strain', [make_loop(y + .02 * noise(len(y), 3), 6, .4)], -28, loop=True, bank='hit')
    save_('rope.tug', [lay((pitch(cr[int((.4 + 1.7 * i) * SR):int((.75 + 1.7 * i) * SR)], 5), -4), (lp(fade(pitch(pn[(i * 5) % len(pn)], -5)[:int(.28 * SR)], .02, .12), 2400, 1), -5, .02), (rustle(int((.5 * i) * 10), .3), -3)) for i in range(4)], -20, bank='hit'); save_('rope.cut', [lay((nz(.03, .004, 900, 9000, i), 0), (modal([380, 620], [.03, .02], [1, .6], .1, i), -2), (bp(noise(int(.25 * SR), i), 500, 4000, 1) * np.exp(-k(.25) / .06), -8, .02), (ch[i % len(ch)][:int(.5 * SR)], -8, .16)) for i in range(3)], -15, bank='hit'); save_('rope.torn', [lay((rip[i], 0), (ch[i % len(ch)][:int(.6 * SR)], -7, .22)) for i in range(3)], -16, bank='hit')
def car():
    f = np.array([163, 287, 466, 731, 1190, 1870]); tank = lambda i: lay((modal(f * R(i).uniform(.94, 1.06), [.55, .42, .3, .2, .12, .07], [1, .8, .7, .5, .35, .2], 1.3, i), 0), (nz(.02, .003, 500, 6000, i), -5), (thump(95, 52, .2, .05), -4)); save_('tank.clank', [lay((tank(i), 0), (tank(i + 5), -7, .16), (tank(i + 9), -13, .27)) for i in range(3)], -15, bank='hit')
def body_():
    br = G(386530, 120); gasp = [unit(x) for x in g_ev(392507, 1, 150) + g_ev(176913, 1, 150)]; bf = takes_of('body.fall'); save_('faint.off', [fade(x, .01, .1) for x in gasp], -24, bank='hit', win=.1); save_('faint.on', [lay((lp(gasp[-1], 1400, 1) * np.linspace(1, .1, len(gasp[-1])), -4), (lp(bf[i], 1500, 1), -6, .3)) for i in range(3)], -24, bank='hit')
if __name__ == '__main__':
    A = dict(hits=hits, drops=drops, kick=kick, things=things, rope=rope, car=car, body=body_)
    for n in sys.argv[1:] or A:
        try: A[n]()
        except Exception as e: import traceback; traceback.print_exc(limit=2); print('FAIL', n, repr(e)[:200], flush=True)
