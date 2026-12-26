"""What each of the four wears. Ids match src/shared/constants.ts."""
from head import *  # noqa: F401,F403
from mathutils.bvhtree import BVHTree  # noqa: E402

JEANS = (52, 60, 82)


def open_front(v, f, w, half, slope=0.0, y0=1.0, side=(1, 1)):
    """Opens a jacket down the middle. half is the gap each side at y0, widening by slope per metre upwards."""
    g = lambda p: half + slope * (p[:, 1] - y0)
    keep = lambda p: np.where((p[:, 2] < -0.02), np.abs(p[:, 0]) - g(p), 1.0)
    return cut(v, f, w, keep)


def heeled(v, w):
    """The hem lies on the heel of the shoe. When the foot points down the heel comes up behind the shin: it takes the back of the hem with it, or it would come through it. A centimetre of spare cloth there."""
    v, w = v.copy(), w.copy()
    for S in "LR":
        a = J["foot" + S]; d = (v - a) * [1, 0, 1]; r = np.linalg.norm(d, axis=1); mine = (r < 0.16) & (v[:, 0] * a[0] > 0); back = smooth(-0.02, 0.03, d[:, 2]) * mine
        v += d / np.maximum(r, 1e-6)[:, None] * (0.010 * back * smooth(0.14, 0.07, v[:, 1]))[:, None]; m = 0.8 * back * smooth(0.15, 0.06, v[:, 1]) * w[:, B.INDEX["calf" + S]]; w[:, B.INDEX["calf" + S]] -= m; w[:, B.INDEX["foot" + S]] += m
    return v, w


def jeans(k, color=JEANS, thread=(168, 118, 60), layer="indigo", belt_color=(48, 34, 26), **o):
    first = len(k.items); v, f, w = trousers(0.004, 0.016, **o); v, w = heeled(v, w); s = k.leg = Surface(v, f, w); k.add("body", faded(lip(cloth_chunk(v, f, w, layer, color)), 0.60 if layer == "indigo" else 0.42, True))
    y = 1.012; h = hoop(s, y); k.add("body", band_at(s, h, 0.036, layer, tuple(int(c * 0.95) for c in color), thickness=0.0025))
    b = band_at(s, h, 0.030, "leather", belt_color, thickness=0.0055); k.add("body", b)
    for S in (-1, 1):
        side = [s.near((S * 0.24, yy, 0.0))[0] for yy in np.linspace(0.97, 0.08, 44)]; k.add("body", *felled(s, side, layer, color, thread)); inner = [s.near((S * (0.03 + 0.09 * (0.8 - yy)), yy, 0.0))[0] for yy in np.linspace(0.78, 0.1, 14)]; k.add("body", s.stitch(inner, thread))
        k.add("body", s.patch(s.drop(S * 0.083, 0.905, False), (0.062, 0.068), layer, color, thickness=0.0022, n=(7, 8), point=0.016, puff=0.002))
        c = s.drop(S * 0.083, 0.905, False); o_ = [(-0.058, 0.064), (-0.058, -0.056), (0, -0.074), (0.058, -0.056), (0.058, 0.064), (-0.058, 0.064)]; k.add("body", s.stitch([s.near(c + [x, yy, 0])[0] for x, yy in o_], thread, lift=0.0042))
        k.add("body", s.stitch([s.near((S * x, yy, -0.2))[0] for x, yy in ((0.06, 0.99), (0.075, 0.955), (0.11, 0.935), (0.15, 0.93))], thread))
        for x in (0.06, 0.115):
            for front in (True, False):
                p = s.drop(S * x, y, front); k.add("body", s.band([p + [0, 0.026, 0], p - [0, 0.026, 0]], 0.012, layer, color, 0.001, 0.0065))
    k.add("body", s.stitch([s.drop(0.004, yy) for yy in (0.985, 0.95, 0.91, 0.875)], thread)); k.add("body", s.stitch([s.drop(0.03 - 0.02 * smooth(0.92, 0.88, yy), yy) for yy in (0.985, 0.95, 0.92, 0.9, 0.88)], thread))
    p, n = s.near(s.drop(0, y)); q = [(-0.022, -0.019), (0.022, -0.019), (0.022, 0.019), (-0.022, 0.019)]; buckle = rigid_to(tube([p + n * 0.0085 + np.array([x, yy, 0]) for x, yy in q], 0.0026, 6, closed=True, mat="metal", slot=(150, 146, 136)), "pelvis"); buckle.still = True; k.add("body", buckle); k.legs = (first, len(k.items))
    return s


def faded(c, amount, legs=False):
    """Sun and rubbing: thighs, knees and seat on trousers; elbows, shoulders and chest on a jacket."""
    v = c.v; base = np.array(c.slot, float)[None]
    if legs:
        front = smooth(0.02, -0.05, v[:, 2]); side = 1 - smooth(0.03, 0.10, np.abs(np.abs(v[:, 0]) - 0.125)); thigh = front * side * smooth(0.52, 0.66, v[:, 1]) * smooth(0.95, 0.82, v[:, 1]); knee = front * np.exp(-((v[:, 1] - 0.50) / 0.05) ** 2); seat = smooth(0.05, 0.11, v[:, 2]) * np.exp(-((v[:, 1] - 0.86) / 0.06) ** 2); m = thigh * 0.8 + knee * 0.9 + seat * 0.7; whisk = front * np.exp(-((v[:, 1] - 0.88) / 0.05) ** 2) * (0.5 + 0.5 * np.sin(v[:, 1] * 260 + np.abs(v[:, 0]) * 90)) * 0.35; m = m + whisk
        # From behind, where the game looks: the seat, the backs of the thighs, the crossed creases behind the knee, the calf. The inside of the leg stays dark, so two legs are two legs.
        back = smooth(-0.01, 0.05, v[:, 2]); hollow = back * np.exp(-((v[:, 1] - 0.485) / 0.055) ** 2) * (0.5 + 0.5 * np.sin(v[:, 1] * 210 + np.abs(np.abs(v[:, 0]) - 0.11) * 120)); m = m + hollow * 0.55 + back * side * (0.35 * smooth(0.55, 0.66, v[:, 1]) * smooth(0.84, 0.74, v[:, 1]) + 0.35 * smooth(0.12, 0.22, v[:, 1]) * smooth(0.44, 0.36, v[:, 1]))
        inner = smooth(0.075, 0.035, np.abs(v[:, 0])) * smooth(0.86, 0.78, v[:, 1]); base = base * (1 - 0.28 * inner)[:, None]
    else:
        elbow = np.exp(-(np.linalg.norm(np.abs(v) - np.abs(J["forearmR"] + [0, 0.0, 0.045]), axis=1) / 0.07) ** 2); top = smooth(1.40, 1.47, v[:, 1]) * smooth(0.06, 0.12, np.abs(v[:, 0])); back = smooth(0.04, 0.12, v[:, 2]) * np.exp(-((v[:, 1] - 1.38) / 0.08) ** 2); m = elbow * 0.9 + top * 0.6 + back * 0.4
    c.colors = base * (1 + amount * np.clip(m, 0, 1.2))[:, None] + 10 * amount * np.clip(m, 0, 1.2)[:, None]
    if legs:
        # Dust and dried mud at the hem, higher at the heel, with an uneven edge.
        # A month in the same trousers: a little less colour, and earth where he sits, kneels and wipes his hands.
        c.colors = c.colors * 0.86 + c.colors.mean(1, keepdims=True) * 0.14; blot = 0.5 + 0.25 * np.sin(v[:, 0] * 43 + v[:, 1] * 27 + 1) + 0.25 * np.sin(v[:, 0] * -31 + v[:, 1] * 58 + v[:, 2] * 37); sat = smooth(0.03, 0.10, v[:, 2]) * np.exp(-((v[:, 1] - 0.85) / 0.075) ** 2) + np.exp(-((v[:, 1] - 0.49) / 0.06) ** 2) * front + 0.5 * smooth(0.60, 0.15, v[:, 1]) + 0.10
        soil = 0.42 * np.clip(sat, 0, 1) * smooth(0.25, 0.75, blot); c.colors = c.colors * (1 - soil)[:, None] + np.array([84, 70, 52]) * soil[:, None]
        reach = 0.17 + 0.035 * smooth(0.0, 0.08, v[:, 2]) + 0.022 * np.sin(v[:, 0] * 97 + v[:, 2] * 61) + 0.014 * np.sin(v[:, 0] * 211 - v[:, 2] * 173); mud = 0.62 * smooth(reach, reach * 0.35, v[:, 1]); c.colors = c.colors * (1 - mud)[:, None] + np.array([112, 95, 72]) * mud[:, None]
    c.colors = np.clip(c.colors, 0, 255); return c


def felled(s, points, layer, color, thread, width=0.011):
    """A flat-felled seam: a raised strip of the same cloth with two rows of stitching."""
    p = np.asarray(points, float); out = [s.band(p, width, layer, tuple(min(255, int(c * 1.22 + 3)) for c in color), 0.0006, 0.0022)]; q, n = s.path(p, 0.003); d = unit(np.gradient(q, axis=0)); side = unit(np.cross(n, d)); return out + [s.band(q, 0.0018, "stitch", thread, line=(q + side * e, n)) for e in (-width * 0.3, width * 0.3)]


def beneath(k, over, low, clear=0.013):
    """Trousers, belt and loops keep their distance beneath a jacket that is worn over them, or they come through its back. low is the height of the hem."""
    centre = np.array([0, 0, 0.005])
    for _, c in k.items[k.legs[0]:k.legs[1]]:
        for i in np.nonzero((c.v[:, 1] > low + 0.004) & (c.v[:, 1] < 1.10))[0]:
            p = c.v[i]; q, n = over.near(p); q, n = np.asarray(q, float), np.asarray(n, float); d = p - q
            if n @ ((q - centre) * [1, 0, 1]) < 0: n = -n
            if np.linalg.norm(d) > 0.05 or np.linalg.norm(d - n * (d @ n)) > 0.006: continue
            t = clear * smooth(low + 0.004, low + 0.022, p[1]); c.v[i] = p - n * max(0.0, d @ n + t)


def shod(k, first, legs, clear=0.012):
    """The collar and heel of a shoe go inside the trouser leg and stay clear of it. When the foot bends, a heel that touches the cloth comes through the hem as a coloured fleck."""
    for _, c in k.items[first:]:
        for i in np.nonzero((c.v[:, 1] > 0.03) & (c.v[:, 1] < 0.30))[0]:
            p = c.v[i]; q, n = legs.near(p); q, n = np.asarray(q, float), np.asarray(n, float); axis = np.array([np.sign(p[0]) * abs(J["footR"][0]), p[1], J["footR"][2]]); d = p - q
            if n @ (q - axis) < 0: n = -n
            if p[2] < axis[2] - 0.03 or np.linalg.norm(d) > 0.045 or np.linalg.norm(d - n * (d @ n)) > 0.006: continue
            c.v[i] = p - n * np.clip(d @ n + clear, 0.0, 0.03)


def rigid_to(c, bone):
    c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX[bone]] = 1; return c


def last(z):
    """How wide a shoe still is near its ends, 0 to 1: a heel is nearly a half circle, a toe a longer one."""
    e = np.clip((0.067 - z) / 0.036, 0, 1); f = np.clip((z + 0.271) / 0.062, 0, 1); return np.minimum((1 - (1 - e) ** 2.5) ** 0.4, (1 - (1 - f) ** 2.3) ** (1 / 2.3))


def shoes(k, color, sole=(168, 160, 144), layer="leather", boot=False, lace=(186, 180, 168), trim=None, gum=(96, 74, 52)):
    """Trainers or work boots: a lofted upper with toe cap, heel counter, eyestay, tongue and laces on a shaped sole. The toes bend at the ball."""
    first = len(k.items); hull = region_bvh(["footR", "toeR", "calfR"], "body", 0.6); X = lambda z: np.interp(z, [-0.26, -0.15, -0.02, 0.06], [0.2, 0.2045, 0.197, 0.194]); zs = np.concatenate([0.067 - 0.036 * np.linspace(0.05, 0.93, 8) ** 2, np.linspace(0.024, -0.20, 20), -0.271 + 0.062 * np.linspace(0.93, 0.05, 11) ** 2]); a = np.radians(np.linspace(0, 360, 40, endpoint=False)); R = []; trim = trim or tuple(int(c * 0.72) for c in color)
    for z in zs:
        zz = np.clip(z, -0.215, 0.020); o = np.array([X(zz), 0.036, zz]); r = np.array([ray(hull, o, np.array([np.sin(t), np.cos(t), 0])) for t in a]); r = np.where(np.isnan(r), 0.03, r); cap = 0.056 if z > -0.02 else np.interp(z, [-0.25, -0.17, -0.13, -0.02], [0.018, 0.028, 0.036, 0.060]); r = np.where(np.cos(a) > 0.05, np.minimum(r, cap / np.maximum(np.cos(a), 0.05)), r); r = np.where(np.abs(np.sin(a)) > 0.6, np.maximum(r, 0.0275 if z > -0.03 else 0.0), r); R.append(r + 0.0055)
    R = np.array(R)
    for _ in range(4):
        R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; Q = np.pad(R, ((1, 1), (0, 0)), "edge"); R = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    R = R * last(zs)[:, None]  # after the smoothing, which would open the ends again
    spring = lambda z: 0.016 * smooth(-0.17, -0.27, z) ** 1.5 + 0.004 * smooth(0.02, 0.07, z); P = np.array([[(X(z) + np.sin(t) * R[i, j], max(0.036 + np.cos(t) * R[i, j], 0.018) + spring(z), z) for j, t in enumerate(a)] for i, z in enumerate(zs)]); ends = [P[i].mean(0) + (P[i] - P[i].mean(0)) * 0.03 for i in (0, -1)]; upper = outward(grid(np.concatenate([ends[0][None], P, ends[1][None]]), close=True, mat=layer, slot=color, sharp=180), (0.2, 0.035, -0.1)); upper.fold = 0.35
    def weigh(c):
        w = np.zeros((len(c.v), len(B.NAMES))); toe = smooth(-0.128, -0.166, c.v[:, 2]); leg = smooth(0.085, 0.17, c.v[:, 1]) * (c.v[:, 2] > -0.09); w[:, B.INDEX["toeR"]] = toe; w[:, B.INDEX["calfR"]] = leg * (1 - toe); w[:, B.INDEX["footR"]] = (1 - toe) * (1 - leg); c.w = w; return c
    weigh(upper); s = Surface(upper.v, upper.f, upper.w); out = [upper]; high = 0.185 if boot else 0.108; t0 = (J["calfR"][1] - high) / (J["calfR"][1] - J["footR"][1])
    S = over_body(limb("calfR", "footR"), np.linspace(t0, 1.05, 9 if boot else 6), np.linspace(0, 360, 30, endpoint=False), ["calfR", "footR"], lambda t, _: 0.010 + 0.004 * smooth(t0 + 0.1, t0, t), 3, group="body"); shaft = thick(outward(grid(S, close=True, mat=layer if boot else "jersey", slot=color if boot else trim, sharp=180), S.mean((0, 1))), 0.004); out += [shaft, tube(S[0], 0.0055, 8, closed=True, mat=layer if boot else "jersey", slot=trim, sharp=180)]
    # The sole: outline of the upper, five rings from the tread to the welt.
    ring = []
    for q in np.linspace(0, 2 * np.pi, 60, endpoint=False):
        z = lerp(-0.270, 0.066, (1 + np.cos(q)) / 2); i = int(np.argmin(np.abs(zs - np.clip(z, -0.20, 0.018)))); half = P[i][:, 0]; x = (half.max() if np.sin(q) > 0 else half.min()) - X(zs[i]); ring.append((X(z) + x * last(z), z))
    ring = np.array(ring)
    for _ in range(3):
        ring = (np.roll(ring, 1, 0) + 2 * ring + np.roll(ring, -1, 0)) / 4
    c0 = ring.mean(0); d = ring - c0; d /= np.linalg.norm(d, axis=1, keepdims=True); tall = 0.034 if boot else 0.030; rise = np.array([spring(z) for z in ring[:, 1]]); heel = 0.006 * smooth(-0.06, 0.03, ring[:, 1]); lay = lambda off, y, up=1.0: np.column_stack([ring[:, 0] + d[:, 0] * off, y + rise * up + (heel if y > 0.012 else 0), ring[:, 1] + d[:, 1] * off])
    side = outward(grid([lay(0.0005, 0.007), lay(0.0045, 0.011), lay(0.0055, 0.018), lay(0.0040, tall - 0.004), lay(0.0015, tall), lay(-0.004, tall + 0.0006)], close=True, mat="rubber", slot=sole, sharp=60), (c0[0], 0.015, c0[1])); tread = outward(grid([lay(-0.016, 0.0015), lay(-0.009, 0.0008), lay(0.0, 0.0012), lay(0.0025, 0.004), lay(0.0005, 0.0075)], close=True, mat="rubber", slot=gum, sharp=60), (c0[0], 0.03, c0[1])); base_ = lay(-0.016, 0.0015); under = Chunk(np.vstack([base_, [[c0[0], 0.0015, c0[1]]]]), [[i, (i + 1) % 60, 60] for i in range(60)], np.vstack([base_[:, [0, 2]], [c0]]), mat="rubber", slot=gum, sharp=60); out += [side, tread, outward(under, (c0[0], 0.05, c0[1]))]
    # Lugs you see when the heel comes up.
    for z in np.arange(-0.235, 0.05, 0.022):
        i = int(np.argmin(np.abs(zs - z))); w_ = np.ptp(P[i][:, 0]) * 0.40; [out.append(box((w_ * 0.9, 0.006, 0.011), 0.001, mat="rubber", slot=tuple(int(c * 0.8) for c in gum)).move((X(z) + e * w_ * 0.5, 0.0005 + spring(z), z))) for e in (-1, 1)]
    top = lambda x, z: s.near((X(z) + x, 0.13, z))[0]
    # Overlays: toe cap, heel counter, eyestays either side of the laces.
    cap_ = [s.near((X(-0.2) + np.sin(q) * 0.055, 0.05 + 0.03 * np.cos(q), -0.196 + 0.012 * np.cos(q) ** 2))[0] for q in np.linspace(-1.75, 1.75, 18)]; out.append(s.band(cap_, 0.006, layer, trim, 0.0006, 0.0014)); out += [s.stitch([p + [0, 0, e] for p in cap_], lace, lift=0.0022) for e in (-0.0045, 0.0045)]
    for e in (-1, 1):
        stay = [top(e * lerp(0.021, 0.026, u), lerp(-0.150, -0.046, u)) for u in np.linspace(0, 1, 9)]; out.append(s.band(stay, 0.016, layer, trim, 0.0008, 0.0016)); out.append(s.band([s.near((X(z) + e * 0.06, y, z))[0] for z, y in ((0.03, 0.075), (0.0, 0.058), (-0.05, 0.047), (-0.10, 0.043), (-0.135, 0.040))], 0.011, layer, trim, 0.0006, 0.0012))
    tongue = np.array([[top(x, z) + [0, 0.003 + 0.010 * smooth(-0.07, -0.035, z), 0.004 * smooth(-0.06, -0.03, z)] for x in np.linspace(-0.017, 0.017, 6)] for z in np.linspace(-0.150, -0.030, 10)]); out.append(thick(outward(grid(tongue, mat="jersey" if not boot else layer, slot=trim, sharp=180), (0.2, 0.0, -0.1)), 0.004))
    n = 7 if boot else 6
    for i, z in enumerate(np.linspace(-0.146, -0.050, n)):
        a_, b_ = top(-0.024, z), top(0.024, z); z2 = z + 0.0155 if i < n - 1 else z; a2, b2 = top(-0.024, z2), top(0.024, z2); arch = lambda p, q, h: [p + (q - p) * t + [0, 0.0045 + h * np.sin(np.pi * t), 0] for t in np.linspace(0, 1, 7)]
        out.append(tube(arch(a_, b2, 0.0045), 0.0022, 6, squash=0.55, up=(0, 1, 0), mat="webbing", slot=lace, sharp=80)); out.append(tube(arch(b_, a2, 0.006), 0.0022, 6, squash=0.55, up=(0, 1, 0), mat="webbing", slot=lace, sharp=80))
        for p in (a_, b_):
            q, m = s.near(p); out.append(tube([q + frame(m) @ np.array([np.cos(t) * 0.0034, 0.0032, np.sin(t) * 0.0034]) for t in np.linspace(0, 2 * np.pi, 8, endpoint=False)], 0.0009, 5, closed=True, mat="metal", slot=(150, 146, 136)))
    knot = top(0, -0.044) + [0, 0.013, 0]
    for e in (-1, 1):
        loop = [knot, knot + [e * 0.012, 0.006, -0.004], knot + [e * 0.026, 0.002, -0.006], knot + [e * 0.030, -0.006, 0.0], knot + [e * 0.018, -0.004, 0.002], knot + [e * 0.002, 0, 0]]; out.append(tube(loop, 0.0021, 6, mat="webbing", slot=lace, sharp=80)); out.append(tube([knot, knot + [e * 0.010, -0.004, -0.010], knot + [e * 0.019, -0.013, -0.018], knot + [e * 0.022, -0.020, -0.028]], 0.0019, 6, mat="webbing", slot=lace, sharp=80))
    out.append(tube([knot + [-0.005, 0, 0], knot + [0.005, 0, 0]], 0.0042, 7, mat="webbing", slot=lace, sharp=80))
    for c in out:
        if c.w is None or c.w.shape[1] != len(B.NAMES):
            weigh(c)
        k.add("shoes", c)
        v = c.v * [-1, 1, 1]; w = c.w.copy(); [w.__setitem__((slice(None), B.INDEX[b + "L"]), c.w[:, B.INDEX[b + "R"]]) or w.__setitem__((slice(None), B.INDEX[b + "R"]), 0) for b in ("foot", "toe", "calf")]; m = Chunk(v, [q[::-1] for q in c.f], c.uv * [-1, 1], c.mat, c.slot, w=w, sharp=c.sharp, wear=c.wear.copy()); m.fold = getattr(c, "fold", 0.12); k.add("shoes", m)
    if getattr(k, "leg", None): shod(k, first, k.leg)


def under(k, tone):
    """The body beneath the clothes, drawn only inside a tear."""
    ids_ = [B.INDEX[b + S] for b in ("hand", "head", "toe", "foot") for S in "LR" if b + S in B.INDEX] + [B.INDEX["head"]]; v = B.REF; m = (B.WEIGHTS[:, ids_].sum(1) < 0.4) & (v[:, 1] < 1.45) & (v[:, 1] > 0.12); c = skin_mesh(v - normals(v, [[int(i) for i in q if i >= 0] for q in BF]) * 0.002, m[BF].all(1), tone); c.fold = 1.0; k.add("under", c)


def merge(chunks):
    v, f, w, n = [], [], [], 0
    for c in chunks:
        v.append(c.v); f += [[i + n for i in q] for q in c.f]; w.append(c.w); n += len(c.v)
    return np.concatenate(v), f, np.concatenate(w)


def tee(k, color, hem=0.96, hole=(0.077, 0.034, 0.0)):
    v, f, w = shell(0.004, 0.011, low=hem, neck=1.535, to=None, grow=0.05, sub=1, arms=0.4, hold=False); v, f, w = neck_hole(v, f, w, *hole, draw=False); s = Surface(v, f, w); s.hole = hole; k.add("body", cloth_chunk(v, f, w, "jersey", color)); return s


def neckband(k, s, color, r=0.0052, layer="rib"):
    """A rib band sewn along the very edge of a T-shirt's neck."""
    _, q = neck_ring(s, s.hole, 57); c = tube(q[:-1], r, 8, closed=True, sharp=180, mat=layer, slot=color); c.w = s.weights(c.v); k.add("body", c)


SILVER = (186, 184, 178)


def waistband(k, s, y, gap, color, layer, thread=None, width=0.04, thickness=0.0035):
    h = hoop(s, y, 60, gap); k.add("body", band_at(s, h, width, layer, color, gap is None, thickness))
    if thread:
        k.add("body", *[band_stitch(s, h + [0, d, 0], thread, thickness + 0.0012) for d in (-width * 0.42, width * 0.42)])


def cuffs(k, s, t, color, layer, thread=None, width=0.045, thickness=0.0035):
    for S in "LR":
        q = cuff_ring(s, S, t); ax = J["hand" + S] - J["forearm" + S]; k.add("body", band_at(s, q, width, layer, color, True, thickness, axis=ax))
        if thread:
            k.add("body", *[band_stitch(s, q + unit(ax) * e, thread, thickness + 0.0016, True, ax) for e in (-width * 0.42, width * 0.42)])


def denim_jacket(k, color=(51, 61, 74), under=None):
    """A washed trucker jacket worn open over a T-shirt."""
    thread = tuple(int(c * 1.65 + 8) for c in color); trunk = lambda w: w[:, ARM_W].sum(1) < 0.3
    loose = lambda p, w: np.where(trunk(w), 0.017 + 0.005 * smooth(1.2, 1.02, p[:, 1]), 0.011); high = lambda p, w: np.where(trunk(w), 0.036 + 0.010 * smooth(1.25, 1.02, p[:, 1]), 0.027)
    v, f, w = shell(loose, high, low=0.955, neck=1.535, to=0.97, grow=0.10, stiff=8, bend=0.7, mass=0.4); w = soft_armpit(v, f, w); hole = (0.084, 0.046, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, 0.955, 0.06, 0.002, arms=0.95)
    v, f, w = open_front(v, f, w, 0.050, 0.05, 0.96); s = Surface(v, f, w); shell_ = faded(lip(cloth_chunk(v, f, w, "denim", color), 0.004), 0.35); k.add("body", shell_); dark = tuple(int(c * 0.95) for c in color); edge_x = lambda y: 0.060 + 0.05 * (y - 0.96)
    k.add("body", turn_down_collar(s, hole, 0.030, 0.056, dark, "denim", 0.024)); waistband(k, s, 0.977, 0.050, dark, "denim", thread); cuffs(k, s, 0.935, dark, "denim", thread)
    for S in (-1, 1):
        edge = [s.drop(S * edge_x(y), y) for y in np.linspace(0.998, 1.44, 16)]; k.add("body", s.band(edge, 0.028, "denim", color, 0.001, 0.003)); k.add("body", *[s.stitch([p + [S * d, 0, 0] for p in edge], thread, lift=0.0048) for d in (-0.011, 0.011)])
        for y in (1.03, 1.11, 1.19, 1.27, 1.35, 1.425):
            k.add("body", s.button(s.drop(S * edge_x(y), y), SILVER, h=0.0065))
        for x0, x1 in ((0.10, 0.108), (0.145, 0.118)):
            line = [s.drop(S * (x0 + (x1 - x0) * t), 1.0 + 0.23 * t) for t in np.linspace(0, 1, 14)]; k.add("body", *felled(s, line, "denim", color, thread, 0.009))
        c = s.drop(S * 0.118, 1.268); k.add("body", s.patch(c, (0.056, 0.030), "denim", color, thickness=0.0055, point=0.014, n=(9, 7), puff=0.002)); k.add("body", s.button(c + [0, -0.024, 0], SILVER, 0.008, h=0.009))
        k.add("body", s.stitch([s.drop(S * x, y) for x, y in ((0.066, 1.300), (0.12, 1.301), (0.172, 1.304))], thread)); line = [s.drop(S * x, y, False) for x, y in ((0.052, 1.0), (0.062, 1.1), (0.076, 1.2), (0.088, 1.305))]; k.add("body", *felled(s, line, "denim", color, thread), armhole(s, S, thread))
    yoke = [s.drop(x, 1.315 + 0.01 * abs(x) / 0.17, False) for x in np.linspace(-0.165, 0.165, 24)]; k.add("body", *felled(s, yoke, "denim", color, thread)); return s


def hoodie(k, color=(104, 104, 101), hem=0.94):
    """Seen at the front, the neck and the wrists of a jacket, with the hood lying over its collar."""
    v, f, w = shell(0.010, 0.020, low=hem, neck=1.49, to=0.99, grow=0.06, stiff=6, hold=False); v = gather(v, w, hem, 0.05, 0.0, arms=0.97); s = Surface(v, f, w); body = cloth_chunk(v, f, w, "jersey", color); k.add("body", body); waistband(k, s, hem + 0.022, None, color, "rib", width=0.05); cuffs(k, s, 0.965, color, "rib", width=0.05); return s, body


def hood_down(k, over, color, layer="jersey"):
    """A hood pushed back: two rolls of cloth from the throat round the neck, hanging in a pocket between the shoulder blades."""
    a = np.radians(np.linspace(24, 336, 53)); rows = []
    for t in a:
        back = max(0, -np.cos(t)); side = abs(np.sin(t)); c = np.array([np.sin(t) * 0.088, 1.478 + 0.026 * back + 0.014 * side - 0.03 * max(0, np.cos(t)), -0.020 - np.cos(t) * (0.082 + 0.012 * back)]); out = unit(np.array([np.sin(t), 0, -np.cos(t)])); prof = []
        reach = 0.034 + 0.046 * back ** 1.3 + 0.030 * side; hang = 0.018 + 0.150 * back ** 2.2 + 0.034 * side; rise = 0.030 + 0.016 * back
        for u, (x, y) in enumerate(((0.10, -0.6), (0.12, 0.2), (0.22, 0.85), (0.48, 1.0), (0.78, 0.72), (1.0, 0.1), (1.06, -0.45), (0.92, -0.85), (0.5, -1.0))):
            p = c + out * (x * reach) + np.array([0, y * rise if y > 0 else y * hang, 0]); q, n = over.near(p); d = (p - q) @ n
            if u > 2 and d < 0.014:
                p = q + n * (0.014 if u < 8 else 0.006)
            p = p + out * 0.0022 * np.sin(t * 9 + u) * back; prof.append(p)
        rows.append(prof)
    P = np.transpose(np.array(rows), (1, 0, 2)); P = np.stack([np.stack([np.interp(np.linspace(0, 8, 23), np.arange(9), P[:, j, x]) for j in range(P.shape[1])], 1) for x in range(3)], 2); P = LAY(P, tree_of(over), 0.007, smooth(1, 4, np.arange(23)), 8)
    # The two ends at the throat are sewn shut. Open, they showed the dark inside of the roll beside his neck.
    for j, e in ((0, 0.12), (1, 0.62), (2, 0.90)):
        for i in (j, P.shape[1] - 1 - j):
            mid = P[4:19, i].mean(0); P[:, i] = mid + (P[:, i] - mid) * e
    c = outward(grid(P, mat=layer, slot=color, sharp=180), (0, 1.40, -0.02)); c.fold = 0.7; w = np.zeros((len(c.v), len(B.NAMES))); base = nearest_weights(c.v, only=["neck", "chest", "clavL", "clavR"]); w[:, : base.shape[1]] = base; h = smooth(0.03, 0.10, c.v[:, 2])[:, None] * 0.7; one = np.zeros(len(B.NAMES)); one[B.INDEX["hood"]] = 1; c.w = w * (1 - h) + one * h; k.hood = c; c.rows = P.shape[:2]; k.add("body", c)
    for S in (-1, 1):
        p = [over.near((S * 0.032, 1.445, -0.13))[0] + [0, 0.012, -0.006]]; [p.append(over.near(p[0] + [S * 0.004 * i, -0.022 * i, -0.02])[0] + [0, 0, -0.008]) for i in range(1, 7)]; t = tube(p, 0.0028, 6, mat="webbing", slot=(206, 202, 192)); t.w = over.weights(t.v); k.add("body", t)


def tuck(c, s):
    """The rim of a hood that lies back is a fold: its underside rests on the coat, its top on the underside. Laid close by the straps of the pack both came to the same height, and the underside
    stood through the top in dark notches at the tips of the shoulders. There the two also go with the coat, not with the neck, or they part again when an arm moves."""
    line, out = np.concatenate([q for q, _ in STRAPS]), np.concatenate([o for _, o in STRAPS]); m, n = c.rows; assert len(c.v) == m * n
    # The first rows are the wall inside the neck opening. No coat lies beneath them: measured against it they flew apart in splinters. They follow the top of the fold.
    top = 8; c.w = c.w.copy(); before = c.v.copy(); own = s.weights(c.v); free = 1 - np.clip(c.w[:, B.INDEX["hood"]] / 0.7, 0, 1); goes = np.zeros(m * n)
    for i in range(top * n, m * n):
        p, q = s.near(c.v[i]); d = float((c.v[i] - p) @ q); row = i // n; j = int(np.linalg.norm(line - c.v[i], axis=1).argmin()); up = float((c.v[i] - line[j]) @ out[j]); under = smooth(0.046, 0.030, np.linalg.norm(c.v[i] - line[j] - out[j] * up)) if up > -0.03 else 0.0
        # Beneath a strap the hood stays as flat as press() laid it. The strap is pulled tight and cuts the corner of the shoulder, so the hood must also stay below the strap's own line, whose top is 23 mm up.
        low = lerp(lerp(0.0150, 0.0085, under), 0.0030, smooth(18, 20.5, row))
        if row >= 19:
            c.v[i] = c.v[i] - q * max(0.0, d - lerp(d, low, smooth(0.045, 0.020, d)))
        elif under > 0 and d > low:
            c.v[i] = c.v[i] - q * (d - low) * under; d -= (d - low) * under; c.v[i] = c.v[i] - out[j] * max(0.0, min(d - 0.004, float((c.v[i] - line[j]) @ out[j]) - 0.015)) * under; d = float((c.v[i] - p) @ q); low = min(low, max(d, 0.003))
        if d < low:
            c.v[i] = c.v[i] + q * (low - d)
        goes[i] = smooth(0.034, 0.014, d) * free[i]
    # What was moved is spread softly along the hood, or neighbours part.
    D = (c.v - before).reshape(m, n, 3); D[:top] = D[top]
    for _ in range(3):
        E = np.pad(D, ((1, 1), (1, 1), (0, 0)), mode="edge"); D = (E[1:-1, 1:-1] * 2 + E[:-2, 1:-1] + E[2:, 1:-1] + E[1:-1, :-2] + E[1:-1, 2:]) / 6
    c.v = before + D.reshape(-1, 3)
    for i in range(top * n, m * n):
        p, q = s.near(c.v[i]); d = float((c.v[i] - p) @ q); least = 0.003 if i // n >= 19 else 0.007
        if -0.03 < d < least:
            c.v[i] = c.v[i] + q * (least - d)
    for i in range(m * n):
        k = i if i >= top * n else top * n + i % n; t = goes[k]; c.w[i] *= 1 - t; c.w[i, : own.shape[1]] += own[k] * t


def work_jacket(k, color=(100, 82, 62)):
    """Duck canvas, blanket-lined, worn open."""
    thread = tuple(min(255, int(c * 1.22)) for c in color); trunk = lambda w: w[:, ARM_W].sum(1) < 0.3; lo = lambda p, w: np.where(trunk(w), 0.027 + 0.007 * smooth(1.2, 1.0, p[:, 1]), 0.019); hi = lambda p, w: np.where(trunk(w), 0.050 + 0.014 * smooth(1.2, 1.0, p[:, 1]), 0.036)
    v, f, w = shell(lo, hi, low=0.875, neck=1.535, to=0.95, grow=0.085, stiff=14, bend=1.6, mass=0.5); w = soft_armpit(v, f, w); hole = (0.088, 0.046, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, 0.875, 0.03, 0.008, arms=0.93); v, f, w = open_front(v, f, w, 0.058, 0.03, 0.9); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, "canvas", color), 0.006); c.fold = 0.8; k.add("body", c); dark = tuple(int(c * 0.96) for c in color)
    cuffs(k, s, 0.915, dark, "canvas", thread, 0.04, 0.003); h = hoop(s, 0.888, 60, 0.058); k.add("body", band_stitch(s, h, thread), band_stitch(s, h + [0, 0.012, 0], thread))
    for S in (-1, 1):
        x = lambda y: 0.070 + 0.03 * (y - 0.9); edge = [s.drop(S * x(y), y) for y in np.linspace(0.885, 1.44, 18)]; k.add("body", s.band(edge, 0.032, "canvas", dark, 0.001, 0.003)); k.add("body", *[s.stitch([p + [S * d, 0, 0] for p in edge], thread, lift=0.0048) for d in (-0.013, 0.013)])
        for y in np.linspace(0.93, 1.42, 7):
            k.add("body", s.button(s.drop(S * x(y), y), (150, 128, 88), 0.0085, h=0.006))
        c = s.drop(S * 0.135, 0.985); k.add("body", s.patch(c, (0.068, 0.078), "canvas", color, thickness=0.004, n=(9, 9), puff=0.006)); o = [(-0.063, 0.072), (-0.063, -0.070), (0.063, -0.070), (0.063, 0.072), (-0.063, 0.072)]; k.add("body", s.stitch([s.near(c + [a, b, 0])[0] for a, b in o], thread, lift=0.007)); c = s.drop(S * 0.118, 1.29); k.add("body", s.patch(c, (0.056, 0.060), "canvas", color, thickness=0.0035, n=(8, 8), point=0.008)); k.add("body", s.patch(c + [0, 0.05, 0], (0.060, 0.020), "canvas", dark, thickness=0.0065, n=(8, 5), point=0.008), s.button(c + [0, 0.037, 0], (150, 128, 88), 0.007, h=0.010)); k.add("body", armhole(s, S, thread))
    yoke = [s.drop(x, 1.33 - 0.012 * abs(x) / 0.17, False) for x in np.linspace(-0.175, 0.175, 24)]; k.add("body", s.stitch(yoke, thread), s.stitch([p + [0, 0.007, 0] for p in yoke], thread)); mid = [s.drop(0, y, False) for y in np.linspace(0.89, 1.32, 16)]; k.add("body", s.stitch(mid, thread)); return s


def flannel(k, color=(92, 42, 38)):
    v, f, w = shell(0.008, 0.021, low=0.90, neck=1.535, to=0.965, grow=0.10, stiff=5); w = soft_armpit(v, f, w); hole = (0.076, 0.034, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, 0.90, 0.02, 0.006, arms=0.945); s = Surface(v, f, w); body = lip(cloth_chunk(v, f, w, "flannel", color), 0.003); body.fold = 0.9; k.add("body", body); cuffs(k, s, 0.935, tuple(int(c * 0.94) for c in color), "flannel", width=0.055, thickness=0.003)
    collar = turn_down_collar(s, hole, 0.026, 0.038, color, "flannel", 0.022); k.add("body", collar); edge = [s.drop(0.0, y) for y in np.linspace(0.905, 1.455, 18)]; k.add("body", s.band(edge, 0.03, "flannel", color, 0.001, 0.0025)); [k.add("body", s.button(s.drop(0, y), (232, 226, 212), 0.0055, "plastic", h=0.0055)) for y in np.linspace(0.96, 1.42, 6)]; return s, body


def puffer(k, color=(39, 50, 46), lining=(20, 24, 24)):
    """A down vest: horizontal baffles that swell between their seams."""
    chan = 0.072; wave = lambda y: np.sqrt(np.clip(np.sin(np.pi * ((y - 0.90) % chan) / chan), 0, 1)); v, f, w = shell(0.030, 0.036, low=0.905, neck=1.535, to=None, grow=0.02, sub=2, ease=10, arms=0.85, hold=False); v, f, w = armholes(v, f, w); hole = (0.110, 0.050, -0.010); v, f, w = neck_hole(v, f, w, *hole, draw=False); n = unit(relax(normals(v, f), f, 4, 0.5)); arm = w[:, ARM_W].sum(1); y = v[:, 1] + 0.004 * np.sin(v[:, 0] * 30); edge = smooth(0.46, 0.3, arm) * smooth(0.0, 0.055, np.hypot(v[:, 0], v[:, 2] + 0.03) - 0.112 + (v[:, 1] < 1.38)); a = np.arctan2(v[:, 0], -v[:, 2])
    pucker = 0.0035 * np.sin(a * 46 + 3 * np.sin(y * 70)) * (1 - wave(y)) + 0.0022 * np.sin(a * 23 + y * 40); v = v + n * ((0.021 * wave(y) + pucker) * edge)[:, None]; v, f, w = open_front(v, f, w, 0.034, 0.06, 0.92); s = Surface(v, f, w); c = lip(cloth_chunk(v, f, w, "nylon", color), 0.012); c.fold = 0.55; c.wear[:] = 0; k.add("body", c)
    c = stand_collar(s, hole, 0.050, color, "nylon", lining, 0.010, 0.009); k.add("body", c)
    for S in (-1, 1):
        e = [s.drop(S * (0.045 + 0.06 * (y - 0.92)), y) for y in np.linspace(0.925, 1.46, 20)]; k.add("body", s.band(e, 0.012, "metal", (120, 118, 112), 0.002, 0.003)); k.add("body", s.band([s.drop(S * 0.17, 1.00), s.drop(S * 0.125, 1.12)], 0.010, "rubber", lining, 0.004, 0.002))
    k.add("body", s.patch(s.drop(0.105, 1.335), (0.026, 0.011), "print", (255, 255, 255), thickness=0.004, n=(6, 4), uv=(0.0, 0.86, 0.25, 0.76))); return s


def windbreaker(k, color=(74, 32, 39), stripe=(188, 182, 166)):
    """A nylon team jacket, zipped up."""
    trunk = lambda w: w[:, ARM_W].sum(1) < 0.3; v, f, w = shell(lambda p, w: 0.015 + 0.010 * smooth(1.25, 1.05, p[:, 1]) * trunk(w), lambda p, w: np.where(trunk(w), 0.046 + 0.016 * smooth(1.25, 1.05, p[:, 1]), 0.034), low=0.935, neck=1.535, to=0.97, grow=0.15, stiff=4, bend=0.12, mass=0.12, frames=26); w = soft_armpit(v, f, w); hole = (0.080, 0.030, 0.0); v, f, w = neck_hole(v, f, w, *hole); v = gather(v, w, 0.935, 0.06, -0.013, arms=0.945); s = Surface(v, f, w); line = lambda p: p[:, 1] - 0.10 * np.abs(p[:, 0]) - 1.352
    for part_, tint in ((cut(v, f, w, line), stripe), (cut(v, f, w, lambda p: -line(p)), color)):
        k.add("body", cloth_chunk(*part_, "nylon", tint))
    waistband(k, s, 0.957, None, tuple(int(c * 0.8) for c in color), "rib", width=0.048); cuffs(k, s, 0.935, tuple(int(c * 0.8) for c in color), "rib", width=0.05); [k.add("body", *[band_at(s, cuff_ring(s, S, t), 0.007, "rib", stripe, True, 0.0042, axis=J["hand" + S] - J["forearm" + S]) for t in (0.925, 0.945)]) for S in "LR"]
    zipped(k, s, [s.drop(0, y) for y in np.linspace(0.945, 1.448, 40)]); k.add("body", stand_collar(s, hole, 0.052, stripe, "nylon", tuple(int(c * 0.8) for c in color)))
    k.add("body", s.patch(s.drop(0.0, 1.21, False), (0.135, 0.058), "print", (255, 255, 255), thickness=0.0012, corner=0.02, n=(16, 9), uv=(0.0, 0.40, 1.0, 0.0), lift=0.004)); k.add("body", s.patch(s.drop(-0.105, 1.27), (0.045, 0.021), "print", (255, 255, 255), thickness=0.0012, corner=0.02, n=(9, 6), uv=(0.0, 0.74, 0.5, 0.42), lift=0.004))
    for S in (-1, 1):
        k.add("body", s.band([s.drop(S * 0.155, 1.0), s.drop(S * 0.120, 1.13)], 0.008, "metal", (130, 128, 122), 0.001, 0.002))
    return s


def zipped(k, s, points, tape=(40, 38, 40), metal=(168, 164, 152)):
    """A real zip: two tapes, teeth every four millimetres and a slider."""
    k.add("body", s.band(points, 0.022, "webbing", tape, 0.001, 0.0016)); q, n = s.path(points, 0.0036, 0.0042); d = unit(np.gradient(q, axis=0)); side = unit(np.cross(n, d)); v, f, uv = [], [], []
    for i in range(len(q)):
        S = 1 if i % 2 else -1; a, b, u = side[i] * 0.0032, d[i] * 0.0013, n[i] * 0.0012; c = q[i] + side[i] * S * 0.0012; j = len(v); v += [c - a - b, c + a - b, c + a + b, c - a + b, c - a * 0.8 - b * 0.5 + u, c + a * 0.8 - b * 0.5 + u, c + a * 0.8 + b * 0.5 + u, c - a * 0.8 + b * 0.5 + u]; uv += [(0, 0)] * 8; f += [[j + 4, j + 5, j + 6, j + 7], [j, j + 1, j + 5, j + 4], [j + 1, j + 2, j + 6, j + 5], [j + 2, j + 3, j + 7, j + 6], [j + 3, j, j + 4, j + 7]]
    t = Chunk(v, f, uv, mat="metal", slot=metal, sharp=40); t.w = s.weights(t.v); k.add("body", t); p, m = q[int(len(q) * 0.93)], n[int(len(q) * 0.93)]
    b = box((0.011, 0.015, 0.006), 0.002, mat="metal", slot=metal).move(rot=frame((0, 1, 0), m)).move(p + m * 0.003); b.w = np.repeat(s.weights([p]), len(b.v), 0); pull = box((0.006, 0.026, 0.002), 0.0008, mat="metal", slot=metal).move(rot=frame((0, 1, 0), m)).move(p + m * 0.007 - [0, 0.018, 0]); pull.w = np.repeat(s.weights([p]), len(pull.v), 0); k.add("body", b, pull)


def _w(c, bones):
    c.w = nearest_weights(c.v, only=bones); return c


def swing(k, start, top, amount):
    """Hands the lower edge of a jacket, with everything sewn on it, to the four bones that sway."""
    for g, c in k.items[start:]:
        if c.w is None or c.w.shape[1] != 40 or c.mat in ("skin", "hair", "eye"):
            continue
        t = smooth(top, top - 0.13, c.v[:, 1]) * amount * (np.abs(c.v[:, 0]) < 0.24); a = np.arctan2(c.v[:, 0], -(c.v[:, 2] + 0.01)); part = np.stack([np.clip(np.cos(a), 0, 1) ** 2, np.clip(-np.cos(a), 0, 1) ** 2, np.clip(-np.sin(a), 0, 1) ** 2, np.clip(np.sin(a), 0, 1) ** 2], 1); part /= part.sum(1, keepdims=True); c.w = c.w * (1 - t)[:, None]
        for b, i in (("skirtF", 0), ("skirtB", 1), ("skirtL", 2), ("skirtR", 3)):
            c.w[:, INDEX[b]] += t * part[:, i]


# ---------------------------------------------------------------- hunting gear, added as the campaign goes on

def press(c, q, n, s, wide=0.030, low=0.007, high=0.015):
    """A hood lies under the straps of the pack: beneath them it is flat, close over the coat, and goes with the coat. Unpressed it came through them in rags; pressed flat
    against the strap's own line, or left to the chest while the coat went with the shoulder, the coat came through the hood as soon as the pack was off."""
    if c is None:
        return
    d = np.linalg.norm(c.v[:, None] - q[None], axis=2); i = d.argmin(1); up = ((c.v - q[i]) * n[i]).sum(1); aside = np.linalg.norm(c.v - q[i] - up[:, None] * n[i], axis=1); k = smooth(wide + 0.050, wide, aside) * (up > -0.02)
    for j in np.nonzero(k > 0)[0]:
        p, m = s.near(c.v[j]); d = float((c.v[j] - p) @ m)
        if d > -0.006:
            c.v[j] = lerp(c.v[j], p + m * (low + (high - low) * (1 - np.exp(-max(d - low, 0) / 0.012))), k[j])
    on = k > 0; own = s.weights(c.v[on]); c.w = c.w.copy(); c.w[on, : own.shape[1]] = c.w[on, : own.shape[1]] * (1 - k[on, None]) + own * k[on, None]; c.w[np.ix_(on, range(own.shape[1], c.w.shape[1]))] *= 1 - k[on, None]


def backpack(k, s, color, trim=None, layer="nylon"):
    trim = trim or tuple(int(c * 0.62) for c in color); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); sup = lambda t, e: np.sign(t) * np.abs(t) ** e; rows = []; y0, y1 = 1.03, 1.475; face = max(s.drop(x, y, False)[2] for x in (-0.06, 0, 0.06) for y in (1.1, 1.2, 1.3, 1.4)) + 0.004; tilt = -0.03
    keys = np.array([(0.0, 0.02), (0.0, 0.55), (0.006, 0.78), (0.022, 0.92), (0.055, 0.99), (0.11, 1.02), (0.17, 1.03), (0.23, 1.02), (0.29, 0.995), (0.345, 0.95), (0.39, 0.88), (0.42, 0.79), (0.44, 0.66), (0.452, 0.45), (0.456, 0.22), (0.457, 0.02)]); prof = [(h, q) for h, q in keys]
    # A sack with ten kilos in it: full below, slack above. Cloth is drawn from where the straps are sewn on and lies in rolls over what presses down.
    at_ = np.linspace(0, len(prof) - 1, 46); prof = [(np.interp(i, range(len(prof)), [h for h, _ in prof]), np.interp(i, range(len(prof)), [q for _, q in prof])) for i in at_]; crest = lambda x: 2 * (0.5 + 0.5 * np.sin(x)) ** 2 - 0.75

    def sag(x, h):
        n_ = 0.5 * np.sin(31 * x + 17 * h + 0.6) + 0.5 * np.sin(-19 * x + 41 * h + 2.0); return crest(58 * h + 30 * np.abs(x) + 2.6 * n_) * smooth(0.16, 0.21, h) * smooth(0.45, 0.39, h)

    def slack(t, h):
        x = np.sin(t) * 0.142; n_ = 0.5 * np.sin(31 * x + 17 * h + 0.6) + 0.5 * np.sin(-19 * x + 41 * h + 2.0); out = smooth(0.35, -0.35, np.cos(t)); r_ = 0.0054 * crest(h * 118 + 1.9 * n_ + 14 * x) * smooth(0.27, 0.12, h) * smooth(0.05, 0.10, h) - 0.011 * np.exp(-((h - 0.375) / 0.045) ** 2 - (x / 0.085) ** 2)
        for S in (-1, 1):
            u, v = (S * 0.105 - x) * S, 0.435 - h; r_ = r_ + 0.0078 * crest(np.arctan2(u, v) * 10 + 1.4 * n_) * np.exp(-((np.hypot(u, v) - 0.105) / 0.062) ** 2)
        # Where the lens looks all day, between the pocket and the top: slack cloth that sags from strap to strap in rolls.
        r_ = r_ + 0.0062 * sag(x, h)
        return r_ * out
    a = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    for h, q in prof:
        d = np.interp(h, [0, 0.1, 0.3, 0.455], [0.142, 0.170, 0.134, 0.080]); rows.append([[sup(np.sin(t), 0.6) * (0.142 * q + 0.5 * slack(t, h) * abs(np.sin(t))), y0 + h, face + (y0 + h - 1.25) * tilt + d * 0.5 - sup(np.cos(t), 0.6) * d * 0.5 * q + slack(t, h) * q + 0.0018 * np.sin(t * 7 + h * 60) * smooth(0.3, -0.3, -np.cos(t))] for t in a])
    bag = outward(grid(rows, close=True, mat="canvas" if layer == "nylon" else layer, slot=color, sharp=180), (0, 1.25, face + 0.07)); bag.fold = 0.7; parts = [bag]
    # A month outdoors: earth from below, pale where it rubs, and the base is leather with a seam above it.
    y = bag.v[:, 1] - y0; spot = 0.5 + 0.25 * np.sin(bag.v[:, 0] * 47 + y * 21) + 0.25 * np.sin(bag.v[:, 0] * -29 + y * 63 + 1); soil = np.clip(smooth(0.24, 0.05, y) * (0.35 + 0.65 * spot), 0, 1)[:, None]; bag.colors = np.repeat(np.array(color, float)[None], len(bag.v), 0) * (0.88 + 0.16 * spot[:, None] + 0.20 * (np.clip(sag(bag.v[:, 0], y), -0.75, 1.25) * (bag.v[:, 2] > face + 0.05))[:, None]) * (1 - 0.45 * soil) + np.array([58.0, 47, 34]) * 0.45 * soil
    base_ = [[[p[0] * 1.012, p[1], p[2] + (0.0022 if p[2] > face + 0.07 else 0)] for p in r] for r, (h, _) in zip(rows, prof) if 0.004 < h < 0.082]; base_ = outward(grid(base_, close=True, mat="leather", slot=(56, 44, 35), sharp=180), (0, 1.07, face + 0.07)); base_.fold = 0.3; parts.append(base_); sf = Surface(bag.v, bag.f, np.zeros((len(bag.v), len(B.NAMES))) + 0.02)
    back = lambda x, y: np.array(sf.tree.ray_cast(Vector((x, y, 0.8)), Vector((0, 0, -1)))[0] or (x, y, face + 0.13)); parts += sf.pouch(back(0, 1.135) - [0, 0, 0.004], (0.215, 0.165, 0.042), layer, tuple(int(c * 0.94) for c in color), flap=False, bulge=0.2, slack=lambda x, y_: 0.0046 * crest(y_ * 92 + 24 * np.abs(x) + 1.7 * np.sin(33 * x + 1)))
    arch = [back(0.092 * np.sin(t), 1.30 + 0.135 * np.cos(t) * (1 if np.cos(t) > 0 else 0.35)) for t in np.linspace(-2.0, 2.0, 26)]; parts.append(sf.band(arch, 0.012, "webbing", trim, 0.001, 0.002)); parts.append(sf.band([back(0, 1.06), back(0, 1.02 + 0.01)], 0.03, "webbing", trim, 0.002, 0.002))
    # Two zips, piping along the edge of the front, and pockets of mesh on the sides.
    zipk = Kit(); zipped(zipk, sf, [back(0.084 * np.sin(t), 1.315 + 0.105 * np.cos(t) * (1 if np.cos(t) > 0 else 0.3)) for t in np.linspace(-1.9, 1.9, 40)], trim); zipped(zipk, sf, [back(x, 1.214) for x in np.linspace(-0.080, 0.080, 14)], trim); parts += [c for _, c in zipk.items]
    for S in (-1, 1):
        parts.append(sf.band([back(S * 0.111, y) for y in np.linspace(1.42, 1.10, 12)], 0.024, "webbing", trim, 0.0015, 0.0018)); e = back(S * 0.111, 1.255); parts.append(box((0.034, 0.026, 0.010), 0.003, mat="plastic", slot=(24, 24, 24)).move(e + [0, 0, 0.007]))
    bed = np.array([[0.115 * np.cos(t), 1.03 - 0.055 + 0.055 * np.sin(t), face + 0.066] for t in np.linspace(0, 2 * np.pi, 5)]); g_ = np.random.default_rng(3); xs = np.concatenate([[-0.170, -0.169, -0.164, -0.155], np.linspace(-0.14, 0.14, 15), [0.155, 0.164, 0.169, 0.170]]); rad = np.concatenate([[0.004, 0.030, 0.044, 0.050], 0.0525 - 0.006 * np.exp(-((np.abs(np.linspace(-0.14, 0.14, 15)) - 0.10) / 0.014) ** 2), [0.050, 0.044, 0.030, 0.004]]); aa = np.linspace(0, 2 * np.pi, 40, endpoint=False); wob = 1 + 0.018 * np.sin(aa * 3 + 1) + 0.012 * np.sin(aa * 7); roll = outward(grid([[[x, 0.985 + np.cos(q) * r * m, face + 0.062 + np.sin(q) * r * m] for q, m in zip(aa, wob)] for x, r in zip(xs, rad)], close=True, mat="fleece", slot=(92, 84, 66), sharp=180), (0, 0.985, face + 0.062)); [parts.append(tube([(x, 0.985 + np.cos(q) * 0.050, face + 0.062 + np.sin(q) * 0.050) for q in np.linspace(0, 2 * np.pi, 28, endpoint=False)], 0.0085, 6, squash=0.25, up=(1, 0, 0), closed=True, mat="webbing", slot=trim)) for x in (-0.10, 0.10)]; [parts.append(tube([(e * 0.1705, 0.985 + np.cos(q) * 0.0045 * q, face + 0.062 + np.sin(q) * 0.0045 * q) for q in np.linspace(1, 9.5, 40)], 0.0012, 5, mat="stitch", slot=(58, 52, 40))) for e in (-1, 1)]; roll.fold = 0.8; parts.append(roll); del bed
    parts.append(tube([(-0.035, 1.47, face + 0.03), (-0.03, 1.505, face + 0.028), (0.03, 1.505, face + 0.028), (0.035, 1.47, face + 0.03)], 0.007, 6, squash=0.5, mat="webbing", slot=trim))
    for c in parts:
        c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX["pack"]] = 1
    k.add("pack", parts)
    for S in (-1, 1):
        path = [(S * 0.090, 1.41, face), (S * 0.118, 1.46, 0.06), (S * 0.130, 1.47, 0.0), (S * 0.132, 1.435, -0.08), (S * 0.132, 1.35, -0.14), (S * 0.138, 1.26, -0.15), (S * 0.165, 1.19, -0.09), (S * 0.178, 1.14, 0.0), (S * 0.15, 1.10, 0.09), (S * 0.11, 1.08, face)]
        STRAPS.append(s.taut(path[:6], 0.0, 0.010)); press(getattr(k, "hood", None), *STRAPS[-1], s); k.add("pack", s.band(path[:6], 0.052, layer, tuple(int(c * 0.85) for c in color), 0.013, 0.010), s.band(path[5:], 0.024, "canvas", trim, 0.001, 0.0025)); p, n = s.near(path[5]); b_ = box((0.03, 0.036, 0.008), 0.003, mat="plastic", slot=(24, 24, 24)).move(rot=frame((0, 1, 0), n)).move(p + n * 0.010); b_.w = np.repeat(s.weights([p]), len(b_.v), 0); k.add("pack", b_)


def strap_ends(k, s, trim=(52, 52, 46)):
    """The loose tails of the shoulder straps."""
    for S in (-1, 1):
        p, n = s.near((S * 0.135, 1.235, -0.15)); q = [p + n * (0.012 + 0.006 * np.sin(i * 0.9)) + [S * 0.004 * i, -0.021 * i, 0] for i in range(6)]; r = np.array([[x + [-0.009, 0, 0], x + [0.009, 0, 0]] for x in q]); c = thick(outward(grid(r, mat="webbing", slot=trim, sharp=50), p - n), 0.0016); c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX["tail"]] = 1; c.still = True; k.add("pack", c)


def holster(k, s, leather=(70, 46, 30)):
    """On the right hip, with the grip of the sidearm showing."""
    p, n = s.near((0.21, 0.955, 0.01)); d = unit(np.array([0, -1, -0.12])); out = [tube([p + n * 0.022 - d * 0.02, p + n * 0.024 + d * 0.05, p + n * 0.024 + d * 0.15], [0.030, 0.028, 0.018], 14, squash=0.62, up=(1, 0, 0), mat="leather", slot=leather, sharp=60), tube([p + n * 0.024 - d * 0.015 + [0, 0, 0.012], p + n * 0.026 - d * 0.055 + [0, 0, 0.030], p + n * 0.026 - d * 0.085 + [0, 0, 0.040]], [0.014, 0.015, 0.016], 10, squash=0.7, up=(1, 0, 0), mat="plastic", slot=(28, 28, 28), sharp=60), tube([p + n * 0.044 - d * 0.03 + [0, 0, -0.012], p + n * 0.046 + d * 0.0 + [0, 0, 0.004]], 0.010, 8, squash=0.3, up=(1, 0, 0), mat="leather", slot=leather)]
    for c in out:
        c.w = np.zeros((len(c.v), len(B.NAMES))); c.w[:, B.INDEX["holster"]] = 1
    k.add("holster", out)


def chest_rig(k, s, color=(94, 88, 62), trim=(66, 62, 46)):
    """A turkey hunter's chest rig: shell pouches, a radio, blaze-orange tape."""
    at = lambda x, y: s.drop(x, y); k.add("rig", s.band([at(x, 1.175) for x in np.linspace(-0.165, 0.165, 16)], 0.115, "nylon", color, 0.002, 0.007))
    for i, x in enumerate((-0.115, -0.038, 0.038, 0.115)):
        k.add("rig", s.pouch(at(x, 1.170), (0.068, 0.118, 0.034), "nylon", color if i % 3 else tuple(int(c * 1.08) for c in color)))
    for S in (-1, 1):
        k.add("rig", s.band([(S * 0.11, 1.23, -0.17), (S * 0.108, 1.36, -0.16), (S * 0.128, 1.455, -0.06), (S * 0.125, 1.47, 0.02), (S * 0.08, 1.40, 0.12), (0, 1.33, 0.14)], 0.034, "webbing", trim, 0.002, 0.004)); k.add("rig", s.band([(S * 0.165, 1.175, -0.12), (S * 0.185, 1.17, -0.02), (S * 0.15, 1.17, 0.08), (0, 1.17, 0.13)], 0.03, "canvas", trim, 0.001, 0.003))
    k.add("rig", s.band([(-0.109, 1.345, -0.16), (-0.107, 1.375, -0.155)], 0.036, "nylon", (226, 92, 24), 0.007, 0.001))


def extras(k, s, shells=(176, 34, 28)):
    """What a month of it adds: a bandolier of shells, a radio, a knife on the strap."""
    path = [(-0.125, 1.462, 0.0), (-0.09, 1.40, -0.13), (-0.02, 1.30, -0.17), (0.07, 1.10, -0.16), (0.14, 1.02, -0.10), (0.16, 1.0, 0.02), (0.05, 1.15, 0.13), (-0.08, 1.38, 0.12), (-0.125, 1.462, 0.0)]; k.add("extras", s.band(path, 0.05, "leather", (74, 50, 32), 0.012, 0.004)); q, n = s.taut(path[:5], 0.024, 0.021); d = unit(np.gradient(q, axis=0))
    for i in range(1, len(q) - 1):
        u = unit(np.cross(n[i], d[i])); c = tube([q[i] - u * 0.026, q[i] + u * 0.016], 0.0088, 9, mat="plastic", slot=shells, sharp=50); b_ = tube([q[i] + u * 0.016, q[i] + u * 0.026], 0.0092, 9, mat="metal", slot=(196, 160, 90), sharp=50); w_ = np.repeat(s.weights([q[i]]), 1, 0); c.w = np.repeat(w_, len(c.v), 0); b_.w = np.repeat(w_, len(b_.v), 0); k.add("extras", c, b_)
    r = s.pouch(s.drop(-0.13, 1.37), (0.052, 0.10, 0.03), "nylon", (52, 50, 44), flap=False); k.add("extras", r); p, n = s.near(s.drop(-0.13, 1.37)); a = tube([p + n * 0.02 + [-0.015, 0.04, 0], p + n * 0.02 + [-0.02, 0.19, 0.01]], [0.0045, 0.0028], 7, mat="rubber", slot=(20, 20, 20)); a.w = np.repeat(s.weights([p]), len(a.v), 0); k.add("extras", a)


def aged(k):
    """Nobody's coat is one colour after a year outdoors: sweat and earth darken it towards the hem, the cuffs and the neck, rain and sun leave it uneven."""
    for _, c in k.items:
        if c.mat not in ("denim", "canvas", "nylon", "flannel") or c.v[:, 1].mean() < 0.95:
            continue
        v = c.v; x, y, z = v.T; low = 0.93 if c.mat != "canvas" else 0.875; arm = np.maximum(along(v, "L") * (x < 0), along(v, "R") * (x > 0)) * (np.abs(x) > 0.24)
        spot = 0.5 + 0.22 * np.sin(x * 23 + y * 31 + 1.3) + 0.16 * np.sin(x * -47 + z * 39 + y * 19) + 0.12 * np.sin(y * 83 + z * 57 + 2); dark = np.clip(0.26 * smooth(low + 0.13, low + 0.02, y) * (np.abs(x) < 0.24) * (0.5 + spot) + 0.24 * smooth(0.72, 0.93, arm) + 0.12 * smooth(1.44, 1.49, y), 0, 0.4)
        base = c.colors if getattr(c, "colors", None) is not None else np.repeat(np.array(c.slot, float)[None], len(v), 0); c.colors = np.clip(base * (0.90 + 0.20 * spot)[:, None] * (1 - dark)[:, None], 0, 255)


def gear(k, s, pack, **o):
    aged(k)
    backpack(k, s, pack, **o); strap_ends(k, s); holster(k, s); chest_rig(k, s); extras(k, s)


def band_stitch(s, pts, color, lift=0.0012, closed=False, axis=(0, 1, 0)):
    return s.band(pts, 0.0022, "stitch", color, line=even(pts, closed, lift, axis))


def armhole(s, S, thread):
    """The seam where a sleeve joins the body."""
    c = J["upperarmR"] * [S, 1, 1] + np.array([-S * 0.012, 0, 0]); d = unit(np.array([S * 1.0, -0.42, 0.0])); x = unit(np.cross(d, [0, 0, 1.0])); y = np.array([0, 0, 1.0]); out = []
    for a in np.linspace(-140, 140, 30):
        r = np.radians(a); e = -x * np.cos(r) * S + y * np.sin(r); e = e if (-x * S)[1] > 0 else x * np.cos(r) * S + y * np.sin(r); h = s.tree.ray_cast(Vector(c + e * 0.2), Vector(-e), 0.2)
        if h[0] is not None:
            out.append(np.array(h[0]))
    # Loose cloth under the arm can be hit twice. A seam does not jump.
    mid = len(out) // 2; lo = hi = mid
    while lo > 0 and np.linalg.norm(out[lo - 1] - out[lo]) < 0.032:
        lo -= 1
    while hi < len(out) - 1 and np.linalg.norm(out[hi + 1] - out[hi]) < 0.032:
        hi += 1
    return s.stitch(out[lo:hi + 1], thread)


# ---------------------------------------------------------------- the four

def load(who):
    import json
    p = B.REFS / who / "fit.json"; return json.load(open(p)) if p.exists() else {}


# Until there is a photo: plain South Asian faces that are nobody's, each with his own skin, build and hair. A fitted face replaces the shape.
NEUTRAL = {
    "aadin": dict(race=(1, 0.22, 0.24), age=0.5, weight=0.60, tone=(194, 184, 176), beard=0.85, face={"head-fat": 0.28, "head-round": 0.3, "chin-width": 0.22, "nose-width2": 0.25, "nose-scale-horiz": 0.18, "eye-scale": 0.12, "mouth-scale-horiz": 0.15, "mouth-lowerlip-volume": 0.25, "cheek-volume": 0.25}),
    "dhruv": dict(race=(1, 0.30, 0.10), age=0.5, weight=0.38, tone=(170, 160, 152), beard=0.35, face={"head-oval": 0.5, "chin-height": 0.12, "nose-scale-vert": 0.2, "nose-hump": 0.18, "nose-width1": -0.1, "cheek-bones": 0.3, "eye-scale": 0.18, "eyebrows-trans": 0.1, "mouth-upperlip-volume": 0.15}),
    "mohit": dict(race=(1, 0.42, 0.12), age=0.5, weight=0.50, tone=(146, 136, 128), beard=1.0, face={"head-rectangular": 0.35, "chin-bones": 0.3, "chin-prominent": 0.15, "nose-scale-depth": 0.15, "nose-width3": 0.2, "eye-scale": 0.08, "mouth-scale-vert": 0.12, "head-scale-vert": 0.1}),
}


def person(k, who, brow, hair, style, cover=None, color=(30, 26, 25), glove=None, iris=(58, 36, 22), count=950, bed=False):
    """Head, hands and hair. A fitted face from refs/faces/<who>/ wins over the neutral one."""
    cfg = {"beard": 0.6, **NEUTRAL.get(who, {}), "iris": iris, **load(who), "hat": cover is not None}; h = Head(cfg); tone = cfg.get("tone", (200, 190, 180)); eyes = h.eyes()
    if bed:
        k.add("body", h.skin(1.36, 0.17), eyes, h.teeth(), bare_arms(tone), bare_feet(tone))
    else:
        under(k, tone); k.add("body", h.skin(), eyes, h.teeth(), hands(tone=cfg.get("tone"), glove=glove))
    h.crown = None
    if cover:
        k.add("hat", cover(h))
    card = h.cards("eyebrows", brow, (0, 0.5, 0.5, 0.125), color); h.settle(card, 0.0007)
    k.add("face", card, h.cards("eyelashes", "eyelashes01", (0.5, 0.5, 0.5, 0.125), (52, 38, 31)), brows(h, card, tuple(int(c * 0.95) for c in color)))
    if who == "mohit":
        k.add("face", beard(h, tuple(int(c * 0.9) for c in color)))
    k.add("hair", cropped_hair(h, style, color, count, hat=cover is not None, bed=bed)); k.add("hairfar", h.cards("hair", hair, (0, 0.625, 1, 0.375), color, tuck=h.crown)); return h


# What no opening of a jacket ever shows: the sides of the trunk below the arms, and the back.
DEEP = lambda p: ((np.abs(p[:, 0]) > 0.115) | (p[:, 2] > 0.02)) & (p[:, 1] > 1.0) & (p[:, 1] < 1.415) & (np.abs(p[:, 0]) < 0.30)
SEEN = lambda p: (p[:, 2] < -0.02) & (np.abs(p[:, 0]) < 0.085)


def raghav(k):
    k.folds = dict(top=1.35, trunk=1.15, cuff=0.935, hem=0.985)
    h = person(k, "raghav", "eyebrow001", "short02", "crop", cap, color=(26, 21, 19)); k.add("body", glasses(h)); jeans(k, (101, 99, 83), (148, 143, 121), "canvas"); shoes(k, (54, 55, 60), (214, 208, 194), trim=(38, 40, 46)); s = tee(k, (24, 24, 26)); neckband(k, s, (22, 22, 24)); inner = k.items[-2][1]; n0 = len(k.items); j = denim_jacket(k); beneath(k, j, 0.957); swing(k, n0, 1.05, 0.25); covered(inner, j, 0.06, lambda p: (SEEN(p) & (p[:, 1] < 1.44)) | ((p[:, 1] > 1.40) & (np.abs(p[:, 0]) < 0.13)), DEEP); gear(k, j, (56, 58, 51))


def aadin(k):
    k.folds = dict(top=1.4, wave=1.15, cuff=0.915, hem=0.90, trunk=1.1)
    person(k, "aadin", "eyebrow001", "short04", "crop", beanie, color=(28, 22, 19), glove=("leather", (156, 124, 80))); jeans(k, (83, 92, 105), (150, 118, 80)); shoes(k, (104, 68, 40), (158, 140, 112), boot=True, lace=(66, 48, 34), trim=(88, 60, 38), gum=(48, 42, 36)); s, body = hoodie(k); n0 = len(k.items); beneath(k, s, 0.94); j = work_jacket(k); beneath(k, j, 0.875, 0.020); swing(k, n0, 1.05, 0.6); covered(body, j, 0.07, lambda p: (SEEN(p) & (p[:, 1] < 1.45)) | ((p[:, 1] > 1.40) & (np.abs(p[:, 0]) < 0.13)), DEEP); hood_down(k, j, (110, 109, 106)); gear(k, j, (82, 74, 60)); tuck(k.hood, j)


def dhruv(k):
    k.folds = dict(top=1.1, trunk=0.0, wave=0.9, cuff=0.935)
    person(k, "dhruv", "eyebrow001", "short02", "wave", color=(24, 19, 17), count=1200); jeans(k, (102, 91, 77), (142, 129, 106), "canvas"); shoes(k, (56, 59, 66), (180, 174, 160), trim=(120, 44, 36)); s, body = flannel(k); n0 = len(k.items); beneath(k, s, 0.90); j = puffer(k); swing(k, n0, 1.03, 0.4); covered(body, j, 0.08, lambda p: SEEN(p) | (p[:, 1] > 1.44) | (p[:, 1] < 0.93) | ((np.abs(p[:, 0]) > 0.145) & (p[:, 1] > 1.15))); gear(k, j, (49, 51, 57))


def mohit(k):
    k.folds = dict(top=1.1, trunk=1.0, wave=0.8, legs=1.1, cuff=0.935, hem=0.965)
    person(k, "mohit", "eyebrow008", "short04", "swept", color=(20, 17, 16), count=1150); jeans(k, (85, 87, 92), (122, 125, 130), "jersey", (40, 40, 42)); shoes(k, (182, 178, 168), (196, 190, 178), trim=(92, 34, 42), lace=(150, 146, 136)); n0 = len(k.items); j = windbreaker(k); beneath(k, j, 0.935); swing(k, n0, 1.03, 0.25); gear(k, j, (36, 38, 42))


# ---------------------------------------------------------------- just got up

def neck_line(p):
    """How high the edge of a crew neck lies round the neck: low in front, high at the sides and the back."""
    q = np.arctan2(p[..., 0], -(p[..., 2] + 0.024)); return 1.489 - 0.036 * np.maximum(0, np.cos(q)) ** 1.5 + 0.004 * np.maximum(0, -np.cos(q))


def soft_armpit(v, f, w):
    """Under the arm a loose shirt belongs to the sleeve and to the side at once. There the pull of the arm fades out over a hand's breadth."""
    near = smooth(0.12, 0.05, np.linalg.norm((np.abs(v) - [0.215, 0, 0]) * [1, 0, 0.6] + [0, 0, 0.012], axis=1)) * smooth(1.39, 1.33, v[:, 1]) * smooth(1.10, 1.16, v[:, 1]); near = relax(np.repeat(near[:, None], 3, 1), f, 10, 0.5)[:, :1]
    for _ in range(9):
        w = lerp(w, relax(w, f, 12, 0.5), near)
    w = np.maximum(w, 0); return w / w.sum(1, keepdims=True)


def soft_shoulder(v, f, w):
    """Over the shoulder a loose shirt slides instead of bending at the joint. With the arm at the ear it folded through itself there: ragged dark slits from the collar down."""
    a = np.abs(v); near = smooth(0.075, 0.115, a[:, 0]) * smooth(0.29, 0.22, a[:, 0]) * smooth(1.27, 1.33, v[:, 1]); near = relax(np.repeat(near[:, None], 3, 1), f, 10, 0.5)[:, :1]
    for _ in range(6):
        w = lerp(w, relax(w, f, 12, 0.5), near)
    # The game keeps four bones for each point, so the fifth is taken off all of them and nothing changes suddenly where one drops out.
    w = np.maximum(w, 0); fifth = np.sort(w, 1)[:, -5:-4]; w = np.maximum(w - fifth, 0) + 1e-9 * (w == w.max(1, keepdims=True)); return w / w.sum(1, keepdims=True)


def sleep_shirt(k, color, hem=0.925, sleeve=0.66, collar=None):
    """An old T-shirt, a size too big, slept in. It lies on the shoulders and hangs free below them."""
    trunk = lambda w: w[:, ARM_W].sum(1) < 0.3; fall = lambda p: smooth(1.40, 1.15, p[:, 1]); arm = lambda p: smooth(0.10, 0.55, upper_t(p))
    v, f, w = shell(lambda p, w: np.where(trunk(w), 0.004 + 0.019 * smooth(1.12, 0.98, p[:, 1]), 0.003 + 0.003 * arm(p)), lambda p, w: np.where(trunk(w), 0.008 + 0.033 * fall(p) * (1 - 0.36 * smooth(0.09, 0.15, np.abs(p[:, 0])) * smooth(1.08, 0.97, p[:, 1])), 0.008 + 0.016 * arm(p)), low=hem, neck=1.535, to=0.25, grow=0.07, stiff=6, bend=0.16, mass=0.25, free=True); w = soft_shoulder(v, f, soft_armpit(v, f, w))
    v, f, w = cut(v, f, w, lambda p: np.where((p[:, 1] > 1.36) & (np.abs(p[:, 0]) < 0.16), np.hypot(p[:, 0] / 1.03, p[:, 2] + 0.024) - 0.079 + neck_line(p) - p[:, 1], 1))
    v, f, w = cut(v, f, w, lambda p: np.where(np.abs(p[:, 0]) > 0.2, sleeve - upper_t(p), 1)); s = Surface(v, f, w); body = lip(cloth_chunk(v, f, w, "jersey", color), 0.003); body.fold = 0.4; k.add("body", body); dark = tuple(int(c * 0.93) for c in color)
    # Neckband: a strip of rib that lies on the shirt along its edge.
    a = np.radians(np.linspace(0, 360, 64, endpoint=False)); rim = np.array(sorted({i for e in boundary(Chunk(v, f, np.zeros((len(v), 2)))) for i in e if v[i, 1] > 1.40 and abs(v[i, 0]) < 0.13})); ang = np.arctan2(v[rim, 0], -(v[rim, 2] + 0.024)); o_ = np.argsort(ang); ring_ = np.stack([np.interp(a - np.pi, ang[o_], v[rim, c][o_], period=2 * np.pi) for c in range(3)], 1)
    for _ in range(8):
        ring_ = (np.roll(ring_, 1, 0) + 2 * ring_ + np.roll(ring_, -1, 0)) / 4
    way = unit(np.roll(ring_, -1, 0) - np.roll(ring_, 1, 0)); up_ = np.array([s.near(q)[1] for q in ring_])
    for _ in range(4):
        up_ = unit(np.roll(up_, 1, 0) + 2 * up_ + np.roll(up_, -1, 0))
    across = unit(np.cross(way, up_)); across *= np.sign((across * (ring_ - [0, 1.6, -0.024])).sum(1))[:, None]; up_ = unit(np.cross(across, way)); up_ *= np.sign((up_ * (ring_ - [0, 1.38, -0.024])).sum(1))[:, None]
    prof = [ring_ + across * x + up_ * y for x, y in ((0.0168, -0.0004), (0.0158, 0.0027), (0.0080, 0.0036), (0.0010, 0.0032), (-0.0022, 0.0016), (-0.0016, -0.0004), (0.0060, -0.0008))]; band = outward(grid(LAY(np.array(prof), tree_of(s), 0.0016, A3(1, 1, 1, 1, 0, 0, 0), 3, 0.0), close=True, mat="rib", slot=collar or dark, sharp=180), [0, 1.38, -0.024]); band.uv = band.uv[:, ::-1]; band.w = s.weights(band.v); k.add("body", band)
    line = lambda d: hoop(s, hem + d, 72); k.add("body", *[band_stitch(s, line(d), dark, 0.0018) for d in (0.020, 0.026)])
    for S in "LR":
        q, e = J["upperarm" + S], J["forearm" + S]; ax = unit(e - q); c = q + (e - q) * (sleeve - 0.075); x = unit(np.cross(ax, [0, 0, 1.0])); y = np.cross(ax, x); pts = []
        for t in np.linspace(0, 2 * np.pi, 30, endpoint=False):
            d = x * np.cos(t) + y * np.sin(t); hit = s.tree.ray_cast(Vector(c + d * 0.098), Vector(-d), 0.098)  # from between sleeve and side, or the thread catches the trunk
            if hit[0] is not None:
                pts.append(np.array(hit[0]))
        k.add("body", band_stitch(s, np.array(pts), dark, 0.0010, True, ax))  # no seam at the armhole: with the arm raised every ribbon there cuts through the cloth, a ragged dark crease half a metre from the lens
    return s


def joggers(k, color):
    """Soft trousers gathered into a ribbed band above the foot."""
    v, f, w = trousers(0.004, 0.016, low=0.092, high=0.945, grow=0.12, flare=0.010, stiff=5, bend=0.15); y = v[:, 1]
    # The leg is gathered into its band.
    for S in "LR":
        a, b = J["calf" + S], J["foot" + S]; m = (v[:, 0] < 0) == (S == "L"); axis = a + (b - a) * ((y - a[1]) / (b[1] - a[1]))[:, None]; d = (v - axis) * [1, 0, 1]; r = np.maximum(np.linalg.norm(d, axis=1), 1e-5); t = smooth(0.175, 0.118, y) * m; v = v + d * ((lerp(r, 0.0465 + (r - 0.055) * 0.12, t) / r - 1) * m)[:, None]
    # The band goes where the ankle goes. Moved like the calf it let the heel through when he runs.
    low = np.nonzero(y < 0.29)[0]; skin = np.nonzero((B.REF[:, 1] < 0.34) & (np.abs(B.REF[:, 0]) < 0.3))[0]; near = np.concatenate([skin[((v[q][:, None] - B.REF[skin][None]) ** 2).sum(2).argmin(1)] for q in np.array_split(low, max(1, len(low) // 500))])
    much = smooth(0.28, 0.20, y[low])[:, None]; w = w.copy(); w[low] = w[low] * (1 - much) + B.WEIGHTS[near][:, :w.shape[1]] * much
    # The tendon lies further back than the band is wide: nowhere closer to the skin than 7 mm.
    leg = BVHTree.FromPolygons([tuple(p) for p in B.REF], [[int(i) for i in q if i >= 0] for q in B.FACES[B.FGROUPS == "body"]])
    for _ in range(3):
        for i in low:
            q, n, _, _ = leg.find_nearest(Vector(v[i])); q, n = np.array(q), np.array(n); out = (v[i] - q) @ n
            if out < 0.007:
                v[i] = v[i] + n * (0.007 - out)
        v[low] = lerp(v[low], relax(v, f, 1, 0.5)[low], 0.35)
    s = Surface(v, f, w); k.add("body", lip(cloth_chunk(v, f, w, "jersey", color), 0.004)); dark = tuple(int(c * 0.92) for c in color)
    for S in (-1, 1):
        a = J["calfL" if S < 0 else "calfR"]; b = J["footL" if S < 0 else "footR"]; c = np.array([0, 0.103, 0]) + (a + (b - a) * ((0.103 - a[1]) / (b[1] - a[1]))) * [1, 0, 1]; ring_ = []
        for t in np.linspace(0, 2 * np.pi, 26, endpoint=False):
            d = np.array([np.sin(t), 0, -np.cos(t)]); hit = s.tree.ray_cast(Vector(c + d * 0.2), Vector(-d), 0.2); ring_.append(np.array(hit[0]) if hit[0] is not None else c + d * 0.047)
        ring_ = np.array(ring_)
        for _ in range(5):
            ring_ = (np.roll(ring_, 1, 0) + 2 * ring_ + np.roll(ring_, -1, 0)) / 4
        k.add("body", band_at(s, ring_, 0.044, "rib", dark, True, 0.0025))
        side = [s.near((S * 0.24, yy, 0.0))[0] for yy in np.linspace(0.95, 0.12, 40)]; k.add("body", s.stitch(side, dark))


def raghav_home(k):
    k.folds = dict(top=0.6, trunk=0.7, legs=0.9, wave=1.0, cuff=0.0, hem=0.93)
    person(k, "raghav", "eyebrow001", "short02", "crop", color=(26, 21, 19), count=1150, bed=True); joggers(k, (54, 56, 62)); sleep_shirt(k, (62, 70, 68))


def aadin_home(k):
    k.folds = dict(top=0.6, trunk=0.7, legs=0.9, wave=1.0, cuff=0.0, hem=0.93)
    person(k, "aadin", "eyebrow001", "short04", "crop", color=(28, 22, 19), count=1150, bed=True); joggers(k, (42, 46, 58)); sleep_shirt(k, (112, 104, 94))


def dhruv_home(k):
    k.folds = dict(top=0.6, trunk=0.7, legs=0.9, wave=1.0, cuff=0.0, hem=0.93)
    person(k, "dhruv", "eyebrow001", "short02", "wave", color=(24, 19, 17), count=1200, bed=True); joggers(k, (74, 72, 70)); sleep_shirt(k, (44, 52, 70))


def mohit_home(k):
    k.folds = dict(top=0.6, trunk=0.7, legs=0.9, wave=1.0, cuff=0.0, hem=0.93)
    person(k, "mohit", "eyebrow008", "short04", "swept", color=(20, 17, 16), count=1150, bed=True); joggers(k, (40, 41, 44)); sleep_shirt(k, (88, 46, 48))


PEOPLE = {"raghav": raghav, "aadin": aadin, "dhruv": dhruv, "mohit": mohit, "raghav_home": raghav_home, "aadin_home": aadin_home, "dhruv_home": dhruv_home, "mohit_home": mohit_home}
