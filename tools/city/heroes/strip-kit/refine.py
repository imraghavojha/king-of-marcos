"""Small meshes batched on the panel that breaks with them."""

from kit import *


def patch(g, p, vs, fs, mat, inside=False, smooth=False):
    mesh = bpy.data.meshes.new("carving")
    inv = p.matrix_basis.inverted()
    mesh.from_pydata([inv @ Vector(v) for v in vs], [], fs)
    mesh.materials.append(g.material(mat))
    if smooth:
        for f in mesh.polygons:
            f.use_smooth = True
    o = g._object("carving", mesh, p)
    if inside:
        o["inside"] = 1
    return o


def turn(g, p, x, y, z, layers, m, n=12, a=0, inside=True):
    vs = []
    fs = []
    for i, layer in enumerate(layers):
        h, w, d, *shift = layer
        for j in range(n):
            u = w * cos(j * 2 * pi / n) + (shift[0] if shift else 0)
            v = d * sin(j * 2 * pi / n)
            vs.append((x + u * cos(a) - v * sin(a), y + v * cos(a) + u * sin(a), z + h))
            if i:
                t = i * n + j
                k = i * n + (j + 1) % n
                fs.append((t - n, k - n, k, t))
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    return patch(g, p, vs, fs, m, inside, True)


def oval(g, p, x, y, z, w, d, t, m, a=0, inside=True, n=10):
    return turn(
        g, p, x, y, z, [(t * sin(k * 0.72), w * cos(k * 0.72), d * cos(k * 0.72)) for k in range(-2, 3)], m, n, a, inside
    )


def ribbon(g, p, x, y, h, w, d, m, a=0, inside=True):
    vs = [
        (x + u * w * cos(a) - v * d * sin(a), y + u * w * sin(a) + v * d * cos(a), h)
        for u, v in [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)]
    ]
    patch(g, p, vs, [(0, 1, 2, 3)], m, inside)


def clear_window(g, leaf):
    # Keep damage and mullions. The companion renders one batched clear surface per building.
    bm = bmesh.new()
    bm.from_mesh(leaf.data)
    bmesh.ops.delete(
        bm, geom=[f for f in bm.faces if leaf.data.materials[f.material_index].name.startswith("glass")], context="FACES"
    )
    bm.to_mesh(leaf.data)
    bm.free()
    g.windows.append(
        (
            leaf.name,
            g.xyz(*leaf.location),
            g.info["yaw"] + leaf.rotation_euler.z,
            leaf["size"][0] - 0.1,
            leaf["size"][1] - 0.1,
        )
    )


def compact(g):
    # Omit buried interfaces between the structural core and its finish skin.
    for p in bpy.context.scene.objects:
        if p.type != "MESH" or not p.get("panel") or len(p.data.materials) != 2:
            continue
        if p["panel"] in ["window", "door"]:
            continue
        bm = bmesh.new()
        bm.from_mesh(p.data)
        dim = 2 if p["panel"] in ["roof", "floor", "stair"] else 1
        t = p["size"][2] / 2
        buried = [
            f for f in bm.faces if abs(f.normal[dim]) > 0.999 and abs(f.calc_center_median()[dim] + t - 0.02) < 0.0002
        ]
        if buried:
            bmesh.ops.delete(bm, geom=buried, context="FACES")
        bm.to_mesh(p.data)
        bm.free()
