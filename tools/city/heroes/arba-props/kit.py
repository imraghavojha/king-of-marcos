"""Modelling kit for the soft and rounded things. Blender axes, metres: a piece has its back at y = 0, faces +y and stands on z = 0.

A material is "layer#rrggbb", with "!glow" (nits / 100) and "&metal" behind it, or "card:name" for a printed picture.
"""
import json
import math
import random
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

CACHE = Path("/tmp/arba/props")
T = Matrix.Translation


def turn(x=0, y=0, z=0):
    return Euler((math.radians(x), math.radians(y), math.radians(z))).to_matrix().to_4x4()


def at(x=0, y=0, z=0, rz=0, rx=0, ry=0):
    return T((x, y, z)) @ turn(rx, ry, rz)


def bump(p, f, seed=0):
    return noise.noise(Vector((p[0] * f + seed * 7.3, p[1] * f - seed * 3.1, p[2] * f + seed)))


class K:
    """A growing model. `uv` None means projected from the sides, in metres."""

    def __init__(self):
        self.pos, self.faces, self.uvs, self.mats, self.names, self.sharp = [], [], [], [], [], 38
        self.at = Matrix()

    def raw(self, verts, faces, mat, uvs=None, m=None):
        n = len(self.pos)
        m = self.at @ m if m else self.at
        flip = m.determinant() < 0
        self.pos += [m @ Vector(v) for v in verts]
        if mat not in self.names:
            self.names.append(mat)
        k = self.names.index(mat)
        for i, f in enumerate(faces):
            u = uvs[i] if uvs else None
            f = tuple(n + j for j in f)
            self.faces.append(f[::-1] if flip else f)
            self.uvs.append(u[::-1] if u and flip else u)
            self.mats.append(k)

    def bm(self, bm, mat, m=None):
        bm.verts.index_update()
        self.raw([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], mat, None, m)
        bm.free()

    def box(self, lo, hi, mat, r=0.006, seg=2, m=None):
        """Every edge rounded by r."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        size = [abs(b - a) for a, b in zip(lo, hi)]
        mid = [(a + b) / 2 for a, b in zip(lo, hi)]
        for v in bm.verts:
            v.co = Vector([c * s + o for c, s, o in zip(v.co, size, mid)])
        r = min(r, min(size) * 0.49)
        if r > 0.0004:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=0.5, affect="EDGES", clamp_overlap=True)
        self.bm(bm, mat, m)

    def lathe(self, profile, mat, n=20, m=None, uv=None, caps=True):
        """Turned from (radius, height) points. `uv` = card wrapped once round between its first and last point."""
        verts, faces, uvs = [], [], []
        for r, z in profile:
            verts += [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n), z) for i in range(n)]
        z0, z1 = profile[0][1], profile[-1][1]
        for j in range(len(profile) - 1):
            for i in range(n):
                k = (i + 1) % n
                f = (j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i)
                faces.append(f)
                if uv:
                    v0, v1 = ((profile[q][1] - z0) / max(z1 - z0, 1e-6) for q in (j, j + 1))
                    uvs.append(((i / n, v0), ((i + 1) / n, v0), ((i + 1) / n, v1), (i / n, v1)))
        if caps and not uv:
            for j, back in ((0, True), (len(profile) - 1, False)):
                if profile[j][0] > 1e-4:
                    ring = tuple(range(j * n, j * n + n))
                    faces.append(ring[::-1] if back else ring)
        self.raw(verts, faces, mat, uvs if uv else None, m)

    def tube(self, points, r, mat, n=6, smooth=4, m=None):
        """A cable or bent pipe through the points."""
        p = [Vector(q) for q in points]
        path = []
        for i in range(len(p) - 1):
            a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
            for k in range(smooth):
                t = k / smooth
                path.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        path.append(p[-1])
        verts, faces, side = [], [], None
        for i, q in enumerate(path):
            d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            side = d.orthogonal().normalized() if side is None else (side - d * side.dot(d)).normalized()
            up = d.cross(side)
            verts += [q + (side * math.cos(math.tau * k / n) + up * math.sin(math.tau * k / n)) * r for k in range(n)]
        for i in range(len(path) - 1):
            faces += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
        faces += [tuple(range(n))[::-1], tuple(range(len(verts) - n, len(verts)))]
        self.raw(verts, faces, mat, None, m)

    def rod(self, a, b, r, mat, n=10, r2=None, m=None):
        a, b = Vector(a), Vector(b)
        q = (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()
        L, r2 = (b - a).length, r if r2 is None else r2
        e = min(0.002, r * 0.3, L * 0.2)
        self.lathe([(r - e, 0), (r, e), (r2, L - e), (r2 - e, L)], mat, n, (m @ T(a) if m else T(a)) @ q)

    def sheet(self, w, h, mat, m=None, bend=0.0, seg=1, curl=0.0):
        """A printed card or paper, w wide and h high, standing on its lower edge, seen from +y."""
        verts, faces, uvs = [], [], []
        for j in range(seg + 1):
            for i in range(seg + 1):
                u, v = i / seg, j / seg
                verts.append((w / 2 - u * w, bend * math.sin(math.pi * u) + curl * (max(0, 0.35 - v) / 0.35) ** 2, v * h))
        for j in range(seg):
            for i in range(seg):
                a = j * (seg + 1) + i
                faces.append((a, a + 1, a + seg + 2, a + seg + 1))
                uvs.append(tuple((x / seg, y / seg) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))))
        self.raw(verts, faces, mat, uvs, m)

    def flat(self, w, d, mat, m=None, seg=1):
        """The same lying on its back from y = 0 to d, its lower edge towards +y."""
        self.sheet(w, d, mat, (m or Matrix()) @ T((0, d, 0.001)) @ turn(90, 0, 0), seg=seg)

    def cushion(self, lo, hi, mat, puff=0.35, sag=0.0, seed=0, n=(12, 10, 4), wrinkle=0.006, piping=None, m=None, sags=((0, 0, 0.35),)):
        """Stuffed and sat on: a box whose sides belly out and whose top sinks where people sit."""
        c = Vector([(a + b) / 2 for a, b in zip(lo, hi)])
        h = Vector([abs(b - a) / 2 for a, b in zip(lo, hi)])
        r = min(h) * (0.45 + puff * 0.5)
        index, verts, faces = {}, [], []

        def point(i, j, k):
            key = (i, j, k)
            if key in index:
                return index[key]
            q = Vector((2 * i / n[0] - 1, 2 * j / n[1] - 1, 2 * k / n[2] - 1))
            p = Vector([q[a] * h[a] for a in range(3)])
            core = Vector([max(-h[a] + r, min(h[a] - r, p[a])) for a in range(3)])
            d = p - core
            p = core + d.normalized() * r if d.length > 1e-6 else p
            belly = (1 - q.x ** 2) * (1 - q.y ** 2)
            p.z += (1 if q.z > 0 else -0.25) * abs(q.z) * belly * puff * h.z * 0.7
            if q.z > 0:
                for sx, sy, sr in sags:
                    p.z -= sag * q.z * math.exp(-(((q.x - sx) / sr) ** 2 + ((q.y - sy) / (sr * 1.3)) ** 2))
            w = c + p
            crease = bump((w.x, w.y, w.z), 9, seed) + 0.5 * bump((w.x, w.y, w.z), 23, seed + 3)
            p += p.normalized() * crease * wrinkle * (0.4 + abs(q.z))
            index[key] = len(verts)
            verts.append(c + p)
            return index[key]
        for a, b, k in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            for side in (0, 1):
                for i in range(n[a]):
                    for j in range(n[b]):
                        ring = []
                        for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                            q = [0, 0, 0]
                            q[a], q[b], q[k] = x, y, side * n[k]
                            ring.append(point(*q))
                        faces.append(tuple(ring if side else ring[::-1]))
        self.raw(verts, faces, mat, None, m)
        if piping:
            for z in (0.62, -0.62):
                e = [c + Vector((sx * (h.x - r * 0.16), sy * (h.y - r * 0.16), z * h.z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                self.tube(e + [e[0]], 0.0045, piping, 5, 5, m)

    def mesh(self, me, mat, m=None, uv=True, ratio=1.0):
        """Takes a simulated sheet, with the sheet's own weave direction."""
        if ratio < 1:
            o = bpy.data.objects.new("cut", me)
            bpy.context.collection.objects.link(o)
            o.modifiers.new("cut", "DECIMATE").ratio = ratio
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            bpy.data.objects.remove(o)
        layer = me.uv_layers[0].uv if uv and me.uv_layers else None
        self.raw([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons], mat,
                 [tuple(tuple(layer[i].vector) for i in p.loop_indices) for p in me.polygons] if layer else None, m)

    def build(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(v) for v in self.pos], [], self.faces)
        me.polygons.foreach_set("material_index", self.mats)
        for _ in self.names:
            me.materials.append(None)
        uv = me.uv_layers.new(name="UVMap")
        for poly, u, mat in zip(me.polygons, self.uvs, self.mats):
            if u is None:
                n = poly.normal
                a = max(range(3), key=lambda i: abs(n[i]))
                x, y = ((1, 2), (0, 2), (0, 1))[a]
                u = [(me.vertices[v].co[x], me.vertices[v].co[y]) for v in poly.vertices]
            for i, q in zip(poly.loop_indices, u):
                uv.uv[i].vector = q
        me.validate()
        return me


def save(name, k, far=None, ao=True):
    """Writes the model with corner normals and baked occlusion, and a cut version of it for afar."""
    me = k.build(name)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0002)
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3.2) < math.radians(k.sharp)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    tree = BVHTree.FromBMesh(bm)
    lo = min((v.co.z for v in bm.verts), default=0)
    bm.free()
    me.calc_loop_triangles()
    tris = len(me.loop_triangles)
    far = far or max(24, tris // 6)
    rays = []
    for i in range(20):
        z, a = 1 - (i + 0.5) / 20, i * 2.399963
        r = math.sqrt(1 - z * z)
        rays.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    seen = {}

    def open_sky(p, n):
        key = tuple(round(v * 400) for v in p) + tuple(round(v * 4) for v in n)
        if key not in seen:
            q = n.to_track_quat("Z", "Y")
            hit = 0
            for d in rays:
                d = q @ d
                t = tree.ray_cast(p + n * 0.002, d, 0.2)[3]
                if t is None and d.z < -1e-3 and lo > -0.02 and (p.z - lo) / -d.z < 0.2:
                    t = (p.z - lo) / -d.z  # the floor it stands on
                hit += 1 - t / 0.2 if t is not None else 0
            seen[key] = max(0.2, 1 - hit / len(rays) * 1.05)
        return seen[key]
    data = {}
    for lod, ratio in enumerate((1, min(1, far / max(tris, 1)))):
        mod = None
        if ratio < 1:
            mod = o.modifiers.new("cut", "DECIMATE")
            mod.ratio = ratio
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        em = e.to_mesh()
        em.calc_loop_triangles()
        p, n, u, m, a = [], [], [], [], []
        cn = em.corner_normals
        layer = em.uv_layers[0].uv
        for t in em.loop_triangles:
            m.append(t.material_index)
            for i, v in zip(t.loops, t.vertices):
                co, no = em.vertices[v].co, cn[i].vector
                p.append(tuple(co)); n.append(tuple(no)); u.append(tuple(layer[i].vector))
                a.append(open_sky(co.copy(), no.copy()) if ao else 1.0)
        data[f"p{lod}"], data[f"n{lod}"], data[f"u{lod}"] = (np.array(x, np.float32) for x in (p, n, u))
        data[f"m{lod}"], data[f"a{lod}"] = np.array(m, np.int32), np.array(a, np.float32)
        e.to_mesh_clear()
        if mod:
            o.modifiers.remove(mod)
    q = data["p0"]
    np.savez_compressed(CACHE / f"made-{name}.npz", specs=json.dumps(k.names), size=q.max(0) - q.min(0), **data)
    bpy.data.objects.remove(o)
    print(f"MADE {name} {len(data['m0'])} / {len(data['m1'])}", flush=True)


def grid(w, h, step, keep=None):
    """A sheet in the x,y plane with weave coordinates in metres."""
    nx, ny = max(2, round(w / step)), max(2, round(h / step))
    at_, verts, faces = {}, [], []
    for j in range(ny):
        for i in range(nx):
            cx, cy = (i + 0.5) / nx * w - w / 2, (j + 0.5) / ny * h - h / 2
            if keep and not keep(cx, cy):
                continue
            ring = []
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                if (a, b) not in at_:
                    at_[(a, b)] = len(verts)
                    verts.append((a / nx * w - w / 2, b / ny * h - h / 2, 0.0))
                ring.append(at_[(a, b)])
            faces.append(tuple(ring))
    return verts, faces


def cloth(verts, faces, start, solids=(), pins=(), frames=40, stiff=1.0, puff=0.0, uvs=None, seed=0, gravity=1.0, gap=0.006, mass=0.25, keep_still=0, self_hit=True):
    """Lets a sheet fall. `solids` are (lo, hi) boxes or meshes, `pins` vertex numbers that stay. Returns a mesh."""
    scene = bpy.context.scene
    scene.frame_set(1)
    me = bpy.data.meshes.new("cloth")
    me.from_pydata([tuple(start @ (Vector(v) + Vector((0, 0, 0.004 * bump(v, 6, seed))))) for v in verts], [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for i, v in zip(poly.loop_indices, poly.vertices):
            uv.uv[i].vector = (uvs or verts)[v][:2]
    o = bpy.data.objects.new("cloth", me)
    scene.collection.objects.link(o)
    made = [o]
    for s in solids:
        if isinstance(s, bpy.types.Mesh):
            sm = s
        else:
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1)
            for v in bm.verts:
                v.co = Vector([(a + b) / 2 + c * (b - a) for a, b, c in zip(s[0], s[1], v.co)])
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(0.02, min(b - a for a, b in zip(*s)) * 0.3), segments=2, affect="EDGES")
            sm = bpy.data.meshes.new("solid")
            bm.to_mesh(sm)
            bm.free()
        so = bpy.data.objects.new("solid", sm)
        scene.collection.objects.link(so)
        c = so.modifiers.new("hit", "COLLISION")
        so.collision.thickness_outer = gap
        so.collision.cloth_friction = 18
        so.collision.damping = 0.6
        made.append(so)
    c = o.modifiers.new("cloth", "CLOTH")
    s = c.settings
    s.quality, s.mass, s.air_damping = 6, mass, 2.0
    s.tension_stiffness = s.compression_stiffness = 12 * stiff
    s.shear_stiffness, s.bending_stiffness = 5 * stiff, 0.35 * stiff
    s.effector_weights.gravity = gravity
    if puff:
        s.use_pressure, s.uniform_pressure_force = True, puff
    if pins:
        g = o.vertex_groups.new(name="pin")
        g.add(list(pins), 1.0, "ADD")
        s.vertex_group_mass = "pin"
    c.collision_settings.collision_quality = 3
    c.collision_settings.distance_min = gap
    c.collision_settings.use_self_collision = self_hit
    c.collision_settings.self_distance_min = gap * 0.7
    c.point_cache.frame_end = frames + 1
    for f in range(1, frames + 1):
        scene.frame_set(f)
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for x in made:
        bpy.data.objects.remove(x)
    scene.frame_set(1)
    return out


def garment(kind="hoodie", step=0.03):
    """Front and back joined at the seams, lying flat, neck towards +y. Returns verts, faces, weave coordinates, neck vertices."""
    long = kind in ("hoodie", "coat")
    body, length = (0.29, 0.62 if kind != "coat" else 0.86), (0.62 if kind != "coat" else 0.86)

    def inside(x, y):
        x = abs(x)
        top = length / 2
        if y > top - 0.03 and x < 0.075:
            return False  # neck
        if y > top - x * 0.18 + 0.01:
            return False  # shoulder slope
        if x < body[0] - 0.02 * max(0, y / top):
            return True
        # sleeves hang from the shoulder at an angle
        reach = 0.60 if long else 0.24
        d = x - body[0] * 0.8
        mid = top - 0.13 - d * 0.75
        return 0 < d < reach * 0.8 and abs(y - mid) < (0.11 - d * 0.06)
    if kind == "trousers":
        def inside(x, y):  # noqa: F811
            leg = abs(x)
            return leg < 0.2 and (y > 0.2 or leg > 0.012 + (0.2 - y) * 0.05) and leg < 0.2 - (0.5 - y) * 0.03
        length = 1.0
    front, faces = grid(1.7 if kind != "trousers" else 0.5, length + 0.1, step, inside)
    n = len(front)
    edge = {}
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]):
            edge[(a, b)] = 1
    rim = [(a, b) for a, b in edge if (b, a) not in edge]
    on_rim = {v for e in rim for v in e}
    # The pattern is cut along grid cells, so its edge is a staircase until it is smoothed.
    near = {}
    for a, b in rim:
        near.setdefault(a, []).append(b)
        near.setdefault(b, []).append(a)
    for _ in range(4):
        front = [tuple((p[q] * 2 + sum(front[j][q] for j in near[i])) / (2 + len(near[i])) for q in range(3)) if i in near else p for i, p in enumerate(front)]
    verts = [(x, y, 0.004 if i in on_rim else 0.022) for i, (x, y, _) in enumerate(front)] + [(x, y, -0.004 if i in on_rim else -0.022) for i, (x, y, _) in enumerate(front)]
    all_ = list(faces) + [tuple(v + n for v in f[::-1]) for f in faces] + [(b, a, a + n, b + n) for a, b in rim]
    neck = [i for i, (x, y, _) in enumerate(verts) if abs(x) < 0.1 and y > length / 2 - 0.07]
    uvs = [(x, y) for x, y, _ in verts]
    return verts, all_, uvs, neck
