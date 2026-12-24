"""Takes that lie, kneel or roll are laid on the ground. Captured movement comes from other bodies on other floors: knees and elbows ended up to 28 cm in ours.

Everything is measured on the players' own bones. A knee or an elbow is turned about the line from hip to ankle or shoulder to wrist, which moves nothing else; an ankle
or a wrist is lifted with its whole limb. Each correction is as small as it can be and is spread over the pictures before and after, so nothing jumps.
"""
import numpy as np

PARTS = "pelvis spine1 spine2 chest neck head clavL upperarmL forearmL handL fingAL fingBL thumbL clavR upperarmR forearmR handR fingAR fingBR thumbR thighL calfL footL toeL thighR calfR footR toeR".split()
I = {n: i for i, n in enumerate(PARTS)}
KNUCKLES = dict(L=(40, 60), R=(43, 72))  # first joints of forefinger and little finger
"""How high the middle of a joint lies when that part of the body rests on the ground, metres."""
HIGH = dict(calf=0.050, foot=0.045, toe=0.008, forearm=0.040, hand=0.032, trunk=0.055)


def mats(q):
    x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def quats(R, old):
    """Back to four numbers, on the side nearest to the ones before."""
    m = R; t = np.stack([1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2], 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]], -1); k = t.argmax(-1); q = np.zeros(t.shape)
    A = np.stack([t[..., 0], m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 2, 1] - m[..., 1, 2]], -1); B = np.stack([m[..., 0, 1] + m[..., 1, 0], t[..., 1], m[..., 1, 2] + m[..., 2, 1], m[..., 0, 2] - m[..., 2, 0]], -1)
    C = np.stack([m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1], t[..., 2], m[..., 1, 0] - m[..., 0, 1]], -1); D = np.stack([m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1], t[..., 3]], -1)
    for n, X in enumerate((A, B, C, D)):
        q[k == n] = X[k == n]
    q /= np.linalg.norm(q, axis=-1, keepdims=True); return np.where((q * old).sum(-1, keepdims=True) < 0, -q, q)


def about(axis, a):
    axis = axis / np.maximum(np.linalg.norm(axis, axis=-1, keepdims=True), 1e-9); s = np.sin(a / 2)[..., None]; return mats(np.concatenate([axis * s, np.cos(a / 2)[..., None]], -1))


def spread(a, loop, wide=4):
    """The largest need of the pictures around, then softened: never less than what a picture needs itself, up to a millimetre or two."""
    n = len(a); at = lambda i: i % n if loop else np.clip(i, 0, n - 1); i = np.arange(n); m = np.max([a[at(i + d)] for d in range(-wide, wide + 1)], 0); w = np.hanning(2 * wide + 3)[1:-1]; return sum(m[at(i + d)] * w[d + wide] for d in range(-wide, wide + 1)) / w.sum()


def raised(s, m, axis, high, loop):
    """The turn about an axis through s that brings m up to a height: the smallest one, and the same way round for the whole take."""
    axis = axis / np.maximum(np.linalg.norm(axis, axis=1, keepdims=True), 1e-6); arm = m - s; along = (arm * axis).sum(1, keepdims=True) * axis; out = arm - along; side = np.cross(axis, out); base = (s + along)[:, 1]; steps = np.radians(np.arange(0, 181, 1.0)); best = None
    for way in (1, -1):
        h = base[:, None] + out[:, 1:2] * np.cos(steps) + side[:, 1:2] * np.sin(steps * way); goal = np.minimum(high, h.max(1) - 1e-4)[:, None]; need = steps[(h >= goal).argmax(1)]; cost = (need ** 2).sum() + 4 * (np.diff(need) ** 2).sum()
        if best is None or cost < best[0]:
            best = (cost, need, way)
    return about(axis, spread(best[1], loop) * best[2])


def laid(now, along, row, up, palm):
    """A hand that points up by so much and whose palm looks that way. Where it points on the ground is left as it was. along and row: the resting hand, wrist to fingers and across the knuckles."""
    unit = lambda x: x / np.linalg.norm(x, axis=-1, keepdims=True); h = unit(along); out = unit(np.cross(row, h)); flat = unit(now @ h * [1, 0, 1]); to = flat * np.sqrt(1 - up ** 2) + up * [0, 1.0, 0]; face = unit(palm - to * (palm * to).sum(1, keepdims=True))
    return np.stack([to, face, np.cross(to, face)], -1) @ np.column_stack([h, out, np.cross(h, out)]).T


def settle(rows, parent, rest, loop, hands=None):
    """rows: 28 turns of four and the hips' way from rest. Gives rows of the same kind back.
    hands: for each side and picture how high the wrist is, how much the hand points up, where the palm looks, and how high the elbow is: hands that lie on something lie there exactly."""
    rows = np.asarray(rows, float).copy(); n = len(rows); q = rows[:, :112].reshape(n, 28, 4); L = mats(q); rest = np.asarray(rest, float); tips = {S: (rest[KNUCKLES[S][0]], rest[KNUCKLES[S][1]]) for S in "LR"}; rest = rest[:28]; off = np.array([rest[b] - (rest[parent[b]] if parent[b] >= 0 else 0) for b in range(28)]); G = np.zeros((n, 28, 3, 3)); root = rows[:, 112:115].copy()
    for b in range(28):
        G[:, b] = L[:, b] if parent[b] < 0 else G[:, parent[b]] @ L[:, b]

    def places():
        p = np.zeros((n, 28, 3)); p[:, 0] = rest[0] + root
        for b in range(1, 28):
            p[:, b] = p[:, parent[b]] + np.einsum("nij,j->ni", G[:, parent[b]], off[b])
        return p

    def turn(bones, R):
        for b in bones:
            G[:, I[b]] = R @ G[:, I[b]]
    # The trunk first, because everything hangs on it.
    p = places(); low = np.min([p[:, I[b], 1] for b in ("pelvis", "spine1", "spine2", "chest", "neck", "upperarmL", "upperarmR", "thighL", "thighR")], 0); root[:, 1] += spread(np.maximum(0, HIGH["trunk"] - low), loop)
    for S in "LR":
        for a, b, c, more in (("thigh", "calf", "foot", ("toe",)), ("upperarm", "forearm", "hand", ("fingA", "fingB", "thumb"))):
            whole = [x + S for x in (a, b, c, *more)]
            for _ in range(3):
                p = places(); s, e = p[:, I[a + S]], p[:, I[c + S]]; d = e - s; flat = d * [1, 0, 1]; r = np.maximum(np.linalg.norm(d, axis=1), 1e-6); want = np.clip(HIGH[c] - s[:, 1], -0.999 * r, 0.999 * r); lift = np.arcsin(want / r) - np.arcsin(np.clip(d[:, 1] / r, -1, 1)); turn(whole, about(np.cross(flat, [0, 1.0, 0]), spread(np.maximum(0, np.where(e[:, 1] < HIGH[c] - 5e-4, lift, 0)), loop)))
            if c == "foot":
                # The toes come up about the foot's own axis, as an ankle bends. Measured against the ground the axis would flip when a foot points straight down.
                p = places(); s, m = p[:, I["foot" + S]], p[:, I["toe" + S]]; turn(["foot" + S, "toe" + S], raised(s, m, G[:, I["foot" + S], :, 0], HIGH["toe"], loop))
            # The joint between: the smallest turn that lifts it far enough, one way or the other for the whole take.
            p = places(); s, m, e = p[:, I[a + S]], p[:, I[b + S]], p[:, I[c + S]]; turn([a + S, b + S], raised(s, m, e - s, HIGH[b], loop))
    for S, a in (hands or {}).items():
        # The upper arm comes down until the elbow has its height, then the forearm until the wrist has it. Both keep the direction they had, seen from above.
        a = np.asarray(a, float)
        for bone, end, high, more in (("upperarm", "forearm", a[:, 5], ("forearm", "hand")), ("forearm", "hand", a[:, 0], ("hand",))):
            p = places(); s = p[:, I[bone + S]]; d = p[:, I[end + S]] - s; r = np.linalg.norm(d, axis=1); turn([x + S for x in (bone, *more)], about(np.cross(d * [1, 0, 1], [0, 1.0, 0]), np.arcsin(np.clip((high - s[:, 1]) / r, -0.985, 0.985)) - np.arcsin(np.clip(d[:, 1] / r, -1, 1))))
        R = laid(G[:, I["hand" + S]], rest[I["fingA" + S]] - rest[I["hand" + S]], (tips[S][0] - tips[S][1]) * (1 if S == "R" else -1), a[:, 1:2], a[:, 2:5])
        for x in ("hand", "fingA", "fingB", "thumb"):
            G[:, I[x + S]] = R
    for b in range(28):
        L[:, b] = G[:, b] if parent[b] < 0 else np.swapaxes(G[:, parent[b]], 1, 2) @ G[:, b]
    new = quats(L, q)
    for t in range(1, n):
        new[t] = np.where((new[t] * new[t - 1]).sum(-1, keepdims=True) < 0, -new[t], new[t])
    rows[:, :112] = new.reshape(n, 112); rows[:, 112:115] = root; return rows
