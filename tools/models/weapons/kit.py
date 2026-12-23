"""Solid modelling for the weapons. Runs inside Blender.

Frame: metres, x to the shooter's right, y downrange, z up, origin at the right palm. Export turns this into the game's
-z forward. Every shape is written once and built twice: `Q.hi` for the dense source mesh, and again with few segments
for the mesh the game draws. Both follow the same curves, so the bake never has far to reach.
"""
from math import acos, atan2, ceil, cos, hypot, pi, radians, sin, tan, tau

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

MATS = ['blued', 'parkerised', 'stainless', 'polished', 'black_oxide', 'cast', 'anodised', 'alu', 'polymer', 'rubber', 'walnut', 'ash',
        'brass', 'copper', 'lead', 'nickel', 'hull', 'hull_green', 'paper', 'olive', 'white', 'red', 'bone', 'cord', 'leather', 'tape',
        'camo', 'forged', 'edge', 'dot', 'fibre', 'bakelite', 'cardboard', 'foil', 'gold', 'enamel', 'frame', 'casehard', 'polymer_smooth', 'steel_dark']
MID = {n: i for i, n in enumerate(MATS)}


class Q:
    hi = False
    err = 0.00011  # how far a flat may cut inside its curve on the game mesh
    top = 44


def seg(r):
    """Segments for a full circle."""
    if Q.hi:
        return int(np.clip(ceil(tau * r / 0.0005 / 4) * 4, 32, 144))
    return int(np.clip(ceil(pi / acos(max(0.2, 1 - Q.err / max(r, 1e-5))) / 4) * 4, 8, Q.top))


# ---------- outlines

def fillet(pts, inset=0.0, closed=True):
    """Outline from (a, b[, radius]) corners. `inset` returns the matching point list of the outline moved inwards."""
    n = len(pts)
    p = np.array([q[:2] for q in pts], float)
    r = [q[2] if len(q) > 2 else 0.0 for q in pts]
    area = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(n))
    ccw = 1 if area > 0 else -1
    out = []
    for i in range(n):
        if not closed and i in (0, n - 1):
            out.append(tuple(p[i])); continue
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        u, v = b - a, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / max(lu, 1e-9), v / max(lv, 1e-9)
        cr = (u[0] * v[1] - u[1] * v[0]) * ccw
        turn = atan2(abs(u[0] * v[1] - u[1] * v[0]), float(u @ v))
        nu, nv = np.array([-u[1], u[0]]) * ccw, np.array([-v[1], v[0]]) * ccw
        if turn < 1e-3:
            out.append(tuple(b + nu * inset)); continue
        t = tan(turn / 2)
        rad = min(r[i], 0.499 * min(lu, lv) / t if r[i] else 0)
        corner = b + (nu + nv) / (1 + float(nu @ nv)) * inset
        if rad <= 0:
            out.append(tuple(corner)); continue
        k = max(1 if not Q.hi else 3, int(ceil(seg(rad) * turn / tau)))
        ri = max(rad - inset, 0) if cr > 0 else rad + inset
        d = ri * t
        s, e = corner - u * d, corner + v * d
        m = s + (nu if cr > 0 else -nu) * ri
        for j in range(k + 1):
            h = -turn / 2 + turn * j / k
            mid = -(nu + nv) / np.linalg.norm(nu + nv) * (1 if cr > 0 else -1)
            side = np.array([-mid[1], mid[0]])
            if side @ (e - s) < 0:
                side = -side
            out.append(tuple(m + ri * (mid * cos(h) + side * sin(h))))
    return out


def arc(cx, cy, r, a0, a1, n=None):
    """Points on an arc, degrees."""
    n = n or max(2, int(ceil(seg(r) * abs(a1 - a0) / 360)))
    return [(cx + r * cos(radians(a0 + (a1 - a0) * i / n)), cy + r * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def smooth(pts, step=None, closed=False):
    """Centripetal curve through points of any dimension."""
    p = np.array(pts, float)
    n = len(p)
    get = (lambda i: p[i % n]) if closed else (lambda i: p[i] if 0 <= i < n else (2 * p[0] - p[1] if i < 0 else 2 * p[-1] - p[-2]))
    step = step or (0.0012 if Q.hi else 0.006)
    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = get(i - 1), get(i), get(i + 1), get(i + 2)
        t = [0.0]
        for s, e in ((a, b), (b, c), (c, d)):
            t.append(t[-1] + max(np.linalg.norm(e - s), 1e-7) ** 0.5)
        k = max(1, int(ceil(np.linalg.norm(c[:3] - b[:3]) / step)))
        for j in range(k):
            x = t[1] + (t[2] - t[1]) * j / k
            A1 = (t[1] - x) / (t[1] - t[0]) * a + (x - t[0]) / (t[1] - t[0]) * b
            A2 = (t[2] - x) / (t[2] - t[1]) * b + (x - t[1]) / (t[2] - t[1]) * c
            A3 = (t[3] - x) / (t[3] - t[2]) * c + (x - t[2]) / (t[3] - t[2]) * d
            B1 = (t[2] - x) / (t[2] - t[0]) * A1 + (x - t[0]) / (t[2] - t[0]) * A2
            B2 = (t[3] - x) / (t[3] - t[1]) * A2 + (x - t[1]) / (t[3] - t[1]) * A3
            out.append((t[2] - x) / (t[2] - t[1]) * B1 + (x - t[1]) / (t[2] - t[1]) * B2)
    if not closed:
        out.append(p[-1])
    return np.array(out)


# ---------- solids

def new(verts, faces, mat):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        f = [vs[i] for i in f]
        try:
            bm.faces.new(f)
        except ValueError:
            pass
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=2e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new('s')
    for m in MATS:
        me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
    for f in bm.faces:
        f.material_index = MID[mat]
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('s', me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def rings(rs, mat, closed=False):
    """Skin over rings with equal counts. Ends are capped unless the rings close on themselves."""
    n = len(rs[0])
    faces = []
    k = len(rs)
    for i in range(k if closed else k - 1):
        a, b = i * n, (i + 1) % k * n
        faces += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    if not closed:
        faces += [tuple(range(n))[::-1], tuple(range((k - 1) * n, k * n))]
    return new([tuple(v) for r in rs for v in r], faces, mat)


def prism(pts, w, mat, x=0.0, axis='x', b=0.0004, b2=None):
    """Extrude an outline by `w` centred on `x`. Outline axes: x -> (y, z), y -> (x, z), z -> (x, y). b, b2: edge rounding."""
    put = {'x': lambda a, c, d: (d, a, c), 'y': lambda a, c, d: (a, d, c), 'z': lambda a, c, d: (a, c, d)}[axis]
    b2 = b if b2 is None else b2
    rs = []
    for s, e in ((-1, b), (1, b2)):
        e = min(e, w * 0.49)
        k = 5 if Q.hi else (1 if e < 0.0025 else 2 if e < 0.006 else 3)
        half = []
        if e <= 0:
            half = [[put(a, c, x + s * w / 2) for a, c in fillet(pts)]]
        else:
            for i in range(k + 1):
                h = pi / 2 * i / k
                half.append([put(a, c, x + s * (w / 2 - e * (1 - cos(h)))) for a, c in fillet(pts, e * (1 - sin(h)))])
        rs += half if s < 0 else half[::-1]
    return rings(rs, mat)


def box(x, y, z, w, l, h, mat, r=0.0004, axis='x'):
    """Centre and size along x, y, z."""
    if axis == 'x':
        return prism([(y - l / 2, z - h / 2, r), (y + l / 2, z - h / 2, r), (y + l / 2, z + h / 2, r), (y - l / 2, z + h / 2, r)], w, mat, x, 'x', r)
    if axis == 'y':
        return prism([(x - w / 2, z - h / 2, r), (x + w / 2, z - h / 2, r), (x + w / 2, z + h / 2, r), (x - w / 2, z + h / 2, r)], l, mat, y, 'y', r)
    return prism([(x - w / 2, y - l / 2, r), (x + w / 2, y - l / 2, r), (x + w / 2, y + l / 2, r), (x - w / 2, y + l / 2, r)], h, mat, z, 'z', r)


AX = {'x': (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))), 'y': (Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0))),
      'z': (Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0)))}


def frame(d):
    if isinstance(d, str):
        s = -1 if d[0] == '-' else 1
        a, u, v = AX[d[-1]]
        return a * s, u * s, v
    a = Vector(d).normalized()
    u = a.orthogonal().normalized()
    return a, u, a.cross(u)


def lathe(prof, mat, at=(0, 0, 0), axis='y', n=None, loop=False, phase=0.0):
    """Turn (distance along the axis, radius[, fillet]) about the axis. loop: the outline closes on itself, as for a tube."""
    pts = fillet(prof, closed=loop)
    a, u, v = frame(axis)
    o = Vector(at)
    n = n or seg(max(p[1] for p in pts))
    rs = [[o + a * t + (u * cos(phase + i * tau / n) + v * sin(phase + i * tau / n)) * max(r, 1e-6) for i in range(n)] for t, r in pts]
    return rings(rs, mat, closed=loop)


def rod(y0, y1, r, mat, x=0.0, z=0.0, c=0.0003, axis='y', n=None, r2=None):
    at = {'y': (x, 0, z), 'x': (0, x, z), 'z': (x, z, 0)}[axis[-1]]  # x-rods take (y, z), z-rods take (x, y)
    r2 = r if r2 is None else r2
    c = min(c, abs(y1 - y0) * .4, r * .6, r2 * .9)
    return lathe([(y0, 0), (y0, r - c), (y0 + c, r), (y1 - c, r2), (y1, r2 - c), (y1, 0)], mat, at, axis, n)


def tube(y0, y1, ro, ri, mat, x=0.0, z=0.0, c=0.0004, axis='y', n=None):
    at = {'y': (x, 0, z), 'x': (0, x, z), 'z': (x, z, 0)}[axis[-1]]
    c = min(c, (ro - ri) * .45)
    return lathe([(y0, ri), (y0, ro - c), (y0 + c, ro), (y1 - c, ro), (y1, ro - c), (y1, ri + c * .4), (y1 - c * .4, ri)], mat, at, axis, n, loop=True)


def hexrod(y0, y1, r, mat, at=(0, 0, 0), axis='y', c=0.0003):
    return lathe([(y0, 0), (y0, r - c), (y0 + c, r), (y1 - c, r), (y1, r - c), (y1, 0)], mat, at, axis, 6)


def sweep(path, r, mat, closed=False, shape=None, up=(1, 0, 0), step=None, caps=True, raw=False):
    """Tube or shaped bar along a curve. r: number or list matched to the control points. shape: outline in (up, normal) space, metres."""
    path = [tuple(p) for p in path]
    rr = r if isinstance(r, (list, tuple)) else [r] * len(path)
    pts = np.array([(*p, q) for p, q in zip(path, rr)], float)
    c = pts if raw else smooth(pts, step, closed)
    n = seg(max(rr))
    base = [(cos(i * tau / n), sin(i * tau / n)) for i in range(n)] if shape is None else fillet(shape)
    rs, up = [], Vector(up)
    m = len(c)
    side = None
    for i in range(m):
        a = c[i - 1] if i or closed else c[i]
        b = c[(i + 1) % m] if i < m - 1 or closed else c[i]
        d = Vector(b[:3] - a[:3]).normalized()
        if side is None:
            side = (up - d * up.dot(d)).normalized()
        else:
            side = (side - d * side.dot(d)).normalized()
        if shape is not None:
            side = (up - d * up.dot(d)).normalized()
        nrm = d.cross(side)
        o, s = Vector(c[i][:3]), c[i][3] if shape is None else c[i][3] / rr[0]
        rs.append([o + (side * u + nrm * v) * s for u, v in base])
    return rings(rs, mat, closed)


def coil(p, q, r, wire, turns, mat):
    a, u, v = frame(Vector(q) - Vector(p))
    L = (Vector(q) - Vector(p)).length
    k = int(turns * (24 if Q.hi else 8))
    return sweep([Vector(p) + a * (L * i / k) + (u * cos(turns * tau * i / k) + v * sin(turns * tau * i / k)) * r for i in range(k + 1)], wire, mat, raw=True)


def loft(st, mat, n=None, step=None, end=0.0):
    """Skin over stations (y, z, tilt degrees, half width, half height, squareness, taper).

    A station lies in the plane whose normal is +y turned by tilt towards +z. squareness 2 is an ellipse, 4 is boxy. taper > 0
    widens the top. `end` rounds both ends over that distance.
    """
    s = np.array(st, float)
    c = smooth(s, step or (0.002 if Q.hi else 0.011))
    n = n or (96 if Q.hi else 24)
    rs = []

    def ring(q, h=pi / 2, way=0):
        """h below 90 degrees gives the rounded end: the section shrinks by (1 - sin h) of `end` and moves out by cos h of it."""
        y, z, tilt, hw, hh, e, k = q
        t, less = radians(tilt), end * (1 - sin(h))
        up, fw = Vector((0, -sin(t), cos(t))), Vector((0, cos(t), sin(t))) * (way * end * cos(h))
        out = []
        for i in range(n):
            a = tau * (i + .5) / n
            ca, sa = cos(a), sin(a)
            x = abs(ca) ** (2 / e) * (1 if ca > 0 else -1)
            v = abs(sa) ** (2 / e) * (1 if sa > 0 else -1)
            out.append(Vector((x * (hw - less) * (1 + k * v), y, z)) + up * v * (hh - less) + fw)
        return out
    m = (8 if Q.hi else 3) if end else 0
    rs = [ring(c[0], pi / 2 * i / m, -1) for i in range(m)] + [ring(q) for q in c] + [ring(c[-1], pi / 2 * i / m, 1) for i in range(m - 1, -1, -1)]
    return rings(rs, mat)


# ---------- combining

def boolean(a, others, op, keep_mat):
    if keep_mat:
        idx = a.data.polygons[0].material_index
        for o in others:
            o.data.polygons.foreach_set('material_index', [idx] * len(o.data.polygons))
    col = bpy.data.collections.new('ops')
    for o in others:
        col.objects.link(o)
    m = a.modifiers.new('b', 'BOOLEAN')
    m.operation, m.operand_type, m.collection, m.solver = op, 'COLLECTION', col, 'MANIFOLD'
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    ev = a.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
    if len(me.polygons) == 0 or (op != 'INTERSECT' and len(others) and me.polygons and len(me.vertices) == len(a.data.vertices) and op == 'DIFFERENCE'):
        # Open or self-touching input. The exact solver copes.
        m.solver = 'EXACT'
        dg.update()
        me = bpy.data.meshes.new_from_object(a.evaluated_get(dg), depsgraph=dg)
    a.modifiers.clear()
    a.data = me
    for o in others:
        bpy.data.objects.remove(o)
    bpy.data.collections.remove(col)
    return a


def flat(xs):
    for x in xs:
        if x is None:
            continue
        if isinstance(x, (list, tuple)):
            yield from flat(x)
        else:
            yield x


def cut(a, *bs, mat=False):
    """Subtract. The new faces take a's material unless mat is true, then the cutter's."""
    return boolean(a, list(flat(bs)), 'DIFFERENCE', not mat)


def fuse(a, *bs):
    return boolean(a, list(flat(bs)), 'UNION', False)


def both(a, *bs):
    for b in flat(bs):
        a = boolean(a, [b], 'INTERSECT', True)
    return a


def paint(ob, mat, where):
    """Give another material to the faces where where(centre, normal) holds."""
    for f in ob.data.polygons:
        if where(f.center, f.normal):
            f.material_index = MID[mat]
    return ob


def move(ob, m):
    ob.data.transform(m)
    if m.determinant() < 0:
        ob.data.flip_normals()
    return ob


def shift(ob, x=0, y=0, z=0):
    return move(ob, Matrix.Translation((x, y, z)))


def turn(ob, deg, axis='x', at=(0, 0, 0)):
    t = Matrix.Translation(at)
    return move(ob, t @ Matrix.Rotation(radians(deg), 4, axis.upper()) @ t.inverted())


def scale(ob, x=1, y=1, z=1, at=(0, 0, 0)):
    t = Matrix.Translation(at)
    return move(ob, t @ Matrix.Diagonal((x, y, z, 1)) @ t.inverted())


def copy(ob):
    c = ob.copy()
    c.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(c)
    return c


def mirror(ob):
    return move(copy(ob), Matrix.Diagonal((-1, 1, 1, 1)))


def pair(f):
    """The same thing on both sides. f takes the side, -1 left or 1 right."""
    return [f(-1), f(1)]


# ---------- hardware

def screw(p, d, r, mat='black_oxide', kind='slot', h=0.0006, a=20):
    """Screw head at p facing d. kind: slot, hex, cross, pin, torx."""
    dome = {'pin': 0.25, 'slot': 0.18, 'hex': 0.04, 'cross': 0.1, 'torx': 0.06}[kind] * r
    hd = lathe([(-0.0015, 0), (-0.0015, r), (h - dome * .5, r), (h, r * .72), (h + dome * .4, 0)], mat, p, d)
    ax, u, v = frame(d)
    u, v = u * cos(radians(a)) + v * sin(radians(a)), v * cos(radians(a)) - u * sin(radians(a))
    p = Vector(p)
    deep = min(r * .45, 0.0012)

    def bar(u, v, l, w):
        rs = [[p + ax * t + u * i * l + v * j * w for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for t in (h - deep, h + .004)]
        return rings(rs, mat)
    if kind == 'slot':
        return cut(hd, bar(u, v, r * 1.3, max(r * .13, .0003)))
    if kind == 'cross':
        return cut(hd, bar(u, v, r * .6, r * .13), bar(v, u, r * .6, r * .13))
    if kind in ('hex', 'torx'):
        return cut(hd, lathe([(h - deep * 1.4, 0), (h - deep * 1.4, r * .55), (h + .004, r * .55), (h + .004, 0)], mat, p, d, 6 if kind == 'hex' else 12))
    return hd


def pin(y, z, w, r, mat='black_oxide', x=0.0):
    """Cross pin that shows on both sides of a body w wide."""
    return rod(x - w / 2, x + w / 2, r, mat, y, z, axis='x', c=r * .3)


def rail(y0, y1, z, mat, w=0.0212, base=0.0156, x=0.0, up=1, slots=True, h=0.0094, first=0.005):
    """Accessory rail to the standard section: 45 degree flanks, 5.23 mm slots every 10.01 mm. z is the top face."""
    s = up
    b = [(-w / 2 + .0022, z, .0002), (-w / 2, z - s * .0022, .0003), (-w / 2, z - s * .0031, .0003), (-base / 2, z - s * .0058), (-base / 2, z - s * h), (base / 2, z - s * h),
         (base / 2, z - s * .0058), (w / 2, z - s * .0031, .0003), (w / 2, z - s * .0022, .0003), (w / 2 - .0022, z, .0002)]
    body = prism([(p[0] + x, *p[1:]) for p in b], y1 - y0, mat, (y0 + y1) / 2, 'y', .0004)
    if not slots:
        return body
    n = int((y1 - y0 - first) / .01001)
    return cut(body, [box(x, y0 + first + i * .01001 + .0026, z, w + .004, .00523, .006, mat, 0) for i in range(n + 1) if y0 + first + i * .01001 + .0055 < y1])


def knurl(y0, y1, r, mat, at=(0, 0, 0), axis='y', n=36, d=0.0006):
    """Straight-ribbed turned ring."""
    a, u, v = frame(axis)
    o = Vector(at)
    k = n * 4
    pts = lambda s: [((r - (d if i % 4 in (2, 3) else 0)) * s, tau * i / k) for i in range(k)]
    rs = [[o + a * t + (u * cos(h) + v * sin(h)) * q for q, h in pts(s)] for t, s in ((y0, .93), (y0 + r * .06, 1), (y1 - r * .06, 1), (y1, .93))]
    return rings(rs, mat)


def ribs(y0, y1, count, z, h, x, w, d, mat, lean=0.0, duty=0.5):
    """Cutters for a row of serrations. Subtract them. lean in degrees, x the face, d the depth into it."""
    pitch = (y1 - y0) / count
    out = []
    for i in range(count):
        c = box(x, y0 + pitch * (i + .5), z, d * 2, pitch * duty, h, mat, 0)
        out.append(turn(c, lean, 'x', (x, y0 + pitch * (i + .5), z)) if lean else c)
    return out


def trigger(y, z, w, mat, reach=0.024, curve=0.006, back=0.0):
    """Curved blade hanging from (y, z)."""
    p = [(y + .0030, z + .003), (y + .0012, z - reach * .25), (y + .0001 - back, z - reach * .52), (y + curve * .12 - back, z - reach * .78), (y + curve * .5 - back, z - reach)]
    return sweep([(0, a, b) for a, b in p], [w * .5] * 5, mat, step=None if Q.hi else .0026, shape=[(-w / 2, -.0016, .0008), (w / 2, -.0016, .0008), (w / 2, .0022, .0012), (-w / 2, .0022, .0012)])


def guard(pts, w, t, mat):
    """Trigger guard strap through (y, z) points."""
    return sweep([(0, a, b) for a, b in pts], w / 2, mat, shape=[(-w / 2, -t / 2, t * .45), (w / 2, -t / 2, t * .45), (w / 2, t / 2, t * .3), (-w / 2, t / 2, t * .3)])


def shell12(y, x, z, mat='hull', L=0.0585, axis=1):
    """12 gauge, unfired. Head at y, facing forward for axis 1."""
    s = axis
    r = .01016
    hull = lathe([(y + s * .015, 0), (y + s * .015, r), (y + s * (L - .002), r), (y + s * L, r - .0016), (y + s * (L - .0006), r - .0032), (y + s * (L - .0035), .0016), (y + s * (L - .0038), 0)], mat, (x, 0, z))
    head = lathe([(y, .0032), (y, .0108), (y + s * .0007, .0112), (y + s * .0018, .0112), (y + s * .0024, .0104), (y + s * .0162, .01035), (y + s * .0166, .0101), (y + s * .0166, 0), (y + s * .001, 0)], 'brass', (x, 0, z))
    return [hull, head, lathe([(y + s * .0003, 0), (y + s * .0003, .0030), (y + s * .0025, .0030), (y + s * .0025, 0)], 'nickel', (x, 0, z))]


CART = {  # case length, base radius, shoulder start, neck start, neck radius, overall, bullet radius
    '9mm': (.01915, .00496, 0, 0, .00482, .0297, .00451), '357': (.0328, .00482, 0, 0, .00480, .0400, .00454),
    '556': (.0447, .00478, .0365, .0396, .00322, .0574, .00285), '308': (.0511, .00598, .0396, .0433, .00436, .0698, .00391),
    '3030': (.0518, .00536, .0366, .0430, .00420, .0647, .00391), '50': (.0990, .01020, .0764, .0830, .00711, .1384, .00649),
}


def cartridge(kind, y, x, z, loaded=True, axis=1, tip='copper', rim=False):
    """Base at y, nose along +y (or -y)."""
    s = axis
    L, r, sh, nk, rn, oal, rb = CART[kind]
    rm = r * (1.11 if rim else 1.0)
    e = max(.0009, r * .16)
    prof = [(0, 0), (0, rm * .93), (rm * .05, rm), (e, rm)]
    prof += [(e * 1.02, r * .985)] if rim else [(e * 1.1, r * .86), (e * 1.9, r * .86), (e * 2.6, r)]
    prof += [(sh, r * .965), (nk, rn), (L, rn)] if sh else [(L, rn)]
    prof += [(L, rb if loaded else rn - .0003), (L - .004, rb if loaded else rn - .0003), (L - .004 if loaded else .004, 0)]
    out = [lathe([(y + s * a, b) for a, b in prof], 'brass', (x, 0, z)), lathe([(y - s * .00005, 0), (y - s * .00005, r * .44), (y + s * .001, r * .44), (y + s * .001, 0)], 'nickel', (x, 0, z))]
    if loaded:
        n, ln = 8 if Q.hi else 4, oal - L
        og = [(L + ln * (.28 if sh else .12) + ln * (.72 if sh else .88) * i / n, rb * (1 - (i / n) ** 2.1) ** .8 + rb * .0) for i in range(n + 1)]
        if not sh:
            og[-1] = (oal, 0)
        out.append(lathe([(y + s * a, b) for a, b in [(L - .003, 0), (L - .003, rb), *og]], tip, (x, 0, z)))
    return out


def scope(y, z, length=0.32, bell=0.0245, tube_r=0.0127, eye=0.0205, mounts=(-.045, .045), base=None, mat='anodised', bw=0.021):
    """Hunting scope centred at y with its axis at z. Hollow, with glass set in both ends. base: height the rings stand on."""
    a, b = y - length / 2, y + length / 2
    t = tube_r
    p = [(a, eye - .0035), (a, eye - .001), (a + .001, eye), (a + .012, eye), (a + .013, eye - .001), (a + .038, eye - .0015), (a + .052, t + .0012, .006), (a + .062, t),
         (b - .108, t, .01), (b - .062, bell - .002, .02), (b - .05, bell), (b - .0012, bell), (b, bell - .001), (b, bell - .003), (b - .013, bell - .0035), (b - .05, bell - .004), (b - .1, t - .0015), (a + .06, t - .0015), (a + .04, eye - .005), (a + .009, eye - .0035)]
    out = [lathe(p, mat, (0, 0, z), loop=True)]
    out.append(knurl(a + .041, a + .054, eye - .0008, mat, (0, 0, z), n=40, d=.0007))
    out.append(rod(a + .0135, a + .0142, eye - .0003, 'steel_dark', z=z, n=seg(eye)))
    out += [rod(y - .013, y + .021, t + .0045, mat, z=z, c=.002)]
    for d, at in (((0, 0, 1), (0, y + .004, z + t + .004)), ((1, 0, 0), (t + .004, y + .004, z))):
        out.append(lathe([(-.004, 0), (-.004, .0088), (.002, .0088), (.0028, .0082), (.0028, 0)], mat, at, d))
        cap = knurl(.0028, .0118, .0098, mat, at, d, n=30, d=.0005)
        out += [cap, lathe([(.0117, 0), (.0117, .0088), (.0125, .0082), (.0125, 0)], mat, at, d)]
    out.append(lathe([(.002, 0), (.002, .0072), (.0062, .0072), (.007, .0064), (.007, 0)], mat, (-t - .002, y + .004, z), (-1, 0, 0)))
    if base is not None:
        for m in mounts:
            o = y + m
            ring = tube(o - .0065, o + .0065, t + .0036, t - .0002, mat, z=z, c=.0008)
            foot = prism([(-bw / 2 + .002, base, .0004), (bw / 2 - .002, base, .0004), (.0095, z - t - .001, .003), (-.0095, z - t - .001, .003)], .013, mat, o, 'y', .0006)
            out += [ring, foot]
            for s in (-1, 1):
                out.append(box(s * (t + .0052), o, z, .0062, .0128, .0105, mat, .0012))
                out.append(box(s * (t + .0052), o, z, .0066, .0131, .0006, 'steel_dark', 0))
                for q in (-1, 1):
                    out.append(screw((s * (t + .0056), o + q * .0035, z + .0052), (0, 0, 1), .0017, kind='torx', h=.0004))
            out.append(screw((bw / 2 - .003, o, base + .0045), (1, 0, .12), .0036, kind='slot', h=.0022))
    return out


def lens(y, z, length=0.32, bell=0.0245, eye=0.0205):
    """The two glass discs that go with scope(), for the separate glass material."""
    a, b = y - length / 2, y + length / 2
    return [lathe([(a + .006, 0), (a + .0068, eye * .5), (a + .009, eye - .0036), (a + .0095, eye - .0036), (a + .0095, 0)], 'dot', (0, 0, z)),
            lathe([(b - .013, 0), (b - .013, bell - .0036), (b - .012, bell - .0036), (b - .0092, bell * .5), (b - .0085, 0)], 'dot', (0, 0, z))]


def curve(*segs):
    """Outline joined from pieces. A list of points is smoothed into a curve, a tuple is a plain corner (a, b[, radius])."""
    out = []
    for s in segs:
        if isinstance(s, list):
            out += [tuple(p) for p in smooth(s, 0.0008 if Q.hi else 0.004)]
        else:
            out.append(s)
    return out


def gripform(back, fore, wide, mat, z0, z1, e=2.8, n=None, end=0.0, lean=0.0, levels=12):
    """Grip body between a backstrap and a front strap curve. back, fore: (y, z) points. wide: (z, half width) points.

    Sections are level, or tilted by `lean` (rise per metre forward) so the ends follow the line of the frame.
    """
    def along(pts):
        c = smooth(sorted(pts, key=lambda p: p[1]), .0008)
        return lambda z: float(np.interp(z, c[:, 1], c[:, 0]))
    fb, ff = along(back), along(fore)
    c = smooth(sorted([(h, z) for z, h in wide], key=lambda p: p[1]), .0008)
    fw = lambda z: float(np.interp(z, c[:, 1], c[:, 0]))
    n = n or (112 if Q.hi else 28)
    k = 60 if Q.hi else levels
    rs = []
    zs = [z0 + (z1 - z0) * i / k for i in range(k + 1)]
    m = (8 if Q.hi else 3) if end else 0
    plan = [(z0, pi / 2 * i / m, -1) for i in range(m)] + [(z, pi / 2, 0) for z in zs] + [(z1, pi / 2 * i / m, 1) for i in range(m - 1, -1, -1)]
    for z, h, way in plan:
        less = end * (1 - sin(h))
        a, b = fb(z) + less, ff(z) - less
        w = fw(z) - less
        o = z + way * end * cos(h)
        r = []
        for i in range(n):
            t = tau * (i + .5) / n
            ct, st = cos(t), sin(t)
            y = (a + b) / 2 + (b - a) / 2 * abs(ct) ** (2 / e) * (1 if ct > 0 else -1)
            r.append((w * abs(st) ** (2 / e) * (1 if st > 0 else -1), y, o + lean * (y - (a + b) / 2)))
        rs.append(r)
    return rings(rs, mat)


def stockform(top, bottom, wide, mat, y0=None, y1=None, e=2.35, comb=None, n=None, step=None, end0=0.0, end1=0.0, lean=0.0):
    """Stock or fore-end between a top line and a bottom line. top, bottom: (y, z). wide: (y, half width).

    comb: (y, k) points, k < 0 narrows the top. e: section squareness, a number or (y, e) points. end0, end1: rounded ends.
    lean tilts the end faces (metres back per metre up).
    """
    def along(p):
        if not isinstance(p, (list, tuple)):
            return lambda y: float(p)
        p = sorted(p)
        if len(p) == 1:
            return lambda y: p[0][1]
        c = smooth(p, .001)
        return lambda y: float(np.interp(y, c[:, 0], c[:, 1]))
    ft, fb, fw, fk, fe = along(top), along(bottom), along(wide), along(comb or 0), along(e)
    y0 = min(p[0] for p in top) if y0 is None else y0
    y1 = max(p[0] for p in top) if y1 is None else y1
    n = n or (112 if Q.hi else 26)
    step = step or (.0018 if Q.hi else .009)
    k = max(2, int(ceil((y1 - y0) / step)))
    m = 8 if Q.hi else 3
    plan = [(y0 + end0 * (1 - cos(pi / 2 * i / m)) , end0 * (1 - sin(pi / 2 * i / m))) for i in range(m)] if end0 else []
    plan += [(y0 + end0 + (y1 - end1 - y0 - end0) * i / k, 0) for i in range(k + 1)]
    plan += [(y1 - end1 * (1 - cos(pi / 2 * i / m)), end1 * (1 - sin(pi / 2 * i / m))) for i in range(m - 1, -1, -1)] if end1 else []
    rs = []
    for y, less in plan:
        t, b, w, kk, ee = ft(y) - less, fb(y) + less, fw(y) - less, fk(y), fe(y)
        c, h = (t + b) / 2, (t - b) / 2
        r = []
        for i in range(n):
            a = tau * (i + .5) / n
            ca, sa = cos(a), sin(a)
            v = abs(sa) ** (2 / ee) * (1 if sa > 0 else -1)
            r.append((abs(ca) ** (2 / ee) * (1 if ca > 0 else -1) * w * (1 + kk * v), y - lean * (c + v * h), c + v * h))
        rs.append(r)
    return rings(rs, mat)


def swivel(y, z, down=1, mat='black_oxide', w=.016):
    """Sling stud with a wire loop."""
    s = -down
    return [lathe([(0, 0), (0, .0042), (s * .0015, .0042), (s * .0022, .0028), (s * .0085, .0028), (s * .0095, .0018), (s * .0095, 0)], mat, (0, y, z), 'z'),
            sweep([(x, y + s * 0, z + s * h) for x, h in ((-.0045, .0062), (-w, .0100), (-w * 1.04, .0215), (0, .0235), (w * 1.04, .0215), (w, .0100), (.0045, .0062))], .0012, mat, closed=True)]
