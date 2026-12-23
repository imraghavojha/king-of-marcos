"""Sounds of the short scenes the stage plays with its own camera. python sfx/film.py [phone bed dogs call]"""
import subprocess
from kitbag import *
from moments import G, g_ev, seq
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR
def phone():
    # A motor on a hollow crate: the recording, the boards answering, and the water glass beside it.
    src = [x for i in (369839, 69585) for x in events(G(i, 70), thr=.3, gap=.35, maxd=1.4, mind=.3)]; src.sort(key=lambda x: -len(x))
    def buzz(i):
        x = src[i % len(src)][:int(.62 * SR)]; x = np.pad(x, (0, int(.62 * SR) - len(x))) if len(x) < .62 * SR else x; t = k(.62)[:len(x)]; gate = np.minimum(1, t / .012) * np.minimum(1, (.62 - t) / .02); e = lp(np.abs(x), 60, 1); e /= e.max()
        crate = bp(np.sign(np.sin(2 * np.pi * (172 + 2 * i) * t)) + .4 * noise(len(t), i), 150, 900, 1) * e; glass = sum(np.sin(2 * np.pi * f * t + f) for f in (2840, 4310)) * (np.sin(2 * np.pi * 43 * t) > .82) * e
        y = np.concatenate([(x / np.abs(x).max() + .5 * crate / np.abs(crate).max() + .035 * glass) * gate, np.zeros(int(.25 * SR))]); add(y, modal([188, 311, 640], [.05, .035, .02], [1, .6, .3], .24, i), .615 * SR, .10); return y
    save_('film.buzz', [buzz(i) for i in range(3)], -20, bank='film', win=.1, bal=(-20, -7, -4, -5.5, -12))
    pick = G(422651, 100); wood = ev(406271, 1)[0]; t = k(.22); slide = bp(noise(len(t), 3), 700, 5200, 1) * np.sin(np.pi * t / .22) ** 1.4
    save_('film.take', [lay((slide, -7), (lp(wood[:int(.12 * SR)], 1800, 1), -9, .05), (F(396429, 150, a=.4, b=.75), -6, .14), (pick[:int(.35 * SR)], -10, .1))], -27, bank='film')
    save_('film.dead', [lay((nz(.03, .003, 900, 3200, 2), 0), (nz(.02, .002, 500, 2600, 5), -8, .045))], -34, bank='film')
def bed():
    c = F(396429, 90); creak = F(35501, 90)
    def one(i): t = k(1.15); cl = c[int((.2 + .7 * i) * SR):][:len(t)]; cl = np.pad(cl, (0, len(t) - len(cl))); duvet = lp(noise(len(t), i + 4), 1400, 1) * np.interp(t, [0, .12, .35, .6, 1.15], [0, 1, .35, .6, 0]); return lay((cl * np.interp(t, [0, .06, .8, 1.15], [0, 1, .7, 0]), 0), (duvet / np.abs(duvet).max(), -9), (pitch(creak[int(2.4 * i * SR):int((2.4 * i + .8) * SR)], -9), -17, .22), (thump(95, 60, .2, .05), -14, .3))
    save_('film.rustle', [one(i) for i in range(3)], -26, bank='film', win=.15, bal=(-22, -8, -4, -5, -10))
def dogs():
    # Four near ones from different balconies, and the rest of the town. Through a closed window. Long enough for the cut to come when it likes.
    big, small, yard = g_ev(387686, 7, 90), g_ev(387683, 7, 120) + g_ev(387688, 3, 120), g_ev(410555, 4, 80) + g_ev(420448, 1, 90) + g_ev(420449, 1, 90) + g_ev(420452, 1, 90); far = g_ev(433697, 4, 120) + g_ev(387690, 2, 120) + small
    street = space_ir('street'); D = 7.0
    def voice(src, first, gap, seed, p, g, pn, cut, wet):
        r = R(seed); y = np.zeros((int(D * SR), 2)); t = first
        while t < D - .8:
            for _ in range(r.integers(2, 6)):
                x = pitch(src[r.integers(len(src))][:int(.45 * SR)], p + r.uniform(-.5, .5)); add(y, pan(x / np.abs(x).max(), pn), t * SR, db(g + r.uniform(-3, 0))); t += r.uniform(.24, .42)
                if t > D - .8: break
            t += r.uniform(*gap)
        y = lp(y, cut, 1); return y + conv(y, street)[:len(y)] * wet
    near = voice(yard, .0, (.10, .35), 1, 0, 0, -.25, 5200, .10) + voice(big, .16, (.08, .3), 2, -2, -1, .3, 4600, .12) + voice(small, .34, (.05, .22), 3, 3, -4, .1, 5600, .12) + voice(big, .52, (.15, .5), 4, 1.5, -6, -.6, 3600, .2)
    many = sum(voice(far, .3 + .13 * i, (.1, .7), 20 + i, R(i).uniform(-5, 5), -8 - i % 4, R(i + 9).uniform(-.95, .95), R(i + 5).uniform(900, 2300), .8) for i in range(11) if .3 + .13 * i < 2)
    save_('film.dogs.near', [near], -13, bank='film', win=.4, bal=(-34, -11, -4, -4.5, -11)); save_('film.dogs.far', [many], -18, bank='film', win=.4, stereo=True, bal=(-36, -9, -3, -8, -22))
def call():
    """Down a real narrow phone line: Opus at 8 kHz and 7 kbit/s, then a speaker the size of a fingernail against someone's ear."""
    road = G(184609, 90); other = G(251960, 90); T = os.path.join(WORK, 'call'); os.makedirs(T, exist_ok=True)
    def line(x, n):
        a, b, c = (f'{T}/{n}{e}' for e in ('.wav', '.ogg', '.out.wav')); save(a, x / np.abs(x).max() * .8)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-ar', '8000', '-ac', '1', '-c:a', 'libopus', '-application', 'voip', '-b:a', '7k', b], check=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', b, '-ar', str(SR), c], check=True)
        y = load(c, mono=True)[:len(x)]; y = np.pad(y, (0, len(x) - len(y))); y = sat(hp(lp(y, 3300, 2), 480, 3), 1.7); return y + .55 * bp(y, 1500, 2600, 2)
    for i in (1, 2, 3):
        v = load(f'{CACHE}/voice/call/{i}.wav', mono=True).astype(float); v = level_to(comp(hp(v, 160), -20, 3), -12, .3); s = int(i * 3.7 * SR); bg = level_to(road[s:s + len(v)] + .6 * other[s:s + len(v)], -27, .4); y = line(v + bg, i)
        save_(f'film.call.{i}', [y if i == 1 else np.concatenate([y[:-48], y[-48:] * np.linspace(1, 0, 48)])], -22, bank='film', win=.3)
    bg = line(level_to(road[:int(9 * SR)] + .6 * other[:int(9 * SR)], -27, .4), 'road'); save_('film.line', [fade(bg, .25, .02)], -39, bank='film', win=.4)
if __name__ == '__main__':
    A = dict(phone=phone, bed=bed, dogs=dogs, call=call)
    for n in sys.argv[1:] or A: A[n]()
