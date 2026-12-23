"""The few things the Arba models need from Blender, in plain Python: vectors, a scene of objects and a glb writer.

A build takes seconds and needs no Blender, so it never waits for a slot. Lettering comes from glyphs.json.
"""
import json
import math
import struct
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
LAYERS = {layer["name"] for layer in json.loads((ROOT / "src/client/world/buildings/palette.json").read_text())["layers"]}


class Vector(tuple):
    def __new__(cls, p=(0, 0, 0)):
        return tuple.__new__(cls, (float(v) for v in p))
    x = property(lambda s: s[0])
    y = property(lambda s: s[1])
    z = property(lambda s: s[2])
    xy = property(lambda s: Vector(s[:2]))
    length = property(lambda s: math.sqrt(sum(v * v for v in s)))

    def __add__(s, o):
        return Vector(a + b for a, b in zip(s, o))
    __radd__ = __add__

    def __sub__(s, o):
        return Vector(a - b for a, b in zip(s, o))

    def __mul__(s, k):
        return Vector(a * k for a in s)
    __rmul__ = __mul__

    def __truediv__(s, k):
        return Vector(a / k for a in s)

    def __neg__(s):
        return Vector(-a for a in s)

    def dot(s, o):
        return sum(a * b for a, b in zip(s, o))

    def cross(s, o):
        return Vector((s[1] * o[2] - s[2] * o[1], s[2] * o[0] - s[0] * o[2], s[0] * o[1] - s[1] * o[0]))

    def normalized(s):
        n = s.length
        return s / n if n > 1e-12 else s

    def orthogonal(s):
        a = [abs(v) for v in s]
        return s.cross(Vector((1, 0, 0)) if a[0] <= a[1] and a[0] <= a[2] else Vector((0, 1, 0)) if a[1] <= a[2] else Vector((0, 0, 1)))


class Matrix:
    """A turn and a move. Rows of three, then the offset."""
    __slots__ = ("r", "t")

    def __init__(self, r=((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0)), t=(0.0, 0.0, 0.0)):
        self.r, self.t = r, t

    @staticmethod
    def Translation(p):
        return Matrix(t=tuple(float(v) for v in p))

    @staticmethod
    def Rotation(a, _size=4, axis="Z"):
        c, s = math.cos(a), math.sin(a)
        return Matrix(((c, -s, 0.0), (s, c, 0.0), (0.0, 0.0, 1.0)) if axis == "Z" else ((1.0, 0.0, 0.0), (0.0, c, -s), (0.0, s, c)))

    @staticmethod
    def pose(place, tilt, turn):
        """Turned about its own x by `tilt`, then about the vertical by `turn`."""
        return Matrix.Translation(place) @ Matrix.Rotation(turn) @ Matrix.Rotation(tilt, 4, "X")

    def __matmul__(self, o):
        (a, b, c), t = self.r, self.t
        if isinstance(o, Matrix):
            cols = list(zip(*o.r))
            r = tuple(tuple(row[0] * k[0] + row[1] * k[1] + row[2] * k[2] for k in cols) for row in (a, b, c))
            return Matrix(r, tuple(self @ o.t))
        x, y, z = o
        return Vector((a[0] * x + a[1] * y + a[2] * z + t[0], b[0] * x + b[1] * y + b[2] * z + t[1], c[0] * x + c[1] * y + c[2] * z + t[2]))

    def inverted(self):
        r = tuple(zip(*self.r))
        t = self.t
        return Matrix(r, tuple(-(q[0] * t[0] + q[1] * t[1] + q[2] * t[2]) for q in r))

    def to_translation(self):
        return Vector(self.t)


class Object(dict):
    """A named mesh with custom properties, which may hang on another object."""

    def __init__(self, name, faces, parent=None):
        super().__init__()
        self.name, self.faces, self.children, self.matrix, self.turn = name, faces, [], Matrix(), 0.0
        if parent is not None:
            parent.children.append(self)


class Hero:
    def __init__(self, folder):
        self.folder = Path(folder).resolve()
        self.info = json.loads((self.folder / "hero.json").read_text())
        self.footprints = [[tuple(p) for p in ring] for ring in self.info["footprints"]]
        self.objects = []

    def triangles(self):
        def count(o):
            return sum(len(p) - 2 for p, _, _ in o.faces) + sum(count(c) for c in o.children)
        return sum(count(o) for o in self.objects)

    def save(self):
        path = self.folder / "model.glb"
        write(path, self.objects)
        print(f"{path.name} {path.stat().st_size / 1e6:.2f} MB")


def _normal(p):
    """Newell's method, sound for any flat polygon."""
    x = y = z = 0.0
    for a, b in zip(p, p[1:] + p[:1]):
        x += (a[1] - b[1]) * (a[2] + b[2])
        y += (a[2] - b[2]) * (a[0] + b[0])
        z += (a[0] - b[0]) * (a[1] + b[1])
    return x, y, z


def write(path, roots):
    blob, views, accessors, meshes, nodes, materials, slots = bytearray(), [], [], [], [], [], {}

    def accessor(fmt, values, kind, ctype, target, low=None, high=None):
        while len(blob) % 4:
            blob.append(0)
        start = len(blob)
        blob.extend(struct.pack(f"<{len(values)}{fmt}", *values))
        views.append({"buffer": 0, "byteOffset": start, "byteLength": len(blob) - start, "target": target})
        size = {"VEC3": 3, "SCALAR": 1}[kind]
        entry = {"bufferView": len(views) - 1, "componentType": ctype, "count": len(values) // size, "type": kind}
        if low:
            entry.update(min=low, max=high)
        accessors.append(entry)
        return len(accessors) - 1

    def mesh(faces):
        groups, soft = {}, {}
        key = lambda v: (round(v[0] * 5000), round(v[1] * 5000), round(v[2] * 5000))
        normals = []
        for pts, spec, smooth in faces:
            n = _normal(pts)
            normals.append(n)
            if smooth:
                for v in pts:
                    k = (spec, key(v))
                    q = soft.get(k, (0.0, 0.0, 0.0))
                    soft[k] = (q[0] + n[0], q[1] + n[1], q[2] + n[2])
        for (pts, spec, smooth), n in zip(faces, normals):
            pos, nor, idx, seen = groups.setdefault(spec, ([], [], [], {}))
            ids = []
            for v in pts:
                m = soft[(spec, key(v))] if smooth else n
                L = math.sqrt(m[0] ** 2 + m[1] ** 2 + m[2] ** 2)
                if L < 1e-14:
                    m, L = (0.0, 0.0, 1.0), 1.0
                m = (m[0] / L, m[1] / L, m[2] / L)
                k = (key(v), round(m[0] * 500), round(m[1] * 500), round(m[2] * 500))
                i = seen.get(k)
                if i is None:
                    i = seen[k] = len(pos) // 3
                    pos.extend((v[0], v[2], -v[1]))
                    nor.extend((m[0], m[2], -m[1]))
                ids.append(i)
            for a, b in zip(ids[1:], ids[2:]):
                idx.extend((ids[0], a, b))
        prims = []
        for spec, (pos, nor, idx, _) in groups.items():
            if spec not in slots:
                layer = spec.split("#")[0].split("@")[0]
                if layer != "glass" and layer not in LAYERS:
                    raise ValueError(f"{layer} is not in palette.json")
                slots[spec] = len(materials)
                materials.append({"name": spec})
            low = [min(pos[k::3]) for k in range(3)]
            high = [max(pos[k::3]) for k in range(3)]
            prims.append({"attributes": {"POSITION": accessor("f", pos, "VEC3", 5126, 34962, low, high), "NORMAL": accessor("f", nor, "VEC3", 5126, 34962)},
                          "indices": accessor("I", idx, "SCALAR", 5125, 34963), "material": slots[spec]})
        meshes.append({"primitives": prims})
        return len(meshes) - 1

    def add(o):
        node = {"name": o.name}
        at = len(nodes)
        nodes.append(node)
        if o:
            node["extras"] = dict(o)
        if o.faces:
            node["mesh"] = mesh(o.faces)
        r, t = o.matrix.r, o.matrix.t
        # Blender's (x, y, z) is glTF's (x, z, -y).
        S = lambda i, j: (r[i][j])
        rows = [[S(0, 0), S(0, 2), -S(0, 1)], [S(2, 0), S(2, 2), -S(2, 1)], [-S(1, 0), -S(1, 2), S(1, 1)]]
        flat = [rows[i][j] if i < 3 else 0.0 for j in range(3) for i in range(4)] + [t[0], t[2], -t[1], 1.0]
        if any(abs(v - (1.0 if i % 5 == 0 else 0.0)) > 1e-9 for i, v in enumerate(flat)):
            node["matrix"] = flat
        if o.children:
            node["children"] = [add(c) for c in o.children]
        return at
    scene = [add(o) for o in roots]
    head = json.dumps({"asset": {"version": "2.0", "generator": "arba/mini.py"}, "scene": 0, "scenes": [{"nodes": scene}], "nodes": nodes, "meshes": meshes,
                       "materials": materials, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob) + (-len(blob)) % 4}]}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    blob.extend(b"\0" * (-len(blob) % 4))
    out = struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(blob)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
    path.write_bytes(out)


# Lettering
_font = HERE / "glyphs.json"
GLYPHS = json.loads(_font.read_text()) if _font.exists() else {}


def glyphs(words, size):
    """Triangles in the x,z plane facing +y, centred, with the first letter at the reader's left."""
    out, x = [], 0.0
    for ch in words:
        g = GLYPHS.get(ch)
        if g is None:
            raise KeyError(f"no glyph for {ch!r}: run glyphs.py")
        for tri in g["t"]:
            out.append([(p[0] + x, p[1]) for p in tri])
        x += g["w"]
    # Seen from +y, x runs to the left.
    made = [[(-(p[0] - x / 2) * size, 0.0, (p[1] - 0.35) * size) for p in tri] for tri in out]
    return [tri if _normal(tri)[1] > 0 else tri[::-1] for tri in made]
